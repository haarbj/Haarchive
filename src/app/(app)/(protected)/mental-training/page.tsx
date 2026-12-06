import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/db/server";
import { resolveViewAsState } from "@/lib/private-coaching/view-as";
import { ViewAsBanner } from "@/components/private-coaching/view-as-banner";
import { MENTAL_SKILLS, WORK_ON_OPTIONS, getMentalSkill } from "@/lib/mental-training/skills";
import { depthLabel, getMentalRoutine } from "@/lib/mental-training/routines";
import { MENTAL_SKILL_VISUALS } from "@/lib/mental-training/skill-visuals";
import { GOAL_SETTING_SITTINGS } from "@/lib/mental-training/goal-setting-sittings";
import { loadMentalRoutineStatuses } from "./actions";
import { ViewAsReadOnlyProvider } from "./view-as-context";
import type { MentalRoutineStatus } from "@/lib/mental-training/status";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateSafe } from "@/lib/format";

// Priority 3: the starting practice a skill's card names, and that
// practice's own real duration -- never the whole skill's own
// estimatedMinutes, since duration belongs to the practice, not the
// skill. Goal Setting's first sitting and Segment Strategy's scaffold
// aren't GuidedPracticeScripts, so they're named here rather than read
// off routine.guidedPractice.
function startingPractice(routine: ReturnType<typeof getMentalRoutine>): { name: string; minutes: string } | null {
  if (!routine) return null;
  if (routine.key === "goal-purpose-setting") {
    const firstSitting = GOAL_SETTING_SITTINGS[0];
    return { name: `Sitting 1: ${firstSitting.title}`, minutes: firstSitting.estimatedMinutes };
  }
  if (routine.guidedPractice) return { name: routine.name, minutes: routine.guidedPractice.estimatedMinutes };
  if (routine.segmentScaffold) return { name: routine.name, minutes: routine.estimatedMinutes };
  return { name: routine.name, minutes: routine.estimatedMinutes };
}

export const metadata: Metadata = {
  title: "Mental Training",
  robots: { index: false, follow: false },
};

// Open to any signed-in account -- (protected)/layout.tsx already gates
// this route on "someone is signed in," the same free check every other
// route under (protected) gets; no coach/athlete relationship is required
// to open it. A sibling to the coaching tab, not nested under it, since
// nesting it under coaching/ would wrongly imply a coaching relationship
// is a prerequisite.
export default async function MentalTrainingPage() {
  const session = await getAppSession();
  if (!session) redirect("/login");

  // Prompt 6 (S-V01a): the "Viewing as" indicator must show on every MT
  // page, not just the ones with a completion action -- a coach who
  // lands on the hub first should already see it before going any
  // further in. loadMentalRoutineStatuses already resolves the same
  // View-as state internally to decide WHOSE statuses to load; this is
  // a second, cheap resolution purely for the banner/name, matching the
  // same pattern coaching/your-plan/page.tsx already uses.
  const supabase = await createClient();
  const viewAs = session.isPrivateCoach ? await resolveViewAsState(supabase, session.userId) : null;
  const viewAsAthleteName = viewAs
    ? ((await supabase.from("profiles").select("display_name").eq("id", viewAs.athleteId).maybeSingle<{ display_name: string }>()).data
        ?.display_name ?? "this athlete")
    : null;

  const statuses = await loadMentalRoutineStatuses();
  const statusByKey = new Map(statuses.map((s) => [s.routineKey, s]));

  // Taxonomy v0.2 section 8: the beginner introduction shows for a user
  // with no assignments and no practice history at all -- the empty
  // state is never "No routines assigned" (needs map PP3/empty-state
  // rule). True for a genuinely new user; reachable anytime afterward
  // via the "What is Mental Training?" link regardless.
  const hasAnyActivity = statuses.some((s) => s.lastCompletedAt != null || s.assignedByCoachName != null);
  const assignedStatuses = statuses.filter((s) => s.assignedByCoachName != null);

  return (
    <ViewAsReadOnlyProvider active={viewAs != null}>
      <Container variant="dashboard">
      <div className="py-10">
        {viewAsAthleteName ? <ViewAsBanner athleteName={viewAsAthleteName} /> : null}
        <Heading variant="compact">Mental Training</Heading>
        <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
          Develop the psychological skills that help you train, compete, and enjoy running.
        </p>

        {/* Deliberately not a checklist: routines are guides to open and
            work through, not boxes to check. Completion comes from a
            routine's own trackable action wherever it has one (saving a
            purpose statement, cue words, a segment strategy); the manual
            button is only the fallback for a routine with none. No
            compliance framing anywhere below: no streaks, no red overdue
            indicators, no percentage scores. */}

        <AssignedRoutinesSection assignedStatuses={assignedStatuses} />

        {!hasAnyActivity ? <BeginnerIntroduction /> : null}

        <details className={hasAnyActivity ? "mt-8" : "mt-6"}>
          <summary className="cursor-pointer text-sm font-semibold text-zinc-600 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-300 dark:decoration-white/20 dark:hover:decoration-white">
            What is Mental Training?
          </summary>
          <div className="mt-3 space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
            <p>
              Each skill below is one routine, built the same way: Learn it (the idea, in plain language), Rehearse it
              (a specific practice), Use it (a named moment in an upcoming run to try it), and Reflect (one question to
              revisit afterward). Where a routine has something to save, saving it is what records that you practiced,
              not a separate button.
            </p>
            <p>
              Anything you write is private by default. Your coach, if you have one, can see which routines are
              assigned and when you practiced, never the content you wrote.
            </p>
          </div>
        </details>

        <section className="mt-8">
          <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">What would you like to work on?</p>
          {/* Every skill an option maps to gets its own link, not just the
              first -- a choice that genuinely points at more than one
              skill (e.g. "Handling difficult workouts") actually offers
              all of them, so a skill listed second or third in the data
              is still reachable, not just present for show. Real
              Next.js Links throughout, including the hash targets, so
              this page's own client router handles every internal
              navigation consistently (see the back-navigation fix). */}
          <div className="mt-3 space-y-2">
            {WORK_ON_OPTIONS.map((option) => (
              <div key={option.label} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-sm text-zinc-500 dark:text-zinc-400">{option.label}:</span>
                {option.skillKeys.map((skillKey) => {
                  const optionSkill = getMentalSkill(skillKey);
                  if (!optionSkill) return null;
                  return (
                    <Link
                      key={skillKey}
                      href={`/mental-training#${skillKey}`}
                      className="rounded-pill border border-black/10 px-3 py-1 text-sm text-zinc-700 transition hover:border-black/20 dark:border-white/10 dark:text-zinc-200 dark:hover:border-white/20"
                    >
                      {optionSkill.name}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        <div className="mt-10 space-y-6">
          {MENTAL_SKILLS.map((skill) => {
            const routine = getMentalRoutine(skill.routineKey);
            if (!routine) return null;
            const status = statusByKey.get(routine.key);
            const lastPracticedLabel = formatDateSafe(status?.lastCompletedAt ?? null);
            const visual = MENTAL_SKILL_VISUALS[skill.key];
            const practice = startingPractice(routine);
            // Coach-assigned wins the label when both are somehow true;
            // self-selected only ever means "practiced with no coach
            // assignment behind it" (fix 8) -- a never-yet-practiced
            // routine gets neither badge, since nothing has actually been
            // selected yet (and no "Not yet explored" status text either
            // -- this card is a way in, not a tracker).
            const selectionBadge = status?.assignedByCoachName ? (
              <Badge tone="tip">Assigned by {status.assignedByCoachName}</Badge>
            ) : status?.lastCompletedAt ? (
              <Badge tone="neutral">Self-selected</Badge>
            ) : null;
            return (
              <section key={skill.key} id={skill.key} className="scroll-mt-20">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundImage: `linear-gradient(135deg, ${visual.accentFrom}26, ${visual.accentTo}40)` }}
                  >
                    <visual.icon aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" style={{ color: visual.accentFrom }} />
                  </span>
                  <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">{skill.name}</h2>
                  {selectionBadge}
                </div>
                <p className="mt-1 ml-11 text-sm text-zinc-600 dark:text-zinc-300">{routine.situation}</p>
                <details className="mt-1.5 ml-11">
                  <summary className="cursor-pointer text-xs font-semibold text-zinc-500 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-zinc-400 dark:decoration-white/20 dark:hover:decoration-white">
                    Introduction
                  </summary>
                  <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">{skill.introduction}</p>
                </details>

                <Link href={`/mental-training/${routine.key}`} className="mt-3 ml-11 block">
                  <Card padding="md" className="transition hover:border-black/20 dark:hover:border-white/20">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        {practice ? (
                          <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                            {practice.name}
                            <span className="ml-2 text-xs font-normal text-zinc-500 dark:text-zinc-400">{practice.minutes}</span>
                          </p>
                        ) : null}
                        <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{depthLabel(routine)}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">Choose a practice</span>
                        {lastPracticedLabel ? (
                          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Last practiced {lastPracticedLabel}</p>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                </Link>
              </section>
            );
          })}
        </div>
      </div>
      </Container>
    </ViewAsReadOnlyProvider>
  );
}

// Addendum: always renders, scoped to coach-assigned routines only (a
// self-selected routine stays on its own skill card below, not here --
// this section is orientation, never a compliance list). Deliberately no
// "overdue"/"behind" framing: cadence and last-practiced are stated
// plainly, with no color coding for missed vs. met.
function AssignedRoutinesSection({ assignedStatuses }: { assignedStatuses: MentalRoutineStatus[] }) {
  return (
    <Card padding="md" className="mt-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">Your assigned routines</p>
      {assignedStatuses.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          No routines assigned yet. Explore what&rsquo;s here on your own, or ask your coach for a recommendation.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-black/10 dark:divide-white/10">
          {assignedStatuses.map((status) => {
            const routine = getMentalRoutine(status.routineKey);
            if (!routine) return null;
            const lastPracticedLabel = formatDateSafe(status.lastCompletedAt);
            return (
              <li key={status.routineKey} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/mental-training/${routine.key}`} className="text-sm font-semibold text-zinc-900 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-white dark:decoration-white/30 dark:hover:decoration-white">
                  {routine.name}
                </Link>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {status.cadencePerWeek ? `${status.cadencePerWeek}x a week` : "No set cadence"}
                  {" · "}
                  {lastPracticedLabel ? `Last practiced ${lastPracticedLabel}` : "Not started yet"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function BeginnerIntroduction() {
  const consistencySkill = getMentalSkill("consistency-long-term-development");
  return (
    <Card padding="lg" className="mt-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase dark:text-zinc-400">New here?</p>
      <div className="mt-2 space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
        <p>
          Mental training is the practice side of the Psychology library: short, specific exercises for situations
          every runner recognizes, whether or not racing or a coach is involved. Struggling to get out the door.
          Worrying about tomorrow&rsquo;s workout. Comparing your pace to someone else&rsquo;s. Legs feeling heavy and
          assuming it&rsquo;s going to be a bad run. A disappointing workout that makes you question your fitness.
        </p>
        <p>
          You don&rsquo;t need a race, a coach, or a training plan to use any of it. Each skill below names the
          situation it addresses, what it&rsquo;s meant to help you do, and how long it takes.
        </p>
      </div>
      <p className="mt-4 text-sm text-zinc-700 dark:text-zinc-300">
        A good place to start, whether or not you have a coach or a race on the calendar, is{" "}
        <span className="font-semibold">{consistencySkill?.name}</span>: a 3-minute reflection on what interrupted your
        routine, what is actually within your control, and one realistic next step.
      </p>
      <Link
        href={`/mental-training/${consistencySkill?.routineKey}`}
        className="mt-3 inline-block text-sm font-semibold text-zinc-900 underline decoration-black/20 underline-offset-2 hover:decoration-black dark:text-white dark:decoration-white/30 dark:hover:decoration-white"
      >
        Start with Consistency & Long-Term Development
      </Link>
    </Card>
  );
}
