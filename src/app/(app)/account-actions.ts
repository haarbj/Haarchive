"use server";

import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/db/server";
import { resolveViewAsState } from "@/lib/private-coaching/view-as";
import { buildAccountWorkspaces, type Workspace } from "@/lib/auth/workspaces";

// isAdmin can only ever be computed server-side (ADMIN_EMAILS is a
// server-only env var, never shipped to the browser), so the account menu
// -- a client component -- fetches its workspace list through this action
// rather than querying Supabase directly the way the old role-only hook
// did. Called once per mount, same as the hook it replaces: a user's
// capabilities essentially never change mid-session.
//
// Prompt 6 (S-V01 scoping): while a coach has an active View-as session,
// this returns the plain athlete-shaped menu (Dashboard, Mental Training,
// My Coaching) instead of the coach's own real workspace list, for the
// duration of that session -- before this, the menu always showed the
// coach's own capabilities underneath a page that was otherwise a
// read-only preview of the athlete's view, and briefly showed something
// else first (this function's un-substituted call before useEffect's
// fetch resolves), which read as the menu flipping mid-interaction.
export async function fetchAccountWorkspaces(): Promise<Workspace[]> {
  const session = await getAppSession();
  if (!session) return [];

  if (session.isPrivateCoach) {
    const supabase = await createClient();
    const viewAs = await resolveViewAsState(supabase, session.userId);
    if (viewAs) {
      return [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Mental Training", href: "/mental-training" },
        { label: "My Coaching", href: "/coaching" },
      ];
    }
  }

  return buildAccountWorkspaces(session);
}
