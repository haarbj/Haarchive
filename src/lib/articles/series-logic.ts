import type { ContentBlock } from "@/lib/sections";
import type { ArticleStatus } from "@/lib/articles/constants";
import { blockPreviewText } from "@/lib/articles/block-preview";
import { estimateReadingMinutes } from "@/lib/reading-time";

// Pure logic for article series (e.g. "Fueling Fridays") -- deliberately
// separate from series.ts, which adds the service-role-backed IO on top
// of these same types/functions. Kept apart specifically so this module
// stays importable from a plain unit test: service-role.ts imports the
// "server-only" package, which hard-throws the instant anything imports
// it outside an actual server render -- a single shared series.ts mixing
// IO and pure logic (the way list.ts mixes createClient + pure
// selectRelatedArticles) would make every pure function below untestable
// too. See this feature's own migration (20261210020000_article_series.sql)
// for the full schema reasoning.

export type ArticleSeries = {
  id: string;
  title: string;
  description: string;
  plannedTotal: number | null;
  isCompleted: boolean;
  cadenceLabel: string | null;
};

// A publicly-visible installment, ready to render -- never carries the
// article's raw `content`, and omits readingMinutes/excerpt for an
// unpublished (announced) installment, since the design brief only calls
// for a derived number, title, and "Coming soon" there.
export type SeriesInstallment = {
  articleId: string;
  position: number;
  isPublished: boolean;
  slug: string;
  title: string;
  excerpt: string | null;
  readingMinutes: number | null;
  publishedAt: string | null;
};

export type SeriesGroup = {
  series: ArticleSeries;
  // Sorted by position, ascending -- always. Only publicly-visible
  // installments (announced or published), never a hidden draft or an
  // empty slot for a planned-but-unwritten position.
  installments: SeriesInstallment[];
  publishedCount: number;
  latestPublishedAt: string | null;
};

export type ArticleSeriesContext = {
  series: ArticleSeries;
  currentPosition: number;
  // Every publicly-visible installment (published or announced), sorted
  // by position -- including the current article itself, so the caller
  // can mark it non-clickable rather than filtering it out upstream.
  installments: SeriesInstallment[];
};

export type SeriesRow = {
  id: string;
  title: string;
  description: string;
  planned_total: number | null;
  is_completed: boolean;
  cadence_label: string | null;
};

export type MembershipRow = {
  id: string;
  article_id: string;
  series_id: string;
  position: number;
  is_announced: boolean;
};

export type ArticleFieldsRow = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  status: ArticleStatus;
  published_at: string | null;
  content: ContentBlock[] | null;
};

export function toSeries(row: SeriesRow): ArticleSeries {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    plannedTotal: row.planned_total,
    isCompleted: row.is_completed,
    cadenceLabel: row.cadence_label,
  };
}

// Reuses block-preview.ts's existing "plain-text preview of a block"
// helper against the article's first real paragraph -- no new excerpt
// column (see the migration's "no redundant article metadata" rule).
// Falls back to the subtitle when the article opens with something other
// than a paragraph (a heading, an image), per the brief's own "subtitle
// as a fallback if necessary."
export function deriveExcerpt(article: { subtitle: string | null; content: ContentBlock[] }): string {
  const firstParagraph = article.content.find((block) => block.type === "paragraph" && block.text.trim().length > 0);
  if (firstParagraph) return blockPreviewText(firstParagraph);
  return article.subtitle ?? "";
}

// The exact predicate article_series_memberships_select_visible enforces
// at the RLS layer -- kept here as the one named, reusable rule so app
// code and the database policy can never silently drift apart.
export function isPubliclyVisible(membership: { is_announced: boolean }, articleStatus: ArticleStatus): boolean {
  return membership.is_announced || articleStatus === "published";
}

// "Part 3", never "#3" or a hand-typed number -- see this feature's
// eyebrow/navigator format requirement. Two-digit dashboard numbering
// (01, 02, 03) is a separate, deliberately different presentation; see
// twoDigitNumber below.
export function partLabel(position: number): string {
  return `Part ${position}`;
}

export function twoDigitNumber(position: number): string {
  return String(position).padStart(2, "0");
}

// The automatic article-page eyebrow -- renders visually as "FUELING
// FRIDAYS · PART 3" via the same CSS `uppercase` treatment every eyebrow
// on the site uses (see article-hero.tsx); the string itself stays
// natural-case, matching that convention (an eyebrow's text is never
// hand-uppercased in JS).
export function seriesEyebrowText(seriesTitle: string, position: number): string {
  return `${seriesTitle} · ${partLabel(position)}`;
}

// "5 OF 9 PUBLISHED" / "5 PARTS PUBLISHED" / "9 PARTS · COMPLETE" --
// completion is read from the series' own explicit flag, never inferred
// from the absence of upcoming installments (see the migration's own
// is_completed comment).
export function publicationSummary(series: ArticleSeries, publishedCount: number): string {
  if (series.isCompleted) {
    return `${publishedCount} PART${publishedCount === 1 ? "" : "S"} · COMPLETE`;
  }
  if (series.plannedTotal != null) {
    return `${publishedCount} OF ${series.plannedTotal} PUBLISHED`;
  }
  return `${publishedCount} PART${publishedCount === 1 ? "" : "S"} PUBLISHED`;
}

const NEW_WINDOW_DAYS = 7;

// The most recently PUBLISHED installment only gets "NEW", and only for
// seven real days from its own publish timestamp -- never derived from
// editorial position, and never re-triggered by a later announcement.
export function isWithinNewWindow(publishedAt: string | null, now: Date = new Date()): boolean {
  if (!publishedAt) return false;
  const published = new Date(publishedAt).getTime();
  const ageMs = now.getTime() - published;
  return ageMs >= 0 && ageMs <= NEW_WINDOW_DAYS * 24 * 60 * 60 * 1000;
}

// Dashboard collapse rule (see the design brief's "Collapse behavior"):
// every published installment is always shown, plus the next announced
// unpublished one; any FURTHER announced-unpublished installments start
// collapsed. A completed series is always shown in full, no control.
// Derived purely from the already-filtered, position-sorted installment
// list -- never from planned_total (a 9-part plan with 2 real
// associations must never render "show all 9 parts").
export type DashboardVisibility = {
  alwaysShown: SeriesInstallment[];
  collapsible: SeriesInstallment[];
  canCollapse: boolean;
};

export function computeDashboardVisibility(installments: SeriesInstallment[], isCompleted: boolean): DashboardVisibility {
  if (isCompleted) {
    return { alwaysShown: installments, collapsible: [], canCollapse: false };
  }
  const published = installments.filter((i) => i.isPublished);
  const unpublished = installments.filter((i) => !i.isPublished);
  const [nextUpcoming, ...restUpcoming] = unpublished;
  const alwaysShown = nextUpcoming ? [...published, nextUpcoming] : published;
  return { alwaysShown, collapsible: restUpcoming, canCollapse: restUpcoming.length > 0 };
}

export function toInstallment(membership: MembershipRow, article: ArticleFieldsRow): SeriesInstallment {
  const isPublished = article.status === "published";
  return {
    articleId: article.id,
    position: membership.position,
    isPublished,
    slug: article.slug,
    title: article.title,
    excerpt: isPublished ? deriveExcerpt({ subtitle: article.subtitle, content: article.content ?? [] }) : null,
    readingMinutes: isPublished ? estimateReadingMinutes(article.content ?? []) : null,
    publishedAt: article.published_at,
  };
}
