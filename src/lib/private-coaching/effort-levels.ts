// The effort vocabulary an athlete picks from when logging a workout,
// plus the RPE anchors shown beside it.
//
// Its own module rather than part of athlete-education.ts specifically so
// the client-side completion form can import it without pulling in every
// guide's prose: athlete-education.ts builds its workout-types content at
// module scope, so importing anything from it drags the whole education
// library into that bundle. The pacing guide imports these from here, so
// the words the form offers and the words the guide explains still cannot
// drift apart.

export type EffortLevelOption = {
  value: string;
  label: string;
  feel: string;
};

export const EFFORT_LEVELS: EffortLevelOption[] = [
  {
    value: "very-easy",
    label: "Very easy",
    feel: "Conversational without thinking about it. You could do this all day and finish feeling better than you started.",
  },
  { value: "easy", label: "Easy", feel: "Full sentences, no strain. Breathing is noticeable but never a factor." },
  {
    value: "moderate",
    label: "Moderate",
    feel: "Comfortably working. Talking is possible but you would rather not. Still clearly sustainable for a long time.",
  },
  {
    value: "high-end-aerobic",
    label: "High-end aerobic",
    feel: "Strong and controlled, roughly where a marathon lives. A few words at a time. You could hold it a lot longer than you are being asked to.",
  },
  {
    value: "steady-state-max",
    label: "At steady-state max",
    feel: "The fastest you could hold for about an hour. Focused, rhythmic, and right at the edge of sustainable.",
  },
  {
    value: "above-steady-state",
    label: "Above steady-state max",
    feel: "Metrics are climbing on their own and the clock starts to matter. Sustainable for minutes, not an hour.",
  },
  { value: "5k-effort", label: "5K effort or harder", feel: "Racing. Nothing in reserve by the end of the repeat." },
];

export const EFFORT_LEVEL_VALUES = EFFORT_LEVELS.map((level) => level.value);

export function effortLevelLabel(value: string | null): string | null {
  if (!value) return null;
  return EFFORT_LEVELS.find((level) => level.value === value)?.label ?? value;
}

// An unanchored 1-10 scale drifts: one athlete's 8 is another's 6, and the
// coach is reading these across a whole roster over months.
export const RPE_ANCHOR_TEXT =
  "1 is barely moving, 10 is an all-out race. Most workouts land between 6 and 8. A 9 should be occasional. Save 10 for races.";

// The single source of truth for what each RPE number actually means --
// both a prescribed target ("this workout is a 7") and a logged actual
// ("I'd call that an 8") read against the exact same ten descriptions, so
// an athlete calibrating their own number is comparing against the same
// anchor the coach prescribed it from. Adapted into second person from the
// site's own qualitative overall-workout-difficulty scale (the same
// "1-10, 10 reserved for races" convention RPE_ANCHOR_TEXT already states)
// -- never invented, and never duplicated elsewhere: every RPE surface in
// the app (prescribed display, completion logging) reads from this one
// array.
export type RpeScaleLevel = {
  value: number;
  shortLabel: string;
  description: string;
};

export const RPE_SCALE: RpeScaleLevel[] = [
  { value: 1, shortLabel: "Very easy", description: "Very easy jogging or running. No fatigue at all." },
  {
    value: 2,
    shortLabel: "Easy recovery",
    description: "A light, easy recovery run. Very little or no fatigue, even at the end of the run.",
  },
  { value: 3, shortLabel: "Easy", description: "An easy run. Minimal fatigue most of the way." },
  {
    value: 4,
    shortLabel: "Light moderate",
    description:
      "A moderate run a bit faster than your usual easy pace, or a very light interval session. You could have kept going for quite a while at the end.",
  },
  {
    value: 5,
    shortLabel: "Controlled",
    description:
      "A controlled, steady session finished while you were still feeling good. No real heaviness in your legs -- you could have gone much further or faster without any problem.",
  },
  {
    value: 6,
    shortLabel: "Pushed a bit",
    description:
      "A run or workout where you pushed yourself a bit, but still finished fully within your abilities. It took some focus, but you didn't feel very fatigued at the end.",
  },
  {
    value: 7,
    shortLabel: "Good stimulus",
    description:
      "A session that gave you a good training stimulus, but you were still relatively fresh at the end -- you could've kept going for a couple more miles or a few more repeats if you wanted to.",
  },
  {
    value: 8,
    shortLabel: "Challenging",
    description:
      "A challenging workout where you pushed yourself and felt a good amount of fatigue. You could have gone further or faster, but you would've had to really push to do it.",
  },
  {
    value: 9,
    shortLabel: "Very tough",
    description:
      "Very tough -- you had to push yourself very hard at the end. You might have been able to finish a little faster, but you're glad you didn't have to.",
  },
  {
    value: 10,
    shortLabel: "All-out",
    description:
      "An all-out race, or one of the hardest workouts you've ever done. Totally exhausted by the end -- no way you could have pushed any further or any faster.",
  },
];

export function rpeScaleLevel(value: number | null | undefined): RpeScaleLevel | null {
  if (value == null) return null;
  return RPE_SCALE.find((level) => level.value === Math.round(value)) ?? null;
}
