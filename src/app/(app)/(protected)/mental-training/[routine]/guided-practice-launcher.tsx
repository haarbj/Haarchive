"use client";

import { useState } from "react";

import { GuidedPractice } from "./guided-practice";
import type { GuidedPracticeScript } from "@/lib/mental-training/routines";
import { Card } from "@/components/ui/card";

type SaveActionResult = { error?: string; practiceEventId?: string };

// The skill page's own "practice list" (one entry today -- the routine's
// primary practice; more than one becomes a real list later without
// changing this component's own shape). Choosing a practice opens the
// Guided Practice shell in place; nothing is written to the database
// just by opening it.
export function GuidedPracticeLauncher({
  routineKey,
  practiceName,
  script,
  initialSaveContent,
  initialContextLabel,
  saveAction,
}: {
  routineKey: string;
  practiceName: string;
  script: GuidedPracticeScript;
  initialSaveContent?: string;
  initialContextLabel?: string;
  saveAction?: (content: string, contextLabel: string | null) => Promise<SaveActionResult>;
}) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Card padding="md" className="cursor-pointer transition hover:border-black/20 dark:hover:border-white/20" onClick={() => setOpen(true)}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-zinc-900 dark:text-white">{practiceName}</p>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{script.estimatedMinutes}</p>
          </div>
          <span className="shrink-0 text-xs font-semibold text-zinc-600 dark:text-zinc-300">Choose a practice</span>
        </div>
      </Card>
    );
  }

  return (
    <GuidedPractice
      routineKey={routineKey}
      script={script}
      initialSaveContent={initialSaveContent}
      initialContextLabel={initialContextLabel}
      saveAction={saveAction}
      onExit={() => setOpen(false)}
    />
  );
}
