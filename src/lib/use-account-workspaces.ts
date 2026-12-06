"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { fetchAccountWorkspaces } from "@/app/(app)/account-actions";
import type { Workspace } from "@/lib/auth/workspaces";

// Replaces the old single-role useSessionRole hook: a user's account menu
// now lists every workspace they have access to (Dashboard, Coach
// Dashboard, Contributor Workspace, Admin), not just one. Only meant to be
// called from components that already know the caller is authenticated
// (e.g. AccountMenu, rendered inside AuthStatus's "authenticated" branch).
//
// Prompt 7: re-fetches on every route change (pathname as an effect
// dependency), not just once per mount. AuthStatus lives in the
// persistent site header, which stays mounted across ordinary
// client-side navigation -- entering or exiting View-as redirects to a
// different route without remounting it, so a mount-once effect just
// keeps showing whatever was fetched before View-as was ever entered
// (the coach's own real menu), identically for every account regardless
// of its other capabilities (isAdmin, contributor permissions), since
// the server action is never even called again to notice the change.
export function useAccountWorkspaces(): Workspace[] {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    fetchAccountWorkspaces().then((result) => {
      if (!cancelled) setWorkspaces(result);
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return workspaces;
}
