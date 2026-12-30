import { useEffect, useRef } from "react";

/**
 * Torn paper thrown in the air, the way a full stand celebrates a boundary.
 * One shared canvas that only runs while something is falling.
 */

interface Scrap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  angle: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  color: string;
  ruled: boolean;
  life: number;
}

export interface Throw {
  x: number;
  y: number;
  count: number;
  /** Launch speed in pixels per second. */
  power: number;
  /** Radians, straight up is -PI / 2. */
  aim?: number;
  spread?: number;
  gold?: boolean;
}

const PAPER = ["#f8efd8", "#f2e4c0", "#fbf6e8", "#e9d6a8"];
const COLOR = ["#a92c23", "#2a624a", "#e3bf6d", "#3c5da3"];
const GOLD = ["#f6dc94", "#dba94a", "#fbeab6", "#c18f36"];
const MAX_SCRAPS = 190;

let launch: ((options: Throw) => void) | null = null;

export function throwPaper(options: Throw): void {
  launch?.(options);
}

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

export function PaperStorm() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let scraps: Scrap[] = [];
    let frame = 0;
    let last = 0;
    let dpr = 1;

    const fit = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };

    const run = (now: number) => {
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const drag = Math.exp(-dt * 2.1);
      scraps = scraps.filter((s) => s.life > 0 && s.y < window.innerHeight + 40);
      for (const s of scraps) {
        s.vx = s.vx * drag + Math.sin(s.flip * 0.7) * 26 * dt;
        s.vy = s.vy * drag + 620 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.angle += s.spin * dt;
        s.flip += s.flipSpeed * dt;
        s.life -= dt;

        const turn = Math.cos(s.flip);
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.scale(1, Math.max(0.08, Math.abs(turn)));
        ctx.globalAlpha = Math.min(1, s.life * 2.4);
        ctx.fillStyle = s.color;
        ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
        if (s.ruled) {
          ctx.fillStyle = "rgba(78, 124, 172, 0.55)";
          ctx.fillRect(-s.w / 2, -s.h * 0.18, s.w, 1);
          ctx.fillRect(-s.w / 2, s.h * 0.2, s.w, 1);
        }
        if (turn < 0) {
          ctx.fillStyle = "rgba(48, 26, 10, 0.2)";
          ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
        }
        ctx.restore();
      }

      if (scraps.length) frame = requestAnimationFrame(run);
      else {
        frame = 0;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    launch = ({ x, y, count, power, aim = -Math.PI / 2, spread = 1.1, gold = false }) => {
      const room = Math.max(0, MAX_SCRAPS - scraps.length);
      for (let i = 0; i < Math.min(count, room); i++) {
        const angle = aim + (Math.random() - 0.5) * 2 * spread;
        const speed = power * (0.35 + Math.random() * 0.75);
        const paper = Math.random() < (gold ? 0.35 : 0.62);
        scraps.push({
          x: x + (Math.random() - 0.5) * 24,
          y: y + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: 6 + Math.random() * 9,
          h: 5 + Math.random() * 8,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 9,
          flip: Math.random() * Math.PI * 2,
          flipSpeed: 5 + Math.random() * 9,
          color: paper ? pick(PAPER) : pick(gold ? GOLD : COLOR),
          ruled: paper && Math.random() < 0.5,
          life: 1.3 + Math.random() * 1.1,
        });
      }
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(run);
      }
    };

    fit();
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      cancelAnimationFrame(frame);
      launch = null;
    };
  }, []);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-50 h-full w-full" aria-hidden="true" />;
}
