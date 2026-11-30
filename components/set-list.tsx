"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ProgressBar } from "./progress-bar";

export type SetListItem = {
  id: string;
  title: string;
  description: string;
  cardCount: number;
  masteredCount: number;
  learningCount: number;
  isPublic: boolean;
  /** Pre-formatted on the server so it doesn't mismatch on hydration. */
  activity: string;
};

export function SetList({ sets }: { sets: SetListItem[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sets;
    return sets.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q),
    );
  }, [sets, query]);

  return (
    <div>
      {sets.length > 6 ? (
        <input
          type="search"
          className="input mb-4 sm:max-w-xs"
          placeholder="Search your sets"
          aria-label="Search your sets"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      ) : null}
      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-stone-500">
          No sets match “{query}”.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => {
            const pct =
              s.cardCount === 0
                ? 0
                : Math.round((s.masteredCount / s.cardCount) * 100);
            return (
              <li key={s.id}>
                <Link
                  href={`/sets/${s.id}`}
                  className="surface group flex h-full flex-col p-4 transition hover:-translate-y-0.5 hover:border-teal-600/50 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="line-clamp-2 font-semibold group-hover:text-teal-800">
                      {s.title}
                    </h2>
                    {s.isPublic ? (
                      <span className="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800">
                        Public
                      </span>
                    ) : null}
                  </div>
                  {s.description ? (
                    <p className="mt-1 line-clamp-2 text-sm text-stone-500">
                      {s.description}
                    </p>
                  ) : null}
                  <div className="mt-auto pt-4">
                    <ProgressBar
                      mastered={s.masteredCount}
                      learning={s.learningCount}
                      total={s.cardCount}
                    />
                    <div className="mt-2 flex items-center justify-between text-xs text-stone-500">
                      <span>
                        {s.cardCount} {s.cardCount === 1 ? "card" : "cards"} ·{" "}
                        {pct}% mastered
                      </span>
                      <span>{s.activity}</span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
