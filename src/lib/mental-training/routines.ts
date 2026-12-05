// Mental Training routine content -- the nine-skill MVP curriculum
// (taxonomy v0.2). Typed TS data, mirroring strength-routines.ts's own
// pattern: hand-authored, structured content, not a database table.
// Content is adapted from docs/mental-training-routines-draft-2026-10-16.md
// (the Oct 16 draft) under the taxonomy's own skill mapping (section 3),
// with the content fixes from Prompt 1 and the carry-forward requirements
// from Prompt 2 both still standing:
//
// - "Wanting vs Expecting audit" stays relabeled "Confidence Rewrite" --
//   the live /goal-setting page's own "Wanting It vs. Expecting It"
//   heading names a different exercise.
// - No "Dip" label anywhere (unsourced). Daily Practice's own permission-
//   to-miss idea and Olson's 35-minute rule are referenced as principles,
//   never with their numbers repeated in routine copy, and 250/365 is
//   never presented as a target (taxonomy v0.2 section 3, skill 9).
// - Gollwitzer & Sheeran (2006): d = 0.65 (94 studies, 8,461 participants)
//   cited alongside the 2024 bias-corrected estimate d = 0.15, never
//   "roughly doubling follow-through."
// - Wulf: external-focus direction verified, magnitude softened, never
//   "internal cues worse than no cue."
// - The premortem is written as "what we're calling a premortem"
//   wherever it appears, and it lives in Race Preparation (Skill 7) only,
//   not in Thought Regulation (taxonomy v0.2 Ruling applied to skill 4's
//   own detail: "The premortem is NOT here; it moved to Skill 7").
//
// Every em dash in any source draft is rewritten to a comma, colon, or
// period below, per this codebase's no-em-dash copy convention: wording
// only, never a change to a figure, citation, or instruction.
//
// Existing routine keys are preserved exactly and never renamed:
// goal-purpose-setting, visualization-practice.

import type { MentalSkillKey } from "@/lib/mental-training/skills";

export type MentalRoutineKey =
  | "goal-purpose-setting"
  | "visualization-practice"
  | "self-talk-cue-development"
  | "thought-regulation-if-then"
  | "attention-present-moment"
  | "segment-strategy"
  | "race-preparation"
  | "responding-to-adversity"
  | "consistency-foundations";

export type MentalArtifactType = "purpose_statement" | "cue_words" | "segment_strategy" | "purpose_sitting" | "if_then_plan";

// The 4-tier evidence hierarchy (taxonomy v0.2 section 13) -- every
// substantive claim on a skill page carries one of these, not just a
// source attribution. "Strong" and "promising" are findings from actual
// research (replicated vs. real-but-limited); "applied_practice" is a
// technique experienced coaches use without direct empirical validation
// of the technique itself; "coaching_philosophy" is a useful idea, not a
// scientific finding, even when a real author is cited for it.
export type EvidenceTier = "strong" | "promising" | "applied_practice" | "coaching_philosophy";

export const EVIDENCE_TIER_LABELS: Record<EvidenceTier, string> = {
  strong: "Strong evidence",
  promising: "Promising evidence",
  applied_practice: "Applied practice",
  coaching_philosophy: "Coaching philosophy",
};

export type MentalEvidenceClaim = {
  /** The claim itself, in plain language -- not necessarily a verbatim quote from learn/rehearse, since the same claim is often stated across several places. */
  claim: string;
  tier: EvidenceTier;
  source: string;
};

export type MentalRoutineExercise = {
  title: string;
  durationLabel: string;
  body: string;
  /** Attribution as the source states it, e.g. "Sports Psychology: Poscente's Ant and the Elephant." Empty string when the step has no separate citation beyond the routine's own sources. */
  source: string;
};

// Prompt 4, Priority 1: the Guided Practice experience -- a small, self-
// contained activity with a beginning, an activity, and an ending, shown
// one step at a time, not a section of a long article. Structured
// content, not hardcoded UI strings, so the same script is reusable for
// audio later (P1 per the taxonomy). No step here is a quiz question or
// has a correct answer: inputKind "text" is either a private artifact
// draft or just the athlete's own working notes for the step.
export type GuidedPracticeStepInputKind = "none" | "text";

export type GuidedPracticeStep = {
  title: string;
  /** The one focused instruction or prompt for this step -- what to do, not background theory (that stays on the overview page, behind progressive disclosure). */
  body: string;
  inputKind: GuidedPracticeStepInputKind;
  inputLabel?: string;
  inputPlaceholder?: string;
};

/** Which step is where saving actually records the practice event, via an artifact write -- present only for a routine whose guided practice has a genuine trackable action. Absent means the practice ends with the plain "mark practiced" fallback instead. */
export type GuidedPracticeSaveStep = {
  stepIndex: number;
  artifactType: MentalArtifactType;
  label: string;
  placeholder: string;
  hasContextLabel?: boolean;
  contextLabelPrompt?: string;
};

export type GuidedPracticeScript = {
  /** States the purpose and the time, stated plainly before the first step -- never implied. */
  intro: string;
  estimatedMinutes: string;
  steps: GuidedPracticeStep[];
  saveStep?: GuidedPracticeSaveStep;
};

// Priority 3's Segment Strategy scaffold: the three-part timeline that
// replaces the text-only explanation of segmenting as this skill's
// primary experience. Early/Middle/Late map directly to the routine's
// own existing Rehearse content (patience/process cues, present-moment
// awareness, motivational self-talk) -- this is a visual organizer for
// that same content, not new advice.
export type SegmentScaffoldPart = {
  key: "early" | "middle" | "late";
  label: string;
  focus: string;
  prompt: string;
};

export type SegmentScaffold = {
  parts: SegmentScaffoldPart[];
};

export type MentalRoutineAdvanced = {
  title: string;
  body: string;
  exercises?: MentalRoutineExercise[];
};

export type MentalRoutine = {
  key: MentalRoutineKey;
  skillKey: MentalSkillKey;
  name: string;
  /** The situation this routine addresses -- shown on its card (taxonomy v0.2 section 14), answers "why would I open this." */
  situation: string;
  /** The intended learning outcome -- shown on its card. */
  outcome: string;
  /** Display label, e.g. "5-10 min, 2-3 times per week" -- a depth-level range (taxonomy v0.2 section 4), not an arbitrary cut. */
  estimatedMinutes: string;
  /** Recorded on every practice event as routine_version, so a later content revision never gets silently attributed to an earlier one. */
  version: string;
  /** The recommended cadence line, e.g. "Once at the start of a training block." */
  frequency: string;
  /** True when this routine has a real trackable action (a saveable artifact) -- completion derives from that action, and MarkCompleteButton never renders for it. False means the manual button is this routine's only trigger, since it has none. */
  hasTrackableAction: boolean;
  artifactType?: MentalArtifactType;
  /** "Learn it" -- the concept, in plain language, before any exercise. */
  learn: string;
  /** "Rehearse it" -- the structured practice itself. */
  rehearse: MentalRoutineExercise[];
  /** "Use it" -- a specific moment in an upcoming run to apply the skill, not a vague intention. */
  use: string;
  /** "Reflect" -- the specific question this routine's optional reflection prompt should answer, shown as a label on the reflection UI, not a required field. */
  reflectPrompt: string;
  /** A short Reflect-stage prompt or exercise, rendered under its own "Reflect" heading on the detail page (taxonomy v0.2 section 7) -- distinct from reflectPrompt, which only labels the optional post-practice reflection UI. This is page content; that is a UI string. */
  reflectExercise: string;
  /** Every substantive claim on this routine's page, each labeled with its evidence tier (taxonomy v0.2 section 13) -- not just a source attribution. At least one entry per routine. */
  evidenceClaims: MentalEvidenceClaim[];
  /** Normalization language (needs map PP5): what a normal experience might feel like, stated plainly so an unfamiliar or "imperfect" attempt doesn't read as failure. */
  normalization?: string;
  /** The smallest version that still counts on a bad day, if this routine has one. */
  minimumVersion?: string;
  guidance: string;
  guidanceSource: string;
  readDeeperHref: string;
  readDeeperLabel: string;
  /** Advanced depth, where justified (taxonomy v0.2 section 4): Visualization's coping imagery, Segment Strategy's race application, Responding to Adversity's race scenarios, and Race Preparation itself. Absent for the other five routines -- not every skill needs equal depth for completeness. */
  advanced?: MentalRoutineAdvanced;
  /** The Guided Practice experience, where this routine's primary practice fits the one-step-at-a-time shell cleanly. Absent means this routine keeps its plain Learn/Rehearse/Use/Reflect page instead -- not forced into a shell it doesn't fit (Race Preparation, Responding to Adversity; see the build report for why). */
  guidedPractice?: GuidedPracticeScript;
  /** Priority 3's visual scaffold, Segment Strategy only. */
  segmentScaffold?: SegmentScaffold;
};

export const GOAL_PURPOSE_SETTING: MentalRoutine = {
  key: "goal-purpose-setting",
  skillKey: "goal-setting-motivation",
  name: "Goal Setting & Motivation",
  situation: "You're not sure your goal actually matters to you, or it stopped feeling motivating partway through a block.",
  outcome: "A written reason for your goal you can return to when training gets hard, saved so you can revisit and revise it.",
  estimatedMinutes: "15 to 45 min across a few sittings, once per training block",
  version: "1",
  frequency: "Once at the start of a training block. Revisit monthly, or after a major setback or breakthrough.",
  hasTrackableAction: true,
  artifactType: "purpose_statement",
  learn:
    "Every other mental training skill here assumes you have a real reason for what you're training toward. Visualization without a real goal is daydreaming. Self-talk without a real why is noise. This skill is about finding that reason and writing it down in a way you can actually return to, not about motivating yourself with a slogan. A generic goal like “run faster” rarely survives a bad week on its own; a reason that's genuinely yours tends to hold up better.",
  rehearse: [
    {
      title: "The Why Chain",
      durationLabel: "15 min, once",
      body: "Write your goal at the top of a page. Ask “why do I want this?” and write the answer. Ask “why?” about that answer. Keep going until a further “why” doesn't produce anything new. The bottom layer, not the time goal, but the reason underneath it, is what survives a bad training block.",
      source: "Sports Psychology: Poscente's Ant and the Elephant.",
    },
    {
      title: "Statement of Purpose",
      durationLabel: "30 min across 2 to 3 sittings",
      body: "Write, without editing, about why it has to be you chasing this goal. Distill it to one sentence and save it below. Read it aloud to someone you trust if you can: if it doesn't produce a physical reaction (a lump in your throat, straighter posture), it's not the real one yet. Then run the mile-22 test: imagine reciting it at the hardest point of your goal race. If it still means something there, it's doing its job.",
      source: "Goal Setting & Identity.",
    },
    {
      title: "Elephant Buzz Check",
      durationLabel: "5 min",
      body: "Close your eyes. Vividly picture the goal already achieved, not just crossing the line, but the sounds, the weather, who's there, how your legs feel. Notice whether it produces a real bodily response, like a chill or a quickened pulse. This is a reflection, not a pass or fail test: a bodily reaction is not a validated measure of goal quality. If it produces nothing, that's worth noticing, not a verdict on the goal.",
      source: "Sports Psychology.",
    },
    {
      title: "Confidence Rewrite",
      durationLabel: "10 min",
      body: "Write a goal you're 100% certain you can hit. Rewrite it at 90%, then 80%, then 70%, then 60% confidence, stopping when you feel genuinely nervous. The version that produces real anxiety is closer to the one worth chasing. This is exploratory reflection, not a scientifically established confidence target.",
      source: "Goal Setting & Identity: Beecham.",
    },
  ],
  use: "Before your next hard week or long run, read your saved Statement of Purpose once, out loud if you can, before you start.",
  reflectPrompt: "Did your Statement of Purpose still feel true today, or did part of it feel off? What would you change?",
  reflectExercise:
    "Once a month, reread your Statement of Purpose and ask: does this still sound like you, or has it gone stale? If a part of it reads false now, revise it rather than forcing yourself to believe an old version. A reason that stops fitting is information, not a failure to stay motivated.",
  evidenceClaims: [
    {
      claim: "Writing out why a goal matters to you, in your own words, and testing it against a hard imagined moment (the mile-22 test) helps it hold up better under real training stress than a goal stated only as a number.",
      tier: "coaching_philosophy",
      source: "Beecham, Goal Setting & Identity.",
    },
    {
      claim: "Repeatedly asking why behind a stated goal until the answers stop changing surfaces a more durable, identity-level reason than the original goal itself.",
      tier: "coaching_philosophy",
      source: "Poscente, Sports Psychology.",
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
  skillKey: "visualization-imagery",
  name: "Visualization & Imagery",
  situation: "You want to feel ready for a specific session instead of just hoping it goes well.",
  outcome: "A repeatable way to mentally rehearse an upcoming run, including a moment you expect to be difficult, before you start it.",
  estimatedMinutes: "2 to 10 min, 2 to 3 times per week",
  version: "1",
  frequency: "2 to 3 times per week, ideally before bed or post-run when calm.",
  hasTrackableAction: false,
  learn:
    "Visualization is not daydreaming about winning. It's rehearsal: picturing the actual session you're about to do, specifically enough that your brain treats it as practice. There are three kinds worth knowing. Outcome imagery sees the desired result. Process imagery rehearses the execution itself: pacing, technique, decisions. Coping imagery rehearses a challenge and your response to it: a difficult early mile, the pace feeling harder than expected, losing contact with a group, late-race discomfort, an unexpected setback. Realistic rehearsal of a challenge is just as valid as a successful outcome, and often more useful. This depends on having a real Statement of Purpose from Goal Setting & Motivation first: visualizing toward a generic finish line is just daydreaming.",
  rehearse: [
    {
      title: "Read your Statement of Purpose",
      durationLabel: "before, silently, once",
      body: "Read your Statement of Purpose from Goal Setting & Motivation silently, once. This anchors the visualization in your why, not generic success, but your specific reason. Then pick the specific session you're visualizing, tomorrow's workout or a race segment, with the details ready: distance, pace, course.",
      source: "Goal Setting & Motivation.",
    },
    {
      title: "Segment visualization",
      durationLabel: "5 min",
      body: "Close your eyes. Visualize yourself running the session: the pace, the breathing, the form, the environment, in first person, not watching yourself. Include one challenge, a hill or a tough mile, and visualize yourself handling it well. See the goal you set in Goal Setting & Motivation, not a generic finish line.",
      source: "Afremow, The Champion's Mind.",
    },
    {
      title: "Success rehearsal",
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
  use: "Before tomorrow's key workout, take two minutes to picture the one moment you expect to be hardest, and see yourself handling it the way you planned to.",
  reflectPrompt: "When you actually reached that moment in the run, did it feel like you'd been there before?",
  reflectExercise:
    "After a session you visualized beforehand, spend one minute comparing the two: what matched what you'd rehearsed, and what was different? A mismatch isn't a failed visualization, it's information for what to rehearse more specifically next time.",
  evidenceClaims: [
    {
      claim: "Rehearsing a session mentally, including a specific difficult moment and your planned response to it, can make that moment feel more familiar when it actually happens.",
      tier: "applied_practice",
      source: "Afremow, The Champion's Mind; Mack, Mind Gym.",
    },
    {
      claim: "Imagined and real movement draw on overlapping mental processes, which is the underlying reason mental rehearsal has any effect at all, not a claim that imagining something is indistinguishable from doing it.",
      tier: "coaching_philosophy",
      source: "Mack, Mind Gym.",
    },
  ],
  normalization:
    "People differ here, and both are doing the exercise correctly. Some see vivid pictures. Others get more of a sense of movement, sound, or effort. Vividness is not the point: a less sharp image still counts as real practice as long as it's specific.",
  minimumVersion:
    "On a day there's no real 10 minutes to spare, the minimum version still counts: read your Statement of Purpose once, then hold one vivid image of the goal for a few breaths. Daily Practice makes the same case for sizing a minimum around your worst day, not your best one: a minimum too big to do on a bad day is too big.",
  guidance:
    "Visualization is not daydreaming. Be specific: the course, the mile markers, the way your legs feel at mile 20. The more vivid, the more your brain treats it as practice.",
  guidanceSource: "Afremow, The Champion's Mind; Mack, Mind Gym.",
  readDeeperHref: "/sports-psychology",
  readDeeperLabel: "Sports Psychology (Mental Performance Plan template)",
  advanced: {
    title: "Coping imagery for race-day disruptions",
    body: "Once the basic rehearsal is familiar, spend a session rehearsing disruptions specifically, rather than a clean, uneventful version of the race. Pick one and rehearse your actual planned response, not just the feeling of coping.",
    exercises: [
      {
        title: "Rehearse a specific disruption",
        durationLabel: "5 min",
        body: "Choose one: going out too fast and needing to settle back, losing contact with a group you wanted to stay with, an unexpected weather change, a stomach issue, or a late-race pace drop. Visualize the moment it happens, the thought that shows up, and the specific response you've practiced in Self-Talk and Segment Strategy, not a vague “I'll push through.”",
        source: "Marshall & Paterson, The Brave Athlete.",
      },
    ],
  },
  guidedPractice: {
    intro: "A short rehearsal for a specific upcoming session, about 5 minutes. No need for a perfectly clear picture: movement, sound, sensation, or just a sequence of what happens all count as real practice.",
    estimatedMinutes: "5 min",
    steps: [
      {
        title: "Settle in",
        body: "Find a quiet minute. Close your eyes if that helps. Read your saved Statement of Purpose from Goal Setting once, silently. This is what you're rehearsing toward, not a generic finish line.",
        inputKind: "none",
      },
      {
        title: "Rehearse the opening",
        body: "Picture the start of the session: the pace, your breathing, the environment, in first person. Some people see this clearly. Others get more of a sense of movement or rhythm. Either is the exercise working.",
        inputKind: "none",
      },
      {
        title: "Rehearse a challenge",
        body: "Now picture one specific moment you expect to be hard: a hill, a tough mile, the pace feeling harder than planned. See yourself handling it the way you've practiced, not a generic push through.",
        inputKind: "none",
      },
      {
        title: "Finish with intention",
        body: "Picture finishing the session the way you want to. Feel the emotion of it. Then take three slow breaths and open your eyes.",
        inputKind: "none",
      },
    ],
  },
};

export const SELF_TALK_CUE_DEVELOPMENT: MentalRoutine = {
  key: "self-talk-cue-development",
  skillKey: "self-talk-cue-development",
  name: "Self-Talk & Cue Development",
  situation: "Negative or unhelpful self-talk shows up mid-run and you don't have a planned way to respond to it.",
  outcome: "Two or three personal cue words, practiced on easy days, saved so you can review and reuse them.",
  estimatedMinutes: "Ongoing, during 1 to 2 easy runs per week",
  version: "1",
  frequency: "During 1 to 2 easy runs per week. Practice on easy days so it's automatic on hard days.",
  hasTrackableAction: true,
  artifactType: "cue_words",
  learn:
    "Everyone talks to themselves while running. The real question is whether that monologue is helping or working against you, and whether you've ever deliberately chosen what to say instead of reacting on the spot. Motivational self-talk reframes discomfort (“this is supposed to feel like work”) and lowers how hard the effort feels. Instructional self-talk checks form (“relax the shoulders,” “quick feet”) and improves economy. Watch for what the Haarchive calls the Level II trap: a thought like “I need to be more consistent” recognizes a problem without offering a solution, which just manufactures guilt. Replace it with a Level III or IV statement instead, something closer to “I don't skip easy days.”",
  rehearse: [
    {
      title: "Notice your monologue",
      durationLabel: "2 days, no changes yet",
      body: "Spend two easy runs just noticing your unedited internal monologue, without trying to change it. A real audit, not a guess.",
      source: "Self-Talk.",
    },
    {
      title: "Write three replacement phrases",
      durationLabel: "10 min",
      body: "One about identity (“I am someone who...”), one about physical sensation (“my legs feel...”), one for a specific trigger (“when X happens, I...”). Save them below.",
      source: "Self-Talk.",
    },
    {
      title: "Select your cue words",
      durationLabel: "do once, then use",
      body: "Pick 2 to 3 personal cue words for different moments, for example “smooth” early, “strong” midway, “finish” late. The best cue words are short, rhythmic, and tied to your breathing or stride cadence. These are yours, not generic.",
      source: "Marshall & Paterson, The Brave Athlete.",
    },
    {
      title: "Thought-stopping",
      durationLabel: "practice on easy runs",
      body: "When a negative thought appears (“I can't hold this”), practice the interrupt: say “stop” internally, take one breath, replace it with your cue word. Negative thoughts are automatic; the interrupt-and-replace has to be practiced like a physical skill, which is why it belongs on easy days, not invented on race day.",
      source: "Marshall & Paterson, The Brave Athlete.",
    },
    {
      title: "Fundamental vs. fleeting self-doubt",
      durationLabel: "5 min",
      body: "Fundamental self-doubt lives at identity level (“I'm not the kind of runner who...”) and responds to written or spoken affirmations (“I am capable of...”). Fleeting self-doubt is moment-to-moment, driven by rising pain, and responds to in-the-moment mantras: rhythm mantras early and mid-race to stay smooth, fight mantras saved for when pain peaks late. Diagnose which one you're dealing with before reaching for a fix.",
      source: "Sports Psychology.",
    },
  ],
  use: "Pick one cue word and use it on purpose during the last mile of your next easy run, even if nothing is going wrong, so it's rehearsed before you actually need it.",
  reflectPrompt: "Which cue word did you use, and did it feel natural or forced?",
  reflectExercise:
    "Once a week, read back your three replacement phrases and ask: do these still sound like the way I actually think, or do they need rewording? A phrase that feels awkward out loud usually feels awkward mid-run too.",
  evidenceClaims: [
    {
      claim: "Deliberately chosen self-talk, practiced ahead of time, changes how hard an effort feels and can support holding a pace or effort longer than it would otherwise.",
      tier: "promising",
      source: "Fitzgerald, How Bad Do You Want It?",
    },
    {
      claim: "Motivational self-talk (reframing discomfort) and instructional self-talk (form cues) serve different functions and work best used for different purposes, not interchangeably.",
      tier: "applied_practice",
      source: "Marshall & Paterson, The Brave Athlete.",
    },
  ],
  guidance:
    "Self-talk is not positive thinking. It's specific, practiced, and tied to moments. You don't invent it on race day, you rehearse it on easy days until it's automatic. Use functional cues tied to your running, not generic affirmations.",
  guidanceSource: "Fitzgerald, How Bad Do You Want It?; Mack, Mind Gym.",
  readDeeperHref: "/self-talk",
  readDeeperLabel: "Self-Talk & Mental Technique",
  guidedPractice: {
    intro: "A worked example, then your own cue words, about 5 minutes. Motivational and instructional self-talk serve different jobs; neither one means replacing every negative thought with a positive one.",
    estimatedMinutes: "5 min",
    steps: [
      {
        title: "A worked example",
        body: "Situation: the pace feels harder than it should, early in a workout. Unhelpful thought: “I'm already struggling, this is going to be bad.” A possible response, instructional: “Relax the shoulders. Finish this repetition.” A possible response, motivational: “This is supposed to feel like work.” Notice these do different jobs: one adjusts something physical, the other reframes the effort.",
        inputKind: "none",
      },
      {
        title: "Name your own situation",
        body: "Think of a specific moment from a recent run where your internal monologue worked against you. What was the situation, and what did you actually think?",
        inputKind: "text",
        inputLabel: "The situation",
        inputPlaceholder: "e.g. the last mile of a tempo run, when my legs start to feel heavy",
      },
      {
        title: "Write your cue words",
        body: "Write two or three short, personal cue words for different moments, instructional or motivational, or one of each. Short, rhythmic, tied to your own breathing or stride works best. These save below so you can reuse them.",
        inputKind: "text",
        inputLabel: "Your cue words",
        inputPlaceholder: "e.g. smooth (early), strong (middle), finish (late)",
      },
    ],
    saveStep: {
      stepIndex: 2,
      artifactType: "cue_words",
      label: "Your cue words",
      placeholder: "e.g. smooth (early), strong (middle), finish (late)",
    },
  },
};

export const THOUGHT_REGULATION_IF_THEN: MentalRoutine = {
  key: "thought-regulation-if-then",
  skillKey: "thought-regulation-if-then-planning",
  name: "Thought Regulation & If-Then Planning",
  situation: "A specific, predictable moment (a bad patch, a competitor surge, the urge to slow down) derails your thinking, and you have no rehearsed response.",
  outcome: "Three to five specific if-then plans for your next key session, written and rehearsed before you need them.",
  estimatedMinutes: "10 to 15 min, before a key session",
  version: "1",
  frequency: "Before a key workout or race, and whenever an unhelpful thought pattern keeps recurring.",
  hasTrackableAction: true,
  artifactType: "if_then_plan",
  learn:
    "A thought like “I can't hold this” is going to show up eventually. This skill isn't about eliminating that thought: the goal is responding to negative thoughts, not eliminating them. One approach is acknowledging a thought without engaging it, rather than arguing with it, since deliberation costs energy you don't have mid-effort. A separate, research-backed approach is the if-then plan, also called an implementation intention: a specific, pre-decided response to a specific situation. Gollwitzer and Sheeran's 2006 meta-analysis of 94 studies and 8,461 participants found a medium-to-large effect on goal achievement (d = 0.65), though a 2024 bias-corrected re-analysis puts the effect closer to d = 0.15, a smaller but still real advantage. This is promising evidence, not a settled fact: treat it as a genuinely useful technique with a real but modest advantage, not a guarantee of success. A tennis field study by Achtziger, Gollwitzer, and Sheeran found if-then plans also shield ongoing effort from disruptive inner states, not just starting an action but staying on track once an unwanted thought appears.",
  rehearse: [
    {
      title: "Acknowledge without engaging",
      durationLabel: "practice in training",
      body: "When a negative thought hits mid-run, don't argue with it. Say internally: “thank you, but that's not what I'm focused on right now,” then immediately return to a pre-chosen focus, your mantra, a form cue, or the runner ahead. Attention holds one thing at a time; displacing a thought beats trying to refute it.",
      source: "Sports Psychology: Poscente.",
    },
    {
      title: "Write 3 to 5 if-then plans",
      durationLabel: "10 min, before a key session",
      body: "Format: “if [specific situation], then I will [specific response].” For racing: “if I feel the urge to slow at mile 20, then I will narrow my focus to the next lamppost and repeat ‘smooth.’” “If a competitor surges, then I will hold my rhythm for 30 seconds before deciding.” For training consistency: “if it's 6am on a weekday, then I will put on my shoes and start my easy run.” These are not affirmations, they're pre-loaded decisions. Keep them on your phone or wrist.",
      source: "Gollwitzer & Sheeran (2006); Achtziger, Gollwitzer & Sheeran.",
    },
  ],
  use: "Write one if-then plan for the exact moment you expect your next key session to get hard, and read it once before you start.",
  reflectPrompt: "Did the moment you planned for actually happen? If so, did you remember your plan?",
  reflectExercise:
    "After the session, reread the if-then plan you wrote. If the situation never came up, keep the plan for next time rather than discarding it. If you forgot it in the moment, that's useful too: it usually means the plan needs to be shorter or more specific, not that the technique failed.",
  evidenceClaims: [
    {
      claim: "Forming a specific if-then plan ahead of time has a real, positive effect on whether someone follows through on a goal, though the size of that effect is smaller than the original figure suggested once later analysis corrected for publication bias.",
      tier: "promising",
      source: "Gollwitzer & Sheeran (2006); 2024 bias-corrected re-analysis.",
    },
    {
      claim: "If-then plans can help sustain effort through a disruptive thought during competition, not only help initiate an action.",
      tier: "promising",
      source: "Achtziger, Gollwitzer & Sheeran, tennis field study.",
    },
  ],
  guidance:
    "You don't invent a response to a hard moment while you're in it. You decide it ahead of time, specifically, so there's nothing left to figure out when it actually happens.",
  guidanceSource: "Gollwitzer & Sheeran (2006); Sports Psychology.",
  readDeeperHref: "/sports-psychology",
  readDeeperLabel: "Sports Psychology",
  guidedPractice: {
    intro: "A short scenario exercise, about 5 minutes. This is a situation-response exercise, not a test: there is no single correct plan, only a specific one.",
    estimatedMinutes: "5 min",
    steps: [
      {
        title: "Identify a difficult situation",
        body: "Think of a specific, predictable moment where your thinking tends to go wrong: a bad patch at a certain point, a competitor surging, the urge to slow down. Name the exact situation, as specifically as you can.",
        inputKind: "text",
        inputLabel: "The situation",
        inputPlaceholder: "e.g. if I feel the urge to slow down at mile 20",
      },
      {
        title: "Decide your response",
        body: "What will you actually do when that happens? Not a feeling, an action: narrow your focus to a landmark, repeat a cue word, hold your rhythm for a set count before deciding anything.",
        inputKind: "text",
        inputLabel: "Then I will",
        inputPlaceholder: "e.g. narrow my focus to the next lamppost and repeat 'smooth'",
      },
      {
        title: "Write your if-then plan",
        body: "Put the two together as one plan: “if [situation], then I will [response].” Save it below. Write as many as you want, one at a time, before a key session.",
        inputKind: "text",
        inputLabel: "Your if-then plan",
        inputPlaceholder: "If I feel the urge to slow at mile 20, then I will narrow my focus to the next lamppost and repeat 'smooth.'",
      },
    ],
    saveStep: {
      stepIndex: 2,
      artifactType: "if_then_plan",
      label: "Your if-then plan",
      placeholder: "If I feel the urge to slow at mile 20, then I will narrow my focus to the next lamppost and repeat 'smooth.'",
      hasContextLabel: true,
      contextLabelPrompt: "Which session or race is this for? (optional)",
    },
  },
};

export const ATTENTION_PRESENT_MOMENT: MentalRoutine = {
  key: "attention-present-moment",
  skillKey: "attentional-control",
  name: "Attentional Control",
  situation: "Your mind drifts to how much is left, or inward to discomfort, and that makes the effort feel harder than it is.",
  outcome: "A practiced way to redirect attention outward or to the present moment on purpose, instead of it happening to you.",
  estimatedMinutes: "15 to 20 min of an easy run, once per week",
  version: "1",
  frequency: "1 time per week during an easy run, for 15 to 20 minutes of the run.",
  hasTrackableAction: false,
  learn:
    "Attention can point inward, at your own body and effort, or outward, at something external like a target ahead or the rhythm of your stride. External focus tends to work better than internal focus for movement efficiency, speed, and endurance across a range of studies, though the exact size of that advantage isn't settled, and it is not the case that an internal cue is worse than having no cue at all. In practice: “relax your shoulders” mid-race is an internal cue and may or may not help; picking a tree at the next turn is an external target and tends to help more. This skill also covers present-moment awareness (staying in the mile you're in, not the whole race) and nonjudgmental observation of tension, without trying to force it away.",
  rehearse: [
    {
      title: "Body scan",
      durationLabel: "5 min",
      body: "Starting from your feet, move attention up: feet, calves, quads, hips, shoulders, jaw. Notice tension without trying to fix it. Just observe.",
      source: "",
    },
    {
      title: "Breath counting",
      durationLabel: "5 min",
      body: "Count breaths, in-out equals 1, up to 10, then restart. When your mind wanders, return to 1 without judgment.",
      source: "",
    },
    {
      title: "Sensory awareness",
      durationLabel: "5 to 10 min",
      body: "Notice 3 things you can hear, 2 you can feel (wind, the ground), 1 you can see. Stay with the senses, not thoughts about pace or distance.",
      source: "Hutchinson, Endure.",
    },
    {
      title: "Pick an external target",
      durationLabel: "any run",
      body: "When your mind drifts toward how far is left, deliberately pick an external target instead, a landmark, a runner ahead, the tangent line through a curve, rather than staying focused on your own effort or breathing.",
      source: "Sports Psychology.",
    },
  ],
  use: "On your next easy run, when you notice your mind has drifted to how far you have left, redirect to one external target until the next landmark.",
  reflectPrompt: "How many times did you notice your mind wander today, and how did it feel to redirect it?",
  reflectExercise:
    "Notice which kind of drift happens most for you, toward how far is left, toward discomfort, or somewhere else entirely. Knowing your own default pattern makes it faster to catch and redirect next time.",
  evidenceClaims: [
    {
      claim: "Directing attention to an external target (something outside your own body) tends to produce better movement efficiency, speed, and endurance than focusing on internal body mechanics, though the exact size of that advantage varies across studies and isn't settled.",
      tier: "promising",
      source: "Wulf, attentional focus research.",
    },
    {
      claim: "Perceived effort and remaining distance both factor into how hard a given pace feels, which is part of why staying present rather than projecting forward can change how an effort feels without changing the effort itself.",
      tier: "applied_practice",
      source: "Hutchinson, Endure.",
    },
  ],
  normalization:
    "This is not about emptying your mind or relaxing as an end in itself. A wandering mind is not a failed session: noticing it wandered and redirecting it IS the exercise. The brain paces partly based on perceived effort and how much distance feels remaining; staying present reduces the tendency to overestimate both.",
  guidance:
    "The goal is training your attention to stay where you choose, in the present, or on something external, instead of projecting forward to how many miles are left.",
  guidanceSource: "Hutchinson, Endure; Sports Psychology.",
  readDeeperHref: "/sports-psychology",
  readDeeperLabel: "Sports Psychology",
  guidedPractice: {
    intro: "A short practice in noticing and redirecting attention, about 3 minutes. This isn't about emptying your mind. A wandering mind is not a failed attempt: noticing it wandered and bringing it back is the whole exercise.",
    estimatedMinutes: "3 min",
    steps: [
      {
        title: "Body scan",
        body: "Starting from your feet, move your attention up: feet, calves, quads, hips, shoulders, jaw. Just notice tension, without trying to fix it.",
        inputKind: "none",
      },
      {
        title: "Breath counting",
        body: "Count your breaths, one full in-out as one, up to ten, then restart. When your mind wanders, which it will, just return to one without judging it.",
        inputKind: "none",
      },
      {
        title: "Pick an external target",
        body: "Now, instead of staying focused inward, pick one external target: a landmark, an object ahead, anything outside your own effort or breathing. Hold your attention there for a few breaths.",
        inputKind: "none",
      },
    ],
  },
};

export const SEGMENT_STRATEGY: MentalRoutine = {
  key: "segment-strategy",
  skillKey: "segment-strategy",
  name: "Segment Strategy",
  situation: "You don't have a plan for how your mind should work through the different parts of a long run, workout, or race.",
  outcome: "A written, segment-by-segment mental plan for a specific upcoming session, with one cue per segment, saved so you can review it again.",
  estimatedMinutes: "5 min, before a key workout or long run",
  version: "1",
  frequency: "Before every key workout and long run.",
  hasTrackableAction: true,
  artifactType: "segment_strategy",
  learn:
    "A marathon is not 26.2 miles. It's a series of segments, each with a different job. Early segments need patience and process cues; middle segments need present-moment awareness; late segments need the motivational self-talk and cue words you've already practiced. Most runners never write this down, so their mind defaults to the one question that makes everything feel worse: how much is left.",
  rehearse: [
    {
      title: "Divide the session into segments",
      durationLabel: "3 min, the night before or morning of",
      body: "For a 20-miler, for example: miles 1 to 5, 6 to 15, 16 to 20. Write down the mental approach for each.",
      source: "Marathon Excellence Ch. 20.",
    },
    {
      title: "Set a narrow visual target per segment",
      durationLabel: "2 min",
      body: "Narrowing the target is a trainable skill. Not “get through the miles,” a specific landmark, a split at a specific point, a runner to key off. Write it down.",
      source: "Performing Under Pressure.",
    },
    {
      title: "Plan each phase",
      durationLabel: "while writing",
      body: "Early: focus on patience and process cues (“relaxed,” “controlled”), avoiding mental fatigue from thinking about the full distance. Middle: present-moment awareness, a body scan, staying in the mile you're in. Late: shift to the motivational self-talk and cue words from Self-Talk & Cue Development, since this is where the earlier practice pays off.",
      source: "Performing Under Pressure.",
    },
  ],
  use: "Before your next key workout or long run, write the segment plan the night before or morning of, and glance at it again in the last few minutes before you start.",
  reflectPrompt: "Which segment went closest to plan, and which one didn't? What would you change about that segment's plan?",
  reflectExercise:
    "Keep your last few segment strategies and reread them before writing a new one. A pattern across sessions (the same segment always going wrong, the same cue always helping) is worth more than any single session's result.",
  evidenceClaims: [
    {
      claim: "Dividing a long effort into segments, each with its own mental approach and a narrow visual target, is a technique coaches use to keep a runner's attention from defaulting to how much distance remains.",
      tier: "applied_practice",
      source: "Marathon Excellence Ch. 20; Performing Under Pressure.",
    },
  ],
  guidance:
    "If you don't plan this, your brain defaults to how much is left, which is the worst question to ask. Your mind should have a different job for miles 1 to 5 than for miles 20 to 26.",
  guidanceSource: "Marathon Excellence Ch. 20; Performing Under Pressure.",
  readDeeperHref: "/performing-under-pressure",
  readDeeperLabel: "Performing Under Pressure",
  advanced: {
    title: "Segment strategy for race day",
    body: "The same exercise, written for a goal race rather than a workout, with a response ready for a rough patch in any segment.",
    exercises: [
      {
        title: "Add a rough-patch response per segment",
        durationLabel: "5 min",
        body: "For each segment, add one line: if this segment goes wrong, what will you check first? Run the Decision Framework in order: am I adding effort on top of the arousal that's already there? Is my focus too broad? Am I inferring failure no one has actually handed me? Naming the check in advance means you're not inventing it mid-race.",
        source: "Performing Under Pressure: Decision Framework.",
      },
    ],
  },
  segmentScaffold: {
    parts: [
      {
        key: "early",
        label: "Early",
        focus: "Patience",
        prompt: "Settle into the effort. What's your process cue for staying patient here, and what's the first landmark you're watching for?",
      },
      {
        key: "middle",
        label: "Middle",
        focus: "Awareness",
        prompt: "Stay attentive to execution. What will you check on, form, breathing, pace, and what brings your attention back if it drifts?",
      },
      {
        key: "late",
        label: "Late",
        focus: "Commitment",
        prompt: "Return to the intended cue. What's the cue word or mantra you'll lean on here, the one you've already practiced?",
      },
    ],
  },
};

export const RACE_PREPARATION: MentalRoutine = {
  key: "race-preparation",
  skillKey: "race-preparation",
  name: "Race Preparation",
  situation: "Race week is here and you don't have a plan for the night before or the morning of, or you're feeling anxious and don't know what to do with it.",
  outcome: "A night-before and morning-of protocol that uses what you've already saved (your purpose, your cues, your segment plan), plus a rehearsed response to the specific things that could go wrong.",
  estimatedMinutes: "10 min the night before, 5 min the morning of",
  version: "1",
  frequency: "Night before and morning of key workouts and races.",
  hasTrackableAction: false,
  learn:
    "This isn't a new skill to learn from scratch. It's an application layer that assembles your goal and purpose, your visualization, your cue words, and your segment strategy into one race-specific plan. A pre-race routine is not superstition. It's a way to tell your brain we've done this before, we know what to do: the routine reduces anxiety by replacing uncertainty with familiarity. If you're feeling nervous beforehand, name it (“I'm feeling anxious because I care about this”) rather than trying to eliminate the anxiety: the goal is not calm, it's controlled activation, directed readiness rather than a problem to solve.",
  rehearse: [
    {
      title: "Night before: visualize the plan",
      durationLabel: "part of 10 min",
      body: "Run through the race plan. See yourself executing each segment from your saved Segment Strategy. Include one problem (a bad patch, a tough hill) and see yourself solving it the way you've practiced.",
      source: "Afremow, The Champion's Mind.",
    },
    {
      title: "Night before: cue words and process goals",
      durationLabel: "part of 10 min",
      body: "Review your saved cue words from Self-Talk & Cue Development and say them out loud once. Write down your process goals for tomorrow, not outcome goals: “stay relaxed through mile 10,” “use cue words from mile 18,” not a finishing time.",
      source: "Mack, Mind Gym.",
    },
    {
      title: "Night before: what we're calling a premortem",
      durationLabel: "part of 10 min",
      body: "Write 10 or more specific things that could go wrong tomorrow: cramp at mile 18, going out too fast, rain, a competitor surging at mile 20. For each, write one sentence: what you'll do. Not the perfect response, just a response, rehearsed, so the moment isn't a blank if it happens.",
      source: "Sports Psychology: Poscente.",
    },
    {
      title: "Morning of",
      durationLabel: "5 min",
      body: "Three slow breaths. Say your cue words out loud. One sentence: “today I will [process goal].” If anxiety spikes, use 5-4-3-2-1 grounding: name 5 things you see, 4 you hear, 3 you feel, 2 you smell, 1 you taste, to pull attention from catastrophic thinking back to the present.",
      source: "Marshall & Paterson, The Brave Athlete.",
    },
  ],
  use: "The night before your next key race, go through this routine start to finish, using your own saved purpose statement, cue words, and segment strategy instead of generic examples.",
  reflectPrompt: "Which part of your pre-race routine helped most? Which part would you change next time?",
  reflectExercise:
    "After the race, reread the premortem you wrote the night before. Which of the things you prepared for actually happened, and did your rehearsed response actually help? Update your list for next time rather than starting from a blank page.",
  evidenceClaims: [
    {
      claim: "A consistent pre-race routine can reduce anxiety by replacing uncertainty with a familiar sequence, not by eliminating the anxiety itself.",
      tier: "applied_practice",
      source: "Afremow, The Champion's Mind.",
    },
    {
      claim: "Writing out specific things that could go wrong and a one-sentence response to each, what we're calling a premortem here, is a decision-making technique used well beyond sport, meant to reduce the chance a difficult moment is a total blank.",
      tier: "applied_practice",
      source: "Klein, premortem technique (decision-making literature); Poscente, Sports Psychology.",
    },
    {
      claim: "Reframing pre-competition anxiety as readiness rather than trying to eliminate it is a widely used approach among sport psychology practitioners, distinct from calming techniques aimed at reducing arousal.",
      tier: "applied_practice",
      source: "Marshall & Paterson, The Brave Athlete.",
    },
  ],
  normalization:
    "Pre-race anxiety is common and is not itself a problem to eliminate. Reframing it as readiness, energy to direct rather than a sign something is wrong, is the point of this routine, not a side effect of it.",
  guidance:
    "Champions have routines. They don't leave their mindset to chance.",
  guidanceSource: "Afremow, The Champion's Mind.",
  readDeeperHref: "/sports-psychology",
  readDeeperLabel: "Sports Psychology",
  advanced: {
    title: "Scaling this for a B-race or a workout simulation",
    body: "The same protocol works at smaller scale for a tune-up race or a key simulation workout, not only an A-race.",
    exercises: [
      {
        title: "A shorter version for a lower-stakes day",
        durationLabel: "5 min total",
        body: "Keep the premortem and the process goal, the two steps with the most evidence behind them, and drop the rest if time is short. The point is rehearsing the habit of preparing, not completing every step every time.",
        source: "",
      },
    ],
  },
};

export const RESPONDING_TO_ADVERSITY: MentalRoutine = {
  key: "responding-to-adversity",
  skillKey: "responding-to-adversity",
  name: "Responding to Adversity",
  situation: "Something feels wrong mid-run or mid-race, pain, a negative spiral, exhaustion, and you don't have a clear way to tell what kind of signal it is before deciding what to do.",
  outcome: "A practiced way to name what you're feeling before deciding how to respond, instead of reacting to every kind of discomfort the same way.",
  estimatedMinutes: "Reference toolkit, used during key workouts and races when it gets hard",
  version: "1",
  frequency: "Use during key workouts and races when you hit a rough patch. Practice the bracing and naming steps in training beforehand.",
  hasTrackableAction: false,
  learn:
    "Discomfort is information. Learn to interpret it before deciding how to respond. Four things can feel similar in the moment but call for different responses: expected exertion (ordinary hard effort, the kind training is supposed to produce), temporary discomfort that passes once you adjust something, a negative emotional response (frustration, doubt, fear) that isn't actually about your body, and a possible injury symptom. The first three are what this skill is for. The fourth is not: this skill never encourages ignoring a real injury signal, and performance discomfort should never be confused with a reason to push through one. If something feels like it could be an injury, that calls for stopping and getting it checked, not a mental strategy.",
  rehearse: [
    {
      title: "Brace yourself",
      durationLabel: "before a known hard workout, in training",
      body: "Consciously expect it to be your hardest yet. Say: “this is going to hurt, but no worse than last time.” Bracing reduces perceived effort because the brain isn't surprised. Practice before every key session so it's habitual, never introduced for the first time on race day.",
      source: "Sports Psychology.",
    },
    {
      title: "Load your mantras",
      durationLabel: "before the session",
      body: "Have 2 to 3 growth-mindset phrases ready: “just do the work,” “it doesn't have to happen today,” “check the box and move on.” For when the goal feels threatened.",
      source: "Sports Psychology.",
    },
    {
      title: "Name what you're feeling",
      durationLabel: "when it gets hard",
      body: "Is this controllable pain (ordinary hard effort, use self-talk), overwhelming pain (past technique, reassess pace, not a personal failing), or novelty-fear (the first time feeling this, which tends to shrink once experienced)? Naming it specifically is more useful than “I'm struggling.”",
      source: "Sports Psychology: Emotional Taxonomy.",
    },
    {
      title: "Run the Decision Framework",
      durationLabel: "in order",
      body: "Am I adding effort on top of arousal that's already there? If pushing harder is creating tension, back off to 85 to 90% and let the current carry you. Is my focus too broad? Narrow to one target: a landmark, a split, the next 10 steps. Am I inferring failure, backing off because I can't continue, or because it FEELS like I can't? Most self-elimination is voluntary.",
      source: "Performing Under Pressure.",
    },
    {
      title: "Reframe and use your mantras",
      durationLabel: "ongoing",
      body: "“This is supposed to feel hard. This means I'm doing it right.” If a negative thought is spiraling, use “thank you, but that's not what I'm focused on right now” and return to your pre-chosen focus.",
      source: "",
    },
  ],
  use: "During your next genuinely hard workout, when it gets difficult, name which of the categories it is (expected exertion, temporary discomfort, emotional response, or a possible injury signal) before deciding what to do.",
  reflectPrompt: "What did you name it as, and was your response to it one you'd planned, or improvised in the moment?",
  reflectExercise:
    "Afterward, check your own naming: did what you called expected exertion or temporary discomfort actually behave that way, passing once you adjusted something, or did it keep building regardless of what you tried? That distinction matters more for next time than whether you pushed through.",
  evidenceClaims: [
    {
      claim: "Consciously expecting a hard effort to feel hard (bracing) before it starts can reduce how surprising, and therefore how hard, the effort feels once it does.",
      tier: "applied_practice",
      source: "Sports Psychology.",
    },
    {
      claim: "Distinguishing ordinary hard-effort discomfort from a possible injury signal, and never treating the first as license to ignore the second, is a safety-first framing, not an empirical claim in itself.",
      tier: "coaching_philosophy",
      source: "",
    },
  ],
  guidance:
    "Discomfort is information. Learn to interpret it before deciding how to respond.",
  guidanceSource: "Fitzgerald, How Bad Do You Want It?; Hutchinson, Endure.",
  readDeeperHref: "/performing-under-pressure",
  readDeeperLabel: "Performing Under Pressure",
  advanced: {
    title: "Race-specific adversity scenarios",
    body: "The toolkit above, applied to the specific situations that tend to come up late in a race.",
    exercises: [
      {
        title: "Rehearse: the last miles are falling apart",
        durationLabel: "5 min, in training",
        body: "Don't lose concentration. A lapse costs a place as surely as a physical mistake. Stay relaxed yet strong: tension burns energy the effort doesn't need. Expect competitors to surge; that's tactics, not a crisis, and have a planned response ready. Hold the plan, but stay flexible if the race genuinely calls for it.",
        source: "Sports Psychology.",
      },
      {
        title: "Grade the day afterward",
        durationLabel: "2 min, after",
        body: "Grade the day W or L: was it a real effort, regardless of outcome? Aim for 80 to 90% Ws. Hard rule: never two Ls in a row.",
        source: "Performing Under Pressure.",
      },
    ],
  },
};

export const CONSISTENCY_FOUNDATIONS: MentalRoutine = {
  key: "consistency-foundations",
  skillKey: "consistency-long-term-development",
  name: "Consistency & Long-Term Development",
  situation: "Motivation has dropped, you've missed training, you're comparing yourself to other runners, or you're not sure this is still worth it, and there's no race or coach making you show up.",
  outcome: "A realistic way to think about a missed day or slow progress, plus a specific next step instead of an all-or-nothing restart.",
  estimatedMinutes: "3 to 10 min, whenever it's needed",
  version: "1",
  frequency: "Whenever motivation drops, training gets missed, or progress feels slow. No race, plan, or coach required.",
  hasTrackableAction: false,
  learn:
    "This is the skill for everyone, whether or not you have a race on the calendar, a coach, or a training plan at all. Running stops being sustainable the moment a single missed day starts to feel like proof it isn't working. A few ideas worth holding onto: identity (someone who runs, not someone trying to become a runner) tends to outlast motivation, which comes and goes. Progress is rarely linear, and comparing your training to someone else's is rarely useful. If you're coming back from injury or time off, patience and realistic expectations matter more than pushing to catch up, and your identity as a runner doesn't depend on your current fitness. If you tend to be overly focused on performance already, guilt about easy days or treating a single bad workout as personal failure is the thing to watch for, not a lack of toughness: process orientation, self-compassion, and genuine enjoyment are the corrective here, not more pressure.",
  rehearse: [
    {
      title: "The 3-minute reflection",
      durationLabel: "3 min",
      body: "After a missed or disappointing session: what interrupted your routine? What is actually within your control right now? What's one realistic next step, not a full restart?",
      source: "",
    },
    {
      title: "Gratitude and reframe",
      durationLabel: "a brief reflection you can return to regularly",
      body: "Name one thing you're grateful for about running right now. This is a deliberate reframe from “I have to run” to “I get to run,” not fluff. When a workout goes badly, ask “what did I learn?” not “I'm not fit enough.”",
      source: "Kastor, Let Your Mind Run.",
    },
    {
      title: "Permission to miss",
      durationLabel: "as needed",
      body: "A missed day is not the same as a failed plan. Daily Practice makes the case for sizing a minimum version around your worst day, not your best one, and for compounding over perfection, not a specific streak number. Missing one day doesn't erase progress; what matters is what you do next, not what you missed.",
      source: "Daily Practice.",
    },
    {
      title: "The over-focused-performer check",
      durationLabel: "2 min",
      body: "If you notice guilt about an easy day, constant comparison, or reading a single poor workout as a personal failure: that's a sign to add self-compassion and flexible expectations, not more pressure. A healthier relationship with running includes enjoying it without a measurable goal attached to every run.",
      source: "",
    },
  ],
  use: "After your next missed or disappointing session, do the 3-minute reflection before your next run instead of deciding anything about your training in the moment.",
  reflectPrompt: "What's one thing within your control that you're actually going to do next?",
  reflectExercise:
    "At the end of a rough week, reread your last few 3-minute reflections if you've written any down. A pattern (the same interruption keeps happening, the same next step keeps working) is more useful to notice than judging any single week on its own.",
  evidenceClaims: [
    {
      claim: "Sizing a minimum version of a habit around your worst likely day, rather than a best-case day, and treating an occasional missed day as expected rather than as a failure, is an editorial principle this site uses for sustaining a practice, not a specific finding from a study.",
      tier: "coaching_philosophy",
      source: "Daily Practice.",
    },
    {
      claim: "A regular gratitude practice and reframing a bad outcome as something to learn from, rather than as evidence of inadequacy, is a personal account from one elite athlete's own training philosophy, not a controlled finding.",
      tier: "coaching_philosophy",
      source: "Kastor, Let Your Mind Run.",
    },
  ],
  normalization:
    "A missed day is data, not a verdict. The goal is a sustainable practice you can return to, not a perfect one you eventually abandon.",
  minimumVersion:
    "On a day everything else feels like too much, the 3-minute reflection alone is enough: what interrupted your routine, what's within your control, and the next realistic step.",
  guidance:
    "Running should be something you get to do, not only something you have to do. The goal is compounding, not perfection.",
  guidanceSource: "Kastor, Let Your Mind Run; Daily Practice.",
  readDeeperHref: "/daily-practice",
  readDeeperLabel: "Consistency & Daily Practice",
  guidedPractice: {
    intro: "The 3-minute reflection, for after a missed or disappointing session. No need to finish it today or every day; use it whenever it's useful.",
    estimatedMinutes: "3 min",
    steps: [
      {
        title: "What interrupted your routine?",
        body: "Nothing to fix yet, just name it. A missed day is data, not a verdict.",
        inputKind: "text",
        inputLabel: "What happened",
        inputPlaceholder: "e.g. work ran late and I skipped the easy run",
      },
      {
        title: "What's within your control right now?",
        body: "Not what you wish were true, what's actually within your control today.",
        inputKind: "text",
        inputLabel: "Within your control",
        inputPlaceholder: "e.g. I can still get the next run in tomorrow morning",
      },
      {
        title: "What's one realistic next step?",
        body: "Not a full restart, one specific, realistic thing.",
        inputKind: "text",
        inputLabel: "Next step",
        inputPlaceholder: "e.g. lay out my shoes tonight",
      },
    ],
  },
};

// Order matches MENTAL_SKILLS (skills.ts) exactly -- the one canonical
// sequence every surface uses: the index, the coach's assignment picker,
// and the athlete detail page. Fix 4 (naming/ordering consistency):
// these two arrays previously disagreed (Segment Strategy before
// Attentional Control here, Consistency near the end), which meant the
// coach-facing order never matched the athlete-facing one.
export const MENTAL_ROUTINES: MentalRoutine[] = [
  GOAL_PURPOSE_SETTING,
  VISUALIZATION_PRACTICE,
  SELF_TALK_CUE_DEVELOPMENT,
  THOUGHT_REGULATION_IF_THEN,
  ATTENTION_PRESENT_MOMENT,
  SEGMENT_STRATEGY,
  RACE_PREPARATION,
  RESPONDING_TO_ADVERSITY,
  CONSISTENCY_FOUNDATIONS,
];

/** "Introduction + Practical" or "Introduction + Practical + Advanced" -- one shared wording for both the index cards and the detail page, so depth is never described two different ways (fix 7). Introduction always applies: it lives at the skill level (skills.ts), reachable from every routine's own page via its skill link. */
export function depthLabel(routine: MentalRoutine): string {
  return routine.advanced ? "Introduction + Practical + Advanced" : "Introduction + Practical";
}

export function getMentalRoutine(key: string): MentalRoutine | null {
  return MENTAL_ROUTINES.find((routine) => routine.key === key) ?? null;
}

export function getMentalRoutineForSkill(skillKey: string): MentalRoutine | null {
  return MENTAL_ROUTINES.find((routine) => routine.skillKey === skillKey) ?? null;
}
