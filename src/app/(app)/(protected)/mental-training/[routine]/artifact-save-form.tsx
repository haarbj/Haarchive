"use client";

import { useState } from "react";

import { PracticeReflectionPrompt } from "./practice-reflection-prompt";
import { useViewAsReadOnly, VIEW_AS_COMPLETION_DISABLED_NOTE } from "../view-as-context";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { fieldClass, labelClass } from "@/lib/form-styles";

type SaveArtifactState = { error?: string; practiceEventId?: string };

// The trackable action itself: saving this field IS what records a
// practice for the routine it belongs to (auto-completion principle,
// taxonomy v0.2 section 10). No separate "Mark complete" button renders
// alongside this on a routine that has one of these -- see the detail
// page, which only ever renders one or the other, never both.
export function ArtifactSaveForm({
  label,
  placeholder,
  initialContent,
  hasContextLabel,
  contextLabelPrompt,
  initialContextLabel,
  action,
}: {
  label: string;
  placeholder: string;
  initialContent: string;
  hasContextLabel: boolean;
  contextLabelPrompt?: string;
  initialContextLabel: string;
  action: (content: string, contextLabel: string | null) => Promise<SaveArtifactState>;
}) {
  const viewAsReadOnly = useViewAsReadOnly();
  const [content, setContent] = useState(initialContent);
  const [contextLabel, setContextLabel] = useState(initialContextLabel);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [practiceEventId, setPracticeEventId] = useState<string | null>(null);

  async function handleSave() {
    setError(null);
    setIsPending(true);
    const result = await action(content, hasContextLabel ? contextLabel.trim() || null : null);
    setIsPending(false);
    if (result.error) return setError(result.error);
    setPracticeEventId(result.practiceEventId ?? null);
  }

  return (
    <div className="rounded-control border border-black/10 p-4 dark:border-white/10">
      <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Only you can see this</p>
      <label className="mt-2 block">
        <span className={labelClass}>{label}</span>
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} placeholder={placeholder} className={fieldClass} />
      </label>
      {hasContextLabel ? (
        <label className="mt-2 block">
          <span className={labelClass}>{contextLabelPrompt ?? "Which workout or race is this for? (optional)"}</span>
          <input value={contextLabel} onChange={(e) => setContextLabel(e.target.value)} className={fieldClass} />
        </label>
      ) : null}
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
