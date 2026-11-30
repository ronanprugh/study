"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CardFace } from "./card-face";
import { recordResults } from "@/lib/sets/actions";
import { isCorrectAnswer } from "@/lib/study/grade";
import {
  answerFor,
  promptFor,
  QUIZ_MAX_ANSWER_LENGTH,
  quizEligibility,
  quizUnavailableReason,
  statusAfterQuiz,
  type AnswerWith,
} from "@/lib/study/quiz";
import { shuffle } from "@/lib/study/random";
import type { StudyCard } from "@/lib/study/types";

type Props = { setId: string; cards: StudyCard[] };
type Phase = "setup" | "question" | "done";
type Result = { card: StudyCard; given: string; correct: boolean };
type Feedback = { correct: boolean; given: string };

const LENGTH_OPTIONS = [10, 20, 50];

export function Quiz({ setId, cards }: Props) {
  const directions = useMemo(
    () =>
      (["definition", "term"] as const).map((answerWith) => {
        const e = quizEligibility(cards, answerWith);
        return {
          answerWith,
          available: e.available,
          reason: quizUnavailableReason(e, answerWith),
        };
      }),
    [cards],
  );
  const firstAvailable = directions.find((d) => d.available)?.answerWith;

  const [phase, setPhase] = useState<Phase>("setup");
  const [answerWith, setAnswerWith] = useState<AnswerWith>(
    firstAvailable ?? "definition",
  );
  const [length, setLength] = useState<number | "all">("all");
  const [questions, setQuestions] = useState<StudyCard[]>([]);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);

  const current = questions[index];

  useEffect(() => {
    if (phase !== "question") return;
    if (feedback) continueRef.current?.focus();
    else inputRef.current?.focus();
  }, [phase, feedback, index]);

  const begin = (pool: StudyCard[]) => {
    const picked = shuffle(pool);
    setQuestions(length === "all" ? picked : picked.slice(0, length));
    setIndex(0);
    setResults([]);
    setTyped("");
    setFeedback(null);
    setPhase("question");
  };

  const record = (card: StudyCard, given: string, correct: boolean) => {
    setResults((r) => [...r, { card, given, correct }]);
    void recordResults(setId, [
      { cardId: card.id, status: statusAfterQuiz(card, correct), correct },
    ]);
  };

  // Answers are saved when moving on, so "I was right" can still change a
  // miss into a correct answer before it's recorded.
  const next = (overrideCorrect?: boolean) => {
    if (current && feedback) {
      record(current, feedback.given, overrideCorrect ?? feedback.correct);
    }
    setFeedback(null);
    setTyped("");
    if (index + 1 >= questions.length) setPhase("done");
    else setIndex((i) => i + 1);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || feedback) return;
    const given = typed.trim();
    const correct = isCorrectAnswer(given, answerFor(current, answerWith));
    setFeedback({ correct, given });
  };

  if (!firstAvailable) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <h2 className="text-lg font-semibold">
          Quiz isn’t available for this set
        </h2>
        <p className="mt-2 text-sm text-stone-600">
          Quizzes need every answer you type to be text under{" "}
          {QUIZ_MAX_ANSWER_LENGTH} characters, on either the term or the
          definition side.
        </p>
        <ul className="mt-3 space-y-1 text-sm text-stone-500">
          {directions.map((d) => (
            <li key={d.answerWith}>
              Answer with {d.answerWith}: {d.reason}
            </li>
          ))}
        </ul>
        <Link href={`/sets/${setId}`} className="btn-secondary mt-6">
          Back to set
        </Link>
      </div>
    );
  }

  if (phase === "setup") {
    const total = cards.length;
    return (
      <div className="surface mx-auto max-w-lg p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Set up your quiz</h2>
        <p className="mt-1 text-sm text-stone-500">
          You’ll see one side of each card and type the other.
        </p>

        <fieldset className="mt-6">
          <legend className="label">Answer with</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {directions.map((d) => (
              <label
                key={d.answerWith}
                className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-xl border-2 px-4 py-2 text-sm transition ${
                  !d.available
                    ? "cursor-not-allowed border-stone-200 opacity-50"
                    : answerWith === d.answerWith
                      ? "border-teal-600 bg-teal-50"
                      : "border-stone-200 hover:border-teal-600/50"
                }`}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <input
                    type="radio"
                    name="answerWith"
                    value={d.answerWith}
                    checked={answerWith === d.answerWith}
                    disabled={!d.available}
                    onChange={() => setAnswerWith(d.answerWith)}
                    className="accent-teal-700"
                  />
                  {d.answerWith === "term" ? "Term" : "Definition"}
                </span>
                <span className="text-xs text-stone-500">
                  {d.available
                    ? d.answerWith === "term"
                      ? "See the definition, type the term"
                      : "See the term, type the definition"
                    : `Unavailable: ${d.reason}`}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="label">Questions</legend>
          <div className="flex flex-wrap gap-2">
            {[...LENGTH_OPTIONS.filter((n) => n < total), "all" as const].map(
              (n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={length === n}
                  onClick={() => setLength(n)}
                  className={`btn min-w-14 border-2 ${
                    length === n
                      ? "border-teal-600 bg-teal-50 text-teal-900"
                      : "border-stone-200 text-stone-700 hover:border-teal-600/50"
                  }`}
                >
                  {n === "all" ? `All ${total}` : n}
                </button>
              ),
            )}
          </div>
        </fieldset>

        <button
          type="button"
          className="btn-primary mt-8 w-full"
          onClick={() => begin(cards)}
        >
          Start quiz
        </button>
      </div>
    );
  }

  if (phase === "done") {
    const correctCount = results.filter((r) => r.correct).length;
    const missed = results.filter((r) => !r.correct);
    const pct = Math.round((correctCount / Math.max(1, results.length)) * 100);
    return (
      <div className="mx-auto max-w-2xl">
        <div className="surface p-8 text-center">
          <div className="text-4xl" aria-hidden>
            {pct === 100 ? "🏆" : pct >= 80 ? "🎉" : "💪"}
          </div>
          <h2 className="mt-3 text-3xl font-bold tabular-nums">
            {correctCount} / {results.length}
          </h2>
          <p className="mt-1 text-stone-600">{pct}% correct</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {missed.length > 0 ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => begin(missed.map((m) => m.card))}
              >
                Retry {missed.length} missed
              </button>
            ) : null}
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setPhase("setup")}
            >
              New quiz
            </button>
            <Link href={`/sets/${setId}`} className="btn-secondary">
              Back to set
            </Link>
          </div>
        </div>

        {missed.length > 0 ? (
          <section className="mt-6">
            <h3 className="mb-3 font-semibold">To review</h3>
            <ul className="space-y-2">
              {missed.map(({ card, given }) => {
                const prompt = promptFor(card, answerWith);
                return (
                  <li
                    key={card.id}
                    className="surface grid gap-3 p-4 sm:grid-cols-2 sm:items-center"
                  >
                    <CardFace
                      className="items-start!"
                      text={prompt.text}
                      image={prompt.image}
                      imageClassName="max-h-28"
                      textClassName="font-medium"
                    />
                    <div className="text-sm">
                      <p className="font-semibold text-teal-800">
                        {answerFor(card, answerWith)}
                      </p>
                      <p className="mt-1 text-stone-500">
                        You said:{" "}
                        {given ? (
                          <span className="text-red-600 line-through">
                            {given}
                          </span>
                        ) : (
                          <em>no answer</em>
                        )}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>
    );
  }

  if (!current) return null;
  const prompt = promptFor(current, answerWith);
  const answer = answerFor(current, answerWith);
  const answeredCorrect = results.filter((r) => r.correct).length;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-2 flex justify-between text-sm text-stone-600">
        <span className="tabular-nums">
          Question {index + 1} of {questions.length}
        </span>
        <span className="tabular-nums">{answeredCorrect} correct</span>
      </div>
      <div className="mb-6 h-2 overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full bg-teal-600 transition-[width] duration-300"
          style={{
            width: `${((index + (feedback ? 1 : 0)) / questions.length) * 100}%`,
          }}
        />
      </div>

      <div className="surface p-5 sm:p-8">
        <span className="text-xs font-medium tracking-wide text-stone-400 uppercase">
          {answerWith === "term" ? "Definition" : "Term"}
        </span>
        <CardFace
          className="mt-3 items-start!"
          text={prompt.text}
          image={prompt.image}
          imageClassName="max-h-56 sm:max-h-64"
          textClassName="text-xl font-medium sm:text-2xl"
        />

        <form onSubmit={submit} className="mt-8">
          <label htmlFor="quiz-answer" className="label">
            Type the {answerWith}
          </label>
          <input
            id="quiz-answer"
            ref={inputRef}
            className={`input ${
              feedback?.correct
                ? "border-teal-600 bg-teal-50"
                : feedback
                  ? "border-red-500 bg-red-50"
                  : ""
            }`}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            readOnly={!!feedback}
            maxLength={QUIZ_MAX_ANSWER_LENGTH * 2}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          {!feedback ? (
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setFeedback({ correct: false, given: "" })}
              >
                Don’t know
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={!typed.trim()}
              >
                Answer
              </button>
            </div>
          ) : null}
        </form>

        {feedback ? (
          <div
            className={`mt-6 rounded-xl p-4 ${feedback.correct ? "bg-teal-50" : "bg-stone-100"}`}
            role="status"
          >
            {feedback.correct ? (
              <p className="font-semibold text-teal-800">
                Correct!
                {feedback.given !== answer ? (
                  <span className="font-normal"> (“{answer}”)</span>
                ) : null}
              </p>
            ) : (
              <>
                <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">
                  Correct answer
                </p>
                <p className="mt-1 font-semibold whitespace-pre-wrap text-teal-800">
                  {answer}
                </p>
              </>
            )}
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              {!feedback.correct && feedback.given ? (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => next(true)}
                >
                  I was right
                </button>
              ) : null}
              <button
                ref={continueRef}
                type="button"
                className="btn-primary"
                onClick={() => next()}
              >
                {index + 1 >= questions.length ? "See results" : "Next"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
