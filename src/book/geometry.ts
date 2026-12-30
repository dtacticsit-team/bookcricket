/**
 * Shared measurements of the book. Lengths are in page widths unless noted,
 * so the same numbers work at every screen size.
 *
 * x runs across the desk (0 at the spine), y runs down the page towards the
 * reader, and z is height above the desk.
 */
import { BOOK } from "@/game/config";

/** Page width divided by page height. */
export const PAGE_ASPECT = 0.7;

/** Page height. */
export const PAGE_H = 1 / PAGE_ASPECT;

/** How far the hard cover reaches past the pages. */
export const OVERHANG_X = 0.05;
export const OVERHANG_Y = 0.036;

export const COVER_W = 1 + OVERHANG_X;
export const COVER_H = PAGE_H + OVERHANG_Y * 2;

/** Thickness of all the pages together, and of one cover board. */
export const THICKNESS = 0.18;
export const BOARD = 0.022;

/** The reader looks down at the desk from a chair, not from straight above. */
const TILT = (22 * Math.PI) / 180;
export const TILT_SIN = Math.sin(TILT);
export const TILT_COS = Math.cos(TILT);
export const CAMERA_DIST = 5.2;
/** Height the camera is focused on. */
export const TARGET_Z = 0.08;

/**
 * Centre of the printed page number, as a fraction of the page:
 * x is measured in from the outer edge, y down from the top.
 */
export const FOLIO = { x: 0.135, y: 0.938 } as const;

export type Side = "left" | "right";

/** Thickness of the pages lying on one side when the book is open at `page`. */
export function stackFor(page: number, side: Side): number {
  const through = clamp01((page - BOOK.firstPage) / (BOOK.lastPage - BOOK.firstPage));
  const left = THICKNESS * lerp(0.07, 0.84, through);
  return side === "left" ? left : THICKNESS * 0.91 - left;
}

/**
 * Height of an open page at `t` (0 at the spine, 1 at the outer edge). It rises
 * out of the gutter, crests, then lies flat on the pages beneath.
 */
export function restHeight(t: number, stack: number): number {
  const crest = 0.034 * Math.min(1, stack / 0.06);
  return stack * (1 - Math.exp(-t / 0.05)) + crest * Math.exp(-(((t - 0.19) / 0.13) ** 2));
}

export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeIn = (t: number): number => t * t * t;
export const smooth = (t: number): number => t * t * (3 - 2 * t);
