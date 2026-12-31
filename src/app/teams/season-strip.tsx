import { SEASON_PHASES } from "@/app/teams/sample-data";

// Read-only in the preview, same as it will be at launch: authoring season
// phases is deferred until pilot coaches show how they actually plan a
// season (see the Views section copy). Compact on Today views (the meet
// line drops on narrow screens via CSS), full on Week views.
export function SeasonStrip({ compact = false }: { compact?: boolean }) {
  return (
    <ol className={`season-strip${compact ? " compact" : ""}`} aria-label="Season phases">
      {SEASON_PHASES.map((phase) => (
        <li key={phase.name} className={phase.current ? "current" : undefined}>
          <span className="ph">{phase.name}</span>
          <span className="ph-sub">{phase.sub}</span>
          {phase.meet && <span className="meet">{phase.meet}</span>}
        </li>
      ))}
    </ol>
  );
}
