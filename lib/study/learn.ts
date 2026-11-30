import type { StudyCard } from "./types";

export const ROUND_SIZE = 7;

/** 0 = multiple choice, 1 = written. Mastered cards leave the pool. */
export type Stage = 0 | 1;

export type LearnItem = { card: StudyCard; stage: Stage };

export function initialStage(card: StudyCard, canUseChoices: boolean): Stage {
  if (!canUseChoices) return 1;
  return card.status === "learning" && card.timesCorrect > 0 ? 1 : 0;
}

/** Cards still to master, learning ones first, in set order otherwise. */
export function buildPool(
  cards: StudyCard[],
  canUseChoices: boolean,
): LearnItem[] {
  const remaining = cards.filter((c) => c.status !== "mastered");
  const learning = remaining.filter((c) => c.status === "learning");
  const fresh = remaining.filter((c) => c.status !== "learning");
  return [...learning, ...fresh].map((card) => ({
    card,
    stage: initialStage(card, canUseChoices),
  }));
}
