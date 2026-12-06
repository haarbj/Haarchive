"use client";

import { useState } from "react";

import { saveSegmentStrategy } from "../actions";
import { PracticeReflectionPrompt } from "./practice-reflection-prompt";
import { useViewAsReadOnly, VIEW_AS_COMPLETION_DISABLED_NOTE } from "../view-as-context";
import type { SegmentScaffold } from "@/lib/mental-training/routines";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { fieldClass, labelClass } from "@/lib/form-styles";

// Priority 3's Segment Strategy scaffold: a three-part workout/race
// timeline, replacing the text-only explanation of segmenting as this
// skill's primary experience. The athlete picks a focus (already fixed
// per segment -- patience/awareness/commitment) and writes a cue for
// each; the three combine into one saved segment_strategy artifact, the
// same one Race Preparation already reads.
export function SegmentScaffoldForm({
  scaffold,
  initialContent,
  initialContextLabel,
}: {
  scaffold: SegmentScaffold;
  initialContent: string;
  initialContextLabel: string;
}) {
  const viewAsReadOnly = useViewAsReadOnly();
  const [cues, setCues] = useState<Record<string, string>>(() => parseExistingCues(initialContent, scaffold));
  const [contextLabel, setContextLabel] = useState(initialContextLabel);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [practiceEventId, setPracticeEventId] = useState<string | null>(null);

  async function handleSave() {
    setError(null);
    const content = scaffold.parts
      .map((part) => `${part.label} (${part.focus}): ${cues[part.key]?.trim() || "(no cue written)"}`)
      .join("\n");
    setIsPending(true);
    const result = await saveSegmentStrategy(content, contextLabel.trim() || null);
    setIsPending(false);
    if (result.error) return setError(result.error);
    setPracticeEventId(result.practiceEventId ?? null);
  }

  return (
    <div className="rounded-control border border-black/10 p-4 dark:border-white/10">
      <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Only you can see this</p>
      <label className="mt-2 block">
        <span className={labelClass}>Which workout or race is this for? (optional)</span>
        <input value={contextLabel} onChange={(e) => setContextLabel(e.target.value)} className={fieldClass} />
      </label>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {scaffold.parts.map((part, index) => (
          <div key={part.key} className="rounded-control border border-black/10 p-3 dark:border-white/10">
            <p className="text-xs font-semibold text-zinc-400 dark:text-zinc-500">
              {index + 1}. {part.label}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-white">{part.focus}</p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">{part.prompt}</p>
            <textarea
              value={cues[part.key] ?? ""}
              onChange={(e) => setCues((prev) => ({ ...prev, [part.key]: e.target.value }))}
              rows={3}
              placeholder="Your cue for this segment"
              className={`mt-2 ${fieldClass}`}
            />
          </div>
        ))}
      </div>

      <div className="mt-3">
        <Button type="button" size="sm" disabled={isPending || viewAsReadOnly} onClick={handleSave}>
          {isPending ? "Saving…" : "Save"}
        </Button>
        {viewAsReadOnly ? <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{VIEW_AS_COMPLETION_DISABLED_NOTE}</p> : null}
      </div>
      {error ? (
        <div className="mt-2">
          <FormError>{error}</FormError>
        </div>
      ) : null}
      {practiceEventId ? <PracticeReflectionPrompt practiceEventId={practiceEventId} /> : null}
    </div>
  );
}

// Best-effort round-trip of the saved plain-text content back into the
// three fields, so reopening this page after a save shows the same cues
// rather than one blank form -- the saved artifact itself stays a plain
// string (segment_strategy's existing shape, read by Race Preparation),
// this is just this form's own display convenience.
function parseExistingCues(content: string, scaffold: SegmentScaffold): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of scaffold.parts) {
    const prefix = `${part.label} (${part.focus}): `;
    const line = content.split("\n").find((l) => l.startsWith(prefix));
    if (line) {
      const value = line.slice(prefix.length);
      result[part.key] = value === "(no cue written)" ? "" : value;
    }
  }
  return result;
}
