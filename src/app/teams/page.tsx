import type { Metadata, Viewport } from "next";
import Link from "next/link";

import { canonicalUrl } from "@/lib/canonical";
import { PreviewBoard } from "@/app/teams/preview-board";
import {
  CtaSection,
  EducationSection,
  FaqSection,
  GroupsSection,
  HowItWorksSection,
  LogisticsSection,
  PilotSection,
  PrivacySection,
  ProblemSection,
  ViewsSection,
} from "@/app/teams/teams-sections";

const title = "Haarchive Teams: The team training board, without the spreadsheet";
const description =
  "Haarchive Teams turns the cross country training sheet into one board the whole team can read: Week and Today views under the season phases, on one unlisted link. Only coaches have accounts.";
const ogDescription =
  "Build the week once, publish one link, and every athlete and parent sees the right practice: time, place, workout, and why. Free pilot season for high school programs.";
const twitterDescription =
  "Week and Today views under the season phases, on one unlisted link. Only coaches have accounts.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: {
    type: "website",
    title,
    description: ogDescription,
  },
  twitter: {
    card: "summary",
    title,
    description: twitterDescription,
  },
  ...canonicalUrl("/teams"),
};

// This marketing microsite is deliberately light-only -- see teams.css's
// own header comment -- so it overrides just the one field the root
// layout's viewport doesn't already cover.
export const viewport: Viewport = {
  colorScheme: "light",
};

export default function TeamsLandingPage() {
  return (
    <>
      <div className="hero">
        <div className="wrap">
          <div className="hero-copy">
            <p className="kicker">For high school XC and track programs</p>
            <h1>
              The team training board, <span className="thin">without the spreadsheet.</span>
            </h1>
            <p className="lede">
              Build the week once, publish one link: time, place, workout, and why, for every athlete and parent.
            </p>
            <div className="hero-ctas">
              <Link className="btn" href="/contact">
                Request a pilot spot
              </Link>
              <a className="btn ghost" href="#board">
                See the views
              </a>
            </div>
            <p className="hero-note">
              <b>Free pilot season.</b> No accounts for athletes or parents.
            </p>
          </div>

          <PreviewBoard />
        </div>
      </div>

      <ProblemSection />
      <HowItWorksSection />
      <ViewsSection />
      <GroupsSection />
      <EducationSection />
      <LogisticsSection />
      <PrivacySection />
      <PilotSection />
      <FaqSection />
      <CtaSection />
    </>
  );
}
