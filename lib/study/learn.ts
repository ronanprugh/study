import type { StudyCard } from "./types";

export const ROUND_SIZE = 7;

/** 0 = multiple choice, 1 = written. Mastered cards leave the pool. */
export type Stage = 0 | 1;

export type LearnItem = { card: StudyCard; stage: Stage };

/** Identity of a definition for multiple choice (text + image). */
export function definitionKey(card: StudyCard): string {
  return `${card.definition.trim().toLowerCase()}|${card.definitionImage ?? ""}`;
}

export type WrittenQuestion = {
  /** Which side to show as the prompt. */
  show: "term" | "definition";
  /** Text the user has to type. */
  answer: string;
};

/**
 * The typed-answer question for a card: normally show the definition and
 * type the term. If the term is image-only (e.g. a map), show it and type
 * the definition instead. Null when neither side has text to type.
 */
export function writtenQuestion(card: StudyCard): WrittenQuestion | null {
  if (card.term.trim()) return { show: "definition", answer: card.term };
  if (card.definition.trim()) return { show: "term", answer: card.definition };
  return null;
}

export function initialStage(card: StudyCard, canUseChoices: boolean): Stage {
  const canWrite = writtenQuestion(card) !== null;
  if (!canUseChoices) return canWrite ? 1 : 0;
  return canWrite && card.status === "learning" && card.timesCorrect > 0
    ? 1
    : 0;
}

/** Stage after an answer, and whether the card is now mastered. */
export function nextStage(
  item: LearnItem,
  correct: boolean,
): { stage: Stage; mastered: boolean } {
  if (!correct) return { stage: item.stage, mastered: false };
  const canWrite = writtenQuestion(item.card) !== null;
  if (item.stage === 1 || !canWrite) return { stage: 1, mastered: true };
  return { stage: 1, mastered: false };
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
