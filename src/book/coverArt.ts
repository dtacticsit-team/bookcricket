import { fillGrain, fitFont, makeSheet, roundedRect, stencil, tint } from "@/lib/canvas";

/** What is written on the name label pasted to the cover. */
export interface CoverLabel {
  name: string;
  nameCaption: string;
  subject: string;
  subjectCaption: string;
  scoreCaption: string;
  score: string;
}

export interface Cover {
  art: HTMLCanvasElement;
  /** Only the gold parts, used to send a glint across them. */
  foil: HTMLCanvasElement;
}

const display = (weight: number) => (size: number) => `${weight} ${size}px Eczar, "Tamil Display", Georgia, serif`;

/** The flat colour the cloth settles to, also used for the inside of the boards. */
export const CLOTH = "#1b4132";

export function foilGradient(ctx: CanvasRenderingContext2D, w: number, h: number): CanvasGradient {
  const g = ctx.createLinearGradient(0, 0, w, h * 0.82);
  g.addColorStop(0, "#c89a46");
  g.addColorStop(0.18, "#f3dc9b");
  g.addColorStop(0.36, "#d5a955");
  g.addColorStop(0.55, "#eed08a");
  g.addColorStop(0.74, "#b98a3c");
  g.addColorStop(1, "#e0bb6c");
  return g;
}

/** Green book cloth with a rounded spine, a hinge groove and rubbed corners. */
function cloth(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const base = ctx.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, "#23503d");
  base.addColorStop(0.5, CLOTH);
  base.addColorStop(1, "#143226");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  fillGrain(ctx, "linen", 0, 0, w, h, Math.max(0.8, w / 620));

  const spine = ctx.createLinearGradient(0, 0, w * 0.13, 0);
  spine.addColorStop(0, "rgba(4, 14, 9, 0.62)");
  spine.addColorStop(0.24, "rgba(255, 255, 255, 0.1)");
  spine.addColorStop(0.46, "rgba(4, 14, 9, 0.1)");
  spine.addColorStop(0.6, "rgba(4, 14, 9, 0.5)");
  spine.addColorStop(0.72, "rgba(255, 255, 255, 0.11)");
  spine.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = spine;
  ctx.fillRect(0, 0, w * 0.13, h);

  for (const [cx, cy, r, a] of [
    [w, 0, 0.13, 0.3],
    [w, h, 0.17, 0.34],
    [0, h, 0.09, 0.2],
    [0, 0, 0.09, 0.2],
  ] as const) {
    const wear = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * r);
    wear.addColorStop(0, `rgba(190, 178, 138, ${a})`);
    wear.addColorStop(1, "rgba(190, 178, 138, 0)");
    ctx.fillStyle = wear;
    ctx.fillRect(cx - w * r, cy - w * r, w * r * 2, w * r * 2);
  }

  ctx.strokeStyle = "rgba(214, 205, 164, 0.2)";
  ctx.lineWidth = w * 0.006;
  ctx.strokeRect(0, 0, w, h);
}

/** Double rule with the corners bitten out and a cricket ball in each bite. */
function border(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, unit: number) {
  ctx.lineWidth = unit * 0.0085;
  ctx.strokeRect(x, y, w, h);

  const inset = unit * 0.024;
  const r = unit * 0.058;
  const ix = x + inset;
  const iy = y + inset;
  const iw = w - inset * 2;
  const ih = h - inset * 2;
  ctx.lineWidth = unit * 0.0034;
  ctx.beginPath();
  ctx.moveTo(ix + r, iy);
  ctx.lineTo(ix + iw - r, iy);
  ctx.arc(ix + iw, iy, r, Math.PI, Math.PI / 2, true);
  ctx.lineTo(ix + iw, iy + ih - r);
  ctx.arc(ix + iw, iy + ih, r, -Math.PI / 2, Math.PI, true);
  ctx.lineTo(ix + r, iy + ih);
  ctx.arc(ix, iy + ih, r, 0, -Math.PI / 2, true);
  ctx.lineTo(ix, iy + r);
  ctx.arc(ix, iy, r, Math.PI / 2, 0, true);
  ctx.stroke();

  const ball = unit * 0.0145;
  const seat = unit * 0.017;
  for (const [bx, by] of [
    [ix + seat, iy + seat],
    [ix + iw - seat, iy + seat],
    [ix + iw - seat, iy + ih - seat],
    [ix + seat, iy + ih - seat],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, ball, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = unit * 0.0034;
    ctx.beginPath();
    ctx.arc(bx - ball * 1.5, by, ball * 1.45, -0.62, 0.62);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx + ball * 1.5, by, ball * 1.45, Math.PI - 0.62, Math.PI + 0.62);
    ctx.stroke();
    ctx.restore();
  }
}

function pasteLabel(ctx: CanvasRenderingContext2D, cx: number, cy: number, u: number, label: CoverLabel) {
  const w = u * 0.6;
  const h = u * 0.262;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.014);

  ctx.save();
  ctx.shadowColor = "rgba(3, 10, 6, 0.55)";
  ctx.shadowBlur = u * 0.014;
  ctx.shadowOffsetY = u * 0.005;
  ctx.shadowOffsetX = u * 0.003;
  const paper = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  paper.addColorStop(0, "#f8eed5");
  paper.addColorStop(1, "#e8d7b0");
  ctx.fillStyle = paper;
  roundedRect(ctx, -w / 2, -h / 2, w, h, u * 0.014);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "#9c2c22";
  ctx.lineWidth = u * 0.0052;
  roundedRect(ctx, -w / 2 + u * 0.014, -h / 2 + u * 0.014, w - u * 0.028, h - u * 0.028, u * 0.008);
  ctx.stroke();
  ctx.lineWidth = u * 0.0018;
  roundedRect(ctx, -w / 2 + u * 0.022, -h / 2 + u * 0.022, w - u * 0.044, h - u * 0.044, u * 0.005);
  ctx.stroke();

  const rows: Array<[string, string]> = [
    [label.nameCaption, label.name],
    [label.subjectCaption, label.subject],
    [label.scoreCaption, label.score],
  ];
  const x = -w / 2 + u * 0.046;
  const right = w / 2 - u * 0.046;
  rows.forEach(([caption, value], i) => {
    const y = -h / 2 + u * (0.089 + i * 0.0625);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#4b3a29";
    ctx.font = display(600)(u * 0.0315);
    ctx.fillText(caption, x, y);
    const from = x + ctx.measureText(caption).width + u * 0.014;

    ctx.strokeStyle = "rgba(75, 58, 41, 0.55)";
    ctx.lineWidth = u * 0.0022;
    ctx.setLineDash([u * 0.004, u * 0.0055]);
    ctx.beginPath();
    ctx.moveTo(from, y + u * 0.005);
    ctx.lineTo(right, y + u * 0.005);
    ctx.stroke();
    ctx.setLineDash([]);

    if (value) {
      ctx.fillStyle = "#2b4a8f";
      const size = fitFont(ctx, value, (s) => `400 ${s}px Kalam, "Tamil UI", cursive`, right - from - u * 0.03, u * 0.054);
      ctx.font = `400 ${size}px Kalam, "Tamil UI", cursive`;
      ctx.fillText(value, from + u * 0.02, y - u * 0.0005);
    }
  });
  ctx.restore();
}

export function paintCover(
  width: number,
  height: number,
  emblem: HTMLImageElement | null,
  label: CoverLabel | null,
): Cover {
  const { canvas: art, ctx } = makeSheet(width, height);
  const w = art.width;
  const h = art.height;
  cloth(ctx, w, h);

  // Everything gold is drawn once as a plain shape, then stamped.
  const { canvas: foil, ctx: gold } = makeSheet(w, h);
  gold.fillStyle = gold.strokeStyle = "#fff";
  const panelX = w * 0.128;
  const panelW = w * 0.822;
  const centre = panelX + panelW / 2;
  border(gold, panelX, w * 0.05, panelW, h - w * 0.1, w);

  gold.textAlign = "center";
  gold.textBaseline = "alphabetic";
  const lockup = w * 0.615;
  const bookSize = fitFont(gold, "BOOK", display(800), lockup, w);
  const cricketSize = fitFont(gold, "CRICKET", display(800), lockup, w);
  const bookBase = w * 0.128 + bookSize * 0.65;
  const cricketBase = bookBase + w * 0.036 + cricketSize * 0.65;
  gold.font = display(800)(bookSize);
  gold.fillText("BOOK", centre, bookBase);
  gold.font = display(800)(cricketSize);
  gold.fillText("CRICKET", centre, cricketBase);

  if (emblem) {
    const ew = w * 0.73;
    const eh = (ew * emblem.naturalHeight) / emblem.naturalWidth;
    const figure = stencil(emblem, ew, eh, "light", [255, 255, 255]);
    gold.drawImage(figure, centre - ew / 2 + w * 0.006, cricketBase + w * 0.008);
  }

  const press = w * 0.0024;
  ctx.drawImage(tint(foil, "rgba(3, 12, 8, 0.75)"), press, press * 1.3);
  ctx.drawImage(tint(foil, "rgba(255, 255, 255, 0.14)"), -press * 0.7, -press * 0.8);
  ctx.drawImage(tint(foil, foilGradient(ctx, w, h)), 0, 0);

  if (label) {
    pasteLabel(ctx, centre, h - w * 0.262, w, label);
    // The label sits on top of the gold, so it must not glint.
    gold.save();
    gold.globalCompositeOperation = "destination-out";
    gold.fillRect(centre - w * 0.31, h - w * 0.4, w * 0.62, w * 0.28);
    gold.restore();
  }

  // Light from the window side, shade towards the far corner.
  const light = ctx.createLinearGradient(0, 0, w, h);
  light.addColorStop(0, "rgba(255, 236, 196, 0.13)");
  light.addColorStop(0.45, "rgba(255, 236, 196, 0)");
  light.addColorStop(1, "rgba(4, 12, 8, 0.24)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);

  return { art, foil };
}
