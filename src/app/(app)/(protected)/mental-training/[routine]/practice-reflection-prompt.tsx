"use client";

import { useState } from "react";

import { saveMentalPracticeReflection } from "../actions";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/lib/form-styles";

// The minimal optional reflection (taxonomy v0.2 section 10): one
// optional yes/no, plus optional free text, offered once after ANY
// practice (button click or trackable action alike -- both land here via
// the practiceEventId each caller gets back). Private by default: this
// prompt itself says so, and nothing in the Server Action layer gives a
// coach a read path for reflection_text. Skippable with no penalty --
// skipping just leaves the practice recorded with no reflection, never
// blocks anything.
export function PracticeReflectionPrompt({ practiceEventId }: { practiceEventId: string }) {
  const [dismissed, setDismissed] = useState(false);
  const [usedInRun, setUsedInRun] = useState<boolean | null>(null);
  const [reflectionText, setReflectionText] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [saved, setSaved] = useState(false);

  if (dismissed || saved) {
    return saved ? <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">Reflection saved. Only you can see it.</p> : null;
  }

  async function handleSave() {
    setIsPending(true);
    await saveMentalPracticeReflection(practiceEventId, { usedInRun, reflectionText: reflectionText.trim() || null });
    setIsPending(false);
    setSaved(true);
  }

  return (
    <div className="mt-3 rounded-control border border-black/10 p-3 dark:border-white/10">
      <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Optional, only you can see this</p>
      <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">Did you use this during your run?</p>
      <div className="mt-1.5 flex gap-2">
        <Button type="button" size="sm" variant={usedInRun === true ? "solid" : "outline"} onClick={() => setUsedInRun(true)}>
          Yes
        </Button>
        <Button type="button" size="sm" variant={usedInRun === false ? "solid" : "outline"} onClick={() => setUsedInRun(false)}>
          Not yet
        </Button>
      </div>
      <textarea
        value={reflectionText}
        onChange={(e) => setReflectionText(e.target.value)}
        rows={2}
        placeholder="Anything you noticed (optional)"
        className={`mt-2 ${fieldClass}`}
      />
      <div className="mt-2 flex items-center gap-3">
        <Button type="button" size="sm" disabled={isPending} onClick={handleSave}>
          {isPending ? "Saving…" : "Save reflection"}
        </Button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-xs font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
