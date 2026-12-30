import { BOOK } from "@/game/config";
import { fillGrain, makeSheet, stencil } from "@/lib/canvas";
import { seeded } from "@/lib/random";
import { CHAPTERS, FIGURES, FIGURE_SHEET, RUNNING_HEAD, type Chapter } from "./content";
import { FOLIO, PAGE_H, type Side } from "./geometry";

const INK = "rgba(43, 32, 22, 0.88)";
const INK_SOFT = "rgba(43, 32, 22, 0.6)";
const PENCIL = "rgba(70, 64, 60, 0.72)";
const BLUE_INK = "rgba(40, 68, 140, 0.82)";

const print = (weight: number, size: number) => `${weight} ${size}px Eczar, Georgia, serif`;
const hand = (size: number) => `400 ${size}px Kalam, cursive`;

type Kind = "opener" | "text" | "figure" | "plate" | "exercise";

const PAGES_PER_CHAPTER = Math.ceil((BOOK.lastPage - BOOK.firstPage + 1) / CHAPTERS.length);

function chapterOf(page: number): { chapter: Chapter; number: number; index: number } {
  const offset = page - BOOK.firstPage;
  const number = Math.min(CHAPTERS.length - 1, Math.max(0, Math.floor(offset / PAGES_PER_CHAPTER)));
  return { chapter: CHAPTERS[number], number, index: offset - number * PAGES_PER_CHAPTER };
}

function kindOf(index: number): Kind {
  if (index <= 0) return "opener";
  return (["figure", "text", "exercise", "plate", "text", "figure", "exercise"] as const)[index % 7];
}

/** Prints pages. Built once, then asked for one page at a time. */
export class PagePress {
  private figures: HTMLCanvasElement | null = null;

  setEngravings(image: HTMLImageElement): void {
    this.figures = stencil(image, FIGURE_SHEET.width, FIGURE_SHEET.height, "dark", [43, 32, 22]);
  }

  /** `side` is which half of the spread the page sits on. `width` is in device pixels. */
  print(page: number, side: Side, width: number): HTMLCanvasElement {
    const { canvas, ctx } = makeSheet(width, width * PAGE_H);
    const w = canvas.width;
    const h = canvas.height;
    const left = side === "left";
    const random = seeded(page * 7919 + 13);

    this.paper(ctx, w, h, left, random);

    // Page 1 faces the inside of the cover, and so does the last page.
    if (page < BOOK.firstPage || page > BOOK.lastPage) return canvas;

    const { chapter, number, index } = chapterOf(page);
    const inner = w * 0.13;
    const outer = w * 0.1;
    const x = left ? outer : inner;
    const column = w - inner - outer;
    const size = w * 0.0415;
    const kind = kindOf(index);

    ctx.textBaseline = "alphabetic";

    if (kind !== "opener") {
      ctx.fillStyle = INK_SOFT;
      ctx.font = print(500, w * 0.032);
      ctx.textAlign = left ? "left" : "right";
      ctx.fillText(left ? RUNNING_HEAD : chapter.title, left ? x : x + column, h * 0.062);
      ctx.fillRect(x, h * 0.074, column, Math.max(1, w * 0.0018));
    }

    const block = { x, column, size, top: h * 0.118, bottom: h * 0.878 };
    ctx.textAlign = "left";
    ctx.fillStyle = INK;

    if (kind === "opener") this.opener(ctx, chapter, number, block, h);
    else if (kind === "exercise") this.exercise(ctx, chapter, index, block);
    else if (kind === "plate") this.plate(ctx, chapter, block, index);
    else this.reading(ctx, chapter, index, block, kind === "figure");

    if (random() < 0.62) this.marginalia(ctx, chapter, w, h, left, random);
    if (!left) this.flipbook(ctx, w * 0.24, h * 0.95, w * 0.075, ((page >> 1) % 8) / 8);
    this.folio(ctx, page, w, h, left);

    return canvas;
  }

  private paper(ctx: CanvasRenderingContext2D, w: number, h: number, left: boolean, random: () => number) {
    const base = ctx.createLinearGradient(left ? w : 0, 0, left ? 0 : w, h);
    base.addColorStop(0, "#f1e3c4");
    base.addColorStop(0.55, "#f4e8cd");
    base.addColorStop(1, "#ead8b2");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    fillGrain(ctx, "paper", 0, 0, w, h, Math.max(1, w / 420));

    // Age gathers at the edges and in a few brown spots.
    const edge = ctx.createRadialGradient(w / 2, h / 2, h * 0.36, w / 2, h / 2, h * 0.74);
    edge.addColorStop(0, "rgba(160, 112, 52, 0)");
    edge.addColorStop(1, "rgba(160, 112, 52, 0.2)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      const r = w * (0.004 + random() * 0.013);
      const sx = random() * w;
      const sy = random() * h;
      const spot = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      spot.addColorStop(0, "rgba(150, 98, 44, 0.2)");
      spot.addColorStop(1, "rgba(150, 98, 44, 0)");
      ctx.fillStyle = spot;
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
  }

  private folio(ctx: CanvasRenderingContext2D, page: number, w: number, h: number, left: boolean) {
    ctx.save();
    // Only the right-hand number is scored, so it is large and dark. The left one stays quiet.
    ctx.font = print(left ? 600 : 800, w * (left ? 0.07 : 0.125));
    ctx.fillStyle = left ? INK_SOFT : INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(page), left ? w * FOLIO.x : w * (1 - FOLIO.x), h * FOLIO.y + w * 0.012);
    ctx.restore();
  }

  private opener(ctx: CanvasRenderingContext2D, chapter: Chapter, number: number, block: Block, h: number) {
    const { x, column, size } = block;
    ctx.fillStyle = INK_SOFT;
    ctx.font = print(500, size);
    ctx.fillText(`Chapter ${number + 1}`, x, h * 0.105);
    ctx.fillStyle = INK;
    let titleSize = size * 2.1;
    ctx.font = print(800, titleSize);
    const measured = ctx.measureText(chapter.title).width;
    if (measured > column) {
      titleSize *= column / measured;
      ctx.font = print(800, titleSize);
    }
    ctx.fillText(chapter.title, x, h * 0.158);

    const figureBottom = this.figure(ctx, chapter, x + column * 0.06, h * 0.185, column * 0.88, h * 0.29);
    this.paragraphs(ctx, chapter.paragraphs, { ...block, top: figureBottom + size * 1.9 }, true);
  }

  private reading(ctx: CanvasRenderingContext2D, chapter: Chapter, index: number, block: Block, withFigure: boolean) {
    const turned = rotate(chapter.paragraphs, index);
    if (!withFigure) {
      this.paragraphs(ctx, [...turned, ...turned], block, false);
      return;
    }
    const y = this.paragraphs(ctx, turned.slice(0, 1), block, false);
    const after = this.figure(
      ctx,
      chapter,
      block.x + block.column * 0.12,
      y + block.size * 0.2,
      block.column * 0.76,
      block.size * 10.5,
    );
    this.caption(ctx, chapter, index, block, after + block.size * 1.1);
    this.paragraphs(ctx, turned.slice(1), { ...block, top: after + block.size * 3.2 }, false);
  }

  private plate(ctx: CanvasRenderingContext2D, chapter: Chapter, block: Block, index: number) {
    const room = block.bottom - block.top;
    const after = this.figure(ctx, chapter, block.x, block.top + room * 0.12, block.column, room * 0.6);
    this.caption(ctx, chapter, index, block, after + block.size * 1.8);
  }

  private exercise(ctx: CanvasRenderingContext2D, chapter: Chapter, index: number, block: Block) {
    const { x, column, size } = block;
    ctx.fillStyle = INK;
    ctx.font = print(700, size * 1.4);
    ctx.fillText("Exercises", x, block.top + size * 0.8);
    let y = block.top + size * 3;
    rotate(chapter.exercise, index).forEach((question, i) => {
      ctx.font = print(600, size);
      ctx.fillStyle = INK;
      ctx.fillText(`${i + 1}.`, x, y);
      y = this.paragraph(ctx, question, x + size * 1.5, y, column - size * 1.5, size, block.bottom, 0) + size * 0.75;
    });
    this.figure(ctx, chapter, x + column * 0.16, y + size * 0.2, column * 0.68, Math.max(0, block.bottom - y - size));
  }

  private caption(ctx: CanvasRenderingContext2D, chapter: Chapter, index: number, block: Block, y: number) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = INK_SOFT;
    ctx.font = print(500, block.size * 0.86);
    ctx.fillText(`Fig. ${index}. ${chapter.caption}`, block.x + block.column / 2, y);
    ctx.restore();
  }

  /** Draws the chapter's engraving inside a box and returns the y it ends at. */
  private figure(ctx: CanvasRenderingContext2D, chapter: Chapter, x: number, y: number, w: number, h: number): number {
    const crop = FIGURES[chapter.figure];
    const scale = Math.min(w / crop.w, h / crop.h);
    if (!this.figures || scale <= 0.05) return y;
    const dw = crop.w * scale;
    const dh = crop.h * scale;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(this.figures, crop.x, crop.y, crop.w, crop.h, x + (w - dw) / 2, y, dw, dh);
    ctx.globalAlpha = 1;
    return y + dh;
  }

  private paragraphs(ctx: CanvasRenderingContext2D, list: string[], block: Block, dropCap: boolean): number {
    let y = block.top + block.size * 0.8;
    list.forEach((text, i) => {
      if (y > block.bottom) return;
      const indent = i === 0 ? 0 : block.size * 1.4;
      y = this.paragraph(ctx, text, block.x, y, block.column, block.size, block.bottom, indent, dropCap && i === 0);
    });
    return y;
  }

  /** Justified setting, the way a compositor would do it. Returns the next baseline. */
  private paragraph(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    width: number,
    size: number,
    bottom: number,
    indent: number,
    dropCap = false,
  ): number {
    const leading = size * 1.44;
    let words = text.split(" ");
    let capWidth = 0;

    if (dropCap) {
      const letter = text[0];
      ctx.font = print(800, size * 3.2);
      ctx.fillStyle = INK;
      ctx.fillText(letter, x - size * 0.08, y + leading);
      capWidth = ctx.measureText(letter).width + size * 0.12;
      words = text.slice(1).split(" ");
    }

    ctx.font = print(400, size);
    ctx.fillStyle = INK;
    const space = ctx.measureText(" ").width;

    let line: string[] = [];
    let used = 0;
    let row = 0;

    const setLine = (last: boolean) => {
      if (!line.length || y > bottom) return;
      const start = row === 0 ? indent : 0;
      const shift = row < 2 ? capWidth : 0;
      const free = width - start - shift - used;
      const gap = last || line.length < 2 ? space : space + free / (line.length - 1);
      let cx = x + start + shift;
      for (const word of line) {
        ctx.fillText(word, cx, y);
        cx += ctx.measureText(word).width + gap;
      }
      y += leading;
      row++;
    };

    for (const word of words) {
      const wide = ctx.measureText(word).width;
      const limit = width - (row === 0 ? indent : 0) - (row < 2 ? capWidth : 0);
      if (line.length && used + space + wide > limit) {
        setLine(false);
        line = [];
        used = 0;
      }
      used += (line.length ? space : 0) + wide;
      line.push(word);
    }
    // Word gaps are measured without the final spread.
    setLine(true);
    return y;
  }

  private marginalia(
    ctx: CanvasRenderingContext2D,
    chapter: Chapter,
    w: number,
    h: number,
    left: boolean,
    random: () => number,
  ) {
    const note = chapter.notes[Math.floor(random() * chapter.notes.length)];
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = random() < 0.5 ? PENCIL : BLUE_INK;
    ctx.lineWidth = Math.max(1, w * 0.0045);
    ctx.lineCap = "round";
    ctx.font = hand(w * 0.056);
    ctx.textAlign = left ? "right" : "left";
    // Bottom margin, on the side away from the page number.
    ctx.translate(left ? w * 0.86 : w * 0.36, h * 0.945);
    ctx.rotate(-0.05 + random() * 0.06);
    // Notes on a right-hand page stop short of its page number.
    const room = w * (left ? 0.6 : 0.36);
    ctx.fillText(note, 0, 0, room);
    const length = Math.min(ctx.measureText(note).width, room);
    ctx.beginPath();
    ctx.moveTo(left ? -length : 0, w * 0.018);
    ctx.quadraticCurveTo((left ? -1 : 1) * length * 0.5, w * 0.03, left ? 0 : length, w * 0.014);
    ctx.stroke();
    ctx.restore();
  }

  /** The little batsman drawn in the corner, who plays a stroke when the pages riffle. */
  private flipbook(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = ctx.fillStyle = PENCIL;
    ctx.lineWidth = Math.max(1, s * 0.055);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const swing = -2.3 + t * 3.6;
    const line = (...points: number[]) => {
      ctx.beginPath();
      ctx.moveTo(points[0] * s, points[1] * s);
      for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i] * s, points[i + 1] * s);
      ctx.stroke();
    };
    ctx.beginPath();
    ctx.arc(0.02 * s, -0.92 * s, 0.12 * s, 0, Math.PI * 2);
    ctx.stroke();
    line(0, -0.8, 0.02, -0.4, -0.16, 0);
    line(0.02, -0.4, 0.2 + t * 0.12, 0);
    const hx = 0.2;
    const hy = -0.56;
    line(0, -0.7, hx, hy);
    ctx.lineWidth *= 1.9;
    line(hx, hy, hx + Math.cos(Math.PI / 2 - swing) * 0.46, hy + Math.sin(Math.PI / 2 - swing) * 0.46);
    ctx.beginPath();
    const away = t < 0.5 ? 1.1 - t * 1.4 : 0.4 + (t - 0.5) * 2.4;
    ctx.arc(away * s, (t < 0.5 ? -0.2 : -0.2 - (t - 0.5) * 1.6) * s, 0.05 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

interface Block {
  x: number;
  column: number;
  size: number;
  top: number;
  bottom: number;
}

function rotate<T>(list: T[], by: number): T[] {
  const k = by % list.length;
  return [...list.slice(k), ...list.slice(0, k)];
}
