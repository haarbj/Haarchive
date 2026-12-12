import Link from "next/link";

import type { ArticleSeriesContext } from "@/lib/articles/series";
import { publicationSummary, twoDigitNumber } from "@/lib/articles/series";
import { formatPublishedDate } from "@/lib/format";

// Below the article, before general recommendations (see article-layout.tsx)
// -- always fully expanded (this is a short, curated list of publicly
// visible installments, never every planned position; see
// loadSeriesContextForArticle's own comment). Same hairline/serif/eyebrow
// vocabulary as ContinueReading, just with one more state per row
// (published/current/announced-upcoming) instead of one.
export function SeriesNavigator({
  context,
  currentArticleId,
  viewerTimeZone,
}: {
  context: ArticleSeriesContext;
  currentArticleId: string;
  // See ArticleHero's matching prop comment for why this is the viewer's
  // zone, not the server's.
  viewerTimeZone: string;
}) {
  const { series, installments } = context;
  const publishedCount = installments.filter((i) => i.isPublished).length;

  return (
    <div className="mt-16 border-t border-black/10 pt-10 dark:border-white/10">
      <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">
        Part of this series
      </p>
      <h2 className="font-serif mt-3 text-2xl font-medium tracking-tight text-zinc-900 dark:text-white">
        {series.title}
      </h2>
      <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-300">{series.description}</p>
      <p className="mt-3 text-xs font-semibold tracking-[0.1em] text-zinc-500 uppercase dark:text-zinc-400">
        {publicationSummary(series, publishedCount)}
        {series.cadenceLabel ? ` · ${series.cadenceLabel}` : ""}
      </p>
      <p className="mt-4 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">
        Every installment is independently readable. Read in order for the full progression, or jump to the part
        that answers your question.
      </p>

      <ol className="mt-6 divide-y divide-black/10 dark:divide-white/10" aria-label={`Installments in ${series.title}`}>
        {installments.map((installment) => {
          const isCurrent = installment.articleId === currentArticleId;
          const numberLabel = `Part ${installment.position} of ${series.title}`;

          if (isCurrent) {
            return (
              <li key={installment.articleId} className="flex items-baseline gap-4 py-4">
                <span className="w-8 shrink-0 text-sm text-zinc-500 tabular-nums dark:text-zinc-400" aria-hidden="true">
                  {twoDigitNumber(installment.position)}
                </span>
                <div>
                  <span className="sr-only">{numberLabel}, </span>
                  <span className="font-serif text-lg font-medium tracking-tight text-zinc-900 dark:text-white">
                    {installment.title}
                  </span>
                  <p className="mt-1 text-xs font-semibold tracking-[0.1em] text-zinc-500 uppercase dark:text-zinc-400">
                    You are reading this article
                  </p>
                </div>
              </li>
            );
          }

          if (!installment.isPublished) {
            return (
              <li key={installment.articleId} className="flex items-baseline gap-4 py-4">
                <span className="w-8 shrink-0 text-sm text-zinc-500 tabular-nums dark:text-zinc-400" aria-hidden="true">
                  {twoDigitNumber(installment.position)}
                </span>
                <div>
                  <span className="sr-only">{numberLabel}, </span>
                  <span className="font-serif text-lg font-medium tracking-tight text-zinc-500 dark:text-zinc-400">
                    {installment.title}
                  </span>
                  <p className="mt-1 text-xs font-semibold tracking-[0.1em] text-zinc-500 uppercase dark:text-zinc-400">
                    Coming soon
                  </p>
                </div>
              </li>
            );
          }

          return (
            <li key={installment.articleId}>
              <Link href={`/${installment.slug}`} className="group flex items-baseline gap-4 py-4">
                <span className="w-8 shrink-0 text-sm text-zinc-500 tabular-nums dark:text-zinc-400" aria-hidden="true">
                  {twoDigitNumber(installment.position)}
                </span>
                <div>
                  <span className="sr-only">{numberLabel}, </span>
                  <span className="font-serif text-lg font-medium tracking-tight text-zinc-900 group-hover:underline dark:text-white">
                    {installment.title}
                  </span>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    {installment.readingMinutes} min read
                    {installment.publishedAt ? ` · ${formatPublishedDate(installment.publishedAt, viewerTimeZone)}` : ""}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
