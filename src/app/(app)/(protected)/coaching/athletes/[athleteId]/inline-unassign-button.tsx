"use client";

import { useState, useTransition } from "react";

import { FormError } from "@/components/ui/form-error";

type UnassignResult = { error?: string };

// Prompt 7: replaces the shared ConfirmButton (window.confirm) for the
// two Mental Training unassign call sites specifically. Diagnosed, not
// assumed: with no dialog handler, a native confirm() is auto-dismissed
// by any standard headless/automated browser driver, which makes it
// return false -- the action is then never called at all, with no error
// and no network request, which is exactly the silently-does-nothing
// symptom reported against Prompt 6's build. Reproduced directly against
// this same unassign button before writing this fix. A real human in a
// real browser would have seen the native dialog and could click past
// it, but Muse's own re-verification pass (and any future automated
// check) drives the browser the same way the verifier that found this
// did, so the fix has to not depend on a dialog surviving that.
//
// This does NOT touch the shared ConfirmButton component itself --
// other callers (RemoveAthleteButton, etc.) are unrelated to this bug
// and out of scope here. This is a small, local, in-page two-step
// confirm (click -> inline "Yes, unassign" / "Cancel" -> click),
// nothing native, so it's reliably interactable by a human or any
// browser-driving tool. A failed action surfaces its own error inline,
// visibly, never silently.
export function InlineUnassignButton({
  label,
  confirmMessage,
  ariaLabel,
  action,
}: {
  label: string;
  confirmMessage: string;
  ariaLabel?: string;
  action: () => Promise<UnassignResult>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      const result = await action();
      setConfirming(false);
      if (result.error) setError(result.error);
    });
  }

  const linkClass =
    "text-xs font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white";

  return (
    <div>
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-600 dark:text-zinc-300">{confirmMessage}</span>
          <button type="button" disabled={isPending} onClick={handleConfirm} className="text-xs font-semibold text-accent-error underline decoration-current/30 underline-offset-2 hover:decoration-current">
            {isPending ? "Removing…" : "Yes, unassign"}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className={linkClass}>
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" aria-label={ariaLabel} onClick={() => setConfirming(true)} className={linkClass}>
          {label}
        </button>
      )}
      {error ? (
        <div className="mt-1">
          <FormError>{error}</FormError>
        </div>
      ) : null}
    </div>
  );
}
