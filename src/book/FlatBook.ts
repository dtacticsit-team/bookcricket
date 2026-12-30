/**
 * For the rare device without WebGL 2: the same pages, drawn flat with no
 * turning animation, so the game still plays from start to finish.
 */
import { openingAt, type Opening } from "@/game/rules";
import { paintCover, type Cover, type CoverLabel } from "./coverArt";
import { frameStage, landingFor, type Framing, type View } from "./framing";
import { COVER_H, COVER_W, PAGE_H } from "./geometry";
import { PagePress } from "./pageArt";
import type { BookView, Landing, Metrics, Point, Zone } from "./types";

const flat = (view: View, x: number, y: number): Point => ({ x: (x - view.x) * view.u, y: (y - view.y) * view.u });

export class FlatBook implements BookView {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly canvas: HTMLCanvasElement;
  private readonly press = new PagePress();
  private framing: Framing | null = null;
  private width = 0;
  private height = 0;
  private emblem: HTMLImageElement | null = null;
  private label: CoverLabel = { name: "", nameCaption: "Name", subject: "Cricket", subjectCaption: "Subject", scoreCaption: "Best score", score: "" };
  private cover: Cover | null = null;
  private opening: Opening = openingAt(2);
  private isOpen = false;
  private timer = 0;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.canvas = canvas;
    this.ctx = ctx;
  }

  setArt(emblem: HTMLImageElement, engravings: HTMLImageElement): void {
    this.emblem = emblem;
    this.press.setEngravings(engravings);
    this.paint();
  }

  setLabel(label: CoverLabel): void {
    this.label = label;
    this.paint();
  }

  resize(stageWidth: number, stageHeight: number, bleed: number, zone: Zone): Metrics {
    this.framing = frameStage(stageWidth, stageHeight, zone);
    this.width = stageWidth + bleed * 2;
    this.height = stageHeight + bleed * 2;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * scale);
    this.canvas.height = Math.round(this.height * scale);
    this.paint();
    return { closedPage: this.framing.closed.u, openPage: this.framing.open.u };
  }

  setLight(): void {}

  prepare(): void {}

  open(opening: Opening, shut: number, open: number): void {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.show(opening), Math.max(0, shut + open - 30));
  }

  show(opening: Opening): void {
    this.opening = opening;
    this.isOpen = true;
    this.draw();
  }

  close(): void {
    window.clearTimeout(this.timer);
    this.isOpen = false;
    this.draw();
  }

  setIdle(): void {}

  setPeek(): void {}

  landing(opening: Opening): Landing | null {
    return this.framing ? landingFor(this.framing.open, opening.rightPage, flat) : null;
  }

  destroy(): void {
    window.clearTimeout(this.timer);
  }

  private paint(): void {
    if (!this.framing) return;
    const width = this.framing.closed.u * COVER_W * 2;
    this.cover = paintCover(width, (width * COVER_H) / COVER_W, this.emblem, this.label);
    this.draw();
  }

  private draw(): void {
    const { ctx, framing } = this;
    if (!framing) return;
    const view = this.isOpen ? framing.open : framing.closed;
    const u = view.u;
    ctx.setTransform(this.canvas.width / this.width, 0, 0, this.canvas.height / this.height, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.translate(this.width / 2 - view.x * u, this.height / 2 - view.y * u);
    ctx.shadowColor = "rgba(20, 8, 2, 0.6)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 14;
    if (!this.isOpen) {
      if (this.cover) ctx.drawImage(this.cover.art, 0, (-COVER_H * u) / 2, COVER_W * u, COVER_H * u);
      return;
    }
    ctx.fillStyle = "#1b4132";
    ctx.fillRect(-COVER_W * u, (-COVER_H * u) / 2, COVER_W * u * 2, COVER_H * u);
    ctx.shadowColor = "transparent";
    const res = u * 2;
    const { leftPage, rightPage } = this.opening;
    ctx.drawImage(this.press.print(leftPage, "left", res), -u, (-PAGE_H * u) / 2, u, PAGE_H * u);
    // The left-hand page does not count, so it sits back a little.
    ctx.fillStyle = "rgba(40, 22, 8, 0.18)";
    ctx.fillRect(-u, (-PAGE_H * u) / 2, u, PAGE_H * u);
    ctx.drawImage(this.press.print(rightPage, "right", res), 0, (-PAGE_H * u) / 2, u, PAGE_H * u);
  }
}
