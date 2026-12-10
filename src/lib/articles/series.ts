import { createServiceRoleClient } from "@/lib/db/service-role";
import {
  isPubliclyVisible,
  toInstallment,
  toSeries,
  type ArticleFieldsRow,
  type ArticleSeriesContext,
  type MembershipRow,
  type SeriesGroup,
  type SeriesRow,
} from "@/lib/articles/series-logic";

// The service-role-backed resolver half of the article series feature --
// see series-logic.ts for the pure types/functions this builds on (kept
// separate so those stay importable from a plain unit test; service-role
// imports "server-only", which hard-throws outside a real server render).
//
// Deliberately service-role throughout, not the RLS-scoped client: an
// announced-but-unpublished installment's title has to be resolved from
// `articles` even though articles_select_published (status = 'published')
// is the only public RLS policy on that table -- see the migration's own
// comment on why that policy was deliberately NOT loosened. This module
// is the one trusted, narrow boundary that's allowed to read an announced
// draft's title; it never returns that article's `content` array itself,
// only a short derived excerpt (deriveExcerpt in series-logic.ts) -- the
// same "structurally excludes the sensitive field" discipline already
// used for Mental Training's MentalRoutineStatus.
//
// The membership-visibility rule applied in app code here
// (isPubliclyVisible) is intentionally the exact same predicate as
// article_series_memberships_select_visible's RLS policy -- not a
// separate judgment call that could drift from it.
export * from "@/lib/articles/series-logic";

async function loadArticleFieldsById(
  admin: ReturnType<typeof createServiceRoleClient>,
  articleIds: string[],
): Promise<Map<string, ArticleFieldsRow>> {
  if (articleIds.length === 0) return new Map();
  const { data } = await admin
    .from("articles")
    .select("id, slug, title, subtitle, status, published_at, content")
    .in("id", articleIds)
    .returns<ArticleFieldsRow[]>();
  return new Map((data ?? []).map((row) => [row.id, row]));
}

// Every publicly-visible series group for the /articles dashboard --
// "publicly visible" meaning it has at least one installment that's
// either published or announced (an all-draft, all-unannounced series
// simply doesn't appear, per the design brief). Sorted by each group's
// own latest PUBLISHED date, newest first (never by position -- position
// decides order WITHIN a group, publish recency decides which group gets
// attention, per this feature's own "final architectural principle").
export async function loadPublicSeriesGroups(): Promise<SeriesGroup[]> {
  const admin = createServiceRoleClient();
  const [{ data: seriesRows }, { data: membershipRows }] = await Promise.all([
    admin.from("article_series").select("id, title, description, planned_total, is_completed, cadence_label").returns<SeriesRow[]>(),
    admin
      .from("article_series_memberships")
      .select("id, article_id, series_id, position, is_announced")
      .returns<MembershipRow[]>(),
  ]);
  if (!seriesRows || seriesRows.length === 0 || !membershipRows || membershipRows.length === 0) return [];

  const articleById = await loadArticleFieldsById(
    admin,
    membershipRows.map((m) => m.article_id),
  );

  const membershipsBySeries = new Map<string, MembershipRow[]>();
  for (const membership of membershipRows) {
    const article = articleById.get(membership.article_id);
    if (!article || !isPubliclyVisible(membership, article.status)) continue;
    const list = membershipsBySeries.get(membership.series_id) ?? [];
    list.push(membership);
    membershipsBySeries.set(membership.series_id, list);
  }

  const groups: SeriesGroup[] = [];
  for (const seriesRow of seriesRows) {
    const visibleMemberships = membershipsBySeries.get(seriesRow.id);
    if (!visibleMemberships || visibleMemberships.length === 0) continue;

    const installments = visibleMemberships
      .map((m) => toInstallment(m, articleById.get(m.article_id)!))
      .sort((a, b) => a.position - b.position);
    const publishedCount = installments.filter((i) => i.isPublished).length;
    if (publishedCount === 0) continue; // "at least one published installment" to appear publicly

    const publishedDates = installments
      .filter((i) => i.publishedAt)
      .map((i) => new Date(i.publishedAt as string).getTime());
    const latestPublishedAt =
      publishedDates.length > 0 ? new Date(Math.max(...publishedDates)).toISOString() : null;

    groups.push({ series: toSeries(seriesRow), installments, publishedCount, latestPublishedAt });
  }

  return groups.sort((a, b) => {
    const aTime = a.latestPublishedAt ? new Date(a.latestPublishedAt).getTime() : 0;
    const bTime = b.latestPublishedAt ? new Date(b.latestPublishedAt).getTime() : 0;
    return bTime - aTime;
  });
}

// For an individual article page: resolves the series this article
// belongs to (if any) plus the full set of publicly-visible installments,
// for the automatic eyebrow and the Series Navigator. Returns null for a
// standalone article -- the common case -- with exactly one query against
// article_series_memberships to check.
export async function loadSeriesContextForArticle(articleId: string): Promise<ArticleSeriesContext | null> {
  const admin = createServiceRoleClient();
  const { data: ownMembership } = await admin
    .from("article_series_memberships")
    .select("id, article_id, series_id, position, is_announced")
    .eq("article_id", articleId)
    .maybeSingle<MembershipRow>();
  if (!ownMembership) return null;

  const [{ data: seriesRow }, { data: membershipRows }] = await Promise.all([
    admin
      .from("article_series")
      .select("id, title, description, planned_total, is_completed, cadence_label")
      .eq("id", ownMembership.series_id)
      .maybeSingle<SeriesRow>(),
    admin
      .from("article_series_memberships")
      .select("id, article_id, series_id, position, is_announced")
      .eq("series_id", ownMembership.series_id)
      .returns<MembershipRow[]>(),
  ]);
  if (!seriesRow || !membershipRows) return null;

  const articleById = await loadArticleFieldsById(
    admin,
    membershipRows.map((m) => m.article_id),
  );

  const installments = membershipRows
    .filter((m) => {
      const article = articleById.get(m.article_id);
      return article != null && isPubliclyVisible(m, article.status);
    })
    .map((m) => toInstallment(m, articleById.get(m.article_id)!))
    .sort((a, b) => a.position - b.position);

  return { series: toSeries(seriesRow), currentPosition: ownMembership.position, installments };
}
