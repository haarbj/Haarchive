"use server";

import { revalidatePath } from "next/cache";

import { getAppSession, type AppSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/db/service-role";
import {
  ALLOWED_ARTICLE_TRANSITIONS,
  ARTICLE_CONTRIBUTOR_ROLES,
  ARTICLE_STATUSES,
  ARTICLE_STATUS_LABELS,
  type ArticleContributorRole,
} from "@/lib/articles/constants";
import { createNotification } from "@/lib/notifications/create-notification";

export type ArticleAdminState = { error?: string; success?: boolean };

async function requireAdmin(): Promise<AppSession> {
  const session = await getAppSession();
  return session?.isAdmin ? session : null;
}

// Admin-only: assigning authors/reviewers/contributors is part of "managing
// the content workflow", not something a contributor does for themselves
// (see the original permissions spec's Content Contributor/Reviewer "cannot"
// lists). upsert on (article_id, user_id) so re-adding someone with a
// different role just changes their role rather than erroring.
export async function addArticleContributor(
  _prevState: ArticleAdminState,
  formData: FormData,
): Promise<ArticleAdminState> {
  const session = await requireAdmin();
  if (!session) return { error: "Not authorized." };

  const articleId = formData.get("articleId");
  const userId = formData.get("userId");
  const role = formData.get("contributorRole");
  if (typeof articleId !== "string" || typeof userId !== "string" || typeof role !== "string" || !userId) {
    return { error: "Choose a user and a role." };
  }
  if (!(ARTICLE_CONTRIBUTOR_ROLES as readonly string[]).includes(role)) {
    return { error: "Invalid role." };
  }

  const admin = createServiceRoleClient();
  const { error } = await admin
    .from("article_contributors")
    .upsert(
      { article_id: articleId, user_id: userId, contributor_role: role as ArticleContributorRole },
      { onConflict: "article_id,user_id" },
    );
  if (error) return { error: error.message };

  revalidatePath(`/admin/articles/${articleId}`);
  return { success: true };
}

// Changing someone's role in place -- e.g. an author added by mistake who
// should really be a contributor -- rather than forcing a remove-then-
// re-add through the "add a person" form below.
export async function updateArticleContributorRole(
  contributorRowId: string,
  articleId: string,
  role: string,
): Promise<{ error?: string }> {
  const session = await requireAdmin();
  if (!session) return { error: "Not authorized." };
  if (!(ARTICLE_CONTRIBUTOR_ROLES as readonly string[]).includes(role)) {
    return { error: "Invalid role." };
  }

  const admin = createServiceRoleClient();
  const { error } = await admin
    .from("article_contributors")
    .update({ contributor_role: role as ArticleContributorRole })
    .eq("id", contributorRowId);
  if (error) return { error: error.message };

  revalidatePath(`/admin/articles/${articleId}`);
  return {};
}

export async function removeArticleContributor(contributorRowId: string, articleId: string): Promise<void> {
  const session = await requireAdmin();
  if (!session) return;

  const admin = createServiceRoleClient();
  await admin.from("article_contributors").delete().eq("id", contributorRowId);
  revalidatePath(`/admin/articles/${articleId}`);
}

export async function transitionArticleStatus(
  _prevState: ArticleAdminState,
  formData: FormData,
): Promise<ArticleAdminState> {
  const session = await requireAdmin();
  if (!session) return { error: "Not authorized." };

  const articleId = formData.get("articleId");
  const nextStatusRaw = formData.get("nextStatus");
  if (typeof articleId !== "string" || typeof nextStatusRaw !== "string") return { error: "Missing fields." };
  if (!(ARTICLE_STATUSES as readonly string[]).includes(nextStatusRaw)) return { error: "Invalid status." };
  const nextStatus = nextStatusRaw as (typeof ARTICLE_STATUSES)[number];

  const admin = createServiceRoleClient();
  const { data: article } = await admin
    .from("articles")
    .select("status, title, primary_author_id")
    .eq("id", articleId)
    .maybeSingle<{ status: string; title: string; primary_author_id: string | null }>();
  if (!article) return { error: "Article not found." };

  const allowed = ALLOWED_ARTICLE_TRANSITIONS[article.status] ?? [];
  if (!allowed.includes(nextStatus)) {
    return { error: `Can't move an article from ${article.status} to ${nextStatus}.` };
  }

  const update: { status: string; published_at?: string | null } = { status: nextStatus };
  if (nextStatus === "published") update.published_at = new Date().toISOString();
  if (article.status === "published" && nextStatus !== "published") update.published_at = null;

  const { data: updated, error } = await admin
    .from("articles")
    .update(update)
    .eq("id", articleId)
    .select("slug")
    .single();
  if (error) return { error: error.message };

  if (article.primary_author_id && article.primary_author_id !== session.userId) {
    await createNotification({
      userId: article.primary_author_id,
      type: "article_status_changed",
      content: `Your article "${article.title}" is now ${ARTICLE_STATUS_LABELS[nextStatus]}.`,
      relatedEntityId: articleId,
    });
  }

  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath("/admin/articles");
  revalidatePath("/contribute/articles");
  revalidatePath("/contribute/review");
  if (updated?.slug) {
    revalidatePath(`/${updated.slug}`);
    revalidatePath("/articles");
  }
  return { success: true };
}

// Deliberately refuses to delete a published article (must be unpublished
// first) -- deleting a live, linked page out from under readers is a
// different, riskier action than cleaning up an abandoned draft.
export async function deleteArticleDraft(articleId: string): Promise<void> {
  const session = await requireAdmin();
  if (!session) return;

  const admin = createServiceRoleClient();
  const { data: article } = await admin.from("articles").select("status").eq("id", articleId).maybeSingle();
  if (!article || article.status === "published") return;

  await admin.from("articles").delete().eq("id", articleId);
  revalidatePath("/admin/articles");
}

// --- Article series (e.g. "Fueling Fridays") -- see
// 20261210020000_article_series.sql for the schema, and
// src/lib/articles/series.ts for how this data gets resolved for public
// rendering. No separate publishing workflow here: a series' own fields
// (title/description/planned_total/cadence_label/is_completed) and an
// installment's position/is_announced are the whole authoring surface.

export async function createSeries(_prevState: ArticleAdminState, formData: FormData): Promise<ArticleAdminState> {
  const session = await requireAdmin();
  if (!session) return { error: "Not authorized." };

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!title || !description) return { error: "Title and description are required." };

  const plannedTotalRaw = String(formData.get("plannedTotal") ?? "").trim();
  const plannedTotal = plannedTotalRaw ? Number(plannedTotalRaw) : null;
  if (plannedTotal !== null && (!Number.isInteger(plannedTotal) || plannedTotal <= 0)) {
    return { error: "Planned total must be a positive whole number, or left blank for open-ended." };
  }
  const cadenceLabel = String(formData.get("cadenceLabel") ?? "").trim() || null;

  const admin = createServiceRoleClient();
  const { error } = await admin.from("article_series").insert({
    title,
    description,
    planned_total: plannedTotal,
    cadence_label: cadenceLabel,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin/articles/series");
  revalidatePath("/articles");
  return { success: true };
}

export async function updateSeries(_prevState: ArticleAdminState, formData: FormData): Promise<ArticleAdminState> {
  const session = await requireAdmin();
  if (!session) return { error: "Not authorized." };

  const seriesId = formData.get("seriesId");
  if (typeof seriesId !== "string") return { error: "Missing series." };

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!title || !description) return { error: "Title and description are required." };

  const plannedTotalRaw = String(formData.get("plannedTotal") ?? "").trim();
  const plannedTotal = plannedTotalRaw ? Number(plannedTotalRaw) : null;
  if (plannedTotal !== null && (!Number.isInteger(plannedTotal) || plannedTotal <= 0)) {
    return { error: "Planned total must be a positive whole number, or left blank for open-ended." };
  }
  const cadenceLabel = String(formData.get("cadenceLabel") ?? "").trim() || null;
  const isCompleted = formData.get("isCompleted") === "on";

  const admin = createServiceRoleClient();
  const { error } = await admin
    .from("article_series")
    .update({
      title,
      description,
      planned_total: plannedTotal,
      cadence_label: cadenceLabel,
      is_completed: isCompleted,
    })
    .eq("id", seriesId);
  if (error) return { error: error.message };

  revalidatePath("/admin/articles/series");
  revalidatePath("/articles");
  return { success: true };
}

// Assigns an article to a series at a given editorial position -- an
// article can belong to at most one series (article_id is unique on
// article_series_memberships), and (series_id, position) must be unique,
// so a position collision surfaces as a plain, real error rather than a
// silently overwritten row.
export async function assignArticleToSeries(
  _prevState: ArticleAdminState,
  formData: FormData,
): Promise<ArticleAdminState> {
  const session = await requireAdmin();
  if (!session) return { error: "Not authorized." };

  const articleId = formData.get("articleId");
  const seriesId = formData.get("seriesId");
  const positionRaw = String(formData.get("position") ?? "").trim();
  if (typeof articleId !== "string" || typeof seriesId !== "string" || !seriesId) {
    return { error: "Choose a series." };
  }
  const position = Number(positionRaw);
  if (!Number.isInteger(position) || position <= 0) {
    return { error: "Position must be a positive whole number." };
  }

  const admin = createServiceRoleClient();
  const { error } = await admin.from("article_series_memberships").insert({
    article_id: articleId,
    series_id: seriesId,
    position,
  });
  if (error) {
    if (error.code === "23505") return { error: "That position is already taken in this series, or this article is already in a series." };
    return { error: error.message };
  }

  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath("/articles");
  return { success: true };
}

// Moving an article to a different series, or changing its position,
// both go through here -- either way the eyebrow/dashboard
// grouping/navigator everywhere are purely derived from this one row, so
// nothing else needs updating (see series.ts's own comment on automatic
// numbering).
export async function updateSeriesMembership(
  membershipId: string,
  articleId: string,
  fields: { seriesId?: string; position?: number; isAnnounced?: boolean },
): Promise<{ error?: string }> {
  const session = await requireAdmin();
  if (!session) return { error: "Not authorized." };

  const update: { series_id?: string; position?: number; is_announced?: boolean } = {};
  if (fields.seriesId !== undefined) update.series_id = fields.seriesId;
  if (fields.position !== undefined) {
    if (!Number.isInteger(fields.position) || fields.position <= 0) {
      return { error: "Position must be a positive whole number." };
    }
    update.position = fields.position;
  }
  if (fields.isAnnounced !== undefined) update.is_announced = fields.isAnnounced;

  const admin = createServiceRoleClient();
  const { error } = await admin.from("article_series_memberships").update(update).eq("id", membershipId);
  if (error) {
    if (error.code === "23505") return { error: "That position is already taken in this series." };
    return { error: error.message };
  }

  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath("/articles");
  return {};
}

// Removing an article from a series restores its standalone presentation
// everywhere (Featured eligibility, the standalone list, recommendations)
// -- purely a consequence of the membership row no longer existing, no
// other field to reset.
export async function removeArticleFromSeries(membershipId: string, articleId: string): Promise<void> {
  const session = await requireAdmin();
  if (!session) return;

  const admin = createServiceRoleClient();
  await admin.from("article_series_memberships").delete().eq("id", membershipId);
  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath("/articles");
}
