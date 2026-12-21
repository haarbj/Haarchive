import { rpeScaleLevel } from "@/lib/private-coaching/effort-levels";

// Inline short label plus an expandable full description for a prescribed
// RPE -- same native <details> pattern as PhaseExplainer (see that file's
// own comment): no JavaScript required, keyboard/screen-reader behavior
// come for free, and it reads fine on a phone (no hover-only explanation).
//
// min/max mirror scheduled_workouts.planned_rpe/planned_rpe_max exactly --
// a single value shows one description; a real range shows both
// endpoints' short labels inline and both full descriptions in the
// expanded panel, in order, so neither end of a prescribed range is left
// unexplained.
export function RpeExplainer({ min, max }: { min: number; max: number | null }) {
  const levels = max != null && max !== min ? [rpeScaleLevel(min), rpeScaleLevel(max)] : [rpeScaleLevel(min)];
  const known = levels.filter((l): l is NonNullable<typeof l> => l != null);
  if (known.length === 0) return null;

  const shortLabel = known.map((l) => l.shortLabel).join(" to ");

  return (
    <details className="group inline">
      <summary className="inline cursor-pointer list-none text-inherit underline decoration-black/20 underline-offset-2 hover:decoration-black [&::-webkit-details-marker]:hidden dark:decoration-white/20 dark:hover:decoration-white">
        {shortLabel}
      </summary>
      <div className="mt-2 max-w-md space-y-2 border-l border-black/10 pl-3 dark:border-white/10">
        {known.map((level) => (
          <p key={level.value} className="text-xs leading-6 text-zinc-500 dark:text-zinc-400">
            <span className="font-semibold text-zinc-600 dark:text-zinc-300">
              {level.value}/10 ({level.shortLabel}):
            </span>{" "}
            {level.description}
          </p>
        ))}
      </div>
    </details>
  );
}
