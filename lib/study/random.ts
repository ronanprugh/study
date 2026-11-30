/** Fisher–Yates shuffle; returns a new array. */
export function shuffle<T>(items: readonly T[], rand = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Up to `n` random items from `items`. */
export function sample<T>(items: readonly T[], n: number, rand = Math.random) {
  return shuffle(items, rand).slice(0, n);
}

/**
 * Multiple-choice options for `answer`: the answer plus up to `count - 1`
 * distractors from `pool` that are distinct by `keyOf`, shuffled.
 */
export function buildChoices<T>(
  answer: T,
  pool: readonly T[],
  count = 4,
  rand = Math.random,
  keyOf: (item: T) => string = (item) => String(item).trim().toLowerCase(),
): T[] {
  const seen = new Set([keyOf(answer)]);
  const distractors: T[] = [];
  for (const option of shuffle(pool, rand)) {
    const key = keyOf(option);
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(option);
    if (distractors.length === count - 1) break;
  }
  return shuffle([answer, ...distractors], rand);
}

/**
 * Deterministic PRNG (mulberry32) seeded from a string. Used where the server
 * render and client hydration must produce the same "random" order.
 */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
