import { useEffect, useRef, useState } from "react";

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}

export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

/** Follows `value`, but lets increases arrive late. Drops back immediately. */
export function useDelayedRise(value: number, delay: number): number {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (value <= shown) {
      setShown(value);
      return;
    }
    const id = window.setTimeout(() => setShown(value), delay);
    return () => window.clearTimeout(id);
  }, [value, shown, delay]);
  return shown;
}

/**
 * Counts from 0 to `target` once `running` turns true. `onStep` is called each
 * time the visible number changes.
 */
export function useCountUp(
  target: number,
  running: boolean,
  duration: number,
  onStep?: (progress: number) => void,
): number {
  const [value, setValue] = useState(0);
  const step = useRef(onStep);
  step.current = onStep;

  useEffect(() => {
    if (!running) {
      setValue(0);
      return;
    }
    if (target === 0 || duration <= 0) {
      setValue(target);
      return;
    }
    let frame = 0;
    let shown = -1;
    let ticked = 0;
    const from = performance.now();
    const run = (now: number) => {
      const p = Math.min(1, (now - from) / duration);
      const next = Math.round(target * (1 - (1 - p) ** 3));
      if (next !== shown) {
        shown = next;
        setValue(next);
        if (now - ticked > 45) {
          ticked = now;
          step.current?.(p);
        }
      }
      if (p < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    // Hidden tabs pause animation frames, so make sure the end is reached.
    const safety = window.setTimeout(() => setValue(target), duration + 250);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(safety);
    };
  }, [target, running, duration]);

  return value;
}
