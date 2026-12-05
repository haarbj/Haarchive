// Mental Training routine content -- typed TS data, mirroring
// strength-routines.ts's own pattern (hand-authored, structured content,
// not a database table; see that file's header comment for why). Content
// is transcribed from docs/mental-training-routines-draft-2026-10-16.md
// with four deliberate fixes applied (see docs/mental-training-plan.md
// Step 4 and the build prompt's decision 4), not invented:
//
// 1. The draft's Routine 0 exercise 4, "Wanting vs Expecting audit," is
//    relabeled "Confidence Rewrite" below -- the live /goal-setting page
//    has a real, different "Wanting It vs. Expecting It" heading (a
//    separate exercise, about noticing an involuntary physical tell), and
//    the draft's own exercise is actually the rewrite-at-decreasing-
//    confidence technique. Keeping the draft's label would read as a
//    direct quote of a concept it isn't.
// 2. No "Dip" label anywhere (unsourced on the live site). The underlying
//    idea -- shrink to the smallest version when motivation drops -- is
//    kept in Routine 1's minimumVersion text, unlabeled.
// 3. The minimum-viable-version principle is worded as the same principle
//    Daily Practice applies to Olson's 35-minute rule, not as "35
//    minutes" itself (a different number, in a different context).
// 4. No 250/365 math repeated here -- that's Daily Practice's own figure,
//    left on that page.
//
// Every em dash in the source draft is rewritten to a comma, colon, or
// period below, per this codebase's no-em-dash copy convention -- wording
// only, never a change to a figure, citation, or instruction.

export type MentalRoutineKey = "goal-purpose-setting" | "visualization-practice";

export type MentalRoutineExercise = {
  title: string;
  durationLabel: string;
  body: string;
  /** Attribution as the draft states it, e.g. "Sports Psychology: Poscente's Ant and the Elephant." */
  source: string;
};

export type MentalRoutinePhase = {
  /** e.g. "Before", "During" -- omit the label entirely for a routine with one flat list of exercises (Routine 0). */
  label?: string;
  durationLabel?: string;
  exercises: MentalRoutineExercise[];
};

export type MentalRoutine = {
  key: MentalRoutineKey;
  name: string;
  frequency: string;
  phases: MentalRoutinePhase[];
  guidance: string;
  guidanceSource: string;
  /** The smallest version that still counts on a bad day, if this routine has one. Routine 0 (once per training block) doesn't need one; Routine 1 does. */
  minimumVersion?: string;
  readDeeperHref: string;
  readDeeperLabel: string;
};

export const GOAL_PURPOSE_SETTING: MentalRoutine = {
  key: "goal-purpose-setting",
  name: "Goal & Purpose Setting",
  frequency: "Once at the start of a training block. Revisit monthly, or after a major setback or breakthrough.",
  phases: [
    {
      exercises: [
        {
          title: "The Why Chain",
          durationLabel: "15 min, once",
          body: "Write your goal at the top of a page. Ask “why do I want this?” and write the answer. Ask “why?” about that answer. Keep going until a further “why” doesn't produce anything new. The bottom layer, not the time goal, but the reason underneath it, is what survives a bad training block.",
          source: "Sports Psychology: Poscente's Ant and the Elephant.",
        },
        {
          title: "Statement of Purpose",
          durationLabel: "30 min across 2 to 3 sittings",
          body: "Free-write by hand, without editing, about why it has to be you chasing this goal. Distill it to one sentence. Read it aloud to someone you trust: if it doesn't produce a physical reaction (a lump in your throat, straighter posture), it's not the real one yet. Then run the mile-22 test: imagine reciting it at the hardest point of your goal race. If it still means something there, it's doing its job.",
          source: "Goal Setting & Identity.",
        },
        {
          title: "Elephant Buzz Check",
          durationLabel: "5 min",
          body: "Close your eyes. Vividly picture the goal already achieved, not just crossing the line, but the sounds, the weather, who's there, how your legs feel. Notice whether it produces a real bodily response (a chill, a quickened pulse). If it produces nothing, the goal may be one you think you should want, not one you actually do. Worth knowing before months of training.",
          source: "Sports Psychology.",
        },
        {
          title: "Confidence Rewrite",
          durationLabel: "10 min",
          body: "Write a goal you're 100% certain you can hit. Rewrite it at 90%, then 80%, then 70%, then 60% confidence, stopping when you feel genuinely nervous. The version that produces real anxiety is closer to the one worth chasing.",
          source: "Goal Setting & Identity: Beecham.",
        },
      ],
    },
  ],
  guidance:
    "Do this once, do it properly, and every other routine gets easier. Visualization without a real goal is daydreaming. Self-talk without a real why is noise. This is the foundation.",
  guidanceSource: "Haarchive Goal Setting & Identity.",
  readDeeperHref: "/goal-setting",
  readDeeperLabel: "Goal Setting & Identity",
};

export const VISUALIZATION_PRACTICE: MentalRoutine = {
  key: "visualization-practice",
  name: "Visualization Practice",
  frequency: "2 to 3 times per week, 10 minutes, ideally before bed or post-run when calm.",
  phases: [
    {
      label: "Before",
      durationLabel: "2 min",
      exercises: [
        {
          title: "Read your Statement of Purpose",
          durationLabel: "silently, once",
          body: "Read your Statement of Purpose from Goal & Purpose Setting silently, once. This anchors the visualization in your why, not generic success, but your specific reason.",
          source: "Goal & Purpose Setting.",
        },
        {
          title: "Pick the session",
          durationLabel: "",
          body: "Pick the specific session you're visualizing (tomorrow's workout, a race segment). Have the details ready: distance, pace, course.",
          source: "",
        },
      ],
    },
    {
      label: "During",
      durationLabel: "8 min",
      exercises: [
        {
          title: "Segment Visualization",
          durationLabel: "5 min",
          body: "Close your eyes. Visualize yourself running the session: the pace, the breathing, the form, the environment, in first person, not watching yourself. Include one challenge (a hill, a tough mile) and visualize yourself handling it well. See the goal you set in Goal & Purpose Setting, not a generic finish line.",
          source: "Afremow, The Champion's Mind.",
        },
        {
          title: "Success Rehearsal",
          durationLabel: "2 min",
          body: "Visualize the end: finishing strong, hitting the target. Feel the emotion. “See it, feel it, trust it.”",
          source: "Afremow, The Champion's Mind.",
        },
        {
          title: "Reset",
          durationLabel: "1 min",
          body: "Three slow breaths. Open your eyes.",
          source: "",
        },
      ],
    },
  ],
  guidance:
    "Visualization is not daydreaming. Be specific: the course, the mile markers, the way your legs feel at mile 20. The more vivid, the more your brain treats it as practice. The mind cannot tell the difference between a vividly imagined experience and a real one.",
  guidanceSource: "Afremow, The Champion's Mind; Mack, Mind Gym.",
  minimumVersion:
    "On a day there's no real 10 minutes to spare, the minimum version still counts: read your Statement of Purpose once, then hold one vivid image of the goal for a few breaths. Daily Practice makes the same case for sizing a minimum around your worst day, not your best one: a minimum too big to do on a bad day is too big.",
  readDeeperHref: "/sports-psychology",
  readDeeperLabel: "Sports Psychology (Mental Performance Plan template)",
};

export const MENTAL_ROUTINES: MentalRoutine[] = [GOAL_PURPOSE_SETTING, VISUALIZATION_PRACTICE];

export function getMentalRoutine(key: string): MentalRoutine | null {
  return MENTAL_ROUTINES.find((routine) => routine.key === key) ?? null;
}
