"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CardFace } from "./card-face";
import { recordResults } from "@/lib/sets/actions";
import { isCorrectAnswer } from "@/lib/study/grade";
import {
  buildPool,
  definitionKey,
  nextStage,
  ROUND_SIZE,
  writtenQuestion,
  type LearnItem,
} from "@/lib/study/learn";
import { buildChoices, seededRandom, shuffle } from "@/lib/study/random";
import type { StudyCard } from "@/lib/study/types";

type Props = { setId: string; cards: StudyCard[] };

type Feedback =
  { kind: "correct"; given?: string } | { kind: "wrong"; given: string };

export function Learn({ setId, cards }: Props) {
  // Multiple choice needs at least one distractor.
  const canUseChoices = new Set(cards.map(definitionKey)).size >= 2;

  const [pool, setPool] = useState<LearnItem[]>(() =>
    buildPool(cards, canUseChoices),
  );
  const [round, setRound] = useState<LearnItem[]>(() =>
    pool.slice(0, ROUND_SIZE),
  );
  const [roundNumber, setRoundNumber] = useState(1);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [mastered, setMastered] = useState(
    () => cards.filter((c) => c.status === "mastered").length,
  );
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState<string | null>(null); // definitionKey
  const inputRef = useRef<HTMLInputElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);

  const current = round[0];
  // Seeded so the server render and client hydration agree on the order.
  const choiceSeed = current
    ? `${current.card.id}:${current.stage}:${roundNumber}:${round.length}`
    : "";
  const choices = useMemo(
    () =>
      current && current.stage === 0
        ? buildChoices(
            current.card,
            cards,
            4,
            seededRandom(choiceSeed),
            definitionKey,
          )
        : [],
    // Rebuild only when the question changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [choiceSeed, cards],
  );

  useEffect(() => {
    if (feedback?.kind === "wrong") continueRef.current?.focus();
    else if (current?.stage === 1) inputRef.current?.focus();
  }, [current, feedback]);

  const advance = useCallback(
    (correct: boolean) => {
      if (!current) return;
      const { card } = current;
      const next = nextStage(current, correct);
      const nowMastered = next.mastered;

      void recordResults(setId, [
        {
          cardId: card.id,
          status: nowMastered ? "mastered" : "learning",
          correct,
        },
      ]);

      const updated: LearnItem = {
        card: { ...card, status: nowMastered ? "mastered" : "learning" },
        stage: next.stage,
      };
      setPool((p) =>
        nowMastered
          ? p.filter((i) => i.card.id !== card.id)
          : p.map((i) => (i.card.id === card.id ? updated : i)),
      );
      // Correct answers leave the round; misses come back at the end.
      setRound((r) => (correct ? r.slice(1) : [...r.slice(1), updated]));
      if (correct) setRoundCorrect((n) => n + 1);
      if (nowMastered) setMastered((m) => m + 1);
      setFeedback(null);
      setTyped("");
      setPicked(null);
    },
    [current, setId],
  );

  const answerChoice = (choice: StudyCard) => {
    if (feedback || !current) return;
    const key = definitionKey(choice);
    setPicked(key);
    if (key === definitionKey(current.card)) {
      setFeedback({ kind: "correct" });
      setTimeout(() => advance(true), 650);
    } else {
      setFeedback({ kind: "wrong", given: choice.definition });
    }
  };

  const answerWritten = (e: React.FormEvent) => {
    e.preventDefault();
    if (feedback || !current) return;
    const question = writtenQuestion(current.card);
    if (question && isCorrectAnswer(typed, question.answer)) {
      setFeedback({ kind: "correct", given: typed });
      setTimeout(() => advance(true), 900);
    } else {
      setFeedback({ kind: "wrong", given: typed });
    }
  };

  // Number keys pick multiple-choice answers; Enter continues after a miss.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (current?.stage === 0 && !feedback) {
        const n = Number(e.key);
        if (n >= 1 && n <= choices.length) answerChoice(choices[n - 1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const startNextRound = () => {
    const next = shuffle(pool).slice(0, ROUND_SIZE);
    setRound(next);
    setRoundNumber((n) => n + 1);
    setRoundCorrect(0);
  };

  const reviewEverything = () => {
    const all = buildPool(
      cards.map((c) => ({ ...c, status: "new", timesCorrect: 0 })),
      canUseChoices,
    );
    setPool(all);
    setRound(all.slice(0, ROUND_SIZE));
    setMastered(0);
    setRoundNumber(1);
    setRoundCorrect(0);
  };

  const total = cards.length;
  const progress = total === 0 ? 0 : mastered / total;

  const header = (
    <div className="mb-6">
      <div className="mb-2 flex justify-between text-sm text-stone-600">
        <span>Round {roundNumber}</span>
        <span className="tabular-nums">
          {mastered} / {total} mastered
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full bg-teal-600 transition-[width] duration-500"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );

  if (total === 0) {
    return <p className="text-stone-500">This set has no cards yet.</p>;
  }

  // Everything mastered.
  if (pool.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        {header}
        <div className="surface p-8 text-center">
          <div className="text-4xl" aria-hidden>
            🏆
          </div>
          <h2 className="mt-3 text-xl font-bold">
            You’ve mastered all {total} cards!
          </h2>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={reviewEverything}
            >
              Review everything again
            </button>
            <Link href={`/sets/${setId}/match`} className="btn-secondary">
              Play Match
            </Link>
            <Link href={`/sets/${setId}`} className="btn-secondary">
              Back to set
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Round finished.
  if (!current) {
    return (
      <div className="mx-auto max-w-2xl">
        {header}
        <div className="surface p-8 text-center">
          <h2 className="text-xl font-bold">Round {roundNumber} done</h2>
          <p className="mt-2 text-stone-600">
            {roundCorrect} correct · {pool.length} cards left to master
          </p>
          <button
            type="button"
            className="btn-primary mt-6"
            onClick={startNextRound}
            autoFocus
          >
            Continue to round {roundNumber + 1}
          </button>
        </div>
      </div>
    );
  }

  const { card, stage } = current;
  const written = writtenQuestion(card);
  const answerText = written?.answer ?? "";
  // Multiple choice shows the term; the written stage shows whichever side
  // isn't being typed.
  const showTerm = stage === 0 || written?.show === "term";

  return (
    <div className="mx-auto max-w-2xl">
      {header}
      <div className="surface p-5 sm:p-8">
        <div className="flex items-center justify-between text-xs font-medium tracking-wide text-stone-400 uppercase">
          <span>{showTerm ? "Term" : "Definition"}</span>
          {card.status === "learning" ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800 normal-case">
              Keep practicing
            </span>
          ) : null}
        </div>
        <CardFace
          className="mt-3 items-start!"
          text={showTerm ? card.term : card.definition}
          image={showTerm ? card.termImage : card.definitionImage}
          imageClassName="max-h-56 sm:max-h-64"
          textClassName="text-xl font-medium sm:text-2xl"
        />

        {stage === 0 ? (
          <div className="mt-8">
            <p className="mb-3 text-sm font-medium text-stone-500">
              {feedback?.kind === "wrong"
                ? "Not quite — here’s the right answer:"
                : feedback?.kind === "correct"
                  ? "Nice!"
                  : "Choose the matching definition"}
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {choices.map((choice, i) => {
                const key = definitionKey(choice);
                const isAnswer = key === definitionKey(card);
                const state = !feedback
                  ? "idle"
                  : isAnswer
                    ? "right"
                    : key === picked
                      ? "wrong"
                      : "dim";
                return (
                  <li key={choice.id}>
                    <button
                      type="button"
                      disabled={!!feedback}
                      onClick={() => answerChoice(choice)}
                      className={`flex h-full min-h-14 w-full items-start gap-3 rounded-xl border-2 p-3 text-left text-sm transition ${
                        state === "right"
                          ? "border-teal-600 bg-teal-50"
                          : state === "wrong"
                            ? "border-red-500 bg-red-50"
                            : state === "dim"
                              ? "border-stone-200 opacity-50"
                              : "border-stone-200 hover:border-teal-600/60 hover:bg-stone-50"
                      }`}
                    >
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-stone-100 text-xs font-semibold text-stone-600">
                        {i + 1}
                      </span>
                      <CardFace
                        className="min-w-0 items-start!"
                        text={choice.definition}
                        image={choice.definitionImage}
                        imageClassName="max-h-28"
                        textClassName="line-clamp-5"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <form onSubmit={answerWritten} className="mt-8">
            <label htmlFor="answer" className="label">
              {written?.show === "term"
                ? "Type the definition"
                : "Type the term"}
            </label>
            <input
              id="answer"
              ref={inputRef}
              className={`input ${
                feedback?.kind === "correct"
                  ? "border-teal-600 bg-teal-50"
                  : feedback?.kind === "wrong"
                    ? "border-red-500 bg-red-50"
                    : ""
              }`}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              readOnly={!!feedback}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            {feedback?.kind === "correct" ? (
              <p className="mt-3 text-sm font-medium text-teal-700">
                Correct!{" "}
                {feedback.given?.trim() !== answerText.trim()
                  ? `(“${answerText}”)`
                  : ""}
              </p>
            ) : null}
            {!feedback ? (
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setFeedback({ kind: "wrong", given: "" })}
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
        )}

        {feedback?.kind === "wrong" ? (
          <div
            className={
              stage === 1 ? "mt-6 rounded-xl bg-stone-100 p-4" : "mt-4"
            }
          >
            {stage === 1 ? (
              <>
                <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">
                  Correct answer
                </p>
                <p className="mt-1 font-semibold whitespace-pre-wrap text-teal-800">
                  {answerText}
                </p>
                {feedback.given ? (
                  <p className="mt-2 text-sm text-stone-500">
                    You said:{" "}
                    <span className="text-red-600 line-through">
                      {feedback.given}
                    </span>
                  </p>
                ) : null}
              </>
            ) : null}
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              {stage === 1 && feedback.given ? (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => advance(true)}
                >
                  I was right
                </button>
              ) : null}
              <button
                ref={continueRef}
                type="button"
                className="btn-primary"
                onClick={() => advance(false)}
              >
                Continue
              </button>
            </div>
          </div>
        ) : null}
      </div>
      <p className="mt-4 text-center text-xs text-stone-400">
        Answer each card correctly with multiple choice, then by typing it, to
        master it.
      </p>
    </div>
  );
}
