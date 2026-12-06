# Part C — Built-state review brief (verbatim, Dec 5, 2026)

Date: December 5, 2026. Status: built and verified on staging, not pushed to production. This follows the plan brief ChatGPT already reviewed earlier on Dec 5 (mental-training-plan-brief.pdf). That brief described the plan; this one describes what was actually built since, and the concern to review.

## 1. What it is (recap)

Mental Training is a tab inside the Haarchive (brodyhaar.com), a private coaching platform. Any signed-in account can use it; a coach can assign routines to their athletes; athletes do the routines in a separate tab.

The curriculum is nine skills (not routines): Goal Setting & Motivation, Visualization & Imagery, Self-Talk & Cue Development, Thought Regulation & If-Then Planning, Attentional Control, Segment Strategy, Race Preparation, Responding to Adversity, Consistency & Long-Term Development. Two skills (Confidence & Self-Belief, Emotional Regulation) were deferred as standalone skills; their material lives inside Goal Setting and Race Preparation.

Design principles (locked):

- No compliance framing: no "Not done yet", no streaks, no scores, no percentage completion, no dashboards.
- Completion derives from the routine's action where possible (e.g. saving cue words records a practice automatically); manual "Mark practiced" only as a fallback.
- Practice events are preserved historically, never overwritten; no destructive weekly resets.
- Privacy: a coach sees which routines are assigned and when practiced, never the content the athlete wrote.
- Evidence claims carry a tier (Strong / Promising / Applied practice / Coaching philosophy); no promises of race-time improvements.
- Mental-health scope boundary: performance skills, not mental healthcare.

Audience: the pilot cohort is the Vanderbilt Run Club (11 athletes training for Nashville, April 2027) plus one 1-on-1 athlete. The feature must also make sense with no coach, no plan, and no goal race (Consistency is the independent entry point). A beginner-friendly introduction is included.

## 2. What was built (data model + pages)

Data model (Supabase, staging): assignments (routine + cadence per week + coach note + coach_id nullable for self-assignments); practice events (one row per practice, never overwritten: routine, timestamp, source button/action, duration, used-in-run flag, reflection text); athlete artifacts (purpose statement, cue words, segment strategy — private, one purpose statement per athlete); completions kept as a latest-state pointer (latest practice event + last practiced date). Deny-all RLS; service-role Server Actions only.

Index page (/mental-training): a beginner intro box ("NEW HERE?"), a "What would you like to work on?" discovery block with eight situation choices linking to skills, and nine skill cards in taxonomy order. Each card shows the situation addressed, the intended outcome, estimated time, depth levels (e.g. "Introduction + Practical"), and an assigned-vs-self label ("Assigned by {coach}" or "Self-selected"). Card status wording is "Not yet explored" / "Last practiced [date]" — no compliance language.

Skill detail pages (one per skill, e.g. /mental-training/consistency-foundations): a situation line, an outcome line with time, then four stages — Learn, Rehearse, Use, Reflect — each with exercises. Verified examples:

- Consistency: "The 3-minute reflection" (3 min), "Gratitude and reframe" (1 min, daily), "Permission to miss" (as needed), "The over-focused-performer check" (2 min).
- Visualization: "Segment visualization" (5 min), "Success rehearsal" (2 min), "Reset" (1 min), plus a collapsed Advanced exercise "Rehearse a specific disruption" (5 min). Its first step requires reading the Statement of Purpose from Goal Setting.
- Goal Setting: the Statement of Purpose exercise is 30 min across 2–3 sittings; the skill overall is 15–45 min across several sittings.

Each page has a "What the evidence says" box with tier pills. Normalization language throughout (e.g. imagery varies by person; a missed day is data, not a verdict). Interactive elements on a skill page: a saveable Statement of Purpose field (Goal Setting only, labeled "Only you can see this"), saveable cue-words and segment-strategy fields (their skills), a "Mark practiced" button (most skills), an optional minimal reflection after practicing ("Did you use this during your run?" + free text), and collapsed disclosures (Introduction, Advanced).

Coach side: an assignment form on the athlete detail page (routine picker, times per week, optional note); athlete detail shows all nine routines with cadence text and practice status plus full practice history (separate rows per practice); the main roster shows a weekly mental-training line per athlete against cadence (e.g. "Segment Strategy: 2 of 2 this week"); the athlete's Your Plan page has a "Your mental training" card for coach-assigned routines.

## 3. The concern: it reads as a long page of text

Each skill is currently one long scrolling page: Learn prose, then exercise lists, then Rehearse / Use / Reflect sections, then an evidence box. The only interactive elements are text fields with Save buttons, a Mark practiced button, and collapsed disclosures. There are no visuals, no diagrams, no guided audio, no step-through flow, no interactive widgets, no worked examples, no session structure (start / finish), and no sense of progress beyond "Not yet explored" / "Last practiced [date]". The index cards are also text-heavy (situation + outcome + time + depth in prose).

The worry: an athlete opening a skill sees a wall of text and treats it as an article to read (or skip), not a module to do — and the core exercises (reflection, visualization, self-talk) are inherently internal and hard to make "interactive" without gimmicks. Goal Setting is the extreme case: 15–45 min across several sittings, presented as one page.

## 4. Constraints the feedback must respect

- No streaks, scores, percentages, dashboards, or gamification. No compliance framing anywhere athlete-facing.
- No forced linear flows that would block an athlete from dipping into a single exercise.
- Completion must stay derived from actions / practice events; nothing that requires manual checklists as the primary mechanism.
- Privacy is non-negotiable: written content is athlete-only.
- Evidence tiers must stay attached to claims; no race-time promises.
- The pilot cohort is small and coached; the design must work for them first, but also for a self-directed runner with no coach.
- Engineering reality: this is a Next.js + Supabase app built by one developer with Claude Code; no budget for a media team. Favor patterns one developer can build and maintain (text-first interactions, simple components, optional audio later).
- Known issues already being fixed separately (do not re-litigate): discovery maps 8 choices to 5 skills (4 unreachable); the Mental Training section is hidden from the coach schedule view; back-navigation shows stale content; slow client-side navigation in dev.

## 5. Questions for review

1. Where does the current presentation most read as "a long page of text," and what specifically makes a skill page feel like an article rather than a module? Name the worst page or section.
2. What interaction patterns would make each skill feel like something you DO rather than something you READ — given the exercises are mostly internal (reflect, visualize, rehearse)? What is the smallest pattern that changes the feel?
3. How should a skill page be structured — progressive disclosure, one-exercise-per-screen step-through, a guided session with a start and finish — without violating the no-compliance-framing rule or blocking dip-in use?
4. What role should visuals and audio play? (E.g. guided audio for visualization, a diagram for segment strategy, a worked example for self-talk.) What is the minimum that matters, and what would be overkill for a one-developer build?
5. How should the long pages be handled — especially Goal Setting (15–45 min across sittings)? Chunking, save-and-resume, session structure, or something else?
6. What should the index cards do differently so a skill looks like a module (a thing with a shape and a time) rather than a text summary?
7. What must NOT be done — which patterns would add friction, fake interactivity, or violate the principles in §1 and §4?
8. If you could change only three things before the pilot, which three, in order?

Please be specific and concrete: name the page or section, the pattern, and what it would look like. General advice ("add interactivity") is not useful.
