"use client";

import { useActionState, useState, useTransition } from "react";

import {
  assignArticleToSeries,
  removeArticleFromSeries,
  updateSeriesMembership,
  type ArticleAdminState,
} from "@/app/(app)/(protected)/admin/articles/actions";
import { fieldClass as baseFieldClass } from "@/lib/form-styles";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { FormError } from "@/components/ui/form-error";

const fieldClass = baseFieldClass;

export type SeriesOption = { id: string; title: string };
export type SeriesMembershipInfo = {
  id: string;
  seriesId: string;
  seriesTitle: string;
  position: number;
  isAnnounced: boolean;
};

// Assign / reposition / announce-or-hide / remove -- the whole authoring
// surface for an article's series membership (see this feature's own
// "minimal authoring path" rule; no separate series publishing workflow).
export function SeriesPanel({
  articleId,
  membership,
  seriesOptions,
}: {
  articleId: string;
  membership: SeriesMembershipInfo | null;
  seriesOptions: SeriesOption[];
}) {
  if (membership) {
    return <MembershipEditor articleId={articleId} membership={membership} seriesOptions={seriesOptions} />;
  }
  return <AssignForm articleId={articleId} seriesOptions={seriesOptions} />;
}

function AssignForm({ articleId, seriesOptions }: { articleId: string; seriesOptions: SeriesOption[] }) {
  const [state, formAction, isPending] = useActionState<ArticleAdminState, FormData>(assignArticleToSeries, {});

  if (seriesOptions.length === 0) {
    return <p className="text-sm text-zinc-600 dark:text-zinc-300">No series exist yet. Create one under Manage series.</p>;
  }

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="articleId" value={articleId} />
      <select name="seriesId" defaultValue="" className={fieldClass}>
        <option value="" disabled>
          Choose a series…
        </option>
        {seriesOptions.map((s) => (
          <option key={s.id} value={s.id}>
            {s.title}
          </option>
        ))}
      </select>
      <input name="position" type="number" min={1} step={1} placeholder="Position" className={`${fieldClass} w-28`} required />
      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Assigning…" : "Assign"}
      </Button>
      {state.error ? <FormError className="w-full">{state.error}</FormError> : null}
    </form>
  );
}

function MembershipEditor({
  articleId,
  membership,
  seriesOptions,
}: {
  articleId: string;
  membership: SeriesMembershipInfo;
  seriesOptions: SeriesOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [position, setPosition] = useState(String(membership.position));
  const [seriesId, setSeriesId] = useState(membership.seriesId);

  function save(fields: { seriesId?: string; position?: number; isAnnounced?: boolean }) {
    setError(null);
    startTransition(async () => {
      const result = await updateSeriesMembership(membership.id, articleId, fields);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2">
          Series
          <select
            value={seriesId}
            onChange={(e) => {
              setSeriesId(e.target.value);
              save({ seriesId: e.target.value });
            }}
            disabled={isPending}
            className={`${fieldClass} py-1 text-xs`}
          >
            {seriesOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2">
          Position
          <input
            type="number"
            min={1}
            step={1}
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            onBlur={() => {
              const n = Number(position);
              if (Number.isInteger(n) && n > 0) save({ position: n });
            }}
            disabled={isPending}
            className={`${fieldClass} w-20 py-1 text-xs`}
          />
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={membership.isAnnounced}
            onChange={(e) => save({ isAnnounced: e.target.checked })}
            disabled={isPending}
          />
          Announced
        </label>

        <ConfirmButton
          action={() => removeArticleFromSeries(membership.id, articleId)}
          confirmMessage={`Remove this article from ${membership.seriesTitle}? It returns to standalone presentation.`}
          label="Remove from series"
          pendingLabel="Removing…"
          className="text-xs font-semibold text-red-700 dark:text-red-400"
        />
      </div>

      {error ? <FormError>{error}</FormError> : null}
    </div>
  );
}
