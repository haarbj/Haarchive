# Mental Training — Skill Taxonomy & Learning Architecture (v0.2)

Date: December 5, 2026. Status: settled for the MVP build. Supersedes v0.1.
Sources: the Oct 16 routines draft, the Dec 5 brief, the ChatGPT product critiques
(architecture, audience, pain points), and the Runner Mental Performance Needs Map
v0.1. Three product rulings locked Dec 5 (§2) govern this version.

## 1. Founding principle (unchanged)

The Psychology library is the textbook. Mental Training is the practice.
Physiology explains how the body adapts. Psychology explains how the mind influences
performance. Philosophy explains how we think about training. Practice translates
knowledge into action. Mental Training is the bridge between Psychology and Practice.

## 2. Locked rulings (Dec 5, 2026)

**Ruling 1 — Nine MVP skills.** The MVP curriculum is nine skills (§3). Confidence &
Self-Belief and Emotional Regulation are DEFERRED as standalone skills; their
material stays inside Goal Setting and Race Preparation for the pilot and can
become independent skills after the pilot demonstrates a need. The nine-skill MVP
is the initial curriculum, not a permanent limit on the taxonomy.

**Ruling 2 — Onboarding after the pilot.** The five-question onboarding flow,
answer storage, and rules-based personalized pathway are deferred. The MVP still
needs a beginner-friendly introduction and an independent entry point: it must
make sense to someone with no coach, no assignment, no training plan, and no goal
race. Consistency provides the initial content home; a lightweight way to discover
it provides the entry point. The full personalization flow can wait.

**Ruling 3 — Practice-events migration now.** The data model changes in this
build, before new routines are authored on top of it. The separation:
- Assignment: what a coach or athlete has been asked or encouraged to practice.
- Practice event: an individual occurrence of practice, preserved historically.
- Cadence: the expected frequency associated with an assignment.
- Completion state: derived from relevant actions or practice events, never
  repeatedly overwriting one completion record.
Recurring practice uses no destructive weekly resets: Monday's practice remains
recorded even if Thursday's opportunity is missed.

## 3. The nine MVP skills

| # | Skill | Scope | Source |
|---|-------|-------|--------|
| 1 | Goal Setting & Motivation | Includes the Statement of Purpose | Routine 0 |
| 2 | Visualization & Imagery | Outcome, process, and coping imagery | Routine 1 |
| 3 | Self-Talk & Cue Development | Personal cues; motivational / instructional self-talk | Routine 2, part A |
| 4 | Thought Regulation & If-Then Planning | Responding to unhelpful thoughts; planning responses | Routine 2, part B |
| 5 | Attentional Control | Focus, attention switching, present-moment awareness | Routine 4 |
| 6 | Segment Strategy | Mental preparation for specific workout and race segments | Routine 3 |
| 7 | Race Preparation | Integrates the other skills into a race-specific plan | Routine 5 |
| 8 | Responding to Adversity | Interpreting discomfort and responding appropriately | Routine 6, rebuilt |
| 9 | Consistency & Long-Term Development | Motivation, patience, enjoyment, identity, setbacks | New |

**Deferred as standalone skills:** Confidence & Self-Belief (its material — the
confidence rewrite, identity beliefs, confidence after setbacks — stays in Skill 1
for the pilot) and Emotional Regulation (its material — pre-race anxiety protocols,
grounding — stays in Skill 7 for the pilot).

**Skill detail (v0.2):**

**1. Goal Setting & Motivation.** Why Chain, Statement of Purpose, goal ladders.
The Statement of Purpose is a persistent, athlete-owned, private-by-default
artifact: editable, saved across training blocks, associated with a goal or block,
accessible from Visualization and Race Preparation. The Elephant Buzz Check is
reframed from pass/fail to reflection: what does imagining this achievement mean
to you, and what makes it personally important. A bodily reaction is not a
validated measure of goal quality. The confidence rewrite (formerly the "Wanting
vs Expecting audit") lives here for the pilot as exploratory reflection; no
confidence percentage is presented as a scientifically established target.

**2. Visualization & Imagery.** Three imagery types: outcome (seeing the desired
result), process (rehearsing execution, pacing, technique, decisions), coping
(rehearsing challenges and appropriate responses: a difficult early mile, pace
feeling harder than expected, losing contact with a group, late-race discomfort,
an unexpected setback). Imagery perspective (internal vs external) and individual
differences in imagery ability. Realistic rehearsal of challenges is as valid as
successful imagery. Depends on an established Statement of Purpose (Skill 1).

**3. Self-Talk & Cue Development.** Identifying existing self-talk, differentiating
motivational and instructional cues, developing personal cue words, practicing cues
during easy runs, selecting cues for different race segments. Personal cue words
are private-by-default athlete artifacts; saving them is the trackable action.

**4. Thought Regulation & If-Then Planning.** Recognizing unhelpful thought
patterns, accepting thoughts without necessarily engaging with them (cognitive
defusion and acceptance approaches alongside, not instead of, thought-stopping),
creating situation-response plans (implementation intentions). Gollwitzer &
Sheeran (2006) d = 0.65 cited with the 2024 bias-corrected d = 0.15 alongside
it; never "roughly doubling follow-through." The premortem is NOT here; it moved
to Skill 7.

**5. Attentional Control.** Internal vs external attentional focus, present-moment
awareness, attention switching, nonjudgmental observation, awareness of
unnecessary tension. No single attentional strategy is prescribed for every
situation. Wulf direction verified, magnitude softened; never "internal cues
worse than no cue." (This skill absorbs the old "Mindfulness" routine; the
useful objective is directing attention, not relaxation as an end in itself.)

**6. Segment Strategy.** The signature skill. Translating psychological skills
into the actual demands of distance running: preparing a mental strategy per
segment of a workout or race (patience early, awareness middle, commitment late,
with a cue per segment). Saving a segment strategy is the trackable action.
Integrates directly with the training schedule in a later iteration; for the MVP
it is authored as a standalone exercise that names the workout or race it
prepares for.

**7. Race Preparation.** An application layer, not a standalone skill to learn
from scratch. A guided race-preparation experience that assembles the athlete's
goal and purpose, visualization, cue words, segment strategy, and attention
regulation into a race-specific mental plan. Adapts to goal race, distance, and
training phase. Includes the premortem (worded as "what we're calling a
premortem"), night-before and morning-of protocols, and the pre-race anxiety
material (Emotional Regulation content, housed here for the pilot).

**8. Responding to Adversity.** Rebuilt from the Routine 6 toolkit into a
coherent skill. Distinguishes expected exertion, temporary discomfort, negative
emotional responses, and unexpected physical symptoms or possible injury. The
language is "Discomfort is information. Learn to interpret it before deciding
how to respond." — replacing "Discomfort is not a signal to stop. It's data,"
which could push an athlete past an injury signal. Performance discomfort and
possible injury symptoms are distinguished explicitly; the skill never encourages
ignoring medical or rehabilitation guidance.

**9. Consistency & Long-Term Development.** The general-running home and the
independent starting point. Motivation and consistency, sustainable running
identity, patience with long-term development, managing comparison with other
runners, maintaining enjoyment, responding to missed training, confidence after
setbacks. The 250/365 permission-to-miss idea and Olson's 35-minute rule live
here as practice principles, never as targets and never with the 250/365 math
repeated in routine copy. No race, plan, or coach is assumed.

## 4. Depth within each skill (not levels of athlete)

Do not label athletes Beginner / Intermediate / Advanced / Elite. Each skill has
progressive depth:

| Depth | What it is | Typical length |
|-------|-----------|----------------|
| Introduction | What the skill is, why it matters, when it is useful | ~5 min |
| Practical | First guided exercise; rehearse an upcoming run or situation | 5–10 min |
| Advanced | Coping and complex application; difficult situations, disruption | 10–15 min |
| Specialist | Individualized protocols; potentially coach-guided | Flexible |

MVP: Introduction + Practical for all nine skills; Advanced where justified
(Visualization coping imagery, Segment Strategy race application, Responding to
Adversity race scenarios, Race Preparation). Specialist is deferred. An athlete
can jump straight to Practical when they already understand the concept.
Education is available, not compulsory. Do not build all nine skills to equal
depth for curriculum completeness: the coached pathway needs enough practical
material to test the core loop, and Consistency needs enough substance to be a
credible independent starting point. The pilot tells us where more depth is
warranted.

Durations are depth levels, not arbitrary cuts: 1–2 min quick application,
5 min focused practice, 10–15 min deeper development, 20–30 min intensive.
Minimum versions are the floor of this. Not every skill needs a separate
session; sometimes the run itself is the practice environment.

## 5. Two application contexts (shared foundation, different emphasis)

**General running.** No race assumed. Emphasized skills: Consistency &
Long-Term Development, Goal Setting & Motivation, Attentional Control,
Self-Talk & Cue Development.

**Performance preparation.** Specific training or competitive goals. Emphasized
skills: Goal Setting & Motivation, Visualization & Imagery, Self-Talk & Cue
Development, Thought Regulation & If-Then Planning, Segment Strategy, Race
Preparation, Responding to Adversity.

## 6. Learning progression (recommended, not gated)

- **Stage 0, Foundation.** Goal Setting & Motivation. (Visualization depends on
  an established purpose statement; a genuine dependency.)
- **Stage 1, Preparation.** Visualization & Imagery, Self-Talk & Cue
  Development, Thought Regulation & If-Then Planning.
- **Stage 2, Execution.** Segment Strategy, Attentional Control, Consistency &
  Long-Term Development.
- **Stage 3, Situational application.** Race Preparation, Responding to
  Adversity. (Race Preparation draws on skills practiced beforehand; a genuine
  dependency.)

Prerequisites reflect actual skill dependencies, not product sequencing. Show
the recommended progression; do not lock content behind completion gates.

## 7. Structure of every practical skill: Learn / Rehearse / Use / Reflect

- **Learn it.** Understand the underlying concept.
- **Rehearse it.** Practice in a controlled environment.
- **Use it.** Identify a specific moment in an upcoming run when the skill can
  be applied. (Example: choose one cue for the final repetitions of the next
  interval workout.)
- **Reflect.** Did you remember to use it? Was it helpful? Would you change it?
  A minimal optional reflection is part of the MVP (see §10); the fuller
  reflection system is P1.

Every exercise also explains: what to do, how to do it, what a normal experience
might feel like, what to do when it doesn't go as expected, what to take away.
Normalization is stated plainly: some people experience vivid images, others a
sense of movement, sound, or sensation; a wandering mind is not a failed
session, noticing and redirecting attention IS the exercise; the goal is not
eliminating negative thoughts but developing ways of responding to them.

## 8. Beginner entry experience (MVP, no onboarding questionnaire)

A short, self-contained introduction that: explains what mental training means
in the context of running; connects it to familiar situations (struggling to get
out the door, worrying about tomorrow's workout, comparing pace to other
runners, legs heavy and assuming a bad run, a disappointing workout and
questioning fitness); shows it is useful whether or not someone races or has a
coach; introduces Consistency as an approachable starting point; and leads into
one practical exercise (the Consistency introduction: a 3-minute reflection on
what interrupted their routine, what is within their control, and the next
realistic step).

The /mental-training index shows this introduction to users with no assignments
and keeps it reachable anytime via a link. The empty state is never "No routines
assigned." The subtitle on the page: "Develop the psychological skills that
help you train, compete, and enjoy running."

Onboarding (five questions, answer storage, rules-based pathway) is deferred
until after the pilot. The three personalization dimensions (learning depth:
Discover / Develop / Master; practice commitment: Minimal / Regular / Dedicated
/ Intensive; training context: race prep / coached plan / self-directed /
general consistency / resilience / returning) remain the design for that later
work; the MVP does not build the personalization engine.

## 9. Situation-based discovery (MVP)

The discovery layer over the nine skills. Entry point "What would you like to
work on?" with choices: building consistency, feeling more confident, handling
difficult workouts, staying focused, enjoying running more, preparing for
competition, recovering mentally from setbacks, exploring the mental side of
running. Each leads to relevant skills and exercises; users can explore multiple
areas and are never forced into one permanent category.

Running-specific situations (not psychological terminology) are the other
discovery axis; the full situation library is in the Needs Map v0.1 §5.
Examples: "The workout isn't going well" → Confidence, Emotional Regulation;
"The long run feels endless" → Attention, Segment Strategy; "I'm questioning my
progress" → Confidence, Consistency; "I'm struggling during a race" → Pacing,
coping, attention.

Three entry points for the product: (1) I have a challenge — situation-based
discovery. (2) I want to develop — structured pathways and guided practice.
(3) I want to explore — deep educational resources and advanced exercises.

## 10. Completion, practice events, measurement

- **Practice events are the source of truth.** Every practice is an
  independently identifiable event, preserved historically, never overwritten.
- **Completion state is derived** from relevant actions or practice events. The
  auto-completion principle stands: where a routine has a trackable action
  (saving a purpose statement, saving cue words, saving a segment strategy,
  finishing a guided session), completion derives from the action; "Mark
  complete" is only a fallback. Every routine needs a trackable action where
  possible.
- **Cadence is assignment metadata** (times per week), not duplicate assignment
  rows. Weekly progress is calculated from practice events in the current week
  (Monday–Sunday, America/Phoenix) against cadence. Missing Thursday does not
  erase Monday.
- **Minimal optional reflection (MVP).** One optional prompt on the practice
  flow — "Did you use this during your run?" — plus optional free text. Private
  by default. This is the minimal application signal; the fuller reflection
  system (history, sharing controls, coach-visible application feedback) is P1.
- **North Star: Weekly Active Mental Skill Application.** Percentage of athletes
  who report applying at least one practiced mental skill during an actual
  training session in a given week. Self-reported application, not objectively
  verified performance.
- **Supporting metrics:** assignment activation, practice frequency, application
  rate, reflection rate, athlete-reported usefulness, coach adoption, retention
  across training blocks. Completion rate is a supporting metric, never the
  primary one. No invented mental-performance score; no self-report
  questionnaire presented as a validated psychological assessment.
- **Athlete-facing language.** No compliance framing, ever: no streaks, no red
  overdue indicators, no punitive missed-session notifications, no
  percentage-based completion score, no language suggesting the athlete has
  fallen behind. "Your recent practice" / "Skills you've been exploring"
  instead of "3 of 5 completed." Coach-facing operational information (roster
  progress) is separate and stays.

## 11. Privacy and authorization (foundational, before launch)

Defaults: assignment visible to coach and athlete; practice completion visible
to both; purpose statement athlete-only; personal cue words athlete-only;
segment strategies athlete-only; private reflection athlete-only; shared
reflection both; coach feedback both. Every writing activity states who can
see the response before the athlete starts. Sharing is optional and explicit.

Architecture: deny-all RLS + service-role Server Actions (as built in Prompt 1).
The application layer needs explicit authorization checks per information type.
There is no coach read path for private artifacts. This is psychological safety,
not just a database decision.

Scope boundary: mental performance training is not mental healthcare. The
platform develops performance-related skills; it does not diagnose or treat
anxiety disorders, depression, eating disorders, or other clinical conditions,
and it points to appropriate help where relevant. This matters most in
competitive running, where performance pressure, injury, body image, and
overtraining can overlap with broader well-being concerns.

## 12. Coach experience (MVP)

- Assign from the athlete detail page (built in Prompt 2), routine-granularity.
  MVP assignment fields: routine selection, cadence (times per week), optional
  coach note.
- Coach sees assignment and practice activity, including weekly progress
  against cadence and the practice history. The coach never sees private
  artifact content.
- Coach-defined focus, group assignment, workout-schedule integration, and the
  Coach Mental Training Library are P1, not MVP.
- Coach pain points (from the Needs Map §8): not knowing what to assign →
  contextual recommendations with the coach deciding; no time to manage another
  program → low-maintenance reporting; not knowing whether it helps →
  application feedback, not just completion; not wanting to cross into a sports
  psychologist's role → clear scope guidance and referral boundaries; fit with
  training → calendar and goal-race context (P1); not forcing disclosure →
  private-by-default reflections.

## 13. Evidence hierarchy (editorial rule)

Every skill labels its claims:
1. **Strong evidence:** replicated findings, robust systematic reviews.
2. **Promising evidence:** supportive studies with meaningful methodological
   limitations. (2023 meta-analysis: multimodal PST g = 0.83, mindfulness
   g = 0.67, imagery g = 0.75, not significant in sensitivity analyses removing
   non-randomized studies and subjective outcomes. Teach evidence-informed
   skills; never promise a race-time improvement from completing a routine.)
3. **Applied practice:** techniques used by experienced coaches, less direct
   empirical validation.
4. **Coaching philosophy:** useful ideas, not established scientific findings.

## 14. Cards, navigation, formats

- **Skill/routine cards show:** the situation addressed, the intended learning
  outcome, estimated time, depth (introduction / practice / advanced), and
  whether coach-assigned or self-selected.
- **Navigation:** account menu (existing) + Your Plan card (built in Prompt 2)
  + contextual entry from the Psychology library + links from relevant workout
  and race-preparation pages. Not in main public navigation: Mental Training is
  an authenticated practice environment; Psychology is the public resource.
- **Exercise formats follow the skill, not one universal template:** guided
  audio (visualization, breathing, mindfulness — P1), interactive exercise
  (goal setting, cue development), short written reflection (confidence,
  motivation, perspective), scenario-based practice (race strategy, adversity),
  running-based instruction (attentional control, self-talk), reference guide
  (race-day toolkit, mental strategies). A long page of instructions is not a
  good exercise experience.
- **Special cases to cover in content (from the Needs Map §7):** the injured or
  returning runner (Returning to Running pathway: patience, realistic
  expectations, confidence rebuilding, managing uncertainty, identity separate
  from current performance — never push through injury signals); the runner
  overly focused on performance (process orientation, self-compassion,
  enjoyment, flexible expectations — under Skill 9); the athlete who doesn't
  like introspection (practical scenarios, running-based practices, structured
  decisions — not written reflection as the default for every skill);
  conflicting advice (strategies are contextual, not universally interchangeable).

## 15. Scope: MVP vs later

**MVP (this build, pilot with the Run Club + Chloe):** nine skills at
Introduction + Practical depth (Advanced where justified); practice-events
migration; Statement of Purpose artifact (+ cue words and segment strategies as
artifacts); cadence + coach note on assignments; beginner introduction and
independent Consistency pathway; situation-based discovery entry point;
athlete-facing language revision; privacy labels; minimal optional reflection;
basic event analytics; privacy and authorization verified.

**P1 (next iteration):** contextual workout integration (mental activity
alongside the relevant workout, before/during/after); full post-practice
reflection system with sharing controls; coach-defined focus; training-block
context; group assignment; Coach Mental Training Library; onboarding flow
(five questions + rules-based pathway); guided audio exercises.

**P2 (longer term):** five-minute mental skills profile; personalized
recommendations; adaptive exercise selection; AI-assisted reflection;
longitudinal skill-development insights; advanced customizable protocols.

**Deferred, do not build for validation:** AI mental coaching, elaborate
performance profiles, complex adaptive algorithms, extensive progress
dashboards, paid tiers for mental training, Confidence and Emotional Regulation
as standalone skills (until the pilot demonstrates a need).

## 16. Data-model implications (for the implementation spec)

The Prompt 1 two-table model (assignments + completions, upsert by assignment)
is superseded for practice tracking. Concepts to separate in this build:
mental_routine_assignments (now with cadence_per_week + coach_note),
mental_routine_practices (individual practice events, never overwritten),
mental_athlete_artifacts (generic table; MVP types: purpose_statement,
cue_words, segment_strategy), derived completion state (latest practice per
assignment; no separate completion row overwritten on repeat). Routine
definitions stay versioned content in the codebase; no mental_skills table in
this build — skills are the content layer, routines remain the assignable and
practicable unit, and existing routine_keys (goal-purpose-setting,
visualization-practice) are preserved, never renamed.

## 17. Open questions (post-pilot)

1. Emotional Regulation vs Responding to Adversity: separate skills or merge?
   (Decide after the pilot, from usage and content overlap.)
2. Confidence & Self-Belief as a standalone skill: promote after the pilot
   demonstrates a need?
3. Onboarding: build after the pilot; the five questions and pathway rules are
   drafted in the needs-map work and the taxonomy v0.1 §8.
4. Which skills need more depth after the pilot (usage data decides).
5. Group assignment and workout integration: design after individual assignment
   is validated.
