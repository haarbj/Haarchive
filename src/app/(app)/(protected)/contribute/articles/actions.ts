"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { getAppSession } from "@/lib/auth/session";
import { hasContentPermission } from "@/lib/auth/permissions";
import { createServiceRoleClient } from "@/lib/db/service-role";
import { articleDraftSchema, citationsSchema, type CitationInput } from "@/lib/validation/articles";
import { ALLOWED_IMAGE_TYPES, extensionForImageType, type MintUploadUrlResult } from "@/lib/validation/image-upload";
import { isArticleAuthor } from "@/lib/articles/is-author";
import { isReservedSlug, slugifyTitle } from "@/lib/articles/slugify";

export type ArticleDraftState = { error?: string; success?: boolean };

function parseDraftForm(formData: FormData) {
  return articleDraftSchema.safeParse({
    title: formData.get("title"),
    subtitle: formData.get("subtitle"),
    articleType: formData.get("articleType"),
    evidenceCategory: formData.get("evidenceCategory"),
    tagsInput: formData.get("tagsInput"),
    coverImageUrl: formData.get("coverImageUrl"),
    contentJson: formData.get("contentJson"),
  });
}

function parseCitationsForm(formData: FormData) {
  const raw = formData.get("citationsJson");
  let parsedJson: unknown = [];
  if (typeof raw === "string" && raw.trim()) {
    try {
      parsedJson = JSON.parse(raw);
    } catch {
      return { success: false as const, error: "Invalid citations." };
    }
  }
  const result = citationsSchema.safeParse(parsedJson);
  if (!result.success) return { success: false as const, error: result.error.issues[0]?.message ?? "Invalid citations." };
  return { success: true as const, data: result.data };
}

// Defense in depth -- the editor's checkbox picker only ever submits
// recognized tags, but this is what actually enforces it, in case that's
// ever bypassed (a hand-crafted request, a future editor bug). Silently
// drops anything unrecognized rather than erroring the whole save.
async function filterToAllowedTags(
  admin: ReturnType<typeof createServiceRoleClient>,
  tags: string[],
): Promise<string[]> {
  if (tags.length === 0) return [];
  const { data } = await admin
    .from("article_tag_options")
    .select("name")
    .in("name", tags)
    .returns<{ name: string }[]>();
  const allowed = new Set((data ?? []).map((row) => row.name));
  return tags.filter((tag) => allowed.has(tag));
}

async function replaceCitations(
  admin: ReturnType<typeof createServiceRoleClient>,
  articleId: string,
  citations: CitationInput[],
  submittedBy: string,
) {
  await admin.from("article_citations").delete().eq("article_id", articleId);
  if (citations.length === 0) return null;
  const { error } = await admin.from("article_citations").insert(
    citations.map((c) => ({
      article_id: articleId,
      paper_title: c.paperTitle,
      authors: c.authors ?? null,
      year: c.year ?? null,
      link_or_doi: c.linkOrDoi ?? null,
      topic: c.topic ?? null,
      claim_supported: c.claimSupported ?? null,
      notes: c.notes ?? null,
      submitted_by: submittedBy,
    })),
  );
  return error;
}

// Contributors create/edit their own drafts here; everything is
// service-role-mediated (see the articles migration's own comment) since
// "am I the primary author, or admin, and is this still editable" is an
// application-level check, not something built into RLS for this table.
export async function createArticleDraft(
  _prevState: ArticleDraftState,
  formData: FormData,
): Promise<ArticleDraftState> {
  const session = await getAppSession();
  if (!session || (!session.isAdmin && !hasContentPermission(session.permissions, "content_contributor"))) {
    return { error: "Not authorized." };
  }

  const parsed = parseDraftForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const citationsResult = parseCitationsForm(formData);
  if (!citationsResult.success) return { error: citationsResult.error };

  const slug = slugifyTitle(parsed.data.title);
  if (!slug || isReservedSlug(slug)) {
    return { error: "That title produces a page address that's already in use. Try a more specific title." };
  }

  const admin = createServiceRoleClient();
  const { data: existing } = await admin.from("articles").select("id").eq("slug", slug).maybeSingle();
  if (existing) return { error: "An article with that title already exists. Try a more specific title." };

  const allowedTags = await filterToAllowedTags(admin, parsed.data.tagsInput);

  const { data: article, error } = await admin
    .from("articles")
    .insert({
      slug,
      title: parsed.data.title,
      subtitle: parsed.data.subtitle ?? null,
      article_type: parsed.data.articleType,
      evidence_category: parsed.data.evidenceCategory ?? null,
      tags: allowedTags,
      cover_image_url: parsed.data.coverImageUrl || null,
      content: parsed.data.contentJson,
      primary_author_id: session.userId,
    })
    .select("id")
    .single();
  if (error || !article) return { error: error?.message ?? "Could not create draft." };

  const { error: contributorError } = await admin
    .from("article_contributors")
    .insert({ article_id: article.id, user_id: session.userId, contributor_role: "author" });
  if (contributorError) return { error: contributorError.message };

  const citationError = await replaceCitations(admin, article.id, citationsResult.data, session.userId);
  if (citationError) return { error: citationError.message };

  revalidatePath("/contribute/articles");
  redirect(`/contribute/articles/${article.id}`);
}

export async function updateArticleDraft(
  _prevState: ArticleDraftState,
  formData: FormData,
): Promise<ArticleDraftState> {
  const session = await getAppSession();
  if (!session) return { error: "Not authorized." };

  const articleId = formData.get("articleId");
  if (typeof articleId !== "string") return { error: "Missing article." };

  const admin = createServiceRoleClient();
  const { data: article } = await admin
    .from("articles")
    .select("primary_author_id, status")
    .eq("id", articleId)
    .maybeSingle();
  if (!article) return { error: "Article not found." };

  const isAuthor = await isArticleAuthor(admin, articleId, session.userId, article.primary_author_id);
  if (!session.isAdmin && !isAuthor) return { error: "Not authorized." };
  if (!session.isAdmin && article.status !== "draft" && article.status !== "in_review") {
    return { error: "This article can no longer be edited." };
  }

  const parsed = parseDraftForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const citationsResult = parseCitationsForm(formData);
  if (!citationsResult.success) return { error: citationsResult.error };

  const allowedTags = await filterToAllowedTags(admin, parsed.data.tagsInput);

  // Slug is set once at creation and never changes here, even if the title
  // does -- a title edit shouldn't silently break a link someone already
  // shared to this article.
  const { error } = await admin
    .from("articles")
    .update({
      title: parsed.data.title,
      subtitle: parsed.data.subtitle ?? null,
      article_type: parsed.data.articleType,
      evidence_category: parsed.data.evidenceCategory ?? null,
      tags: allowedTags,
      cover_image_url: parsed.data.coverImageUrl || null,
      content: parsed.data.contentJson,
    })
    .eq("id", articleId);
  if (error) return { error: error.message };

  const citationError = await replaceCitations(admin, articleId, citationsResult.data, session.userId);
  if (citationError) return { error: citationError.message };

  revalidatePath(`/contribute/articles/${articleId}`);
  revalidatePath("/contribute/articles");
  return { success: true };
}

// Lets a contributor use a photo they took themselves (no existing URL) --
// same authorization gate as createArticleDraft, but doesn't require an
// article to already exist since this is called mid-edit, before a draft
// might even be saved yet.
//
// This only mints a short-lived signed Storage upload URL/token -- it
// never receives the file's bytes. See
// lib/storage/direct-upload.ts's own comment for why: Vercel Functions cap
// every Server Action's request body at a hard, platform-level 4.5 MB,
// well under what this app's own MAX_IMAGE_BYTES (8 MB) and
// next.config.ts's bodySizeLimit (9 MB) suggest is fine -- a file in that
// gap used to clear every check this app controls, then get silently
// rejected by the platform before this action's own code ever ran.
export async function createArticleImageUploadUrl(contentType: string): Promise<MintUploadUrlResult> {
  const session = await getAppSession();
  if (!session || (!session.isAdmin && !hasContentPermission(session.permissions, "content_contributor"))) {
    return { error: "Not authorized." };
  }

  if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
    return { error: "Unsupported image type. Use PNG, JPEG, WebP, or GIF." };
  }

  const extension = extensionForImageType(contentType);
  const path = `${session.userId}/${crypto.randomUUID()}.${extension}`;

  // Defense in depth: ImageUrlField's own caller already catches a thrown
  // rejection instead of crashing (see its own comment), but a real
  // Supabase Storage client bug/network failure could still throw
  // something that isn't a recognized StorageError and therefore isn't
  // returned as a normal { error } -- this makes sure that never escapes
  // as an unhandled server action error either.
  try {
    const admin = createServiceRoleClient();
    const { data: signed, error } = await admin.storage.from("article-images").createSignedUploadUrl(path);
    if (error) return { error: error.message };

    const { data } = admin.storage.from("article-images").getPublicUrl(path);
    return { path: signed.path, token: signed.token, publicUrl: data.publicUrl };
  } catch {
    return { error: "Couldn't start that upload. Try again." };
  }
}

export type SubmitForReviewState = { error?: string; success?: boolean };

export async function submitForReview(
  _prevState: SubmitForReviewState,
  formData: FormData,
): Promise<SubmitForReviewState> {
  const session = await getAppSession();
  if (!session) return { error: "Not authorized." };

  const articleId = formData.get("articleId");
  if (typeof articleId !== "string") return { error: "Missing article." };

  const admin = createServiceRoleClient();
  const { data: article } = await admin
    .from("articles")
    .select("primary_author_id, status, content")
    .eq("id", articleId)
    .maybeSingle();
  if (!article) return { error: "Article not found." };
  const isAuthor = await isArticleAuthor(admin, articleId, session.userId, article.primary_author_id);
  if (!session.isAdmin && !isAuthor) return { error: "Not authorized." };
  if (article.status !== "draft") return { error: "Only a draft can be submitted for review." };
  if (!Array.isArray(article.content) || article.content.length === 0) {
    return { error: "Add some content before submitting for review." };
  }

  const { error } = await admin.from("articles").update({ status: "in_review" }).eq("id", articleId);
  if (error) return { error: error.message };

  revalidatePath(`/contribute/articles/${articleId}`);
  revalidatePath("/contribute/articles");
  revalidatePath("/admin/articles");
  return { success: true };
}
