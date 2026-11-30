"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { recordResults } from "@/lib/sets/actions";
import { shuffle } from "@/lib/study/random";
import type { StudyCard } from "@/lib/study/types";

type Props = { setId: string; cards: StudyCard[] };
type Mark = "know" | "learning";

function textSize(text: string) {
  if (text.length > 400) return "text-base";
  if (text.length > 160) return "text-lg";
  if (text.length > 60) return "text-xl sm:text-2xl";
  return "text-2xl sm:text-4xl";
}

export function Flashcards({ setId, cards }: Props) {
  const [deck, setDeck] = useState<StudyCard[]>(cards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [definitionFirst, setDefinitionFirst] = useState(false);
  const [shuffled, setShuffled] = useState(false);
  const [marks, setMarks] = useState<Record<string, Mark>>({});

  const done = index >= deck.length;
  const card = deck[Math.min(index, deck.length - 1)];
  const knowCount = deck.filter((c) => marks[c.id] === "know").length;
  const learningCards = deck.filter((c) => marks[c.id] === "learning");

  const go = useCallback(
    (delta: number) => {
      setFlipped(false);
      setIndex((i) => Math.max(0, Math.min(deck.length, i + delta)));
    },
    [deck.length],
  );

  const mark = useCallback(
    (m: Mark) => {
      if (done || !card) return;
      setMarks((prev) => ({ ...prev, [card.id]: m }));
      void recordResults(setId, [
        {
          cardId: card.id,
          status: m === "know" ? "mastered" : "learning",
        },
      ]);
      go(1);
    },
    [card, done, go, setId],
  );

  const restart = (next: StudyCard[]) => {
    setDeck(shuffled ? shuffle(next) : next);
    setMarks({});
    setIndex(0);
    setFlipped(false);
  };

  const toggleShuffle = () => {
    const on = !shuffled;
    setShuffled(on);
    // Reshuffle what's left, keeping the cards already seen in place.
    setDeck((d) => {
      const seen = d.slice(0, index);
      const rest = d.slice(index);
      const order = new Map(cards.map((c, i) => [c.id, i]));
      return [
        ...seen,
        ...(on
          ? shuffle(rest)
          : [...rest].sort((a, b) => order.get(a.id)! - order.get(b.id)!)),
      ];
    });
    setFlipped(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select")) return;
      if (e.key === " " || e.key === "Enter") {
        if (target.closest("button, a") && e.key === "Enter") return;
        e.preventDefault();
        if (!done) setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "1") mark("learning");
      else if (e.key === "2") mark("know");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, go, mark]);

  const front = useMemo(
    () => (card ? (definitionFirst ? card.definition : card.term) : ""),
    [card, definitionFirst],
  );
  const back = card ? (definitionFirst ? card.term : card.definition) : "";

  if (cards.length === 0) {
    return <p className="text-stone-500">This set has no cards yet.</p>;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium tabular-nums text-stone-600 dark:text-stone-400">
          {Math.min(index + 1, deck.length)} / {deck.length}
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            className={`btn-ghost ${shuffled ? "text-teal-700 dark:text-teal-400" : ""}`}
            aria-pressed={shuffled}
            onClick={toggleShuffle}
          >
            ⤮ Shuffle
          </button>
          <button
            type="button"
            className={`btn-ghost ${definitionFirst ? "text-teal-700 dark:text-teal-400" : ""}`}
            aria-pressed={definitionFirst}
            onClick={() => {
              setDefinitionFirst((d) => !d);
              setFlipped(false);
            }}
          >
            ⇄ {definitionFirst ? "Definition first" : "Term first"}
          </button>
        </div>
      </div>

      <div className="mb-4 h-1 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
        <div
          className="h-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
          style={{ width: `${(index / deck.length) * 100}%` }}
        />
      </div>

      {done ? (
        <div className="surface flex min-h-80 flex-col items-center justify-center p-8 text-center">
          <div className="text-4xl" aria-hidden>
            {learningCards.length === 0 ? "🎉" : "💪"}
          </div>
          <h2 className="mt-3 text-xl font-bold">
            {learningCards.length === 0
              ? "You know every card in this round!"
              : "Round complete"}
          </h2>
          <p className="mt-2 text-stone-600 dark:text-stone-400">
            <span className="font-semibold text-teal-700 dark:text-teal-400">
              {knowCount} know it
            </span>{" "}
            ·{" "}
            <span className="font-semibold text-amber-700 dark:text-amber-400">
              {learningCards.length} still learning
            </span>
            {deck.length - knowCount - learningCards.length > 0
              ? ` · ${deck.length - knowCount - learningCards.length} skipped`
              : ""}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {learningCards.length > 0 ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => restart(learningCards)}
              >
                Study {learningCards.length} still learning
              </button>
            ) : null}
            <button
              type="button"
              className="btn-secondary"
              onClick={() => restart(cards)}
            >
              Restart all {cards.length}
            </button>
            <Link href={`/sets/${setId}/learn`} className="btn-secondary">
              Try Learn mode
            </Link>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="group block w-full perspective-[1600px] focus-visible:outline-none"
          aria-label={flipped ? "Show front" : "Flip card"}
        >
          <div
            className={`relative min-h-80 transition-transform duration-500 transform-3d sm:min-h-96 ${flipped ? "rotate-y-180" : ""}`}
          >
            {[
              { text: front, label: definitionFirst ? "Definition" : "Term" },
              { text: back, label: definitionFirst ? "Term" : "Definition" },
            ].map((side, i) => (
              <div
                key={i}
                className={`surface absolute inset-0 flex flex-col p-6 backface-hidden group-focus-visible:ring-2 group-focus-visible:ring-teal-600 ${i === 1 ? "rotate-y-180" : ""}`}
              >
                <span className="text-left text-xs font-medium tracking-wide text-stone-400 uppercase">
                  {side.label}
                </span>
                <div className="flex flex-1 items-center justify-center overflow-y-auto py-4">
                  <p
                    className={`font-medium whitespace-pre-wrap text-balance ${textSize(side.text)}`}
                  >
                    {side.text}
                  </p>
                </div>
                <span className="text-xs text-stone-400">
                  {i === 0 ? "Click or press Space to flip" : ""}
                </span>
              </div>
            ))}
          </div>
        </button>
      )}

      {!done ? (
        <div className="mt-5 grid grid-cols-[auto_1fr_1fr_auto] items-center gap-2 sm:gap-3">
          <button
            type="button"
            className="btn-ghost min-w-11 px-2 text-lg"
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="Previous card"
          >
            ←
          </button>
          <button
            type="button"
            className="btn border-2 border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950"
            onClick={() => mark("learning")}
          >
            Still learning <span className="kbd hidden sm:inline">1</span>
          </button>
          <button
            type="button"
            className="btn border-2 border-teal-600 bg-teal-50 text-teal-900 hover:bg-teal-100 dark:border-teal-500 dark:bg-teal-950/40 dark:text-teal-200 dark:hover:bg-teal-950"
            onClick={() => mark("know")}
          >
            Know it <span className="kbd hidden sm:inline">2</span>
          </button>
          <button
            type="button"
            className="btn-ghost min-w-11 px-2 text-lg"
            onClick={() => go(1)}
            aria-label="Skip to next card"
          >
            →
          </button>
        </div>
      ) : null}
      <p className="mt-4 hidden text-center text-xs text-stone-400 sm:block">
        <span className="kbd">Space</span> flip · <span className="kbd">←</span>{" "}
        <span className="kbd">→</span> navigate · <span className="kbd">1</span>{" "}
        still learning · <span className="kbd">2</span> know it
      </p>
    </div>
  );
}
