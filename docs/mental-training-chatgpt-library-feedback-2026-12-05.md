# Part B — ChatGPT library feedback (verbatim, Dec 5, 2026)

Source: ChatGPT's response to the built-state review brief (Part C). This file is the durable record; the build spec derived from it is Prompt 4. Brody ruled Dec 5: build the three priorities now.

## Direction

Make Mental Training feel like a curated mental performance library, similar in content organization to Headspace and Hallow — borrowing their content architecture, guided-session format, collections, and discovery experience, NOT their identity as meditation apps. Skills remain the underlying educational taxonomy; practices become the primary consumable experiences.

## Content architecture (four types)

- **Programs / Series** — multi-session, intentional progression, each session builds on the previous one. Examples: Building Your Mental Approach to Racing; Developing Personal Cue Words; Becoming More Consistent; Learning to Visualize Your Running; Preparing for Difficult Workouts.
- **Individual Practices** — standalone, one focused mental exercise, independently useful. Examples: Set an Intention for Today's Run; Rehearse a Difficult Workout; Create Your Personal Cue Words; Reset Your Attention; Reflect on a Difficult Run; Visualize Your Race Start.
- **Collections** — curated groups of related practices around a situation; no required order. Examples: Before Your Run; During Your Run; After Your Run; Race Week; Difficult Training Days; Returning to Running.
- **Quick Practices** — 1–5 minutes, useful right now. Examples: one-minute pre-run intention; short attentional reset; cue-word reminder; brief post-run reflection.

Series vs collection matters: a series has intentional progression; a collection is a useful grouping. A standalone practice needs neither.

## Home screen vision (DEFERRED — not in Prompt 4)

Index should help someone decide what to do, not present nine skills as the whole screen: "Your Current Focus" (e.g. prepare for next key workout, 5 min, Start practice), "Pick up where you left off", "Quick practices" (Set an intention 2 min, Reset your attention 3 min, Choose a cue word 5 min, Reflect on a run 2 min), "Explore by situation" (struggling to stay consistent, nervous about a race, workouts getting difficult), then "Explore mental skills" (the nine). Beginner intro retained as the entry experience for someone with no assignments, alongside an easy route into Consistency.

Note: "next key workout" focus implies schedule integration the MVP doesn't have yet — the pilot version should be coach assignment or last-practiced skill.

## Individual practice experience

A practice gets its own experience, not a section of a long page. Example (Visualize Your Next Workout, 6 min): what you'll work on; the experience in steps (Settle in → Rehearse the opening → Rehearse a challenge → Finish with intention); after the practice, one optional note ("What is one thing you want to remember during the workout?") and Finish practice. Format follows the skill:

| Skill | Best experience format |
|---|---|
| Goal Setting | Guided reflection and saved personal artifact |
| Visualization | Guided audio or written imagery script |
| Self-Talk | Interactive cue-word development |
| Thought Regulation | Scenario-based exercises |
| Attentional Control | Short guided attention exercises |
| Segment Strategy | Interactive workout or race segmentation |
| Race Preparation | Guided preparation program |
| Responding to Adversity | Decision scenarios and reference toolkit |
| Consistency | Reflection and sustainable habit exercises |

Do not turn everything into audio because Headspace/Hallow are audio-first. Audio is P1; the text-based guided experience should be built so it can later accept an audio version of the same script.

## Collections (P1 content work — not in Prompt 4)

Bridge between the nine-skill taxonomy and situations runners recognize; solves the Needs Map pain point (users know they're struggling but not which skill they need). Examples: Before, During & After Your Run; The Difficult Workout Collection; The Race Preparation Collection; The Consistency Collection; The Returning Runner Collection; The Mental Reset Collection. Start with a small number of excellent collections and series, not a huge library (e.g. three collections + two series over 40 generic tracks).

## Underlying architecture (unchanged)

Distinct objects: Skill (capability being developed); Routine/practice definition (repeatable activity); Series (intentional sequence); Collection (curated group); Assignment (what a coach/athlete was asked to practice); Practice event (one occurrence). Hallow's "Routine" means a customizable schedule — Haarchive keeps its existing meaning (routines are the assignable/practicable units). Series and collections start as curated groupings of existing content, not new backend systems.

## What to borrow / not borrow

- Headspace: standalone sessions vs multi-part courses, short practices, clear durations, sport-specific categories (competition, concentration, motivation, recovery, rehabilitation, communication, training).
- Hallow: themed collections, featured content, discoverability, grouping into recurring routines; its session-vs-collection distinction.
- Deliberately NOT copied: streak-based engagement (Hallow prayer streaks). Haarchive avoids streaks, punitive reminders, completion scores. Use instead: Recent practice; Continue your development; Suggested for your next run; Your current focus; Practices you've saved.

## Phasing

- MVP: nine skills, individual guided practices, beginner introduction, situation-based discovery, simple curated collections, coach assignments.
- P1: guided audio, more multi-session series, richer collections, saved practice playlists, contextual recommendations.
- P2: personalized programs, more advanced audio, user-created routines, sophisticated recommendations, longitudinal insights.

## The assessment: why it feels like an article

Five reasons: (1) all four learning stages are one continuous document, not distinct experiences; (2) exercises are presented as content, not activities (a heading + paragraphs still reads as an article even when it says "Rehearse"); (3) no obvious transition from understanding to doing; (4) interactions are mostly administrative (save a field, click Mark practiced); (5) no beginning or ending — the page is open-ended.

Worst pages: Goal Setting & Motivation (Statement of Purpose ~30 min across 2–3 sittings inside a 15–45 min skill page — the athlete can't tell what one sitting accomplishes, and the commitment looks larger than the activity); Visualization second (can read about imagery without practicing it).

## Guided Practice (the core pattern)

Reusable component: (1) short intro explaining the purpose; (2) one focused instruction/prompt at a time; (3) opportunity to perform the activity; (4) natural finish; (5) optional reflection or saved artifact; (6) practice event recorded when the relevant action occurs. The interaction may be as simple as reading a prompt, pausing to think, writing a response, saving it — the difference is active participation, not passive consumption. Optional step-through, not forced: move forward/back, skip a step, exit anytime, read complete instructions if preferred, return to overview. Opening a practice must NOT create a practice event. End with the existing optional reflection ("Did you use this during your run?") — an application question, not a score.

Per-skill recommended experiences (see table above; details in Prompt 4 §4): Self-Talk = worked example + cue builder (teach motivational vs instructional self-talk; don't imply negative thoughts must always be replaced); Thought Regulation = If-Then plan (structured situation-response, not a test with a correct answer); Segment Strategy = visible structure (Early Patience / Middle Awareness / Late Commitment, select focus per segment, save the strategy).

### Skill page structure: overview + guided practice

- **Skill Overview**: understand the topic and choose what to do. Shows the practice list first (each with time + Start practice), then Understand the skill / Introduction / saved strategies / evidence — progressive disclosure for longer educational content.
- **Guided Practice**: the focused experience when a practice is selected.

## Visuals and audio priorities

P0: simple visual scaffolds; worked examples and scenario interactions. P1: optional guided audio. P2: larger media library. Minimum meaningful visual per skill: Goal Setting — goal ladder / structured purpose worksheet; Visualization — optional imagery scene or sequence illustration; Self-Talk — situation → thought → response example; Thought Regulation — If-Then structure; Attentional Control — attention-switching illustration; Segment Strategy — three-part workout/race timeline; Race Preparation — race-day timeline; Responding to Adversity — decision tree separating forms of discomfort; Consistency — obstacle → controllable response → next step. No generic stock photos; visuals explain or organize. Visualization is the clearest audio candidate; one excellent 5-min recording beats 20 generic tracks. No ambient music, sound effects, or full audio pipeline until pilot feedback establishes demand.

## Goal Setting sittings

Break the Statement of Purpose into three sittings, each saving independently: Sitting 1 "Understand what matters to you" (~5–10 min); Sitting 2 "Connect your goals to your purpose" (~10–15 min); Sitting 3 "Write and refine your statement" (~5–10 min). Athlete can stop after any sitting, return days later, edit, or skip to the final statement. Copy: "You can work through this over several sittings. There is no need to finish it today." Same treatment selectively elsewhere: Visualization exercises independently accessible; Race Preparation organized around moments (night before, race morning, execution), not a mandatory checklist; Consistency exercises independently accessible. Content fix: the Consistency exercise labeled "daily" should be "A brief reflection you can return to regularly" (no-compliance philosophy).

## Index cards

A card should answer: what situation, what can I do here, how long. Changes: remove the long outcome sentence (one short description); show a recommended starting practice and its duration rather than an ambiguous overall skill duration; depth secondary (useful metadata, not a main element); consistent visual language (one simple icon/minimal graphic per skill); explicit action ("Choose a practice" / "Explore skill"); keep "Assigned by [coach]" visible without turning it into a completion status. Consider changing "Not yet explored" from a status badge to a neutral action-oriented starting state — it isn't punitive, but it still makes the card feel like a tracking interface.

## What must NOT be built

Streaks, scores, badges, completion percentages; a daily meditation feed; required completion of all four stages; forced sequential courses; artificial confidence/toughness sliders; generic breathing animations on every skill; countdowns and mandatory timers; excessive text input; mandatory journaling; confetti and completion rewards; AI-generated mental coaching; a large audio-production pipeline. Don't force a psychological profile choice before accessing the library.

Privacy check flagged: practice events contain reflection text — ensure the coach-facing practice-history query only exposes authorized event metadata; written reflection must never become visible through a coach roster or practice-history endpoint.

## The three priorities before the pilot

1. Build the reusable Guided Practice experience; apply first to Visualization, Self-Talk, Thought Regulation.
2. Redesign Goal Setting into resumable sittings (preserves the private-by-default artifact; establishes an artifact other skills use).
3. Make skill cards action-oriented; add one simple visual scaffold to Segment Strategy or Self-Talk as an initial design pattern. Deliberately deferred: audio, sophisticated collections, extensive animations, full dashboard.

## Pilot testing (how to judge the redesign)

Five questions: Do athletes understand the page (can explain what the skill helps them do)? Can they find a practice (select one without coach explanation)? Do they actually practice (perform the activity, not just read)? Does it fit their training (can identify when they'd use it in an upcoming run)? Can they return (resume an unfinished reflection or reopen a saved strategy)? Include one or two self-directed testers without assignments — otherwise the pilot validates only the coached pathway. Do not measure success by how many exercises athletes complete; judge understandability, usefulness, and application during actual training.

## Core transformation

From: Skill page → long explanation → exercise descriptions → save button. To: Skill overview → choose a practice → guided experience → optional reflection → return to running. One excellent Guided Practice component reused across the nine skills gives the largest improvement per unit of engineering effort.
