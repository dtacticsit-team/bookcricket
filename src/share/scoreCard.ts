import deskUrl from "@/assets/desk.webp";
import emblemUrl from "@/assets/emblem.webp";
import { foilGradient, paintCover } from "@/book/coverArt";
import { SCALLOPS } from "@/components/props";
import { type Challenge, challengerName, SHARE_ORIGIN, verdictFor } from "@/game/challenge";
import { achievementFor, starsFor } from "@/game/rules";
import { count, formatDate, translate, type Lang } from "@/i18n";
import { fillGrain, fitFont, loadImage, makeSheet, roundedRect } from "@/lib/canvas";

/** 4:5, the largest shape that chats and feeds show without cropping. */
export const CARD_W = 1080;
export const CARD_H = 1350;

export interface CardInfo {
  score: number;
  balls: number;
  best: number;
  isNewBest: boolean;
  name: string;
  challenge: Challenge | null;
  url: string;
  lang: Lang;
}

const SERIF = (weight: number) => (size: number) => `${weight} ${size}px Eczar, "Tamil Display", Georgia, serif`;
const HAND = (size: number) => `400 ${size}px Kalam, "Tamil UI", cursive`;
const SANS = (weight: number) => (size: number) => `${weight} ${size}px "Anek Latin", "Tamil UI", system-ui, sans-serif`;

const INK = "#2b2016";
const INK_SOFT = "#66533c";
const CLOTH = "#1b4132";
const RED = "#b3211a";
const BLUE = "#2b4a8f";

let artwork: Promise<[HTMLImageElement, HTMLImageElement]> | null = null;

function loadArtwork() {
  artwork ??= Promise.all([loadImage(deskUrl), loadImage(emblemUrl)]);
  return artwork;
}

/** Shown on the card in every language, so the address is always the same. */
const FOOTER = new URL(SHARE_ORIGIN).host;

/**
 * Fits a value into `width`. It shrinks to `min`, then is cut with an ellipsis,
 * so a long Tamil name can never run past the column.
 */
function fitValue(ctx: CanvasRenderingContext2D, text: string, font: (size: number) => string, width: number, max: number, min: number): string {
  ctx.font = font(max);
  const scale = Math.min(1, width / (ctx.measureText(text).width || 1));
  ctx.font = font(Math.max(min, max * scale));
  let shown = text;
  while (shown.length > 1 && ctx.measureText(shown).width > width) shown = shown.slice(0, -1);
  return shown === text ? text : `${shown.trimEnd()}…`;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, "#fbeab0");
  g.addColorStop(0.45, "#dfae4c");
  g.addColorStop(0.6, "#f3d68c");
  g.addColorStop(1, "#b07f2c");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "#8d6420";
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.stroke();
}

function seal(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, words: string[]) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.19);
  ctx.scale(size / 100, size / 100);
  ctx.translate(-50, -50);
  ctx.save();
  ctx.shadowColor = "rgba(40, 18, 4, 0.5)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = foilGradient(ctx, 100, 100);
  ctx.fill(new Path2D(SCALLOPS));
  ctx.restore();
  ctx.strokeStyle = "#7b5618";
  ctx.lineWidth = 1;
  ctx.setLineDash([1.2, 2]);
  ctx.beginPath();
  ctx.arc(50, 50, 37, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#4a330c";
  ctx.textAlign = "center";
  const [top, middle, bottom] = words;
  ctx.font = SERIF(800)(17);
  ctx.fillText(top, 50, 41);
  ctx.font = SERIF(800)(14.5);
  ctx.fillText(middle, 50, 56);
  ctx.font = SERIF(800)(19);
  ctx.fillText(bottom, 50, 72.5);
  ctx.restore();
}

/** A report card on top of the book, ready to post, written in the sender's language. */
export async function drawScoreCard(info: CardInfo): Promise<HTMLCanvasElement> {
  const lang = info.lang;
  const t = (key: string, vars?: Record<string, string | number>) => translate(key, vars, lang);
  const [desk, emblem] = await loadArtwork();
  if (document.fonts?.load) {
    await Promise.all(
      ["800 40px Eczar", "600 40px Eczar", "400 40px Kalam", "700 40px 'Anek Latin'", "700 40px 'Tamil UI'", "800 40px 'Tamil Display'"].map((f) =>
        document.fonts.load(f),
      ),
    );
  }

  const { canvas, ctx } = makeSheet(CARD_W, CARD_H);
  const achievement = achievementFor(info.score);
  const stars = starsFor(info.score);
  const beaten = info.challenge && verdictFor(info.score, info.challenge) === "won" ? info.challenge : null;

  // Desk.
  const crop = (desk.naturalHeight * CARD_W) / CARD_H;
  ctx.drawImage(desk, desk.naturalWidth * 0.03, 0, crop, desk.naturalHeight, 0, 0, CARD_W, CARD_H);
  const dusk = ctx.createLinearGradient(0, CARD_H * 0.62, 0, CARD_H);
  dusk.addColorStop(0, "rgba(24, 9, 2, 0)");
  dusk.addColorStop(0.72, "rgba(24, 9, 2, 0.72)");
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Book, mostly hidden, so the title and the batsman look over the report.
  const bookW = 772;
  const bookH = bookW * 1.43;
  const cover = paintCover(bookW, bookH, emblem, null);
  ctx.save();
  ctx.translate(CARD_W / 2, 44 + bookH / 2);
  ctx.rotate(-0.035);
  ctx.shadowColor = "rgba(18, 7, 1, 0.75)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetX = 20;
  ctx.shadowOffsetY = 34;
  ctx.fillStyle = "#e4d1a7";
  ctx.fillRect(-bookW / 2 + 12, -bookH / 2 + 12, bookW, bookH);
  ctx.shadowColor = "transparent";
  ctx.drawImage(cover.art, -bookW / 2, -bookH / 2);
  ctx.restore();

  // Report.
  const w = 952;
  const h = 640;
  ctx.save();
  ctx.translate(CARD_W / 2, 806);
  ctx.rotate(0.014);
  ctx.translate(-w / 2, -h / 2);
  ctx.save();
  ctx.shadowColor = "rgba(14, 5, 0, 0.8)";
  ctx.shadowBlur = 54;
  ctx.shadowOffsetX = 12;
  ctx.shadowOffsetY = 26;
  const paper = ctx.createLinearGradient(0, 0, w, h);
  paper.addColorStop(0, "#fbf4e1");
  paper.addColorStop(1, "#ebdab3");
  ctx.fillStyle = paper;
  roundedRect(ctx, 0, 0, w, h, 8);
  ctx.fill();
  ctx.restore();
  fillGrain(ctx, "paper", 0, 0, w, h, 2);

  ctx.strokeStyle = CLOTH;
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(15, 15, w - 30, h - 30);

  const x0 = 60;
  const x1 = w - 60;
  ctx.textBaseline = "alphabetic";
  const date = formatDate(new Date(), lang);
  ctx.textAlign = "right";
  ctx.fillStyle = INK_SOFT;
  ctx.font = SERIF(500)(34);
  ctx.fillText(date, x1, 101);
  // The title takes what the date leaves. Tamil titles run long.
  const room = x1 - x0 - ctx.measureText(date).width - 32;
  ctx.textAlign = "left";
  ctx.fillStyle = CLOTH;
  ctx.font = SERIF(800)(fitFont(ctx, t("result.title"), SERIF(800), room, 60));
  ctx.fillText(t("result.title"), x0, 104);
  ctx.fillStyle = CLOTH;
  ctx.fillRect(x0, 126, x1 - x0, 5);

  // The mark, in red, circled.
  const cx = x0 + 212;
  const cy = 281;
  const size = fitFont(ctx, String(info.score), HAND, 318, 240);
  ctx.font = HAND(size);
  ctx.textAlign = "center";
  ctx.fillStyle = RED;
  ctx.fillText(String(info.score), cx, cy + size * 0.375);
  const ringW = Math.max(290, ctx.measureText(String(info.score)).width + 116);
  // Stretch the outline, not the pen, so the stroke keeps an even width.
  const ring = new Path2D("M44 20 C-6 44 -8 112 60 134 C132 156 244 138 252 78 C258 24 168 2 96 8 C62 10 36 20 22 38");
  const shaped = new Path2D();
  shaped.addPath(ring, new DOMMatrix().translate(cx - ringW / 2, cy - 122).scale(ringW / 260, 244 / 150));
  ctx.strokeStyle = RED;
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.stroke(shaped);
  ctx.fillStyle = INK_SOFT;
  ctx.font = SERIF(600)(44);
  ctx.fillText(count("run", info.score, lang).replace(/^\d+ /, ""), cx, cy + 166);

  // Filled-in lines on the right.
  const rows: Array<[string, string]> = [
    [t("result.name"), info.name || t("share.challenger")],
    [t("result.ballsPlayed"), String(info.balls)],
    [t("result.highest"), String(info.best)],
  ];
  const rx = x0 + 462;
  rows.forEach(([label, value], i) => {
    const y = 206 + i * 86;
    ctx.textAlign = "left";
    ctx.fillStyle = INK;
    ctx.font = SERIF(600)(35);
    ctx.fillText(label, rx, y);
    const from = rx + ctx.measureText(label).width + 16;
    ctx.strokeStyle = "rgba(75, 58, 41, 0.5)";
    ctx.lineWidth = 3;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.moveTo(from, y + 7);
    ctx.lineTo(x1, y + 7);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = BLUE;
    ctx.fillText(fitValue(ctx, value, HAND, x1 - from - 24, 56, 30), from + 14, y - 1);
  });

  const extraY = 452;
  if (beaten) {
    ctx.fillStyle = CLOTH;
    ctx.fillRect(rx, extraY - 42, x1 - rx, 62);
    ctx.fillStyle = "#f6dc94";
    ctx.textAlign = "center";
    const line = t("card.beat", { name: challengerName(beaten, lang), runs: count("run", info.score - beaten.score, lang) });
    ctx.font = SANS(700)(fitFont(ctx, line, SANS(700), x1 - rx - 36, 36));
    ctx.fillText(line, (rx + x1) / 2, extraY + 1);
  } else if (stars) {
    for (let i = 0; i < Math.min(stars, 7); i++) star(ctx, rx + 28 + i * 60, extraY - 16, 28);
  }

  // Remark.
  const title = t(`ach.${achievement.id}.title`);
  const sealRoom = info.isNewBest ? 168 : 0;
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = SERIF(600)(35);
  ctx.fillText(t("result.remark"), x0, 526);
  ctx.fillStyle = RED;
  ctx.font = HAND(fitFont(ctx, title, HAND, x1 - x0 - sealRoom, 80));
  ctx.fillText(title, x0, 594);
  if (info.isNewBest) seal(ctx, x1 - 44, 588, 186, [t("result.sealNew"), t("result.sealPersonal"), t("result.sealBest")]);
  ctx.restore();

  // Call to action.
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(14, 5, 0, 0.85)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = "#fbf1da";
  ctx.font = SERIF(800)(fitFont(ctx, t("card.cta"), SERIF(800), 990, 78));
  ctx.fillText(t("card.cta"), CARD_W / 2, 1236);
  ctx.fillStyle = "#f0cf7f";
  ctx.font = SANS(700)(fitFont(ctx, FOOTER, SANS(700), 940, 42));
  ctx.fillText(FOOTER, CARD_W / 2, 1302);

  return canvas;
}

let latest: { key: string; blob: Promise<Blob> } | null = null;

/** The card as a file. Asking twice for the same card only draws it once. */
export function scoreCardBlob(info: CardInfo): Promise<Blob> {
  const key = JSON.stringify(info);
  if (latest?.key !== key) {
    const blob = drawScoreCard(info).then(
      (canvas) =>
        new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((made) => (made ? resolve(made) : reject(new Error("Could not make the image"))), "image/jpeg", 0.92);
        }),
    );
    // A failure should not be remembered, or a retry could never succeed.
    blob.catch(() => {
      if (latest?.key === key) latest = null;
    });
    latest = { key, blob };
  }
  return latest.blob;
}
