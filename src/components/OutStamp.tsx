import { useEffect, useRef } from "react";
import { roundedRect } from "@/lib/canvas";
import { seeded } from "@/lib/random";

const SERIF = 'Eczar, "Tamil Display", Georgia, serif';
const SANS = '"Anek Latin", "Tamil UI", system-ui, sans-serif';

/** Inks a worn rubber stamp into a box of `w` by `h`. */
export function drawOutStamp(ctx: CanvasRenderingContext2D, w: number, h: number, word: string, caption: string, seedValue: number): void {
  const ink = "#b01f17";
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = ink;
  ctx.lineWidth = h * 0.05;
  roundedRect(ctx, h * 0.04, h * 0.04, w - h * 0.08, h * 0.92, h * 0.08);
  ctx.stroke();
  ctx.lineWidth = h * 0.014;
  roundedRect(ctx, h * 0.095, h * 0.095, w - h * 0.19, h * 0.81, h * 0.045);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 ${h * 0.68}px ${SERIF}`;
  ctx.fillText(word, w / 2, h * 0.665);

  // Shrink the caption if it would run past the inner frame, as Tamil often does.
  let size = h * 0.125;
  ctx.font = `700 ${size}px ${SANS}`;
  const room = w * 0.8;
  const measured = ctx.measureText(caption).width;
  if (measured > room) {
    size *= room / measured;
    ctx.font = `700 ${size}px ${SANS}`;
  }
  ctx.fillText(caption, w / 2, h * 0.835);

  // Dry patches, where the rubber did not quite meet the paper.
  const random = seeded(seedValue + 11);
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 420; i++) {
    ctx.globalAlpha = 0.25 + random() * 0.6;
    ctx.beginPath();
    ctx.arc(random() * w, random() * h, h * (0.002 + random() * 0.0085), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 6; i++) {
    const x = random() * w;
    const y = random() * h;
    const r = h * (0.16 + random() * 0.28);
    const patch = ctx.createRadialGradient(x, y, 0, x, y, r);
    patch.addColorStop(0, "rgba(0, 0, 0, 0.34)");
    patch.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = patch;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}

interface OutStampProps {
  page: number;
  width: number;
  /** Centre of the stamp, from the middle of the stage. */
  x: number;
  y: number;
  delay: number;
  word: string;
  caption: string;
}

export function OutStamp({ page, width, x, y, delay, word, caption }: OutStampProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const height = width * 0.5;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.scale(dpr, dpr);
    drawOutStamp(ctx, width, height, word, caption, page);
  }, [width, height, page, word, caption]);

  return (
    <canvas
      ref={ref}
      className="out-stamp"
      style={{ left: x, top: y, width, height, animationDelay: `${delay}ms` }}
      aria-hidden="true"
    />
  );
}
