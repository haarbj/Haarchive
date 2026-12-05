import type { GuidedPracticeScript } from "@/lib/mental-training/routines";

// Prompt 5 Section 2: Responding to Adversity becomes a reference-first
// toolkit (quick retrieval and interpretation during a hard moment),
// not a linear Guided Practice. The four categories below restructure
// RESPONDING_TO_ADVERSITY's own existing "learn" paragraph (routines.ts)
// into something scannable mid-run rather than prose to read start to
// finish -- same content, reorganized, not new advice. The safety
// distinction (the fourth category) is never buried: see the
// isSafetyCritical flag, which the toolkit component renders as its own
// visually distinct, non-dismissible block.

export type AdversityCategory = {
  key: "expected-exertion" | "temporary-discomfort" | "negative-emotional-response" | "possible-injury";
  label: string;
  description: string;
  whatToDo: string;
  isSafetyCritical?: boolean;
};

export const ADVERSITY_CATEGORIES: AdversityCategory[] = [
  {
    key: "expected-exertion",
    label: "Expected exertion",
    description: "Ordinary hard effort, the kind training is supposed to produce. It feels bad because the work is genuinely hard, not because anything is wrong.",
    whatToDo: "Brace for it rather than being surprised by it, use a pre-chosen mantra, and narrow your focus to one target (a landmark, a split, the next 10 steps).",
  },
  {
    key: "temporary-discomfort",
    label: "Temporary discomfort",
    description: "A specific, adjustable discomfort, a side stitch, tight calves, a shoe rubbing, that tends to pass once you change something.",
    whatToDo: "Make the one adjustment that actually addresses it (pace, form, breathing, gear), then reassess. If it resolves, it was this category. If it doesn't, reconsider which category you're actually in.",
  },
  {
    key: "negative-emotional-response",
    label: "Negative emotional response",
    description: "Frustration, doubt, or fear that isn't actually about your body, often triggered by a split you didn't want to see or a competitor pulling away.",
    whatToDo: "Name it specifically (\"this is frustration, not my legs failing\"), acknowledge it without arguing with it, and return to your pre-chosen focus rather than deliberating mid-effort.",
  },
  {
    key: "possible-injury",
    label: "Unexpected physical symptoms or possible injury",
    description: "A sharp, localized, or unfamiliar pain that doesn't resemble ordinary effort or an adjustable discomfort, or any symptom that genuinely worries you.",
    whatToDo: "Stop and get it checked. This is never something a mental strategy, a mantra, or pushing through is the right response to. When in doubt, treat it as this category, not the others.",
    isSafetyCritical: true,
  },
];

export const ADVERSITY_DECISION_FRAMEWORK = {
  title: "The Decision Framework",
  steps: [
    "Am I adding effort on top of arousal that's already there? If pushing harder is creating tension, back off to 85 to 90% and let the current carry you.",
    "Is my focus too broad? Narrow to one target: a landmark, a split, the next 10 steps.",
    "Am I inferring failure, backing off because I genuinely can't continue, or because it FEELS like I can't? Most self-elimination from a hard effort is voluntary, not physically forced.",
  ],
  source: "Performing Under Pressure.",
};

export type AdversityScenario = {
  key: string;
  title: string;
  script: GuidedPracticeScript;
};

// Two to three short scenario practices, completed before the athlete
// ever encounters the situation (never requiring interaction with the
// platform during a run), each in the same situation / information /
// response shape the prompt specifies. None saves a persistent artifact
// -- there's nothing here that needs to outlive the practice itself, so
// Finish uses the plain "mark practiced" fallback (no saveStep), the
// same pattern Consistency & Long-Term Development already uses for its
// own ephemeral reflection. Each still records its own practice event
// for responding-to-adversity on completion.
export const ADVERSITY_SCENARIOS: AdversityScenario[] = [
  {
    key: "harder-than-expected",
    title: "Your workout feels harder than expected",
    script: {
      intro: "A short scenario, about 2 minutes. There's no single correct answer here, only a specific one.",
      estimatedMinutes: "2 min",
      steps: [
        {
          title: "The situation",
          body: "You're partway into a workout that's supposed to feel manageable, and it already feels much harder than it should at this pace or effort.",
          inputKind: "none",
        },
        {
          title: "What might be happening?",
          body: "Consider: heat, poor sleep, a heavier training week, running on tired legs from yesterday, or simply a day where the same effort feels harder for no single identifiable reason. It's rarely one dramatic cause.",
          inputKind: "none",
        },
        {
          title: "What's a reasonable response?",
          body: "Write what you'd actually do: adjust the target pace to match today's effort, shorten the workout and keep the intent, or finish by feel rather than the number on your watch.",
          inputKind: "text",
          inputLabel: "Your response",
          inputPlaceholder: "e.g. shift to effort-based pacing for the rest of the workout and reassess at the next interval",
        },
      ],
    },
  },
  {
    key: "late-race-fade",
    title: "The last miles of a race are falling apart",
    script: {
      intro: "A short scenario, about 2 minutes.",
      estimatedMinutes: "2 min",
      steps: [
        {
          title: "The situation",
          body: "Late in a race, your pace is dropping, your form is breaking down, and the finish still feels far away.",
          inputKind: "none",
        },
        {
          title: "What might be happening?",
          body: "Consider: genuine late-race fatigue (expected exertion), a specific adjustable issue (temporary discomfort), a mental spiral after seeing a slower split (negative emotional response), or a real physical warning sign (possible injury). Which one does this actually sound like?",
          inputKind: "none",
        },
        {
          title: "What's a reasonable response?",
          body: "Write a specific response for the category you landed on: a cue word and a narrowed focus for fatigue, one concrete adjustment for discomfort, or stopping to assess for anything that sounds like an injury signal.",
          inputKind: "text",
          inputLabel: "Your response",
          inputPlaceholder: "e.g. narrow focus to the runner just ahead, repeat my cue word, hold form for 30 seconds before deciding anything",
        },
      ],
    },
  },
  {
    key: "unfamiliar-pain",
    title: "You notice a pain that doesn't feel like your usual effort",
    script: {
      intro: "A short scenario, about 2 minutes. This one is about the safety distinction specifically.",
      estimatedMinutes: "2 min",
      steps: [
        {
          title: "The situation",
          body: "Mid-run, you notice a sharp, localized, or unfamiliar pain, different from the general fatigue or discomfort you'd normally expect at this point.",
          inputKind: "none",
        },
        {
          title: "What might be happening?",
          body: "This is the one category where the right move isn't a mental strategy. A sharp, localized, or unfamiliar pain is treated as a possible injury signal until you know otherwise, not as something to push through or reframe.",
          inputKind: "none",
        },
        {
          title: "What's a reasonable response?",
          body: "Write what stopping and checking actually looks like for you: easing to a walk, stopping outright, or ending the session early to get it assessed. The point of rehearsing this now is so it's not a decision you're making for the first time mid-run.",
          inputKind: "text",
          inputLabel: "Your response",
          inputPlaceholder: "e.g. stop, walk the remaining distance home, and check in with my PT if it's still there tomorrow",
        },
      ],
    },
  },
];
