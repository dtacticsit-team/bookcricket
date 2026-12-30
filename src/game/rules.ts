import { randomInt } from "@/lib/random";
import { ACHIEVEMENTS, BOOK, STAR_EVERY, type Achievement } from "./config";

/** The two facing pages showing when the book falls open. */
export interface Opening {
  leftPage: number;
  rightPage: number;
}

/** One opening of the book, scored. */
export interface Ball extends Opening {
  id: number;
  /** The last digit of the right-hand page number. 0 means out. */
  runs: number;
  out: boolean;
}

/** The spread whose right-hand page is `rightPage`. The left page is the one before it. */
export function openingAt(rightPage: number): Opening {
  return { leftPage: rightPage - 1, rightPage };
}

/**
 * THE scoring rule, and the only place runs are worked out: the last digit of
 * the RIGHT-HAND page. The left-hand page is printed, but never counted.
 */
export function runsFor(opening: Opening): number {
  return opening.rightPage % 10;
}

export function makeBall(id: number, rightPage: number): Ball {
  const opening = openingAt(rightPage);
  const runs = runsFor(opening);
  return { ...opening, id, runs, out: runs === 0 };
}

/**
 * Lets the book fall open somewhere at random. Right-hand pages are the even
 * ones, so a spread is picked first. Every call is independent of the last.
 */
export function openAtRandom(id: number): Ball {
  return makeBall(id, 2 * randomInt(1, BOOK.lastPage / 2));
}

export function achievementFor(score: number): Achievement {
  let earned = ACHIEVEMENTS[0];
  for (const entry of ACHIEVEMENTS) {
    if (score >= entry.min) earned = entry;
  }
  return earned;
}

export function starsFor(score: number): number {
  return Math.floor(score / STAR_EVERY);
}

export function nextStarAt(score: number): number {
  return (starsFor(score) + 1) * STAR_EVERY;
}
