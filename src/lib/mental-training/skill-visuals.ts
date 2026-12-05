import type { LucideIcon } from "lucide-react";
import { CalendarCheck, Eye, Flag, Focus, GitBranch, LifeBuoy, MessageCircle, Milestone, Target } from "lucide-react";

import type { MentalSkillKey } from "@/lib/mental-training/skills";

// Priority 3's "one simple icon per skill" (reusing the existing icon
// set, no new library). Same icon + accent-chip pattern as
// CATEGORY_VISUALS (src/lib/category-visuals.ts) and TOOL_VISUALS,
// confined to a small chip rather than a full-card wash. All nine share
// the Psychology domain's own accent pair (the same pink used for
// `psychology` in CATEGORY_VISUALS) since every one of these skills lives
// under that one domain -- the icon is what distinguishes a card, not a
// new color per skill.
const PSYCHOLOGY_ACCENT = { accentFrom: "#f472b6", accentTo: "#db2777" };

export const MENTAL_SKILL_VISUALS: Record<MentalSkillKey, { icon: LucideIcon } & typeof PSYCHOLOGY_ACCENT> = {
  "goal-setting-motivation": { icon: Target, ...PSYCHOLOGY_ACCENT },
  "visualization-imagery": { icon: Eye, ...PSYCHOLOGY_ACCENT },
  "self-talk-cue-development": { icon: MessageCircle, ...PSYCHOLOGY_ACCENT },
  "thought-regulation-if-then-planning": { icon: GitBranch, ...PSYCHOLOGY_ACCENT },
  "attentional-control": { icon: Focus, ...PSYCHOLOGY_ACCENT },
  "segment-strategy": { icon: Milestone, ...PSYCHOLOGY_ACCENT },
  "race-preparation": { icon: Flag, ...PSYCHOLOGY_ACCENT },
  "responding-to-adversity": { icon: LifeBuoy, ...PSYCHOLOGY_ACCENT },
  "consistency-long-term-development": { icon: CalendarCheck, ...PSYCHOLOGY_ACCENT },
};
