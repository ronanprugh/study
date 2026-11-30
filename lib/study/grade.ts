/** Lowercase, strip accents/punctuation, collapse whitespace. */
export function normalizeAnswer(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Whether a typed answer should count as correct. Forgives case, accents,
 * punctuation, and small typos (about one per 6 characters). If the expected
 * answer lists alternatives separated by `/`, `;` or `,`, any one counts.
 */
export function isCorrectAnswer(given: string, expected: string): boolean {
  const g = normalizeAnswer(given);
  if (!g) return false;
  const candidates = [
    expected,
    ...(/[/;,]/.test(expected) ? expected.split(/[/;,]/) : []),
  ]
    .map(normalizeAnswer)
    .filter(Boolean);
  return candidates.some((c) => {
    if (c === g) return true;
    const allowed = c.length < 4 ? 0 : Math.floor(c.length / 6) || 1;
    return levenshtein(g, c) <= allowed;
  });
}
