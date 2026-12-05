import type { MentalEvidenceClaim } from "@/lib/mental-training/routines";

// Prompt 5 Section 1: Race Preparation becomes a hybrid workspace, not a
// single linear routine. Most of its content already existed on
// RACE_PREPARATION (routines.ts) as a flat Learn/Rehearse page; the
// workspace component (race-preparation-workspace.tsx) pulls that same
// content apart into eight independently accessible pieces rather than
// duplicating it here. The one genuinely new piece of content this
// prompt asks for is Managing Race Anxiety, written below to the same
// evidence-tier and scope-boundary rules as every other routine in this
// codebase (routines.ts's own header comment and CLAUDE.md section 5).

export const RACE_ANXIETY_LEARN =
  "Pre-race anxiety is close to universal among competitive runners, not a sign that something is wrong or that you aren't ready. The usual instinct is to try to calm down, to get rid of the nervous feeling before it gets rid of you. A different approach, with real support behind it, is relabeling the same physical sensation (quickened heartbeat, a tight stomach, restlessness) as excitement rather than fear. The sensation itself barely changes; what changes is what you decide it means, and that decision affects how you perform under it.";

export const RACE_ANXIETY_EVIDENCE: MentalEvidenceClaim[] = [
  {
    claim:
      "Telling yourself \"I am excited\" rather than \"I am calm\" or \"I am anxious\" before a stressful performance task improved performance on a range of tasks, likely because reappraising arousal as excitement keeps it classified as an opportunity-focused state rather than a threat-focused one.",
    tier: "promising",
    source: "Brooks, Journal of Experimental Psychology: General (2014).",
  },
  {
    claim:
      "Slow, controlled breathing with a longer exhale than inhale is associated with reduced physiological arousal, which is why it shows up across sport psychology guidance as a way to settle the body before a nervous moment, not only running-specific advice.",
    tier: "applied_practice",
    source: "Sports Psychology.",
  },
  {
    claim:
      "Reframing pre-competition nerves as readiness, rather than a problem to eliminate, is a widely used approach among sport psychology practitioners, distinct from relaxation techniques aimed at reducing arousal itself.",
    tier: "coaching_philosophy",
    source: "Marshall & Paterson, The Brave Athlete.",
  },
];

export const RACE_ANXIETY_PRACTICE =
  "Next time you notice pre-race nerves building, try naming the sensation out loud or in your head as excitement rather than anxiety or calm (\"I'm excited\"), and pair it with two or three slow breaths, exhaling longer than you inhale. You're not trying to make the feeling go away. You're changing what you call it.";

export const RACE_ANXIETY_SCOPE_BOUNDARY =
  "This is performance anxiety management, meant for the ordinary nervousness that comes with caring about a race. It is not mental healthcare and isn't a substitute for it. If anxiety is severe, persistent well beyond race day, or interfering with daily life rather than just the hours before a start line, that's a reason to talk to a mental health professional, not a sign this routine needs to work harder.";
