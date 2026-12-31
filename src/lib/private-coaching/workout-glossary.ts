// "Why this workout": a plain-language explanation of each kind of
// session a coached athlete gets assigned, shown on the workout detail
// page and browsable as a whole on /coaching/learn/workout-types.
//
// Original copy in a coaching voice, written for this platform. Nothing
// here is transcribed from a book or another published plan, and no entry
// cites a study or a finding (CLAUDE.md §5/§15).
//
// WHY THIS MATCHES ON day_label RATHER THAN A TAXONOMY COLUMN
//
// Private coaching has no workout-kind enum, deliberately: day_label is
// free text with a datalist of suggestions, and its own migration
// (20260826070000_private_coaching_day_vocabulary.sql) explicitly forbids
// coupling it to the legacy public.workout_type enum. So a glossary entry
// is resolved the same way day-type-visuals.ts resolves a color: a
// normalized lookup over the labels a coach actually types, with an
// unrecognized label resolving to nothing rather than being forced into
// the nearest match.
//
// The one addition over a plain label lookup is pace context. The same
// "Intervals" label means genuinely different sessions at 100% of 5K pace,
// at 110% of marathon pace and at 100% of marathon pace, and those
// differences are the entire point of the phase progression, so they have
// to survive into the UI. A rule can therefore require a pace-percent
// basis and a percentage window alongside its labels, and the
// pace-conditioned rules are evaluated before the bare-label ones.

import { type PaceReferenceKey, type AthleteMostRecentRace, resolvePaceReference, formatResolvedPaceText, PACE_REFERENCE_LABELS } from "./pace-reference";
import { splitDayLabel } from "./day-type-visuals";

export type GlossaryPhase = "general" | "supportive" | "specific" | "advanced" | "any";

// One segment of a worked example -- a plain-language label ("First
// third") paired with the named pace reference it targets. Resolved live
// against the viewing athlete's own most recent race (resolveGlossaryExample
// below), the exact same mechanism every other named-pace display in this
// codebase already uses (pace-reference.ts's own header comment) -- never
// a second, fabricated number.
export type GlossaryExampleSegment = { label: string; reference: PaceReferenceKey };

export type WorkoutGlossaryExample = {
  // One or two sentences describing the shape of the session -- never a
  // fixed distance or mile marker, since the glossary entry itself has no
  // concept of one assigned workout's actual length.
  structure: string;
  segments: GlossaryExampleSegment[];
};

export type WorkoutGlossaryEntry = {
  id: string;
  name: string;
  // Two or three sentences: what this session actually is.
  whatItIs: string;
  // What it targets and how to run it well.
  howToExecute: string;
  // A concrete worked example -- structure plus sample splits -- for
  // entries where "what it is" alone leaves an athlete with no sense of
  // what the session actually looks like (progression-type sessions
  // first; see this file's own header for which entries have one).
  example?: WorkoutGlossaryExample;
  // Which of the four components of marathon fitness it builds, and the
  // physiology underneath that. Every entry has one, so an athlete can
  // always connect today's session to the thing it's for.
  whatItBuilds: string;
  phase: GlossaryPhase;
  // Advanced sessions a coach assigns deliberately, never something to
  // add on your own initiative. The eligibility rules that decide who can
  // be given these are a separate piece of work and are not enforced
  // here; this flag only drives the "your coach assigns this" note.
  coachAssignOnly?: boolean;
};

export const WORKOUT_GLOSSARY: WorkoutGlossaryEntry[] = [
  // ---- General phase ------------------------------------------------
  {
    id: "easy-running",
    name: "Easy and very easy running",
    phase: "any",
    whatItIs:
      "The bulk of your week, run at a pace you could hold while talking in full sentences. Very easy and recovery days sit a notch below that again, and exist to let a hard session be absorbed rather than to add anything of their own.",
    howToExecute:
      "Run by feel, not by pace. If you are wondering whether you are going slowly enough, you probably are not. Easy days after a big workout should feel markedly slower than usual, and that is the session working rather than a problem.",
    whatItBuilds:
      "Mitochondrial density, capillary networks and cardiac structure, plus the tendon and bone toughness that lets you keep training at all. This is the groundwork resilience is later built on.",
  },
  {
    id: "easy-plus-strides",
    name: "Easy run with strides",
    phase: "any",
    whatItIs:
      "An ordinary easy run that finishes with a handful of short, relaxed accelerations. The strides themselves are brief -- rarely more than 20 to 25 seconds -- and run at a quick but controlled pace, well short of a sprint.",
    howToExecute:
      "Run the easy portion exactly as easy as any other easy day; the strides don't change that. Save them for the end, when the legs are warm, and build into each one gradually rather than snapping into top speed -- relaxed and fast, not forced.",
    whatItBuilds:
      "Neuromuscular coordination and leg speed -- the fast-twitch recruitment and turnover that distance training alone lets atrophy. A few strides a week keep that capacity on hand without the fatigue cost of an actual speed session.",
  },
  {
    id: "moderate-effort",
    name: "Moderate run",
    phase: "any",
    whatItIs:
      "A run at a genuinely harder effort than easy, but well short of anything quality -- often the back half of an 'easy progressing to moderate' day, or occasionally a standalone session. Comfortably sustainable, not comfortable.",
    howToExecute:
      "Let the effort build into itself rather than targeting a pace. If you're running alongside an easy stretch, the shift to moderate should be a clear, deliberate change in effort, not a gradual drift.",
    whatItBuilds:
      "The upper end of the aerobic system -- a stimulus harder than easy running provides, without the recovery cost of a dedicated quality session. It's the notch between base building and real intensity.",
  },
  {
    id: "mp-progression",
    name: "Marathon-pace progression run",
    phase: "any",
    whatItIs:
      "A run broken into several named segments, each one a stated percentage of marathon pace faster than the one before it -- for example 88%, then 90%, then 92%, then 95% MP. Unlike a Kenyan-style progression run, every segment has a real number attached; this isn't paced by feel.",
    howToExecute:
      "Hit each segment's stated pace deliberately rather than letting the early, easier segments drift faster than prescribed -- the point is a controlled step up, not a head start.",
    whatItBuilds:
      "Efficiency across a working range just above and below marathon pace, plus the discipline of accelerating on command rather than by feel -- closer to what the last miles of an actual race can demand.",
  },
  {
    id: "strong-run",
    name: "Strong run",
    phase: "general",
    whatItIs:
      "A continuous run at a strong but clearly controlled effort, well backed off from half marathon pace. Fast but relaxed is the whole description.",
    howToExecute:
      "The test is how you feel at the end: you should finish believing you could comfortably run another mile or two at the same pace with no real fatigue piling up in your legs. If the last mile is a fight, it was too fast.",
    whatItBuilds:
      "Oxidative capacity in the muscle fibers that do the work at these speeds, and the efficiency that comes from spending real time running smoothly at a strong pace.",
  },
  {
    id: "cruise-intervals",
    name: "Cruise intervals",
    phase: "general",
    whatItIs:
      "Repeats run just on the sustainable side of your maximal steady state, broken up by short, easy recoveries. The point is to accumulate time at a high aerobic intensity without ever tipping over into a pace that unravels.",
    howToExecute:
      "Hold the same pace across every repeat. The recoveries should feel like pressing pause rather than like recovering from something: short, easy, and just long enough to keep the next repeat honest.",
    whatItBuilds:
      "Your maximal steady state directly. Raising that ceiling sometimes requires working slightly above it, which is what makes the repeat structure useful rather than just running continuously.",
  },
  {
    id: "progression-run",
    name: "Kenyan-style progression run",
    phase: "general",
    whatItIs:
      "A run that starts extremely easy and finishes fast but relaxed, progressing gradually the whole way through rather than flipping into a hard effort at the end.",
    howToExecute:
      "Start slower than feels necessary and resist checking the watch. You want to finish exhilarated, not exhausted. Progressing too eagerly and having to slow down later is a normal part of learning these, and the learning is part of the point: this is the session that teaches you what your own pacing feels like from the inside.",
    whatItBuilds:
      "Economy as a skill, plus oxidative capacity across a wide band of paces. A single progression run touches most of the intensity ladder in one continuous effort.",
    example: {
      structure:
        "Divide the run into three roughly equal thirds, each a notch faster than the last -- one continuous progression, not three separate reps with a break between them.",
      segments: [
        { label: "First third", reference: "easy" },
        { label: "Middle third", reference: "steady" },
        { label: "Final third", reference: "tempo" },
      ],
    },
  },
  {
    id: "strides",
    name: "Strides",
    phase: "any",
    whatItIs:
      "Short, smooth accelerations of roughly 20 seconds, usually tacked onto the end of an easy run. They are emphatically not sprints.",
    howToExecute:
      "Build up smoothly, run relaxed and tall at a quick pace, and shut it down before anything starts straining. Take a full, unhurried recovery between them. If you are breathing hard afterwards, you ran them too hard.",
    whatItBuilds:
      "Running economy and neuromuscular coordination. Your body self-optimizes toward smooth, efficient movement when it gets regular practice at speed, which is why these cost so little and matter so much.",
  },
  {
    id: "mid-run-pickups",
    name: "Mid-run pickups",
    phase: "general",
    whatItIs:
      "Brief surges of 30 to 60 seconds inserted into an otherwise easy run, with easy running between them.",
    howToExecute:
      "Get 10 to 15 minutes of easy warm-up in before the first one. Keep them smooth and controlled rather than hard, and let the easy running between them actually be easy.",
    whatItBuilds:
      "Economy and fast-twitch fiber recruitment inside an aerobic run, without the recovery cost of a full workout.",
  },
  {
    id: "long-easy",
    name: "Long easy run",
    phase: "general",
    whatItIs:
      "Strictly easy time on feet. No progression, no pickups, no quality of any kind hidden in it.",
    howToExecute:
      "Run it by duration rather than distance, especially on trails or hills where the terrain decides your pace for you. The effort stays easy the whole way, including the last 20 minutes when it would be easy to drift faster.",
    whatItBuilds:
      "Mitochondrial density, capillary development and structural durability, and the beginnings of glycogen-depletion resistance that resilience later depends on.",
  },
  {
    id: "long-moderate",
    name: "Long moderate run",
    phase: "general",
    whatItIs:
      "A long run at a moderate rather than easy effort, often over rolling terrain. Harder than a long easy run, and nowhere near a marathon-specific session.",
    howToExecute:
      "Run the effort, not the splits, and let the hills do what they do to your pace. Climbs will slow you down and that is fine; what matters is that the effort stays moderate and even throughout.",
    whatItBuilds:
      "Oxidative capacity and, through the repeated eccentric loading of rolling terrain, muscle-damage resistance. That resistance is one of the three roots of marathon resilience.",
  },
  {
    id: "quality-lr-5k",
    name: "Quality long run (5K basis)",
    phase: "general",
    whatItIs:
      "A long run with a prescribed quality element, with the faster portions set from your 5K pace rather than marathon pace.",
    howToExecute: "Run the easy portions truly easy. The workout works because of the contrast, not because the whole run is moderately hard.",
    whatItBuilds:
      "In the general phase this builds durability and aerobic strength at the same time: the distance teaches your body to keep going, and the quality segments teach it to keep going at a meaningful pace.",
  },
  {
    id: "intervals-86-88-5k",
    name: "Intervals at 86-88% of 5K pace",
    phase: "general",
    whatItIs: "Repetitions at about 86-88% of your 5K pace, just below threshold.",
    howToExecute:
      "It should feel strong but repeatable, like you could do one or two more reps at the same pace if you had to. If you are straining to hold form, you are running it too fast.",
    whatItBuilds:
      "This is controlled aerobic power work: fast enough to raise the pace you can sustain, slow enough to accumulate real volume at that intensity without digging a hole.",
  },
  {
    id: "intervals-90-5k",
    name: "Intervals at 90% of 5K pace",
    phase: "general",
    whatItIs:
      "Short repetitions at about 90% of your 5K pace, faster than threshold but controlled enough to repeat with good form.",
    howToExecute: "The recoveries are part of the workout. If the last rep is dramatically slower than the first, you started too fast.",
    whatItBuilds:
      "This is the speed end of general training: it raises the ceiling on your aerobic system, improves running economy at faster paces, and teaches your legs to turn over without turning the session into a race.",
  },
  {
    id: "intervals-95-5k",
    name: "Intervals at 95% of 5K pace",
    phase: "general",
    whatItIs:
      "Repeats at a pace just past your maximal steady state, usually with short float or jog recoveries. Hard aerobic work rather than a sprint session.",
    howToExecute:
      "Even pacing across every repeat matters more than making the first one fast. Keep the recoveries honest: a float recovery that stays above your easy pace is doing real work, not just passing time.",
    whatItBuilds:
      "Lactate shuttling and your maximal steady state. The shuttle proteins that clear and reuse lactate live in slow-twitch fibers, and the way to train them is to work the gradient repeatedly rather than to chase the burn.",
  },
  {
    id: "intervals-100-5k",
    name: "Intervals at 100% of 5K pace",
    phase: "general",
    whatItIs:
      "Repeats at current 5K pace, with recoveries long enough that each one can be run properly. The most intense aerobic session in the general phase.",
    howToExecute:
      "Repeats of two minutes or longer, totaling at least 15 minutes of work, are what make this productive. A session that is too difficult to complete at the prescribed pace is usually telling you the 5K estimate behind it is optimistic, which is useful information.",
    whatItBuilds:
      "VO2max: blood volume, cardiac output, capillary density and mitochondrial respiratory power. This is the session that raises the ceiling everything else is a fraction of.",
  },
  {
    id: "doubles",
    name: "Doubles",
    phase: "any",
    whatItIs:
      "The day's mileage split into two runs instead of one. Same volume, delivered in two smaller doses.",
    howToExecute:
      "Keep both runs easy unless the plan says otherwise, and leave real time between them. The second run will usually feel better than you expect.",
    whatItBuilds:
      "Mitochondrial density and cardiac structure with meaningfully less mechanical and metabolic stress than a single long run of the same distance. This is how volume gets added when a longer single run would cost too much.",
  },
  {
    id: "low-key-race",
    name: "Low-key race",
    phase: "general",
    whatItIs:
      "A 5K, 8K or 10K run as training rather than as a goal race. It stands in for a workout at 95 to 100 percent of 5K pace, and a longer race can stand in for a long run with quality in it.",
    howToExecute:
      "Race it honestly but treat it as a session, not a test of your season. Cut the following week's midweek volume by 20 to 30 percent to pay for it.",
    whatItBuilds:
      "The same things the workout it replaces would, plus practice at the parts of racing that no workout trains: a crowded start, pacing without a plan to lean on, and competing.",
  },

  // ---- Supportive phase ---------------------------------------------
  {
    id: "long-fast-90",
    name: "Long fast run at 90% of marathon pace",
    phase: "supportive",
    whatItIs:
      "A long run with a large block of it at roughly 90 percent of marathon pace. This is the single best marathon preparation session there is, and the phase is built around it.",
    howToExecute:
      "It is deceptively comfortable early and genuinely hard late, so the discipline is holding the early pace down to the prescribed one. Over the phase, progress by extending the fast portion and then by nudging the pace toward 95 percent, not by doing both at once.",
    whatItBuilds:
      "Resilience, directly: glycogen-depletion resistance, muscle-damage resistance and central-fatigue resistance all at once. Resilience is the missing ingredient for runners who race a strong 5K and then fade badly over the last six miles of a marathon.",
  },
  {
    id: "long-fast-90-half",
    name: "Long fast run at 86-90% of half marathon pace",
    phase: "supportive",
    whatItIs:
      "A long run with a large block of it in the high-80s percent of half marathon pace. This is the half-marathon equivalent of the single best race-prep session there is.",
    howToExecute:
      "It is deceptively comfortable early and genuinely demanding by the end, so the discipline is holding the early pace down to the prescribed one rather than drifting faster because it feels easy. Over the phase, progress by extending the fast portion before nudging the pace up.",
    whatItBuilds:
      "Resilience, directly: glycogen-depletion resistance, muscle-damage resistance and central-fatigue resistance all at once -- the missing ingredient for runners who race a strong 5K and then fade over the second half of a half marathon.",
  },
  {
    id: "long-fast-stepwise",
    name: "Stepwise long fast run",
    phase: "supportive",
    whatItIs:
      "A long fast run whose intensity steps up as it goes, with the fastest running in the final portion.",
    howToExecute:
      "Run the early steps at the prescribed pace rather than ahead of it, and earn the last step. The structure is also a hedge: if your marathon fitness estimate is optimistic, you find out in the middle of the session with room to adjust instead of blowing up in the first 20 minutes.",
    whatItBuilds:
      "The same resilience the flat version builds, with extra emphasis on running well on tired legs, which is the specific skill the last hour of a marathon demands.",
    example: {
      structure:
        "Split the fast portion into two roughly equal halves, stepping up once partway through -- the second half is the harder one, not a repeat of the first.",
      segments: [
        { label: "First half", reference: "steady" },
        { label: "Second half", reference: "tempo" },
      ],
    },
  },
  {
    id: "alternating-km-105",
    name: "Alternating kilometers at 105% of marathon pace",
    phase: "supportive",
    whatItIs:
      "Repeats at roughly 105 percent of marathon pace alternating with recovery kilometers that are themselves run at a real pace rather than jogged.",
    howToExecute:
      "Control both halves. The temptation is to run the fast kilometers too fast and then limp through the recoveries, which turns a sustainable session into an unsustainable one. The recoveries are part of the workout.",
    whatItBuilds:
      "Lactate shuttling and resilience. The fast recoveries are the ingredient that makes this different from ordinary intervals: clearing and reusing lactate while still running quickly is the trainable skill here.",
  },
  {
    id: "alternating-km-105-half",
    name: "Alternating kilometers at 103-107% of half marathon pace",
    phase: "supportive",
    whatItIs:
      "Repeats well above half marathon pace, alternating with recovery kilometers that are themselves run at a real pace rather than jogged.",
    howToExecute:
      "Control both halves. The temptation is to run the fast kilometers too fast and then limp through the recoveries, which turns a sustainable session into an unsustainable one. The recoveries are part of the workout.",
    whatItBuilds:
      "Lactate shuttling and resilience above race pace. The fast recoveries are the ingredient that makes this different from ordinary intervals: clearing and reusing lactate while still running quickly is the trainable skill here.",
  },
  {
    id: "fast-continuous-105",
    name: "Fast continuous run at 105% of marathon pace",
    phase: "supportive",
    whatItIs:
      "An uninterrupted run at roughly 105 percent of marathon pace. No repeats, no recoveries, nowhere to hide.",
    howToExecute:
      "Settle into the pace early and hold it. This session doubles as a reality check on your fitness estimate: being gassed in the first third means the estimate is optimistic, and the right response is to revise the estimate rather than to tough out the rest.",
    whatItBuilds:
      "Your maximal steady state, and economy at a pace close enough to marathon pace that the efficiency gains transfer directly.",
  },
  {
    id: "long-repeats-110",
    name: "Long repeats at 110% of marathon pace",
    phase: "supportive",
    whatItIs:
      "Extended repeats at roughly 110 percent of marathon pace, the fastest sustained running in the supportive phase.",
    howToExecute:
      "Progress by extending the length of each repeat over the phase rather than by adding speed. Runners with an endurance-leaning background often do better dialing this to 107 or 108 percent and holding the longer rep distance.",
    whatItBuilds:
      "VO2max and maximal steady state together, which is what keeps the top end from eroding while the rest of the phase specializes downward toward marathon pace.",
  },
  {
    id: "long-repeats-105-10k",
    name: "Repeats at 105-110% of 10K pace",
    phase: "supportive",
    whatItIs:
      "Kilometer-scale repeats at 105 to 110 percent of 10K pace, run with a real jog recovery between them rather than a faster float -- the fastest sustained running in the supportive phase.",
    howToExecute:
      "Progress by extending the length of each repeat over the phase rather than by adding speed. The jog between repeats is a real recovery, not part of the work -- resist the urge to turn it into a float.",
    whatItBuilds:
      "VO2max and maximal steady state together, which is what keeps the top end from eroding while the rest of the phase specializes downward toward 10K pace.",
  },

  // ---- Specific phase -----------------------------------------------
  {
    id: "long-fast-95",
    name: "Long fast run at 95% of marathon pace",
    phase: "specific",
    whatItIs:
      "Typically 18 to 20 miles with a large block at roughly 95 percent of marathon pace. Among the hardest sessions in the entire cycle.",
    howToExecute:
      "Run it on terrain that resembles your race, fuel it at 50 to 60 grams of carbohydrate per hour, keep the middle miles controlled, and finish strong. Never run it all out. A session this big only pays off if you can absorb it afterwards.",
    whatItBuilds:
      "Resilience at close to race pace, plus a full rehearsal of fueling and terrain. This is where the gap between your sustainable pace and your marathon pace actually closes.",
  },
  {
    id: "alternating-km-100",
    name: "Alternating kilometers at 100% of marathon pace",
    phase: "specific",
    whatItIs:
      "The bread-and-butter marathon-pace session: blocks at goal marathon pace alternating with steady recovery kilometers.",
    howToExecute:
      "The progression holds the total volume constant while lengthening the blocks, for example eight sets of two kilometers plus one, then six sets of three plus one, then five sets of four plus one. It should be challenging but not exhausting. Visualizing the race while you run it is genuinely useful here, because the pace is the one you will be holding on the day.",
    whatItBuilds:
      "Resilience and economy exactly at race pace. It is also the honesty mechanism of the whole cycle: you cannot fake this session, so an optimistic marathon pace estimate gets exposed here rather than at mile 18.",
  },
  {
    id: "alternating-km-100-half",
    name: "Alternating kilometers at 95-100% of half marathon pace",
    phase: "specific",
    whatItIs:
      "The bread-and-butter half-marathon-pace session: blocks at or near goal half marathon pace alternating with steady recovery kilometers.",
    howToExecute:
      "Keep the total volume constant while the blocks themselves lengthen as the phase goes on. It should be challenging but not exhausting. Visualizing the race while you run it is genuinely useful here, because the pace is the one you will be holding on the day.",
    whatItBuilds:
      "Resilience and economy exactly at race pace. It is also the honesty mechanism of the whole cycle: you cannot fake this session, so an optimistic half-marathon-pace estimate gets exposed here rather than mid-race.",
  },
  {
    id: "fast-continuous-100-half",
    name: "Fast continuous run at 100% of half marathon pace",
    phase: "specific",
    whatItIs:
      "An uninterrupted run at goal half marathon pace. No repeats, no recoveries, nowhere to hide.",
    howToExecute:
      "Settle into the pace early and hold it. This session doubles as a reality check on your fitness estimate: being gassed early means the estimate is optimistic, and the right response is to revise the estimate rather than to tough out the rest.",
    whatItBuilds:
      "Resilience and economy at race pace, and a trustworthy basis for the race plan itself.",
  },
  {
    id: "fast-continuous-100",
    name: "Fast continuous run at 100% of marathon pace",
    phase: "specific",
    whatItIs:
      "Around 15 miles continuous at 98 to 100 percent of marathon pace, usually about a month out from the race.",
    howToExecute:
      "Pick an uninterrupted route on race-like terrain so the pace is never broken by stoplights or turns. Treat the result as information: holding it comfortably is a real confidence marker, and struggling badly is your fitness estimate asking to be revised while there is still time to use the answer.",
    whatItBuilds:
      "Resilience and economy at race pace, and a trustworthy basis for the race plan itself.",
  },
  {
    id: "alternating-km-100-10k",
    name: "Alternating kilometers at 100% of 10K pace",
    phase: "specific",
    whatItIs:
      "The bread-and-butter 10K-pace session: blocks at goal 10K pace alternating with a float recovery kilometer run at a real pace rather than jogged.",
    howToExecute:
      "The progression holds the total fast volume roughly constant while the reps themselves lengthen -- a kilometer rep early in the phase, two kilometers by the end. It should be challenging but not exhausting, and the float legs are part of the workout, not a rest stop.",
    whatItBuilds:
      "Resilience and economy exactly at race pace. It is also the honesty mechanism of the whole cycle: you cannot fake this session, so an optimistic 10K pace estimate gets exposed here rather than in the third mile of the race.",
  },
  {
    id: "fast-continuous-95-10k",
    name: "Continuous run at 85-97% of 10K pace",
    phase: "specific",
    whatItIs:
      "An uninterrupted run somewhere between 10K-supportive effort and goal 10K pace itself -- no repeats, no recoveries, nowhere to hide.",
    howToExecute:
      "Settle into the pace early and hold it. This session doubles as a reality check on your fitness estimate: being gassed early means the estimate is optimistic, and the right response is to revise the estimate rather than to tough out the rest.",
    whatItBuilds:
      "Maximal steady state and economy close to race pace, the aerobic ceiling the alternating-kilometer session above sits right on top of.",
  },

  // ---- Advanced, coach-assigned -------------------------------------
  {
    id: "double-threshold",
    name: "Double-threshold session",
    phase: "advanced",
    coachAssignOnly: true,
    whatItIs:
      "Two high-end aerobic sessions in the same day, both above your first lactate threshold and usually below your maximal steady state. It accumulates a large volume of fast aerobic running for a comparatively small amount of stress.",
    howToExecute:
      "Both sessions have to stay under control. The reason this works is that neither one is hard enough on its own to compromise the other, so running the morning session too fast defeats the entire purpose.",
    whatItBuilds:
      "Maximal steady state and muscle-fiber oxidative capacity. This is marathon-supportive work rather than marathon-specific work, and it belongs in a supportive block rather than close to the race.",
  },
  {
    id: "special-block",
    name: "Special block",
    phase: "advanced",
    coachAssignOnly: true,
    whatItIs:
      "A morning and an afternoon session on the same day, both high volume and both marathon-focused, run between 90 and 110 percent of marathon pace. A single day that delivers a very large, very novel stimulus.",
    howToExecute:
      "Treat it as the centerpiece of its week and clear real recovery on both sides. Two or three of these in an entire buildup is the ceiling, not a starting point.",
    whatItBuilds:
      "Resilience, more aggressively than any single session can. The cost is proportional, which is why the frequency is capped rather than progressed.",
  },
  {
    id: "depletion-workout",
    name: "Depletion workout",
    phase: "advanced",
    coachAssignOnly: true,
    whatItIs:
      "A session run with no carbohydrate beforehand and none during it, usually in the morning on an empty stomach. The stimulus comes from asking the body to work with its fuel stores already low.",
    howToExecute:
      "Keep it controlled and keep it rare. This is never appropriate for an athlete with a history of disordered eating or low energy availability, and that exclusion is not negotiable or something to work around.",
    whatItBuilds:
      "Glycogen-depletion resistance, one of the three roots of resilience. It does not replace fueling practice, it sits alongside it.",
  },
  {
    id: "hill-sprints",
    name: "Hill sprints",
    phase: "advanced",
    coachAssignOnly: true,
    whatItIs:
      "Maximal efforts of about 10 seconds up a grade of 5 percent or more, taken with long recoveries, usually after an easy run.",
    howToExecute:
      "Full recovery between each one, and stop while they still feel powerful rather than grinding out a target number. The hill is what keeps the muscle lengths short and the soreness minimal.",
    whatItBuilds:
      "Running economy and force production, effectively running-specific plyometrics with far less soreness than flat sprinting or jumping would cost.",
  },
];

const ENTRY_BY_ID = new Map(WORKOUT_GLOSSARY.map((entry) => [entry.id, entry]));

export function getGlossaryEntryById(id: string): WorkoutGlossaryEntry | null {
  return ENTRY_BY_ID.get(id) ?? null;
}

export type GlossaryPaceContext = {
  basis: PaceReferenceKey | null;
  min: number | null;
  max: number | null;
};

// A rule matches when the workout's normalized day_label base is one of
// `labels` AND, if the rule names a `basis`, the workout's own pace-percent
// basis matches and its percentage falls inside [percentMin, percentMax].
// Pace-conditioned rules come first in the array and win over bare-label
// rules for the same label, which is what lets one "Intervals" label
// resolve to four different sessions.
type MatchRule = {
  entryId: string;
  labels: string[];
  basis?: PaceReferenceKey;
  percentMin?: number;
  percentMax?: number;
};

const INTERVAL_LABELS = ["intervals", "interval", "vo₂", "vo2", "reps", "repeats", "long repeats"];
const STEADY_LABELS = ["steady state", "steady", "tempo", "threshold", "fast continuous", "fast continuous run", "cruise intervals", "strong"];
// Split out from STEADY_LABELS (Dec 2026): a genuine float-recovery
// alternating-km day (classifyFromSteps' own "Cruise Intervals" label --
// two reps-bearing steps at different percents, neither carrying a real
// rest duration) and a single continuous segment at the same percent
// (classifyFromSteps' "Steady State") are two structurally different
// sessions, and every alternating-km MATCH_RULES entry in this file
// (marathon, half, and 10K alike) is actually ABOUT the float shape
// specifically -- its own glossary prose always describes alternating
// legs, never a single continuous pace. Before this split, every one of
// those entries was keyed on INTERVAL_LABELS (which "cruise intervals"
// is not a member of) and so could never match any real day; "cruise
// intervals" lived only in STEADY_LABELS, which the fast-continuous-*
// entries use, so a Cruise Intervals day always fell through to whichever
// continuous-run entry shared its basis+percent band instead of its own
// intended alternating-km entry. Confirmed against real data for all
// three bases: 10K first (staging, Aug 29 2042 Summit 10K 100, a
// 7x(1km@100%, 1km@90%) day), then marathon/half (the same no-rest float
// shape in canyon.json's own "8-9 x (1 km at 100-102% MP, 1 km at 85%
// MP)" and the half QA athlete's own Cruise Intervals rows) -- all three
// alternating-km rule families below now use this set instead.
const CRUISE_LABELS = ["cruise intervals"];
const LONG_LABELS = ["lr", "long run", "mlr", "medium long run", "long fast run", "quality lr"];

const MATCH_RULES: MatchRule[] = [
  // Pace-conditioned rules, most specific first.
  { entryId: "intervals-100-5k", labels: INTERVAL_LABELS, basis: "5k", percentMin: 97.5 },
  { entryId: "intervals-95-5k", labels: INTERVAL_LABELS, basis: "5k", percentMin: 92, percentMax: 97.5 },
  // Real 86-88% 5K-basis interval days all land at exactly (86, 88) --
  // midpoint 87 -- with nothing between 88 and 90 in the data, so 88.5
  // (shared with intervals-90-5k's own floor below) is a clean,
  // unambiguous boundary rather than a forced one. 80 as the lower floor
  // is a judgment call, not a value seen in current data (nothing below
  // 86 exists yet): sub-threshold power work is a different stimulus
  // from cruise/strong (STEADY_LABELS, a disjoint label set anyway), so
  // the floor only has to be low enough to not need revisiting if a
  // slightly-lower real value ever shows up.
  { entryId: "intervals-86-88-5k", labels: INTERVAL_LABELS, basis: "5k", percentMin: 80, percentMax: 88.5 },
  // Floor is 88.5, matching the rule above's own ceiling -- the two bands
  // tile the 80-92% range with no gap and no overlap.
  { entryId: "intervals-90-5k", labels: INTERVAL_LABELS, basis: "5k", percentMin: 88.5, percentMax: 92 },
  { entryId: "long-repeats-110", labels: INTERVAL_LABELS, basis: "marathon", percentMin: 106.5 },
  // CRUISE_LABELS, not INTERVAL_LABELS (fixed Dec 2026, same bug as the
  // 10K rules below, found FIRST in the 10K work and proven to exist
  // here too before fixing it): every one of these marathon/half
  // alternating-km sessions is the float-recovery, no-rest-stated shape
  // (confirmed against the actual seed text, e.g. canyon.json's own
  // "8-9 x (1 km at 100-102% MP, 1 km at 85% MP)" -- no "with N min
  // walk/jog" anywhere), so classifyFromSteps always labels it "Cruise
  // Intervals", never a bare "Intervals" -- these two rules could not
  // have matched any real day since the day they were written. Left
  // broken for marathon/half specifically as part of the earlier
  // half-marathon work (same root cause as 10K's own
  // alternating-km-100-10k, fixed first during the 10K task); fixing it
  // here closes the same gap for the basis it was first written for.
  { entryId: "alternating-km-105", labels: CRUISE_LABELS, basis: "marathon", percentMin: 102.5, percentMax: 106.5 },
  { entryId: "alternating-km-100", labels: CRUISE_LABELS, basis: "marathon", percentMax: 102.5 },
  // Half-marathon counterparts, same thresholds as the marathon rules
  // directly above -- Canyon Half states its own percentages against HMP
  // at the same numeric bands Canyon Marathon uses against MP (e.g.
  // 103-107% HMP, not some HMP-specific recalculation), so no new
  // boundary math, just a parallel basis. Same CRUISE_LABELS fix as the
  // marathon rules immediately above, same reason.
  { entryId: "alternating-km-105-half", labels: CRUISE_LABELS, basis: "half", percentMin: 102.5, percentMax: 106.5 },
  { entryId: "alternating-km-100-half", labels: CRUISE_LABELS, basis: "half", percentMax: 102.5 },
  // 10K counterparts. Unlike half (which keeps marathon's own 105-vs-110
  // split, two distinct session shapes), the 10K library's own 105% AND
  // 110% sessions are the SAME shape -- distance reps with a real jog
  // recovery, not a float (confirmed against the actual seed text: "5 x 1
  // km at 105% 10k pace with 2 min jog", "7 x 800m at 110% 10k pace with 2
  // min jog") -- so one entry covers both rather than splitting them the
  // way the marathon/half rules above do.
  { entryId: "long-repeats-105-10k", labels: INTERVAL_LABELS, basis: "10k", percentMin: 102.5 },
  { entryId: "alternating-km-100-10k", labels: CRUISE_LABELS, basis: "10k", percentMax: 102.5 },
  { entryId: "cruise-intervals", labels: STEADY_LABELS, basis: "5k", percentMin: 87.5 },
  { entryId: "strong-run", labels: STEADY_LABELS, basis: "5k", percentMax: 87.5 },
  { entryId: "fast-continuous-105", labels: STEADY_LABELS, basis: "marathon", percentMin: 102.5 },
  { entryId: "fast-continuous-100", labels: STEADY_LABELS, basis: "marathon", percentMax: 102.5 },
  { entryId: "fast-continuous-100-half", labels: STEADY_LABELS, basis: "half", percentMax: 102.5 },
  // Covers both Davis's 90% "supportive endurance" and 95% "specific
  // endurance, clean continuous session" continuous (non-reps) runs under
  // one entry, the same way the marathon/half rules above fold their own
  // 90-100%-ish continuous range into one entry rather than one per rung.
  { entryId: "fast-continuous-95-10k", labels: STEADY_LABELS, basis: "10k", percentMax: 102.5 },
  { entryId: "long-fast-95", labels: LONG_LABELS, basis: "marathon", percentMin: 92.5 },
  { entryId: "long-fast-90", labels: LONG_LABELS, basis: "marathon", percentMax: 92.5 },
  { entryId: "long-fast-90-half", labels: LONG_LABELS, basis: "half", percentMax: 92.5 },
  // Scoped to the literal "quality lr" label only, NOT the full
  // LONG_LABELS set those two rules above use -- a bare "LR"/"Long Run"/
  // "MLR" that happens to carry a 5K pace-percent basis (seen in real
  // data, e.g. an athlete's plain long run with a leftover/unrelated
  // basis value) is not a quality long run and must keep falling through
  // to the long-easy/long-moderate bare-label rules below, not get swept
  // into this entry just because its basis matches.
  //
  // No percent window -- every real "Quality LR" day on a 5K basis seen
  // in template data (85% or 90%, General phase only) is this one
  // stimulus; a marathon-basis Quality LR is a structurally different
  // session (long-fast-90/95 above), so basis alone is the right split
  // here, the same way phaseBasisFor's own General-vs-Supportive/Specific
  // anchor choice already works in easy-pace-table.ts.
  { entryId: "quality-lr-5k", labels: ["quality lr"], basis: "5k" },

  // Bare-label rules.
  { entryId: "progression-run", labels: ["kenyan progression", "kenyan progression run", "progression", "progression run"] },
  { entryId: "easy-plus-strides", labels: ["easy + strides"] },
  { entryId: "moderate-effort", labels: ["moderate"] },
  { entryId: "mp-progression", labels: ["mp progression"] },
  { entryId: "strides", labels: ["strides"] },
  { entryId: "mid-run-pickups", labels: ["pickups", "mid-run pickups", "fartlek"] },
  { entryId: "long-moderate", labels: ["mlr", "medium long run", "long moderate", "moderate lr"] },
  { entryId: "long-easy", labels: ["lr", "long run", "long easy", "easy lr"] },
  { entryId: "doubles", labels: ["double", "doubles", "am/pm"] },
  { entryId: "low-key-race", labels: ["race", "low-key race"] },
  { entryId: "easy-running", labels: ["easy", "very easy", "recovery", "shakeout"] },
  { entryId: "double-threshold", labels: ["double threshold", "double-threshold"] },
  { entryId: "special-block", labels: ["special block"] },
  { entryId: "depletion-workout", labels: ["depletion", "depletion run", "depletion workout"] },
  { entryId: "hill-sprints", labels: ["hill sprints", "hill sprint"] },
  { entryId: "long-fast-stepwise", labels: ["stepwise long fast run", "stepwise"] },
];

// The one percentage a rule is tested against: the midpoint of a range,
// or the single value when only one was set. A range narrow enough to
// straddle two rules' boundaries is vanishingly rare in practice and the
// midpoint resolves it the way a coach would read it.
function representativePercent(pace: GlossaryPaceContext): number | null {
  if (pace.min != null && pace.max != null) return (pace.min + pace.max) / 2;
  return pace.min ?? pace.max ?? null;
}

function ruleMatches(rule: MatchRule, label: string, pace: GlossaryPaceContext | null): boolean {
  if (!rule.labels.includes(label)) return false;
  if (!rule.basis) return true;
  if (!pace || pace.basis !== rule.basis) return false;
  const percent = representativePercent(pace);
  if (percent == null) return false;
  if (rule.percentMin != null && percent < rule.percentMin) return false;
  if (rule.percentMax != null && percent >= rule.percentMax) return false;
  return true;
}

// Returns null for anything unrecognized, including OFF/rest/cross-training
// days and any label a coach invented, so the caller renders no section at
// all rather than a wrong explanation or an error.
export function getWorkoutGlossaryEntry(
  dayLabel: string | null,
  pace?: GlossaryPaceContext | null,
): WorkoutGlossaryEntry | null {
  if (!dayLabel) return null;
  const { base } = splitDayLabel(dayLabel);
  const label = base.toLowerCase();
  if (!label) return null;
  for (const rule of MATCH_RULES) {
    if (ruleMatches(rule, label, pace ?? null)) return getGlossaryEntryById(rule.entryId);
  }
  return null;
}

export type ResolvedGlossaryExample = {
  structure: string;
  // One line per segment, always present and always safe to render --
  // "First third: 7:45–8:05/mi (Easy Pace)" when a race is on file,
  // "First third: Easy Pace" (no number) when it is not. Never a
  // fabricated pace presented as the athlete's own.
  segments: { label: string; text: string }[];
  hasRace: boolean;
};

// The one place a glossary example's segments turn into real (or
// honestly absent) paces -- resolvePaceReference/formatResolvedPaceText
// are the same functions every other named-pace display in this codebase
// already uses (pace-reference.ts's own header comment), so this can
// never drift from what the rest of the app calls "Easy Pace" for the
// same athlete. `race` is the VIEWING athlete's own most recent race --
// for a coach reading a specific athlete's workout that's the workout's
// own athlete_id, never the coach's; for the general glossary page it's
// the signed-in athlete's own, or null for a coach with no athlete
// context of their own.
export function resolveGlossaryExample(example: WorkoutGlossaryExample, race: AthleteMostRecentRace | null): ResolvedGlossaryExample {
  return {
    structure: example.structure,
    segments: example.segments.map((segment) => {
      const resolved = resolvePaceReference(segment.reference, race);
      const text = race
        ? formatResolvedPaceText(resolved, PACE_REFERENCE_LABELS[segment.reference])
        : PACE_REFERENCE_LABELS[segment.reference];
      return { label: segment.label, text };
    }),
    hasRace: race != null,
  };
}

export const GLOSSARY_PHASE_LABELS: Record<GlossaryPhase, string> = {
  general: "General phase",
  supportive: "Supportive phase",
  specific: "Specific phase",
  advanced: "Advanced sessions",
  any: "Any phase",
};

export const GLOSSARY_PHASE_ORDER: GlossaryPhase[] = ["any", "general", "supportive", "specific", "advanced"];
