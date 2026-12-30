/** Where the camera stands for a given screen. */
import {
  CAMERA_DIST,
  COVER_H,
  COVER_W,
  FOLIO,
  lerp,
  PAGE_H,
  restHeight,
  stackFor,
  TARGET_Z,
  THICKNESS,
  TILT_COS,
  TILT_SIN,
} from "./geometry";
import type { Landing, Point, Zone } from "./types";

export interface View {
  /** The point on the book that sits in the middle of the stage. */
  x: number;
  y: number;
  /** Pixels per page width at that point. */
  u: number;
}

export interface Framing {
  closed: View;
  /** The open book, always with both pages on screen. */
  open: View;
}

export const mixView = (a: View, b: View, k: number): View => ({
  x: lerp(a.x, b.x, k),
  y: lerp(a.y, b.y, k),
  u: lerp(a.u, b.u, k),
});

/** The same perspective the vertex shader applies. */
export function project(view: View, x: number, y: number, z: number): Point {
  const dx = x - view.x;
  const dy = y - view.y;
  const dz = z - TARGET_Z;
  const scale = (view.u * CAMERA_DIST) / (CAMERA_DIST - dy * TILT_SIN - dz * TILT_COS);
  return { x: dx * scale, y: (dy * TILT_COS - dz * TILT_SIN) * scale };
}

/**
 * Both pages are always in view, because the player has to see which number
 * counts. On a narrow phone only the rim of the cover leaves the screen. There
 * the spare height is gathered under the book, for the magnifying glass.
 */
export function frameStage(width: number, height: number, zone: Zone): Framing {
  const openU = Math.floor(Math.min(width / (COVER_W * 2 + 0.02), height / (COVER_H + 0.1)));
  const closedU = Math.floor(
    Math.min((width * 0.88) / (COVER_W + 0.04), (height * (zone === "home" ? 0.9 : 0.88)) / (COVER_H + 0.04)),
  );

  const bookHeight = (COVER_H + 0.02) * openU;
  const headroom = openU * 0.3;
  const spare = height - headroom - bookHeight;
  let y = 0.035;
  if (zone === "play" && spare >= Math.max(112, openU * 0.6)) {
    const top = headroom + (spare - Math.min(spare, openU * 1.15)) / 2;
    y += (height / 2 - (top + bookHeight / 2)) / (openU * TILT_COS);
  }

  return { closed: { x: COVER_W / 2, y: 0.035, u: closedU }, open: { x: 0, y, u: openU } };
}

export function landingFor(view: View, rightPage: number, to: typeof project = project): Landing {
  const stack = stackFor(rightPage, "right");
  const folio = 1 - FOLIO.x;
  return {
    unit: view.u,
    centre: to(view, 0.5, -0.04, restHeight(0.5, stack)),
    folio: to(view, folio, (FOLIO.y - 0.5) * PAGE_H, restHeight(folio, stack)),
    top: to(view, 0, -COVER_H / 2, THICKNESS).y,
    bottom: to(view, 0, COVER_H / 2, 0).y,
  };
}
