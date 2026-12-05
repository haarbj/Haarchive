// Priority 4, Priority 2: Goal Setting rebuilt as three independent,
// resumable sittings instead of one 15-to-45-minute page presented as a
// single commitment. Structured content, same reasoning as routines.ts's
// own header comment: hand-authored, not hardcoded into a component.
//
// Sittings 1 and 2 are drafts (artifact_type 'purpose_sitting',
// distinguished by context_label '1'/'2') -- revisable, never the final
// word. Sitting 3 writes directly to the SAME 'purpose_statement'
// artifact every other part of the platform already depends on
// (Visualization, Race Preparation), so an athlete can skip straight to
// it and it still works exactly as before. There is no second statement
// store.

export type GoalSettingSitting = {
  number: "1" | "2" | "3";
  title: string;
  estimatedMinutes: string;
  intro: string;
  prompts: string[];
};

export const GOAL_SETTING_SITTINGS: GoalSettingSitting[] = [
  {
    number: "1",
    title: "Understand what matters to you",
    estimatedMinutes: "5 to 10 min",
    intro:
      "You can work through this over several sittings. There is no need to finish it today. This first sitting is just exploring why running matters to you and what you hope to gain from it.",
    prompts: [
      "Why do you want this goal? Write the first answer, then ask “why?” about that answer, and keep going until a further “why” doesn't produce anything new. The bottom layer, not the time goal, is what you're looking for.",
      "Close your eyes for a moment and picture the goal already achieved, not just crossing a line, but the sounds, the weather, who's there, how your legs feel. Does it produce a real response in you, like a chill or a quickened pulse? If it produces nothing, that's worth noticing, not a verdict on the goal.",
    ],
  },
  {
    number: "2",
    title: "Connect your goals to your purpose",
    estimatedMinutes: "10 to 15 min",
    intro:
      "Building on what you wrote last sitting (if you did one), this sitting connects what you want to accomplish to why it actually matters to you.",
    prompts: [
      "What do you actually want to accomplish, specifically? A time, a distance, a feeling, a comeback. Write it plainly.",
      "Now connect it to your why from the first sitting: why does accomplishing this, specifically, matter given that deeper reason? If the connection feels thin, that's useful to know now, not on a hard training day.",
      "Write a goal you're 100% certain you can hit. Rewrite it at 90%, then 80%, then 70%, then 60% confidence, stopping when you feel genuinely nervous. The version that produces real anxiety is closer to the one worth chasing.",
    ],
  },
  {
    number: "3",
    title: "Write and refine your statement",
    estimatedMinutes: "5 to 10 min",
    intro:
      "This is where it comes together: one statement, saved as your Statement of Purpose. You can start here directly, even without the first two sittings, and come back to refine it later.",
    prompts: [
      "Write, without editing, about why it has to be you chasing this goal. Then distill it to one sentence.",
      "Read it aloud to someone you trust if you can. If it doesn't produce a physical reaction (a lump in your throat, straighter posture), it's probably not the real one yet.",
      "Run the mile-22 test: imagine reciting it at the hardest point of your goal race. If it still means something there, it's doing its job. Save it below.",
    ],
  },
];
