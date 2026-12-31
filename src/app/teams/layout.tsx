import { Barlow, Barlow_Condensed, IBM_Plex_Mono } from "next/font/google";

import { TeamsFooter } from "@/app/teams/teams-footer";
import { TeamsHeader } from "@/app/teams/teams-header";

import "@/app/teams/teams.css";

// Self-hosted via next/font (no runtime Google Fonts request, no FOUT),
// scoped to this route's own CSS variables rather than the site's
// --font-newsreader -- /teams is a distinct brand microsite with its own
// type system, not a themed page of the main site.
const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--teams-font-barlow",
  display: "swap",
});
const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--teams-font-barlow-condensed",
  display: "swap",
});
const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--teams-font-mono",
  display: "swap",
});

// The running site's SiteHeader/SiteFooter (rendered by src/app/layout.tsx)
// hide themselves on /teams routes via a pathname guard, the same pattern
// /portfolio already uses -- this layout supplies the Teams marketing
// page's own header/footer in their place, inside a single light-only
// .teams-landing wrapper that the scoped stylesheet above targets.
export default function TeamsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div id="top" className={`teams-landing ${barlow.variable} ${barlowCondensed.variable} ${ibmPlexMono.variable}`}>
      <TeamsHeader />
      {children}
      <TeamsFooter />
    </div>
  );
}
