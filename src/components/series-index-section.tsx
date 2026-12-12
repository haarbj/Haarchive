"use client";

import { useId, useState } from "react";
import Link from "next/link";

// Imports from series-logic.ts directly, NOT series.ts -- this is a
// Client Component, and series.ts also pulls in createServiceRoleClient
// (which imports "server-only"), which can't be bundled for the client
// even when only the pure, re-exported names are actually used.
import type { SeriesGroup, SeriesInstallment } from "@/lib/articles/series-logic";
import { computeDashboardVisibility, isWithinNewWindow, publicationSummary, twoDigitNumber } from "@/lib/articles/series-logic";
import { formatPublishedDate } from "@/lib/format";

// A Client Component, so there's no cookie dance here -- it can read the
// browser's own zone directly and synchronously, same established
// pattern as viewerToday() in the coaching schedule's date-range-picker.
function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

// The Series Index: appears between Featured and the standalone list on
// /articles (see [slug]/page.tsx's "articles" index branch). One
// SeriesGroupRows per series, separated by the same hairline rule used
// throughout the page -- no cards, no cover image, no second decorative
// numbering system (see this feature's own design brief).
export function SeriesIndexSection({ groups }: { groups: SeriesGroup[] }) {
  if (groups.length === 0) return null;

  return (
    <div className="mt-12 border-t border-black/10 pt-10 dark:border-white/10">
      <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">Series</p>
      <div className="mt-6 space-y-12">
        {groups.map((group, index) => (
          <div key={group.series.id} className={index > 0 ? "border-t border-black/10 pt-10 dark:border-white/10" : ""}>
            <SeriesGroupRows group={group} />
          </div>
        ))}
      </div>
    </div>
  );
}

function latestPublishedInstallment(installments: SeriesInstallment[]): SeriesInstallment | null {
  const published = installments.filter((i) => i.isPublished && i.publishedAt);
  if (published.length === 0) return null;
  return published.reduce((latest, current) =>
    new Date(current.publishedAt as string).getTime() > new Date(latest.publishedAt as string).getTime() ? current : latest,
  );
}

function SeriesGroupRows({ group }: { group: SeriesGroup }) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const { alwaysShown, collapsible, canCollapse } = computeDashboardVisibility(group.installments, group.series.isCompleted);
  const visible = expanded ? [...alwaysShown, ...collapsible] : alwaysShown;
  const latestPublished = latestPublishedInstallment(group.installments);

  return (
    <div>
      <h2 className="font-serif text-2xl font-medium tracking-tight text-zinc-900 dark:text-white">{group.series.title}</h2>
      <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-300">{group.series.description}</p>
      <p className="mt-3 text-xs font-semibold tracking-[0.1em] text-zinc-500 uppercase dark:text-zinc-400">
        {publicationSummary(group.series, group.publishedCount)}
        {group.series.cadenceLabel ? ` · ${group.series.cadenceLabel}` : ""}
      </p>

      <div id={panelId} className="mt-5 divide-y divide-black/10 dark:divide-white/10">
        {visible.map((installment) => (
          <SeriesInstallmentRow
            key={installment.articleId}
            installment={installment}
            isNew={latestPublished?.articleId === installment.articleId && isWithinNewWindow(installment.publishedAt)}
          />
        ))}
      </div>

      {canCollapse ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="mt-4 text-sm font-semibold text-zinc-600 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-300 dark:decoration-white/20 dark:hover:decoration-white"
        >
          {expanded
            ? "Show fewer parts"
            : `Show ${collapsible.length} more upcoming part${collapsible.length === 1 ? "" : "s"}`}
        </button>
      ) : null}
    </div>
  );
}

function SeriesInstallmentRow({ installment, isNew }: { installment: SeriesInstallment; isNew: boolean }) {
  const numberLabel = `Part ${installment.position}`;

  if (!installment.isPublished) {
    return (
      <div className="flex items-baseline gap-4 py-5">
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
            {installment.publishedAt ? ` · ${formatPublishedDate(installment.publishedAt, browserTimeZone())}` : ""}
          </p>
        </div>
      </div>
    );
  }

  return (
    <Link href={`/${installment.slug}`} className="group flex items-baseline gap-4 py-5">
      <span className="w-8 shrink-0 text-sm text-zinc-500 tabular-nums dark:text-zinc-400" aria-hidden="true">
        {twoDigitNumber(installment.position)}
      </span>
      <div>
        <span className="sr-only">{numberLabel}, </span>
        <span className="font-serif text-lg font-medium tracking-tight text-zinc-900 group-hover:underline dark:text-white">
          {installment.title}
        </span>
        {isNew ? <span className="ml-2 text-xs font-semibold tracking-[0.1em] text-zinc-500 uppercase dark:text-zinc-400">New</span> : null}
        {installment.excerpt ? (
          <p className="mt-1 text-zinc-600 dark:text-zinc-300">{installment.excerpt}</p>
        ) : null}
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {installment.readingMinutes} min read
          {installment.publishedAt ? ` · ${formatPublishedDate(installment.publishedAt, browserTimeZone())}` : ""}
        </p>
      </div>
    </Link>
  );
}
