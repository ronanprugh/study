"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CardFace } from "./card-face";
import { saveMatchTime } from "@/lib/sets/actions";
import { formatDuration } from "@/lib/format";
import { sample, shuffle } from "@/lib/study/random";
import type { StudyCard } from "@/lib/study/types";

const PAIRS = 6;
const PENALTY_MS = 1000;

type Tile = {
  key: string;
  cardId: string;
  text: string;
  image: string | null;
  kind: "term" | "def";
};
type Phase = "ready" | "playing" | "done";

/** Monotonic clock, read only from event handlers and effects. */
const now = () => performance.now();

/** Resolves once an image has loaded (or failed), so it shows instantly. */
function preload(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.onload = img.onerror = () => resolve();
    img.src = src;
  });
}

function makeTiles(cards: StudyCard[]): Tile[] {
  const picked = sample(cards, PAIRS);
  return shuffle(
    picked.flatMap((c) => [
      {
        key: `${c.id}-t`,
        cardId: c.id,
        text: c.term,
        image: c.termImage,
        kind: "term" as const,
      },
      {
        key: `${c.id}-d`,
        cardId: c.id,
        text: c.definition,
        image: c.definitionImage,
        kind: "def" as const,
      },
    ]),
  );
}

function tileTextSize(text: string) {
  if (text.length > 120) return "text-xs";
  if (text.length > 50) return "text-sm";
  return "text-base";
}

export function Match({
  setId,
  cards,
  bestMs: initialBest,
}: {
  setId: string;
  cards: StudyCard[];
  bestMs: number | null;
}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Tile | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const [penalty, setPenalty] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState(initialBest);
  const [finalMs, setFinalMs] = useState<number | null>(null);
  const [newBest, setNewBest] = useState(false);
  const startRef = useRef(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (phase !== "playing") return;
    const id = setInterval(() => setElapsed(now() - startRef.current), 100);
    return () => clearInterval(id);
  }, [phase]);

  const start = async () => {
    const next = makeTiles(cards);
    // Load the round's images before the clock starts, so slow image hosts
    // don't eat into the time (gives up waiting after 5s).
    const images = next.flatMap((t) => (t.image ? [t.image] : []));
    if (images.length > 0) {
      setLoading(true);
      await Promise.race([
        Promise.all(images.map(preload)),
        new Promise((r) => setTimeout(r, 5000)),
      ]);
      setLoading(false);
    }
    setTiles(next);
    setMatched(new Set());
    setSelected(null);
    setWrong([]);
    setPenalty(0);
    setElapsed(0);
    setFinalMs(null);
    setNewBest(false);
    startRef.current = now();
    setPhase("playing");
  };

  const finish = async (totalMs: number) => {
    setPhase("done");
    setFinalMs(totalMs);
    const wasBest = best === null || totalMs < best;
    setNewBest(wasBest);
    if (wasBest) setBest(totalMs);
    try {
      setBest(await saveMatchTime(setId, totalMs));
    } catch {
      // Keep the local best if saving fails.
    }
  };

  const pick = (tile: Tile) => {
    if (phase !== "playing" || matched.has(tile.key) || wrong.length) return;
    if (!selected) {
      setSelected(tile);
      return;
    }
    if (selected.key === tile.key) {
      setSelected(null);
      return;
    }
    if (selected.cardId === tile.cardId) {
      const next = new Set(matched).add(selected.key).add(tile.key);
      setMatched(next);
      setSelected(null);
      if (next.size === tiles.length) {
        void finish(now() - startRef.current + penalty);
      }
    } else {
      setWrong([selected.key, tile.key]);
      setPenalty((p) => p + PENALTY_MS);
      setTimeout(() => {
        setWrong([]);
        setSelected(null);
      }, 450);
    }
  };

  if (cards.length < 2) {
    return (
      <p className="text-stone-500">Match needs at least 2 cards in the set.</p>
    );
  }

  if (phase === "ready" || phase === "done") {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        {phase === "done" && finalMs !== null ? (
          <>
            <div className="text-4xl" aria-hidden>
              {newBest ? "⚡️" : "✅"}
            </div>
            <h2 className="mt-3 text-3xl font-bold tabular-nums">
              {formatDuration(finalMs)}
            </h2>
            <p className="mt-1 text-stone-600">
              {newBest
                ? "New personal best!"
                : `Best: ${formatDuration(best ?? finalMs)}`}
              {penalty > 0 ? ` · includes +${penalty / 1000}s penalty` : ""}
            </p>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold">Ready to match?</h2>
            <p className="mt-2 text-stone-600">
              Pair each term with its definition as fast as you can. Wrong pairs
              add {PENALTY_MS / 1000} second.
            </p>
            {best !== null ? (
              <p className="mt-2 text-sm font-medium text-teal-700">
                Your best: {formatDuration(best)}
              </p>
            ) : null}
          </>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            className="btn-primary px-8"
            onClick={() => void start()}
            disabled={loading}
            autoFocus
          >
            {loading
              ? "Loading images…"
              : phase === "done"
                ? "Play again"
                : "Start game"}
          </button>
          {phase === "done" ? (
            <Link href={`/sets/${setId}`} className="btn-secondary">
              Back to set
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <span className="text-2xl font-bold tabular-nums">
          {formatDuration(elapsed + penalty)}
        </span>
        <span className="text-sm text-stone-500">
          {matched.size / 2} / {tiles.length / 2} matched
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {tiles.map((tile) => {
          const isMatched = matched.has(tile.key);
          const isSelected = selected?.key === tile.key;
          const isWrong = wrong.includes(tile.key);
          return (
            <li key={tile.key}>
              <button
                type="button"
                onClick={() => pick(tile)}
                disabled={isMatched}
                aria-pressed={isSelected}
                className={`flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border-2 p-2 text-center whitespace-pre-wrap transition duration-200 sm:h-40 ${tileTextSize(tile.text)} ${
                  isMatched
                    ? "pointer-events-none scale-90 border-transparent opacity-0"
                    : isWrong
                      ? "animate-[shake_0.35s] border-red-500 bg-red-50"
                      : isSelected
                        ? "border-teal-600 bg-teal-50 shadow-md"
                        : "border-stone-200 bg-white shadow-sm hover:border-teal-600/50"
                } ${tile.kind === "term" ? "font-semibold" : ""}`}
              >
                <CardFace
                  text={tile.text}
                  image={tile.image}
                  className="max-h-full min-w-0"
                  imageClassName={
                    tile.text ? "max-h-14 sm:max-h-20" : "max-h-28 sm:max-h-36"
                  }
                  textClassName={tile.image ? "line-clamp-2" : "line-clamp-5"}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
