"use client";

import { useActionState } from "react";

import { createSeries, updateSeries } from "@/app/(app)/(protected)/admin/articles/actions";
import { fieldClass as baseFieldClass, labelClass } from "@/lib/form-styles";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

const fieldClass = `w-full ${baseFieldClass}`;

export type SeriesFormValues = {
  id: string;
  title: string;
  description: string;
  plannedTotal: number | null;
  isCompleted: boolean;
  cadenceLabel: string | null;
};

// One form, two modes: creating a brand-new series (initial === null) or
// editing an existing one -- same fields either way (title, description,
// planned total, cadence label, completed flag), matching the design
// brief's "minimal authoring path" (no separate create/edit screens).
export function SeriesForm({ initial }: { initial: SeriesFormValues | null }) {
  const action = initial ? updateSeries : createSeries;
  const [state, formAction, isPending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-3">
      {initial ? <input type="hidden" name="seriesId" value={initial.id} /> : null}

      <div>
        <label className={labelClass} htmlFor={`${initial?.id ?? "new"}-title`}>
          Title
        </label>
        <input
          id={`${initial?.id ?? "new"}-title`}
          name="title"
          defaultValue={initial?.title ?? ""}
          className={fieldClass}
          placeholder="Fueling Fridays"
          required
        />
      </div>

      <div>
        <label className={labelClass} htmlFor={`${initial?.id ?? "new"}-description`}>
          Description
        </label>
        <textarea
          id={`${initial?.id ?? "new"}-description`}
          name="description"
          defaultValue={initial?.description ?? ""}
          rows={2}
          className={fieldClass}
          placeholder="A nine-part exploration of the physiology of marathon fueling, from energy production to race-day execution."
          required
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <div>
          <label className={labelClass} htmlFor={`${initial?.id ?? "new"}-planned-total`}>
            Planned total
          </label>
          <input
            id={`${initial?.id ?? "new"}-planned-total`}
            name="plannedTotal"
            type="number"
            min={1}
            step={1}
            defaultValue={initial?.plannedTotal ?? ""}
            className={`${fieldClass} w-32`}
            placeholder="Open-ended"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor={`${initial?.id ?? "new"}-cadence`}>
            Cadence label
          </label>
          <input
            id={`${initial?.id ?? "new"}-cadence`}
            name="cadenceLabel"
            defaultValue={initial?.cadenceLabel ?? ""}
            className={fieldClass}
            placeholder="New part each Friday."
          />
        </div>
      </div>

      {initial ? (
        <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-200">
          <input type="checkbox" name="isCompleted" defaultChecked={initial.isCompleted} />
          Series is complete
        </label>
      ) : null}

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Saving…" : initial ? "Save changes" : "Create series"}
      </Button>

      {state.error ? <FormError>{state.error}</FormError> : null}
      {state.success ? <p className="text-sm text-accent-success">Saved.</p> : null}
    </form>
  );
}
