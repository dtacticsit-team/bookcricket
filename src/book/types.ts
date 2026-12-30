import type { Opening } from "@/game/rules";
import type { CoverLabel } from "./coverArt";

export type Zone = "home" | "play";

export interface Point {
  x: number;
  y: number;
}

export interface Metrics {
  /** Width of a closed cover's page, in CSS pixels. */
  closedPage: number;
  /** Width of one page of the open book, in CSS pixels. */
  openPage: number;
}

/** Where things are on screen once the book has fallen open, from the middle of the stage. */
export interface Landing {
  unit: number;
  /** Centre of the right-hand page. */
  centre: Point;
  /** The printed number on the right-hand page. */
  folio: Point;
  /** Far and near edges of the open book. */
  top: number;
  bottom: number;
}

/** Where the desk photograph sits, relative to the book's canvas. */
export interface LightBox {
  x: number;
  y: number;
  size: number;
}

export interface BookView {
  setArt(emblem: HTMLImageElement, engravings: HTMLImageElement): void;
  setLabel(label: CoverLabel): void;
  /** `bleed` is the extra canvas around the stage for pages in the air. */
  resize(stageWidth: number, stageHeight: number, bleed: number, zone: Zone): Metrics;
  setLight(desk: HTMLImageElement, box: LightBox): void;
  /** Gets a spread ready in the background, so opening at it is instant. */
  prepare(opening: Opening): void;
  /** Opens at a spread. An already open book claps shut first. */
  open(opening: Opening, shut: number, open: number): void;
  /** Lies open at a spread with no animation. */
  show(opening: Opening): void;
  close(length: number): void;
  /** While idle and closed, the cover lifts now and then as if a fan were on. */
  setIdle(on: boolean): void;
  /** Lifts the cover a little, for hover. */
  setPeek(on: boolean): void;
  landing(opening: Opening): Landing | null;
  destroy(): void;
}
