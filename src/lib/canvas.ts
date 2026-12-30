import { seeded } from "./random";

export interface Sheet {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

export function makeSheet(width: number, height: number): Sheet {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available");
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image failed to load"));
    image.src = src;
  });
}

/**
 * Turns black and white artwork into a stencil. `ink` says which end of the
 * scale should print, the other end becomes fully transparent.
 */
export function stencil(
  image: CanvasImageSource,
  width: number,
  height: number,
  ink: "light" | "dark",
  color: [number, number, number],
): HTMLCanvasElement {
  const { canvas, ctx } = makeSheet(width, height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    const level = data[i];
    data[i + 3] = ink === "light" ? level : 255 - level;
    data[i] = color[0];
    data[i + 1] = color[1];
    data[i + 2] = color[2];
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

/** Fills the opaque parts of a shape with something else. */
export function tint(shape: HTMLCanvasElement, fill: string | CanvasGradient): HTMLCanvasElement {
  const { canvas, ctx } = makeSheet(shape.width, shape.height);
  ctx.drawImage(shape, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

const tiles = new Map<string, HTMLCanvasElement>();

/** Seamless grain. `linen` adds the over-and-under weave of book cloth. */
export function grain(kind: "paper" | "linen"): HTMLCanvasElement {
  const cached = tiles.get(kind);
  if (cached) return cached;

  const size = 192;
  const { canvas, ctx } = makeSheet(size, size);
  const pixels = ctx.createImageData(size, size);
  const random = seeded(kind === "paper" ? 7 : 21);
  const rows = Array.from({ length: size }, () => random() - 0.5);
  const cols = Array.from({ length: size }, () => random() - 0.5);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      let v = random() - 0.5;
      if (kind === "linen") {
        const over = ((x >> 1) + (y >> 1)) % 2 === 0;
        v = v * 0.7 + (over ? rows[y] + 0.32 : cols[x] - 0.32);
      }
      const bright = v > 0;
      const strength = kind === "linen" ? 46 : 20;
      data(pixels.data, i, bright ? 255 : 0, Math.min(255, Math.abs(v) * strength));
    }
  }
  ctx.putImageData(pixels, 0, 0);
  tiles.set(kind, canvas);
  return canvas;
}

function data(target: Uint8ClampedArray, i: number, level: number, alpha: number) {
  target[i] = level;
  target[i + 1] = level;
  target[i + 2] = level;
  target[i + 3] = alpha;
}

export function fillGrain(
  ctx: CanvasRenderingContext2D,
  kind: "paper" | "linen",
  x: number,
  y: number,
  w: number,
  h: number,
  scale = 1,
): void {
  const pattern = ctx.createPattern(grain(kind), "repeat");
  if (!pattern) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w / scale, h / scale);
  ctx.restore();
}

export function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

/** Largest font size at which `text` fits `width`, capped at `max`. */
export function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (size: number) => string,
  width: number,
  max: number,
): number {
  ctx.font = font(100);
  const measured = ctx.measureText(text).width || 1;
  return Math.min(max, (width / measured) * 100);
}
