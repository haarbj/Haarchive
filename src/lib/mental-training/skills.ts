// The nine-skill MVP curriculum (taxonomy v0.2 section 3) -- the layer
// above routines. A skill is the concept a reader browses and learns
// about; a routine (routines.ts) is the one practicable, assignable,
// trackable unit underneath it. No mental_skills database table exists
// or is needed: skills are content, routines remain what gets assigned
// and completed (taxonomy v0.2 section 16).
//
// Confidence & Self-Belief and Emotional Regulation are deliberately NOT
// skills here (Ruling 1): their material lives inside Goal Setting &
// Motivation (the confidence rewrite) and Race Preparation (pre-race
// anxiety, grounding) for the pilot.

export type MentalSkillKey =
  | "goal-setting-motivation"
  | "visualization-imagery"
  | "self-talk-cue-development"
  | "thought-regulation-if-then-planning"
  | "attentional-control"
  | "segment-strategy"
  | "race-preparation"
  | "responding-to-adversity"
  | "consistency-long-term-development";

export type MentalSkillStage = "foundation" | "preparation" | "execution" | "situational";
export type MentalApplicationContext = "general" | "performance";

export type MentalSkill = {
  key: MentalSkillKey;
  name: string;
  scope: string;
  /** ~5 min. Answers PP1's three questions: what situation does this help with, why does this happen, what can you actually do about it. Not gated behind an assignment -- reachable from the skill's own card regardless of whether anything is assigned. */
  introduction: string;
  routineKey: string;
  stage: MentalSkillStage;
  applicationContexts: MentalApplicationContext[];
};

// Learning progression (taxonomy v0.2 section 6) -- recommended, never
// gated. Stage 0 is a genuine dependency (Visualization and Race
// Preparation both read the Statement of Purpose); the rest reflect real
// skill relationships, not arbitrary product sequencing.
export const MENTAL_SKILLS: MentalSkill[] = [
  {
    key: "goal-setting-motivation",
    name: "Goal Setting & Motivation",
    scope: "A written reason for your goal, plus the Statement of Purpose artifact every other skill builds on.",
    introduction:
      "Training plans tell you what to do. They don't tell you why it should be you doing it, especially on the days it would be easier not to. This skill is about writing down a real reason, specific to you, that you can return to when a block gets hard. It matters because a generic goal (run faster, qualify for Boston) rarely survives a bad week on its own; a reason that's actually yours tends to. What you can do: a short series of writing exercises, done once at the start of a block and revisited monthly, that end with one sentence you can read before a hard session.",
    routineKey: "goal-purpose-setting",
    stage: "foundation",
    applicationContexts: ["general", "performance"],
  },
  {
    key: "visualization-imagery",
    name: "Visualization & Imagery",
    scope: "Mentally rehearsing an upcoming run, including the hard parts, so it feels familiar before it happens.",
    introduction:
      "Visualization is not daydreaming about winning. It's rehearsal: picturing the actual session you're about to do, in enough detail that your brain treats it as practice. It matters because the first time your mind encounters a hard moment shouldn't be in the moment itself. What you can do: a short, specific rehearsal before a key session, including one moment you expect to be difficult and how you'll handle it. Depends on having a real Statement of Purpose from Goal Setting & Motivation first; without one, visualization has nothing specific to rehearse toward.",
    routineKey: "visualization-practice",
    stage: "preparation",
    applicationContexts: ["performance"],
  },
  {
    key: "self-talk-cue-development",
    name: "Self-Talk & Cue Development",
    scope: "Personal cue words, practiced on easy days so they're available on hard ones.",
    introduction:
      "Everyone talks to themselves while running. The question is whether that monologue is helping or working against you, and whether you've ever deliberately chosen what to say instead of just reacting. It matters because negative self-talk left unpracticed tends to show up exactly when a run gets hard, when you have the least capacity to deal with it. What you can do: notice your real internal monologue for a couple of easy runs, then write two or three personal cue words and practice using them before you actually need them.",
    routineKey: "self-talk-cue-development",
    stage: "preparation",
    applicationContexts: ["general", "performance"],
  },
  {
    key: "thought-regulation-if-then-planning",
    name: "Thought Regulation & If-Then Planning",
    scope: "Responding to unhelpful thoughts on purpose, and planning that response before the moment arrives.",
    introduction:
      "A thought like \"I can't hold this\" is going to show up in training eventually. This skill isn't about eliminating that thought: it's about having a planned, practiced response to it instead of improvising one under pressure. It matters because the moment a difficult thought actually appears is the worst possible time to decide for the first time how you'll handle it. What you can do: a short practice in acknowledging a thought without arguing with it, and writing specific if-then plans (\"if I feel the urge to slow at mile 20, then I will narrow my focus to the next lamppost\") for a session you already have coming up.",
    routineKey: "thought-regulation-if-then",
    stage: "preparation",
    applicationContexts: ["performance"],
  },
  {
    key: "attentional-control",
    name: "Attentional Control",
    scope: "Directing your attention on purpose, toward the present moment or an external target, instead of it drifting on its own.",
    introduction:
      "Your mind doesn't stay still during a long run. It drifts toward how far is left, toward discomfort, toward whatever's easiest to latch onto, and that drift tends to make effort feel harder than it actually is. This isn't about emptying your mind or relaxing: it's about noticing where your attention is and redirecting it, as a practiced skill rather than something that only happens by accident. What you can do: short practices in noticing a wandering mind and bringing it back, and in choosing an external target (a landmark, a runner ahead) instead of staying focused inward on effort.",
    routineKey: "attention-present-moment",
    stage: "execution",
    applicationContexts: ["general"],
  },
  {
    key: "segment-strategy",
    name: "Segment Strategy",
    scope: "A written, segment-by-segment mental plan for a specific workout or race, saved so you can review it again.",
    introduction:
      "A long run or a race isn't one continuous effort; it's a series of segments, each with a different mental job. Early miles need patience, middle miles need presence, late miles need something to lean on. Most runners never write this down, so their mind defaults to the one question that makes everything feel worse: how much is left. What you can do: divide an upcoming session into segments, give each one a short plan and a cue, and save it so you can look at it again before you start.",
    routineKey: "segment-strategy",
    stage: "execution",
    applicationContexts: ["performance"],
  },
  {
    key: "race-preparation",
    name: "Race Preparation",
    scope: "An application layer that assembles your purpose, visualization, cues, and segment plan into one race-specific routine.",
    introduction:
      "This isn't a new skill to learn from scratch; it's where everything else comes together the night before and morning of a race. It matters because race week is the worst time to be figuring out, for the first time, what you're actually going to do with your nerves. What you can do: a night-before and morning-of protocol that uses what you've already saved in other skills (your purpose statement, your cues, your segment plan), plus a rehearsed response to the specific things that could go wrong.",
    routineKey: "race-preparation",
    stage: "situational",
    applicationContexts: ["performance"],
  },
  {
    key: "responding-to-adversity",
    name: "Responding to Adversity",
    scope: "Telling apart expected exertion, temporary discomfort, a negative emotional response, and a possible injury signal, before deciding how to respond.",
    introduction:
      "Something feels wrong mid-run. The question that actually matters is what kind of wrong it is, because the right response is different each time. Expected hard-effort discomfort calls for a mental strategy; a possible injury signal calls for stopping and getting it checked. Treating every uncomfortable sensation the same way is where this skill goes wrong if it's rushed. What you can do: practice naming what you're feeling, in training, before you need the distinction to matter during a race.",
    routineKey: "responding-to-adversity",
    stage: "situational",
    applicationContexts: ["performance"],
  },
  {
    key: "consistency-long-term-development",
    name: "Consistency & Long-Term Development",
    scope: "A sustainable way to think about motivation, missed training, comparison, and setbacks, with no race or coach assumed.",
    introduction:
      "This is the skill for everyone, whether or not you have a race on the calendar, a coach, or any training plan at all. It's about what happens when motivation drops, a session gets missed, progress feels slow, or you catch yourself comparing your training to someone else's. It matters because running stops being sustainable the moment a single missed day starts to feel like proof it isn't working. What you can do: a short, honest reflection on what interrupted your routine, what's actually within your control, and one realistic next step, instead of an all-or-nothing restart.",
    routineKey: "consistency-foundations",
    stage: "execution",
    applicationContexts: ["general"],
  },
];

export function getMentalSkill(key: string): MentalSkill | null {
  return MENTAL_SKILLS.find((skill) => skill.key === key) ?? null;
}

// Situation-based discovery (needs map v0.1 section 5) -- the running-
// specific discovery axis. A runner may not know what "attentional
// control" means, but recognizes struggling to stay focused for two
// hours. Kept as plain reference data, not a separate route: folded into
// the index page per the taxonomy's own "rules-based links only, no
// personalization engine" instruction.
export type MentalSituation = { situation: string; skillKeys: MentalSkillKey[] };

export const SITUATION_LIBRARY: MentalSituation[] = [
  { situation: "The workout isn't going well", skillKeys: ["goal-setting-motivation", "race-preparation"] },
  { situation: "The long run feels endless", skillKeys: ["attentional-control", "segment-strategy"] },
  { situation: "I'm questioning my progress", skillKeys: ["goal-setting-motivation", "consistency-long-term-development"] },
  { situation: "I'm struggling during a race", skillKeys: ["segment-strategy", "responding-to-adversity", "attentional-control"] },
  { situation: "I can't get out the door", skillKeys: ["consistency-long-term-development", "goal-setting-motivation"] },
  { situation: "I'm dreading tomorrow's workout", skillKeys: ["race-preparation", "visualization-imagery"] },
  { situation: "I had a bad workout and I'm spiraling", skillKeys: ["thought-regulation-if-then-planning", "goal-setting-motivation"] },
  { situation: "I'm comparing myself to other runners", skillKeys: ["consistency-long-term-development", "goal-setting-motivation"] },
  { situation: "I'm coming back from injury or time off", skillKeys: ["consistency-long-term-development", "goal-setting-motivation"] },
  { situation: "I can't stay focused on easy runs", skillKeys: ["attentional-control"] },
  { situation: "Race day is close and I'm anxious", skillKeys: ["race-preparation"] },
  { situation: "The last miles of a marathon are falling apart", skillKeys: ["responding-to-adversity", "segment-strategy", "self-talk-cue-development"] },
];

// "What would you like to work on?" -- the entry point for PP2 (not
// knowing what to work on). Eight choices, each a different cut across
// the same nine skills; a runner can open more than one, never forced
// into one permanent category.
export type MentalWorkOnOption = { label: string; skillKeys: MentalSkillKey[] };

// Every one of the nine skills must be reachable from at least one
// choice below (fix: four skills -- Visualization, Self-Talk & Cue
// Development, Thought Regulation & If-Then Planning, Segment Strategy --
// were previously unreachable, because the index only ever linked to
// skillKeys[0] and rendered the rest as inert data. The index now renders
// every skill in an option's own array as its own link, so an option
// genuinely pointing at more than one skill actually offers all of them.
// Thought Regulation & If-Then Planning (previously absent from every
// option) is added here, matching the needs map's own situation mapping
// ("I had a bad workout and I'm spiraling" -> Thought Regulation).
export const WORK_ON_OPTIONS: MentalWorkOnOption[] = [
  { label: "Building consistency", skillKeys: ["consistency-long-term-development", "goal-setting-motivation"] },
  { label: "Feeling more confident", skillKeys: ["goal-setting-motivation"] },
  { label: "Handling difficult workouts", skillKeys: ["responding-to-adversity", "self-talk-cue-development", "race-preparation"] },
  { label: "Staying focused", skillKeys: ["attentional-control", "segment-strategy"] },
  { label: "Enjoying running more", skillKeys: ["consistency-long-term-development"] },
  { label: "Preparing for competition", skillKeys: ["race-preparation", "visualization-imagery"] },
  { label: "Recovering mentally from setbacks", skillKeys: ["responding-to-adversity", "thought-regulation-if-then-planning", "consistency-long-term-development"] },
  { label: "Exploring the mental side of running", skillKeys: MENTAL_SKILLS.map((s) => s.key) },
];
