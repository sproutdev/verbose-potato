// Deterministic PRNG so world generation is seeded by data, never stored.

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function random(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashCoord(cx: number, cy: number): number {
  let h = 0x9e3779b9;
  h = Math.imul(h ^ cx, 0x85ebca6b);
  h = Math.imul(h ^ cy, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
