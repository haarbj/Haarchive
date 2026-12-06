"use client";

import { createContext, useContext, type ReactNode } from "react";

// Prompt 6 (S-V01a): every Mental Training completion control (Guided
// Practice's Finish, Mark Complete, every artifact Save) needs to know
// whether the current page is a coach's View-as preview, but most of
// them sit several components deep under page.tsx (page ->
// RacePreparationWorkspace -> GuidedPracticeLauncher -> GuidedPractice,
// for one). A context avoids threading a boolean prop through every one
// of those intermediate composers, none of which otherwise has any
// reason to know view-as exists. The two MT pages (the hub and the
// skill detail page) are the only two places that provide this; every
// leaf with a completion action reads it directly.
const ViewAsReadOnlyContext = createContext(false);

export function ViewAsReadOnlyProvider({ active, children }: { active: boolean; children: ReactNode }) {
  return <ViewAsReadOnlyContext.Provider value={active}>{children}</ViewAsReadOnlyContext.Provider>;
}

export function useViewAsReadOnly(): boolean {
  return useContext(ViewAsReadOnlyContext);
}

// The one copy of this explanatory note, so every disabled completion
// control says exactly the same thing rather than each writing its own
// slightly different wording.
export const VIEW_AS_COMPLETION_DISABLED_NOTE = "Completion is disabled here. This is a preview of the athlete's view.";
