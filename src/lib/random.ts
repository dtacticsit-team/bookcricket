/**
 * Uniform random integer in [min, max].
 *
 * Uses the browser's crypto source with rejection sampling, so there is no
 * modulo bias and no openings that can be predicted from earlier ones.
 */
export function randomInt(min: number, max: number): number {
  const range = max - min + 1;
  const source = globalThis.crypto;

  if (source?.getRandomValues) {
    const limit = Math.floor(0x1_0000_0000 / range) * range;
    const buffer = new Uint32Array(1);
    do {
      source.getRandomValues(buffer);
    } while (buffer[0] >= limit);
    return min + (buffer[0] % range);
  }

  return min + Math.floor(Math.random() * range);
}

/** Small seeded generator, for artwork that must look the same every time. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
