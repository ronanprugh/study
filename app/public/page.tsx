import type { Metadata } from "next";
import Link from "next/link";
import { timeAgo } from "@/lib/format";
import { listPublicSets } from "@/lib/sets/queries";

export const metadata: Metadata = { title: "Public sets" };

export default async function PublicSetsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const sets = await listPublicSets(q);
  const now = new Date();

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Public sets
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Sets people have shared. Open one to see its cards, then save a copy
            to study it.
          </p>
        </div>
        <form action="" className="flex w-full gap-2 sm:w-auto" role="search">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search public sets"
            aria-label="Search public sets"
            className="input sm:w-64"
          />
          <button type="submit" className="btn-secondary">
            Search
          </button>
        </form>
      </div>

      {sets.length === 0 ? (
        <div className="surface px-6 py-14 text-center">
          <p className="font-semibold">
            {q ? `No public sets match “${q}”.` : "No public sets yet."}
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Make one of your sets public from its page to share it here.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((s) => (
            <li key={s.id}>
              <Link
                href={`/public/${s.id}`}
                className="surface group flex h-full flex-col p-4 transition hover:-translate-y-0.5 hover:border-teal-600/50 hover:shadow-md"
              >
                <h2 className="line-clamp-2 font-semibold group-hover:text-teal-800">
                  {s.title}
                </h2>
                {s.description ? (
                  <p className="mt-1 line-clamp-2 text-sm text-stone-500">
                    {s.description}
                  </p>
                ) : null}
                <div className="mt-auto flex items-center justify-between pt-4 text-xs text-stone-500">
                  <span>
                    {s.cardCount} {s.cardCount === 1 ? "card" : "cards"} · by @
                    {s.author}
                  </span>
                  <span>Updated {timeAgo(s.updatedAt, now)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
