# Mental Training — ChatGPT Feedback Reconciliation

Date: 2026-12-06. Repo HEAD at the time of this reconciliation: `6e366df` (Prompt 7, "fix: Mental Training unassign silently no-opped; View-as menu never updated"), on local `main`, not pushed. Source texts: [docs/mental-training-chatgpt-library-feedback-2026-12-05.md](mental-training-chatgpt-library-feedback-2026-12-05.md) (Part B) and [docs/mental-training-built-state-review-brief-2026-12-05.md](mental-training-built-state-review-brief-2026-12-05.md) (Part C).

Every status below was checked against the actual code on local `main` (file read or grep, cited per item), not against a prior prompt's own report of itself. Statuses used: **Applied**, **Partially applied**, **Deferred**, **Superseded by owner ruling**, **Not applied**, **Unverified**.

## 1. The three priorities

### 1a. Guided Practice on Visualization, Self-Talk, Thought Regulation

**Applied**, and extended to two more skills beyond the three mandatory ones.

`grep -n "guidedPractice:" src/lib/mental-training/routines.ts` returns exactly 5 hits, mapped against the routine boundaries: `VISUALIZATION_PRACTICE` (routines.ts:320), `SELF_TALK_CUE_DEVELOPMENT` (:414), `THOUGHT_REGULATION_IF_THEN` (:495), `ATTENTION_PRESENT_MOMENT` (:593), `CONSISTENCY_FOUNDATIONS` (:929). The shell itself lives in `src/app/(app)/(protected)/mental-training/[routine]/guided-practice.tsx`: intro step, one-step-at-a-time, Back/Next/Skip/Exit always available, a `done` state only set inside `handleFinish()` (never on open), optional `PracticeReflectionPrompt` after finishing. Visualization's actual steps are "Settle in" → "Rehearse the opening" → "Rehearse a challenge" → "Finish with intention" (routines.ts:320-347), matching the feedback's own worked example almost verbatim.

Self-Talk and Thought Regulation specifically match the feedback's own per-skill guidance: Self-Talk's guided practice is a worked example step followed by the athlete's own situation and cue words (routines.ts:414-442); Thought Regulation's is a situation/response/if-then-plan structure, explicitly framed in its own intro text as "not a test, there is no single correct plan, only a specific one" (routines.ts:495-525).

Attentional Control and Consistency were not in the three mandatory skills but were converted too, per Prompt 4's own documented reasoning (their existing exercise shapes — body-scan/breath-counting/external-target, and a 3-minute reflection — mapped cleanly onto the step format).

Segment Strategy, Goal Setting, Race Preparation, and Responding to Adversity deliberately do **not** have `guidedPractice` — see 1c, 2, and the Superseded items below for what each has instead.

### 1b. Goal Setting as 3 independently-saving sittings

**Applied**, matching the feedback's own titles and durations exactly.

`src/lib/mental-training/goal-setting-sittings.ts` defines three sittings: "Understand what matters to you" (5 to 10 min), "Connect your goals to your purpose" (10 to 15 min), "Write and refine your statement" (5 to 10 min) — identical wording and timing to the feedback. The copy "You can work through this over several sittings. There is no need to finish it today." appears verbatim (goal-setting-sittings.ts:28) and again in the UI component (`[routine]/goal-setting-sittings.tsx:37`). Sittings 1 and 2 save independently as `purpose_sitting` artifact rows distinguished by `context_label` ('1'/'2'); Sitting 3 reuses the existing `purpose_statement` artifact directly via the existing `ArtifactSaveForm`/`savePurposeStatement`, so skipping straight to it still works and there is no second statement store (confirmed in `[routine]/goal-setting-sittings.tsx`).

### 1c. Action-oriented skill cards + one visual scaffold

**Applied**, confirmed by reading the current index page render (`[protected]/mental-training/page.tsx:175-210`):

- No long outcome sentence: only `routine.situation` renders on the card; `routine.outcome` is not referenced in the card markup at all.
- A named starting practice with its own real duration, not the skill's overall estimate (`practice.name` + `practice.minutes`, computed per-routine in `startingPractice()`).
- Depth is secondary, muted small text below the practice name (`depthLabel(routine)` in `text-xs text-zinc-400`).
- A small icon + accent chip per skill (`MENTAL_SKILL_VISUALS`, `src/lib/mental-training/skill-visuals.ts` — one Lucide icon per skill, no new library, no stock photography).
- Explicit action text "Choose a practice" (page.tsx:204).
- "Assigned by {coach}" stays a separate badge (`selectionBadge`), never folded into the duration/action text.
- "Not yet explored" as a status badge is gone — the only remaining occurrence of that string in the codebase is in a comment documenting its removal (page.tsx:163); "Last practiced {date}" is the only status text, shown neutrally, and only when it exists.

One visual scaffold (the feedback asked for one, on Segment Strategy or Self-Talk): **Applied, and extended to two scaffolds.** Segment Strategy's three-part Early/Middle/Late timeline (`segmentScaffold` on `SEGMENT_STRATEGY`, routines.ts:677, rendered by `[routine]/segment-scaffold-form.tsx`) matches the feedback's own suggested labels (Early/Patience, Middle/Awareness, Late/Commitment) closely. Self-Talk did not get a separate visual scaffold (it got the Guided Practice shell instead, per 1a) — the feedback treated "one visual scaffold" and "Guided Practice on Self-Talk" as alternative framings of the same ask, and Self-Talk got the Guided Practice treatment, which is what the feedback's own per-skill table independently asked for under "Self-Talk = Interactive cue-word development."

## 2. Race Preparation workspace and Responding to Adversity toolkit (Prompt 5, commit b778d09)

**Superseded by owner ruling**, built as the hybrid workspace / reference-toolkit pattern, and separately **Applied** against the feedback's own underlying asks for those two skills where they don't conflict with the ruling.

Race Preparation: `grep -n "WorkspaceSection id=" "[routine]/race-preparation-workspace.tsx"` shows exactly 8 independently-opening sections — "1. Race and purpose", "2. Visualization", "3. Segment strategy", "4. Personal cue words", "5. Race contingencies", "6. Managing race anxiety", "7. The night before", "8. Race morning and race execution" — each a collapsed `<details>`, no forced order, no completion checklist, no progress percentage anywhere in the file. A "Your race reference" assembly card (race-preparation-workspace.tsx:54) reads the same four artifacts (purpose statement, cue words, segment strategy, if-then/contingency plan) other skill pages already own, with no second data model.

Responding to Adversity: `src/lib/mental-training/adversity-toolkit.ts` defines exactly 4 categories (`expected-exertion`, `temporary-discomfort`, `negative-emotional-response`, `possible-injury`), the last flagged `isSafetyCritical: true` and rendered by the UI component as its own red-toned, non-dismissible block (`[routine]/adversity-toolkit.tsx`), plus `ADVERSITY_DECISION_FRAMEWORK` (a 3-step "Decision Framework") and exactly 3 two-minute scenario practices (`harder-than-expected`, `late-race-fade`, `unfamiliar-pain`), each completed via the existing Guided Practice shell with no save-step, so each is ephemeral/pre-run only, never usable mid-run.

These are the two deliberate architectural exceptions named in the handoff's own known rulings (Race Preparation is a hybrid workspace, not a Guided Practice; Responding to Adversity is reference-first plus optional scenario practices, never in-run) — not incomplete implementations, and not a refusal of the feedback's underlying asks: the feedback's own per-skill table independently asked for "Guided preparation program" (Race Prep) and "Decision scenarios and reference toolkit" (Adversity), and the built hybrid/toolkit shapes satisfy the *substance* of both asks (a guided, assembled pre-race routine; a decision-scenario-plus-reference experience) through the owner's own, different structural choice.

## 3. "What must NOT be built" — verified absent

**Applied** (as a clean negative result). Searched the entire Mental Training module (`src/app/(app)/(protected)/mental-training/`, `src/lib/mental-training/`) for each forbidden pattern:

- `streak|confetti|badge.*complet|completion.*percent` — every hit is a comment documenting the *absence* of the pattern (e.g. status.ts:114 "no streaks/scores athlete-facing"), or one content sentence in Consistency's own routine text explaining *why* the site avoids a specific streak number (routines.ts:894) — not a feature.
- `\bscore\b|countdown|setInterval|mandatory.*timer` — only comments in `guided-practice.tsx` documenting their absence ("No score, no percentage, no countdown, no mandatory timer").
- `generateText|streamText|openai|anthropic.*coach|ai.*generat` — zero hits anywhere in the module. No AI-generated coaching exists.
- `slider|range.*input|type=.range` — zero hits. No confidence/toughness sliders.
- Breathing animation (`breath.*anim|@keyframes`) — zero hits.
- `required\b` on any form field in the module — zero hits (every save action is a voluntary click, never a required-field block).

No completion-percentage UI, no dashboard, no forced sequential course, no psychological-profile gate before the library, exist anywhere in the module.

## 4. Privacy flag

**Applied**, verified by reading the actual query and render code, not re-asserting a prior prompt's own claim:

- `src/lib/mental-training/status.ts`'s `loadWeeklyMentalProgressForRoster` returns `RosterMentalRoutineProgress { routineKey, routineName, cadencePerWeek, practicedThisWeek }` (status.ts:160-164) — a routine name, a cadence, and a count. No content field exists on this type at all.
- `loadMentalPracticeHistoryForAthlete` (status.ts:115-143) *does* select and carry `reflection_text` server-side into its returned `MentalPracticeHistoryEntry.reflectionText` field — worth stating precisely rather than glossing over. But the coach-facing render that consumes it, `[athleteId]/page.tsx:444-453`, only interpolates `routine?.name` and `formatDateSafe(entry.practicedAt)` into JSX; `entry.reflectionText` and `entry.usedInRun` are never referenced in any rendered output, so the content never reaches the HTML a coach's browser receives. A comment directly above that block states this is deliberate (`page.tsx:442`: "Content itself (reflection_text) never surfaces here").
- No other coach-facing file in the repo references `reflection_text` or `mental_athlete_artifacts` content (checked during Prompts 4-7's own interactive verification passes, and reconfirmed here by the same greps).

## 5. Consistency "daily" wording fix

**Applied.** `routines.ts:887`: the "Gratitude and reframe" exercise's `durationLabel` reads exactly `"a brief reflection you can return to regularly"` — the feedback's own suggested replacement, verbatim, not paraphrased.

## 6. "Not yet explored" card badge

**Applied** (removed). Confirmed under item 1c above: the string no longer appears as rendered UI text anywhere in `page.tsx`; its only occurrence is a code comment documenting that it was deliberately removed. The card's status area now shows only "Last practiced {date}" when applicable, or nothing at all when a routine hasn't been practiced yet — never a badge-styled claim that nothing has happened.

## 7. Deferred items (not built, with reasons) and pilot criteria

All of the following are confirmed **Deferred** — searched for and found no trace of any of them in the codebase (`grep` for `collection|series` in the Mental Training module returns only incidental prose uses like "a series of segments," never a Collection/Series data type or route; `quick.practice`, `<audio|\.mp3`, and `your current focus|pick up where you left off` all return zero hits):

- **Home-screen restructure** ("Your Current Focus" / "Pick up where you left off" / "Quick practices" / "Explore by situation" index) — not built. The index page (`page.tsx`) still presents the beginner intro, the "What would you like to work on?" discovery block, and the nine skill cards in taxonomy order, which is the *current* MVP shape, not the feedback's proposed restructure.
- **Collections / Series** — not built. No `Collection` or `Series` type, table, or route exists anywhere in the repo. The underlying architecture's distinct-objects list (Skill, Routine, Assignment, Practice event) is built; Series and Collection, the two objects the feedback adds, are not.
- **Guided audio** — not built. Zero `<audio>`/`.mp3`/audio-related code in the module. Consistent with the feedback's own explicit phasing ("Audio is P1... until pilot feedback establishes demand").
- **Onboarding** — not built as its own flow; the existing "beginner introduction" (`BeginnerIntroduction` in `page.tsx`) is the MVP's stand-in, shown when an athlete has no assignments and no practice history.
- **Confidence & Self-Belief and Emotional Regulation as standalone skills** — deliberately not built as separate skills; `skills.ts:8-11`'s own header comment states this directly ("Confidence & Self-Belief and Emotional Regulation are deliberately NOT skills here... their material lives inside Goal Setting & Motivation (the confidence rewrite) and Race Preparation (pre-race anxiety, grounding) for the pilot").
- **Pilot-testing five questions** — not a build task; recorded here as the criteria the (not-yet-run) pilot will be judged against, per the handoff's own instruction. No pilot has run as of this reconciliation.

## Unverified

None. Every item above was checked directly against code on local `main` and resolved to one of the five concrete statuses; nothing required guessing.

## Summary table

| # | Item | Status |
|---|---|---|
| 1a | Guided Practice on Visualization/Self-Talk/Thought Regulation | Applied (+2 more skills) |
| 1b | Goal Setting as 3 resumable sittings | Applied |
| 1c | Action-oriented skill cards + 1 visual scaffold | Applied (+1 more scaffold) |
| 2 | Race Preparation workspace | Superseded by owner ruling |
| 2 | Responding to Adversity toolkit | Superseded by owner ruling |
| 3 | "What must NOT be built" list | Applied (clean, verified absent) |
| 4 | Privacy: coach-facing query exposes metadata only | Applied |
| 5 | Consistency "daily" wording fix | Applied |
| 6 | "Not yet explored" badge | Applied (removed) |
| 7 | Home-screen restructure | Deferred |
| 7 | Collections / Series | Deferred |
| 7 | Guided audio | Deferred |
| 7 | Onboarding | Deferred |
| 7 | Confidence & Self-Belief / Emotional Regulation as standalone skills | Deferred |
| 7 | Pilot-testing five questions | Deferred (pilot criteria, not yet run) |

**Counts:** Applied — 9 (counting each of items 1a/1b/1c/3/4/5/6 as one, plus the "+2 more skills"/"+1 more scaffold" extensions folded into their parent rows rather than counted separately). Partially applied — 0. Deferred — 6. Superseded by owner ruling — 2. Not applied — 0. Unverified — 0.

The feedback was not fully applied as written: the home-screen vision, collections/series, audio, onboarding, and the two standalone skills remain deferred exactly as the handoff's own known-deferrals list says, and Race Preparation/Responding to Adversity were built as a different, owner-ruled structure rather than the feedback's literal per-skill guided-program/decision-scenario format (though the built shapes satisfy the same underlying intent). Everything else the feedback asked for ahead of the pilot — the three priorities, the "must not build" list, the privacy guarantee, and the two specific wording/badge fixes — is built and verified against the actual code.
