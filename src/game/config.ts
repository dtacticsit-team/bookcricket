/**
 * Everything you might want to tune about the game lives here.
 * Text is never stored here; components look it up by key (see src/i18n).
 */

/**
 * The book. It falls open to two facing pages: an odd number on the left and the
 * next, even, number on the right. Only the right-hand one is scored, so an
 * opening is worth 2, 4, 6 or 8, or is out on 0, each with a 1 in 5 chance.
 *
 * Keep lastPage a multiple of 10 so the five outcomes stay equally likely.
 */
export const BOOK = {
  firstPage: 1,
  lastPage: 300,
} as const;

/** All durations in milliseconds. */
export interface Timing {
  /** An already open book claps shut before it is opened again. */
  shut: number;
  /** Cover swings over, pages riffle, the last leaf settles. */
  open: number;
  /** Short lock after landing, so a double tap can never bowl two balls. */
  settle: number;
  /** The held breath between seeing a 0 and the OUT stamp coming down. */
  outFreeze: number;
  /** Time from landing on a 0 until the report card arrives. */
  outToResult: number;
  /** Replay and share stay untappable for this long after OUT. */
  dockDelay: number;
}

export const TIMING: Timing = {
  shut: 200,
  open: 880,
  settle: 230,
  outFreeze: 560,
  outToResult: 3000,
  dockDelay: 1300,
};

/** Used when the player prefers reduced motion. */
export const TIMING_REDUCED: Timing = {
  shut: 0,
  open: 260,
  settle: 200,
  outFreeze: 160,
  outToResult: 1500,
  dockDelay: 600,
};

/** A gold star is earned every time the score passes a multiple of this. */
export const STAR_EVERY = 25;

const MILESTONE_KEYS: Record<number, string> = {
  25: "milestone.25",
  50: "milestone.50",
  75: "milestone.75",
  100: "milestone.100",
  150: "milestone.150",
  200: "milestone.200",
  300: "milestone.300",
};

/** The translation key and values for a milestone banner. */
export function milestone(value: number): { key: string; vars: { n: number } } {
  const key = MILESTONE_KEYS[value];
  return key ? { key, vars: { n: value } } : { key: "milestone.generic", vars: { n: value } };
}

/** Runs that get a shout of their own, as a translation key. */
export const SHOUTS: Record<number, string> = {
  4: "shout.four",
  6: "shout.six",
  8: "shout.eight",
};

export interface Achievement {
  min: number;
  /** Looked up as `ach.<id>.title` and `ach.<id>.remark`. */
  id: string;
}

/**
 * With a 1 in 5 chance of getting out, the average game is worth 20.
 * Roughly 3 games in 10 reach 25, 1 in 10 reaches 50 and 1 in 90 reaches 100.
 */
export const ACHIEVEMENTS: Achievement[] = [
  { min: 0, id: "golden" },
  { min: 1, id: "school" },
  { min: 10, id: "bench" },
  { min: 25, id: "street" },
  { min: 50, id: "champion" },
  { min: 75, id: "pride" },
  { min: 100, id: "legend" },
];

/** Longest player name accepted in a link or on a card. */
export const NAME_MAX = 18;
