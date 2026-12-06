"use client";

import { useState } from "react";

import { completeMentalRoutine } from "../actions";
import { PracticeReflectionPrompt } from "./practice-reflection-prompt";
import { useViewAsReadOnly, VIEW_AS_COMPLETION_DISABLED_NOTE } from "../view-as-context";
import type { GuidedPracticeScript } from "@/lib/mental-training/routines";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { fieldClass, labelClass } from "@/lib/form-styles";

type SaveActionResult = { error?: string; practiceEventId?: string };

// Priority 1's one reusable Guided Practice shell: a small, self-contained
// experience with a beginning (intro), an activity (steps, one at a
// time), and an ending (finish, then an optional reflection) -- not a
// section of a long article. Opening this component does nothing to the
// database at all; the ONLY writes it ever makes are on Finish, either
// through saveAction (a real trackable artifact -- the save IS the
// completion) or completeAction (the manual fallback, for a routine with
// no trackable action). No score, no percentage, no countdown, no
// mandatory timer, and Exit/Back/Skip are always available and never
// write anything either.
export function GuidedPractice({
  routineKey,
  script,
  initialSaveContent = "",
  initialContextLabel = "",
  saveAction,
  onExit,
}: {
  routineKey: string;
  script: GuidedPracticeScript;
  initialSaveContent?: string;
  initialContextLabel?: string;
  /** Present only when this routine has a real trackable action (an artifact to save). Absent means Finish calls the plain mark-practiced fallback instead. */
  saveAction?: (content: string, contextLabel: string | null) => Promise<SaveActionResult>;
  onExit: () => void;
}) {
  const viewAsReadOnly = useViewAsReadOnly();
  const [mode, setMode] = useState<"intro" | "steps" | "full-text">("intro");
  const [stepIndex, setStepIndex] = useState(0);
  const [stepInputs, setStepInputs] = useState<Record<number, string>>(() => {
    const initial: Record<number, string> = {};
    if (script.saveStep) initial[script.saveStep.stepIndex] = initialSaveContent;
    return initial;
  });
  const [contextLabel, setContextLabel] = useState(initialContextLabel);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [practiceEventId, setPracticeEventId] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const step = script.steps[stepIndex];
  const isLastStep = stepIndex === script.steps.length - 1;
  const isSaveStep = script.saveStep?.stepIndex === stepIndex;

  function updateStepInput(value: string) {
    setStepInputs((prev) => ({ ...prev, [stepIndex]: value }));
  }

  async function handleFinish() {
    setError(null);
    setIsPending(true);
    if (script.saveStep && saveAction) {
      const content = stepInputs[script.saveStep.stepIndex] ?? "";
      const result = await saveAction(content, script.saveStep.hasContextLabel ? contextLabel.trim() || null : null);
      setIsPending(false);
      if (result.error) return setError(result.error);
      setPracticeEventId(result.practiceEventId ?? null);
      setDone(true);
    } else {
      const result = await completeMentalRoutine(routineKey);
      setIsPending(false);
      if (result.error) return setError(result.error);
      setPracticeEventId(result.practiceEventId ?? null);
      setDone(true);
    }
  }

  if (done) {
    return (
      <div className="rounded-control border border-black/10 p-4 dark:border-white/10">
        <p className="text-sm font-semibold text-accent-success">Practiced.</p>
        {practiceEventId ? <PracticeReflectionPrompt practiceEventId={practiceEventId} /> : null}
        <div className="mt-3">
          <Button type="button" variant="outline" size="sm" onClick={onExit}>
            Back to overview
          </Button>
        </div>
      </div>
    );
  }

  if (mode === "intro") {
    return (
      <div className="rounded-control border border-black/10 p-4 dark:border-white/10">
        <p className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">{script.estimatedMinutes}</p>
        <p className="mt-1 text-zinc-700 dark:text-zinc-300">{script.intro}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="button" size="sm" onClick={() => setMode("steps")}>
            Begin
          </Button>
          <button
            type="button"
            onClick={() => setMode("full-text")}
            className="text-xs font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white"
          >
            Read the complete instructions
          </button>
        </div>
      </div>
    );
  }

  if (mode === "full-text") {
    return (
      <div className="rounded-control border border-black/10 p-4 dark:border-white/10">
        <div className="space-y-3">
          {script.steps.map((s) => (
            <div key={s.title}>
              <h3 className="font-semibold text-zinc-900 dark:text-white">{s.title}</h3>
              <p className="mt-1 text-zinc-700 dark:text-zinc-300">{s.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-3">
          <Button type="button" size="sm" onClick={() => setMode("steps")}>
            Begin
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onExit}>
            Exit
          </Button>
        </div>
      </div>
    );
  }

  // mode === "steps"
  return (
    <div className="rounded-control border border-black/10 p-4 dark:border-white/10">
      <p className="text-xs font-semibold text-zinc-400 dark:text-zinc-500">
        Step {stepIndex + 1} of {script.steps.length}
      </p>
      <h3 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-white">{step.title}</h3>
      <p className="mt-2 text-zinc-700 dark:text-zinc-300">{step.body}</p>

      {step.inputKind === "text" ? (
        <label className="mt-3 block">
          {step.inputLabel ? <span className={labelClass}>{step.inputLabel}</span> : null}
          <textarea
            value={stepInputs[stepIndex] ?? ""}
            onChange={(e) => updateStepInput(e.target.value)}
            rows={3}
            placeholder={step.inputPlaceholder}
            className={fieldClass}
          />
        </label>
      ) : null}

      {isSaveStep && script.saveStep?.hasContextLabel ? (
        <label className="mt-2 block">
          <span className={labelClass}>{script.saveStep.contextLabelPrompt ?? "Optional context"}</span>
          <input value={contextLabel} onChange={(e) => setContextLabel(e.target.value)} className={fieldClass} />
        </label>
      ) : null}

      {error ? (
        <div className="mt-2">
          <FormError>{error}</FormError>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {stepIndex > 0 ? (
          <Button type="button" variant="outline" size="sm" onClick={() => setStepIndex((i) => i - 1)}>
            Back
          </Button>
        ) : null}
        {!isLastStep ? (
          <>
            <Button type="button" size="sm" onClick={() => setStepIndex((i) => i + 1)}>
              Next
            </Button>
            <button
              type="button"
              onClick={() => setStepIndex((i) => i + 1)}
              className="text-xs font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white"
            >
              Skip
            </button>
          </>
        ) : (
          <div>
            <Button type="button" size="sm" disabled={isPending || viewAsReadOnly} onClick={handleFinish}>
              {isPending ? "Saving…" : isSaveStep ? "Save" : "Finish"}
            </Button>
            {viewAsReadOnly ? <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{VIEW_AS_COMPLETION_DISABLED_NOTE}</p> : null}
          </div>
        )}
        <button
          type="button"
          onClick={onExit}
          className="ml-auto text-xs font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white"
        >
          Exit
        </button>
      </div>
    </div>
  );
}
