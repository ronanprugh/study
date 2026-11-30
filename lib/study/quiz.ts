import type { CardStatus } from "@/db/schema/study";
import type { StudyCard } from "./types";

/** Every typed answer must be shorter than this (trimmed characters). */
export const QUIZ_MAX_ANSWER_LENGTH = 100;

/** Which side of the card the user types. */
export type AnswerWith = "term" | "definition";

export function answerFor(card: StudyCard, answerWith: AnswerWith): string {
  return (answerWith === "term" ? card.term : card.definition).trim();
}

/** The side shown as the question: the opposite of what's typed. */
export function promptFor(card: StudyCard, answerWith: AnswerWith) {
  return answerWith === "term"
    ? { text: card.definition, image: card.definitionImage }
    : { text: card.term, image: card.termImage };
}

export type QuizEligibility = {
  available: boolean;
  /** Answers with 100+ characters. */
  tooLong: number;
  /** Answers with no text (image-only), which can't be typed. */
  noText: number;
};

/** Whether every card's answer on `answerWith` can be typed in a quiz. */
export function quizEligibility(
  cards: StudyCard[],
  answerWith: AnswerWith,
): QuizEligibility {
  let tooLong = 0;
  let noText = 0;
  for (const card of cards) {
    const answer = answerFor(card, answerWith);
    if (!answer) noText++;
    else if (answer.length >= QUIZ_MAX_ANSWER_LENGTH) tooLong++;
  }
  return {
    available: cards.length > 0 && tooLong === 0 && noText === 0,
    tooLong,
    noText,
  };
}

/** Why a direction is unavailable, for display; null if it's available. */
export function quizUnavailableReason(
  e: QuizEligibility,
  answerWith: AnswerWith,
): string | null {
  if (e.available) return null;
  const noun = (n: number) =>
    `${n} ${answerWith === "term" ? "term" : "definition"}${n === 1 ? "" : "s"}`;
  const parts: string[] = [];
  if (e.tooLong > 0) {
    parts.push(
      `${noun(e.tooLong)} ${e.tooLong === 1 ? "is" : "are"} ${QUIZ_MAX_ANSWER_LENGTH}+ characters`,
    );
  }
  if (e.noText > 0) {
    parts.push(`${noun(e.noText)} ${e.noText === 1 ? "has" : "have"} no text`);
  }
  return parts.length > 0 ? parts.join(" and ") : "This set has no cards";
}

/**
 * Card progress after a quiz answer: a miss means the card needs more
 * practice; a correct answer moves a new card to learning but doesn't
 * master it (Learn does that).
 */
export function statusAfterQuiz(card: StudyCard, correct: boolean): CardStatus {
  if (!correct) return "learning";
  return card.status === "new" ? "learning" : card.status;
}
