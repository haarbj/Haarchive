// Guided sample data for the /teams preview board. This is illustrative
// content for a marketing page, not live product data -- no real athlete
// names, rosters, or results. Meeting points are generalized and the
// team's own workout vocabulary (LSLM, OYO, ISP hill loop, Scannell
// Plyos, XC FLATS) is kept as written, per the approved draft.

export type Group = "red" | "black" | "green";

export const GROUP_LABEL: Record<Group, string> = {
  red: "Red",
  black: "Black",
  green: "Green",
};

export type SeasonPhase = {
  name: string;
  sub: string;
  current?: boolean;
  meet?: string;
};

export const SEASON_PHASES: SeasonPhase[] = [
  { name: "General", sub: "Summer base, done" },
  { name: "Specific", sub: "Preseason, done Aug 24" },
  { name: "Competition", sub: "Now, week 3 of 7", current: true, meet: "Invitational · Sat Sep 21" },
  { name: "Championship", sub: "Taper, from Oct 14", meet: "League meet Oct 19 · State series Oct 26" },
];

export const WEEK_SUBTITLE = "Competition Phase Week 3, 95% volume";

export type DayColumn = {
  key: string;
  short: string;
  date: string;
  isToday?: boolean;
};

export const WEEK_DAYS: DayColumn[] = [
  { key: "mon", short: "Mon", date: "Sep 9" },
  { key: "tue", short: "Tue", date: "Sep 10" },
  { key: "wed", short: "Wed", date: "Sep 11" },
  { key: "thu", short: "Thu · Today", date: "Sep 12", isToday: true },
  { key: "fri", short: "Fri", date: "Sep 13" },
  { key: "sat", short: "Sat", date: "Sep 14" },
  { key: "sun", short: "Sun", date: "Sep 15" },
];

export type DayWorkout = {
  warm?: string;
  main: string;
  cue?: string;
  dev?: string;
  notes?: string;
  time?: string;
};

export type GroupWeek = {
  group: Group;
  days: Record<string, DayWorkout>;
};

export const WEEK_TABLE: GroupWeek[] = [
  {
    group: "red",
    days: {
      mon: { warm: "LSLM", main: "50min", cue: "Conversational the whole way.", dev: "10x strides; core", time: "6:00 AM, school" },
      tue: {
        warm: "Quality Warmup",
        main: "tempo / threshold based on morning conditions",
        cue: "Comfortably hard, controlled.",
        dev: "Cooldown; Scannell Plyos",
        time: "5:45 AM, school",
      },
      wed: { warm: "LSLM", main: "10x25sec Hill Striders", cue: "Fast and relaxed uphill.", dev: "Hips", time: "6:00 AM, hill" },
      thu: {
        warm: "Quality Warmup",
        main: "8x 1K @ VO2 max w/2min jogging rest",
        cue: "Hard but repeatable, last rep like the first.",
        dev: "Cooldown; Scannell Plyos",
        notes: "XC FLATS",
        time: "5:30 AM, school",
      },
      fri: { warm: "LSLM", main: "40min indoor EASY", cue: "Truly easy. Tomorrow is the long run.", dev: "Strides; self-care", time: "OYO" },
      sat: {
        warm: "Long-run Warmup",
        main: "11miles w/4mile closing tempo",
        cue: "Steady early, close with control.",
        dev: "6x strides; core and hips",
        time: "6:00 AM, park gate",
      },
      sun: { warm: "LSLM", main: "45min indoor EASY", cue: "Conversational the whole way.", dev: "Foam roll; self-improvement", time: "OYO" },
    },
  },
  {
    group: "black",
    days: {
      mon: { warm: "LSLM", main: "40min", cue: "Conversational the whole way.", dev: "10x strides; core", time: "6:00 AM, school" },
      tue: {
        warm: "Quality Warmup",
        main: "tempo / steady / uptempo based on morning conditions",
        cue: "Steady, controlled, no racing.",
        dev: "Cooldown; Scannell Plyos",
        time: "5:45 AM, school",
      },
      wed: { warm: "LSLM", main: "8x25sec Hill Striders", cue: "Fast and relaxed uphill.", dev: "Hips", time: "6:00 AM, hill" },
      thu: {
        warm: "Quality Warmup",
        main: "7x 800m @ VO2 max w/2min jogging rest",
        cue: "Hard but repeatable, last rep like the first.",
        dev: "Cooldown; Scannell Plyos",
        notes: "XC FLATS",
        time: "5:30 AM, school",
      },
      fri: { warm: "LSLM", main: "30min indoor EASY", cue: "Truly easy. Tomorrow is the long run.", dev: "Strides; self-care", time: "OYO" },
      sat: {
        warm: "Long-run Warmup",
        main: "9miles w/2mile closing tempo",
        cue: "Steady early, close with control.",
        dev: "6x strides; core and hips",
        time: "6:00 AM, park gate",
      },
      sun: { warm: "LSLM", main: "35min indoor EASY", cue: "Conversational the whole way.", dev: "Foam roll; self-improvement", time: "OYO" },
    },
  },
  {
    group: "green",
    days: {
      mon: { warm: "LSLM", main: "25min", cue: "Conversational the whole way, finish fresh.", dev: "Strides; core", time: "6:00 AM, school" },
      tue: { warm: "LSLM", main: "25min", cue: "Conversational the whole way, finish fresh.", dev: "Strides; core", time: "6:00 AM, school" },
      wed: { warm: "Quality Warmup", main: "Track Workout", cue: "Relaxed speed, full recoveries.", dev: "Strides; core", time: "6:00 AM, school" },
      thu: {
        warm: "LSLM",
        main: "25min ISP hill loop",
        cue: "Conversational the whole way, finish fresh.",
        dev: "Foam roll; self-improvement",
        time: "6:00 AM, school",
      },
      fri: { warm: "—", main: "Off", cue: "Rest is the workout today." },
      sat: {
        warm: "Long-run Warmup",
        main: "45min progressive",
        cue: "Start easy, finish steady.",
        dev: "Strides; core",
        time: "6:00 AM, park gate",
      },
      sun: { warm: "—", main: "Off", cue: "Rest is the workout today." },
    },
  },
];

export type WhyKey = "vo2" | "easy";

// The short inline explanation behind the Today board's "Why this
// workout" chip -- distinct from (and shorter than) the Education
// section's full what-it-builds/how-it-should-feel/common-mistake example
// card below, which is a separate static illustration, not tied to this
// popup.
export const WHY_POPUP: Record<WhyKey, { title: string; body: string }> = {
  vo2: {
    title: "VO2 max intervals",
    body: "Top-end aerobic power. Hard but repeatable — don’t race rep one.",
  },
  easy: {
    title: "Easy aerobic running",
    body: "Builds the base. Conversational, finish fresh.",
  },
};

export type TodayEntry = {
  group: Group;
  warm?: string;
  main: string;
  cue: string;
  time: string;
  sub?: string;
  whyKey?: WhyKey;
};

export const TODAY_ENTRIES: TodayEntry[] = [
  {
    group: "red",
    warm: "Quality Warmup",
    main: "8x 1K @ VO2 max w/2min jogging rest",
    cue: "Hard but repeatable, last rep like the first · cooldown; Scannell Plyos",
    time: "5:30 AM, school",
    sub: "XC FLATS",
    whyKey: "vo2",
  },
  {
    group: "black",
    warm: "Quality Warmup",
    main: "7x 800m @ VO2 max w/2min jogging rest",
    cue: "Hard but repeatable, last rep like the first · cooldown; Scannell Plyos",
    time: "5:30 AM, school",
    sub: "XC FLATS",
    whyKey: "vo2",
  },
  {
    group: "green",
    warm: "LSLM",
    main: "25min ISP hill loop",
    cue: "Conversational the whole way, finish fresh · foam roll; self-improvement",
    time: "6:00 AM, school",
    whyKey: "easy",
  },
];

export const CHANGE_BANNER = "Thu moved to 5:30 AM (heat).";
export const CHANGE_BANNER_STAMP = "Updated Wed 8:42 PM:";

export type LadderRow = {
  group: Group;
  sub: string;
  doseLines: string[];
};

export const LADDER_ROWS: LadderRow[] = [
  { group: "red", sub: "Long-run Warmup · 6:00 AM, park gate", doseLines: ["11 miles", "4-mile closing tempo"] },
  { group: "black", sub: "Long-run Warmup · 6:00 AM, park gate", doseLines: ["9 miles", "2-mile closing tempo"] },
  { group: "green", sub: "Long-run Warmup · 6:00 AM, park gate", doseLines: ["45min", "progressive"] },
];
