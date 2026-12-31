"use client";

import { useState } from "react";

import { GroupChip } from "@/app/teams/group-chip";
import { TODAY_ENTRIES, WHY_POPUP, type Group } from "@/app/teams/sample-data";
import type { PreviewRole } from "@/app/teams/shot-chrome";

// Today's board, three ways. Coach and public both carry the "Why this
// workout" explanation (education layer, off by default for anyone who
// wants it); the assistant's view scopes their own group first and
// doesn't repeat it. One why-panel open at a time, matching the approved
// interaction: opening a second one closes the first rather than
// stacking several open panels.
export function TodayList({ role }: { role: PreviewRole }) {
  const [openWhyKey, setOpenWhyKey] = useState<Group | null>(null);
  const ownGroup: Group | null = role === "assistant" ? "black" : null;
  const showWhy = role !== "assistant";

  const orderedEntries = ownGroup
    ? [...TODAY_ENTRIES].sort((a, b) => (a.group === ownGroup ? -1 : b.group === ownGroup ? 1 : 0))
    : TODAY_ENTRIES;

  return (
    <ul className="today-list">
      {orderedEntries.map((entry) => {
        const isOwn = ownGroup === entry.group;
        const isOpen = openWhyKey === entry.group;
        const why = entry.whyKey ? WHY_POPUP[entry.whyKey] : null;

        return (
          <li key={entry.group} className={isOwn ? "own" : undefined}>
            <span>
              <GroupChip group={entry.group} />
              {ownGroup && (
                <>
                  <br />
                  {isOwn ? (
                    <span className="own-tag">{"Your group · can edit"}</span>
                  ) : (
                    <span className="readonly-tag">Read-only</span>
                  )}
                </>
              )}
            </span>
            <span className="work">
              {entry.warm && <span className="w-warm">{entry.warm}</span>}
              {entry.main}
              <span className="cue">{entry.cue}</span>
            </span>
            <span className="meta">
              {entry.time}
              {entry.sub && <span className="sub">{entry.sub}</span>}
              {showWhy && why && (
                <button
                  type="button"
                  className="why-chip"
                  aria-expanded={isOpen}
                  onClick={() => setOpenWhyKey(isOpen ? null : entry.group)}
                >
                  Why this workout
                </button>
              )}
            </span>
            {isOpen && why && (
              <div className="why-panel" aria-live="polite">
                <b>{why.title}.</b> {why.body}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
