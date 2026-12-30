/** Vibration on phones that support it. Silently does nothing elsewhere. */
function buzz(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Some browsers throw when vibration is disabled by policy.
  }
}

export const haptics = {
  tap: () => buzz(8),
  run: (runs: number) => buzz(10 + runs * 2),
  boundary: (runs: number) => buzz(runs >= 6 ? [18, 34, 18, 34, 36] : [16, 30, 26]),
  milestone: () => buzz([24, 40, 24, 40, 60]),
  out: () => buzz([90, 50, 200]),
};
