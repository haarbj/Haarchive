"use client";

import { useState } from "react";

import { CHANGE_BANNER, CHANGE_BANNER_STAMP, WEEK_SUBTITLE } from "@/app/teams/sample-data";
import { ShotChrome, type PreviewRole } from "@/app/teams/shot-chrome";
import { SeasonStrip } from "@/app/teams/season-strip";
import { WeekTable } from "@/app/teams/week-table";
import { TodayList } from "@/app/teams/today-list";

type PreviewView = "week" | "today";

const ROLES: { role: PreviewRole; label: string }[] = [
  { role: "coach", label: "Coach" },
  { role: "public", label: "Public board" },
  { role: "assistant", label: "Assistant" },
];

const VIEWS: { view: PreviewView; label: string }[] = [
  { view: "week", label: "Week" },
  { view: "today", label: "Today" },
];

const MOBILE_QUERY = "(max-width: 700px)";

const ARIA_LABELS: Record<PreviewRole, Record<PreviewView, string>> = {
  coach: {
    week: "Preview of the head coach Week view, Monday September 9 to Sunday September 15, Competition Phase Week 3",
    today: "Preview of the head coach Today view, Thursday September 12",
  },
  public: {
    week: "Preview of the public board Week view, Monday September 9 to Sunday September 15",
    today: "Preview of the public board Today view, Thursday September 12",
  },
  assistant: {
    week: "Preview of the assistant coach Week view, scoped to Black",
    today: "Preview of the assistant coach Today view, scoped to Black",
  },
};

// Sample week Sep 9-15 from a real team progression sheet (Competition
// Phase Week 3), meeting points generalized -- a preview of the board,
// not the live product. Every Who x View pairing is a real, independently
// renderable panel (not a DOM clone trick), kept mounted and only
// hidden/shown, so a week table's collapse state or an open "why" panel
// survives switching Who/View and back.
export function PreviewBoard() {
  // Phones open the board on Today, like the real board would; wider
  // screens open on Week. typeof window check keeps the server-rendered
  // default (desktop/week) stable, then the lazy initializer picks up the
  // real viewport on the client's very first render.
  const [role, setRole] = useState<PreviewRole>(() =>
    typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches ? "public" : "coach",
  );
  const [view, setView] = useState<PreviewView>(() =>
    typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches ? "today" : "week",
  );
  const [collapsedByRole, setCollapsedByRole] = useState<Record<PreviewRole, boolean>>(() => {
    const startCollapsed = typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches;
    return { coach: startCollapsed, public: startCollapsed, assistant: startCollapsed };
  });

  return (
    <div className="preview-stage" id="board">
      <div className="preview-head">
        <span className="sample-chip">{"Preview · sample week Sep 9–15"}</span>
      </div>
      <div className="preview-controls">
        <div className="toggle-group">
          <span className="toggle-label" id="who-label">
            Who
          </span>
          <div className="segmented" role="group" aria-labelledby="who-label">
            {ROLES.map((r) => (
              <button key={r.role} type="button" aria-pressed={role === r.role} onClick={() => setRole(r.role)}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <div className="toggle-group view">
          <span className="toggle-label" id="view-label">
            View
          </span>
          <div className="segmented" role="group" aria-labelledby="view-label">
            {VIEWS.map((v) => (
              <button key={v.view} type="button" aria-pressed={view === v.view} onClick={() => setView(v.view)}>
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {ROLES.map(({ role: r }) =>
        VIEWS.map(({ view: v }) => {
          const isActive = role === r && view === v;
          return (
            <div className="preview-panel" id={`panel-${r}-${v}`} hidden={!isActive} key={`${r}-${v}`}>
              <figure className="shot" aria-label={ARIA_LABELS[r][v]}>
                <ShotChrome role={r} />
                <div className="shot-title">
                  <span className="t">{v === "week" ? "This week" : "Today, Thu Sep 12"}</span>
                  <span className="sub">{WEEK_SUBTITLE}</span>
                </div>
                <SeasonStrip compact={v === "today"} />
                {r === "public" && (
                  <p className="change-banner">
                    <b>{CHANGE_BANNER_STAMP}</b> {CHANGE_BANNER}
                  </p>
                )}
                {v === "week" ? (
                  <WeekTable
                    role={r}
                    collapsed={collapsedByRole[r]}
                    onToggleCollapsed={() => setCollapsedByRole((prev) => ({ ...prev, [r]: !prev[r] }))}
                  />
                ) : (
                  <TodayList role={r} />
                )}
              </figure>
            </div>
          );
        }),
      )}
    </div>
  );
}
