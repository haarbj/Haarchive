"use client";

import { useState } from "react";

import { savePurposeSitting } from "../actions";
import { ArtifactSaveForm } from "./artifact-save-form";
import type { GoalSettingSitting } from "@/lib/mental-training/goal-setting-sittings";
import type { MentalArtifact } from "@/lib/mental-training/status";
import { useViewAsReadOnly, VIEW_AS_COMPLETION_DISABLED_NOTE } from "../view-as-context";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { fieldClass } from "@/lib/form-styles";

type SaveArtifactResult = { error?: string; practiceEventId?: string };

// Priority 2: Goal Setting rebuilt as three independent, resumable
// sittings instead of one 15-to-45-minute page. Each sitting expands and
// saves on its own; nothing here requires finishing in order or in one
// sitting. Sittings 1 and 2 save as drafts (purpose_sitting); sitting 3
// saves directly to the SAME purpose_statement artifact every other
// surface already reads, via the existing ArtifactSaveForm, so skipping
// straight to it works exactly as before.
export function GoalSettingSittings({
  sittings,
  savedSittings,
  existingStatement,
  savePurposeStatementAction,
}: {
  sittings: GoalSettingSitting[];
  savedSittings: Record<"1" | "2" | "3", MentalArtifact | null>;
  existingStatement: MentalArtifact | null;
  savePurposeStatementAction: (content: string, contextLabel: string | null) => Promise<SaveArtifactResult>;
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        You can work through this over several sittings. There is no need to finish it today. Each sitting saves on
        its own, so you can stop, come back days later, or skip straight to the final statement.
      </p>
      {sittings.map((sitting) =>
        sitting.number === "3" ? (
          <SittingSection key={sitting.number} sitting={sitting} saved={savedSittings[sitting.number]}>
            <ArtifactSaveForm
              label="Your Statement of Purpose"
              placeholder="Write, without editing, about why it has to be you chasing this goal."
              initialContent={existingStatement?.content ?? ""}
              hasContextLabel
              contextLabelPrompt="Which training block or goal race is this for? (optional)"
              initialContextLabel={existingStatement?.contextLabel ?? ""}
              action={savePurposeStatementAction}
            />
          </SittingSection>
        ) : (
          <SittingSection key={sitting.number} sitting={sitting} saved={savedSittings[sitting.number]}>
            <SittingDraftForm sittingNumber={sitting.number} initialContent={savedSittings[sitting.number]?.content ?? ""} />
          </SittingSection>
        ),
      )}
    </div>
  );
}

function SittingSection({ sitting, saved, children }: { sitting: GoalSettingSitting; saved: MentalArtifact | null; children: React.ReactNode }) {
  const [open, setOpen] = useState(sitting.number === "1");
  return (
    <div className="rounded-control border border-black/10 dark:border-white/10">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-3 p-4 text-left">
        <div>
          <p className="font-semibold text-zinc-900 dark:text-white">
            Sitting {sitting.number}: {sitting.title}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{sitting.estimatedMinutes}</p>
        </div>
        <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">{saved ? "Saved" : "Not started"}</span>
      </button>
      {open ? (
        <div className="border-t border-black/10 p-4 dark:border-white/10">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">{sitting.intro}</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            {sitting.prompts.map((prompt) => (
              <li key={prompt} className="text-sm text-zinc-700 dark:text-zinc-300">
                {prompt}
              </li>
            ))}
          </ul>
          <div className="mt-4">{children}</div>
        </div>
      ) : null}
    </div>
  );
}

function SittingDraftForm({ sittingNumber, initialContent }: { sittingNumber: "1" | "2"; initialContent: string }) {
  const viewAsReadOnly = useViewAsReadOnly();
  const [content, setContent] = useState(initialContent);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setError(null);
    setIsPending(true);
    const result = await savePurposeSitting(sittingNumber, content);
    setIsPending(false);
    if (result.error) return setError(result.error);
    setSaved(true);
  }

  return (
    <div>
      <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Only you can see this</p>
      <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} className={`mt-2 ${fieldClass}`} />
      <div className="mt-2 flex items-center gap-3">
        <Button type="button" size="sm" disabled={isPending || viewAsReadOnly} onClick={handleSave}>
          {isPending ? "Saving…" : "Save"}
        </Button>
        {saved ? <span className="text-xs text-accent-success">Saved.</span> : null}
      </div>
      {viewAsReadOnly ? <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{VIEW_AS_COMPLETION_DISABLED_NOTE}</p> : null}
      {error ? (
        <div className="mt-2">
          <FormError>{error}</FormError>
        </div>
      ) : null}
    </div>
  );
}
