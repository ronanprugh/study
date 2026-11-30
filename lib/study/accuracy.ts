/** How many graded answers per card count toward recent accuracy. */
export const RECENT_RESULTS_LIMIT = 20;

export type RecentAccuracy = {
  attempts: number;
  correct: number;
  /** 0–100, rounded. */
  percent: number;
};

/** Accuracy over a card's recent results string ("1101…"), or null if none. */
export function recentAccuracy(recent: string): RecentAccuracy | null {
  const last = recent.slice(-RECENT_RESULTS_LIMIT);
  if (!last) return null;
  const correct = [...last].filter((c) => c === "1").length;
  return {
    attempts: last.length,
    correct,
    percent: Math.round((correct / last.length) * 100),
  };
}

/** Appends one result, keeping only the most recent RECENT_RESULTS_LIMIT. */
export function appendResult(recent: string, correct: boolean): string {
  return (recent + (correct ? "1" : "0")).slice(-RECENT_RESULTS_LIMIT);
}
