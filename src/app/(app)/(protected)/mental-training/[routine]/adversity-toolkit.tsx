import { GuidedPracticeLauncher } from "./guided-practice-launcher";
import { ADVERSITY_CATEGORIES, ADVERSITY_DECISION_FRAMEWORK, ADVERSITY_SCENARIOS } from "@/lib/mental-training/adversity-toolkit";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

// Prompt 5 Section 2: Responding to Adversity is a reference-first
// toolkit. The primary job of this page is quick retrieval and
// interpretation of a difficult in-run situation, so the categories and
// the decision framework render immediately, not behind a disclosure --
// unlike the Guided-Practice routines, where background theory is what
// moves behind progressive disclosure. The scenario practices below are
// optional and clearly separate from the reference content: they're
// meant to be done before a run, never during one.
export function AdversityToolkit() {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">
          What kind of signal is this?
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ADVERSITY_CATEGORIES.map((category) =>
            category.isSafetyCritical ? (
              <Card key={category.key} padding="md" className="border-accent-error/30 bg-accent-error/5 sm:col-span-2">
                <Badge tone="error">{category.label}</Badge>
                <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{category.description}</p>
                <p className="mt-2 text-sm font-semibold text-zinc-900 dark:text-white">{category.whatToDo}</p>
              </Card>
            ) : (
              <Card key={category.key} padding="md">
                <p className="text-sm font-semibold text-zinc-900 dark:text-white">{category.label}</p>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{category.description}</p>
                <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{category.whatToDo}</p>
              </Card>
            ),
          )}
        </div>
      </div>

      <Card padding="md">
        <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">
          {ADVERSITY_DECISION_FRAMEWORK.title}
        </p>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5">
          {ADVERSITY_DECISION_FRAMEWORK.steps.map((step) => (
            <li key={step} className="text-sm text-zinc-700 dark:text-zinc-300">
              {step}
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-zinc-400 dark:text-zinc-500">{ADVERSITY_DECISION_FRAMEWORK.source}</p>
      </Card>

      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">
          Optional: practice a scenario before you need it
        </p>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Each one takes about 2 minutes, is independently accessible, and is meant to be done before a run, never
          during one.
        </p>
        <div className="mt-3 space-y-3">
          {ADVERSITY_SCENARIOS.map((scenario) => (
            <GuidedPracticeLauncher key={scenario.key} routineKey="responding-to-adversity" practiceName={scenario.title} script={scenario.script} />
          ))}
        </div>
      </div>
    </div>
  );
}
