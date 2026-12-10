import type { Metadata } from "next";

import { getAppSession } from "@/lib/auth/session";
import { canonicalUrl } from "@/lib/canonical";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";

export const metadata: Metadata = {
  title: "Mental Training is live",
  description: "Nine mental skills, each with short guided practices you do alongside your training.",
  ...canonicalUrl("/updates/mental-training"),
};

const SKILLS = [
  "Goal Setting and Motivation",
  "Visualization and Imagery",
  "Self-Talk and Cue Development",
  "Thought Regulation and If-Then Planning",
  "Attentional Control",
  "Segment Strategy",
  "Race Preparation",
  "Responding to Adversity",
  "Consistency and Long-Term Development",
];

// This is a product/account surface, not an editorial content-library
// page (see CLAUDE.md's "editorial pages never sell; tools/account pages
// always offer a next step") -- it exists to announce a shipped feature
// and point at it, so a real CTA here is correct, not a violation of the
// content library's own no-selling rule. Hand-rolled JSX, same as
// /faq and /about, rather than routed through sections.ts/ContentBlocks:
// it isn't a member of the four-domain content taxonomy.
export default async function MentalTrainingUpdatePage() {
  const session = await getAppSession();
  const ctaHref = session ? "/mental-training" : "/signup";

  return (
    <Container variant="content">
      <div className="mx-auto max-w-narrow py-16">
        <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">What&apos;s new</p>
        <Heading className="mt-2">Mental Training is live</Heading>

        <p className="mt-6 text-lg text-zinc-700 dark:text-zinc-300">
          The Haarchive has always covered the psychology of running as reading. Mental Training turns it into
          practice: nine skills, each with short guided sessions you do alongside your training, the same way
          you&apos;d do strides or drills.
        </p>

        <h2 className="mt-10 text-sm font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">
          The nine skills
        </h2>
        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SKILLS.map((skill) => (
            <li key={skill} className="text-zinc-800 dark:text-zinc-200">
              {skill}
            </li>
          ))}
        </ul>

        <h2 className="mt-10 text-sm font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">
          How it works
        </h2>
        <p className="mt-3 text-zinc-700 dark:text-zinc-300">
          Pick a skill, choose a practice, and work through it one prompt at a time. Most practices take a few
          minutes. If you have a coach on the platform, they can assign routines to your week and see whether you
          practiced. Your reflections are yours: coaches see completion, never what you wrote.
        </p>

        <h2 className="mt-10 text-sm font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">
          Why
        </h2>
        <p className="mt-3 text-zinc-700 dark:text-zinc-300">
          Mental skills respond to training the same way physical ones do. Small, regular practice, applied in real
          sessions and races, beats reading about mindset the night before a marathon. This is an early version, and
          it will keep developing. If something feels off or missing, that feedback shapes what comes next.
        </p>

        <div className="mt-10">
          <Button href={ctaHref} size="md">
            Open Mental Training
          </Button>
        </div>
      </div>
    </Container>
  );
}
