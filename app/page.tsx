import Link from "next/link";
import { SetList } from "@/components/set-list";
import { getCurrentUser } from "@/lib/auth/session";
import { timeAgo } from "@/lib/format";
import { listSets } from "@/lib/sets/queries";

function Landing() {
  const modes = [
    {
      name: "Flashcards",
      text: "Flip through cards, sort them into “know it” and “still learning”.",
    },
    {
      name: "Learn",
      text: "Multiple choice first, then type the answer until every card is mastered.",
    },
    {
      name: "Match",
      text: "Race the clock pairing terms with definitions. Beat your best time.",
    },
  ];
  return (
    <div className="py-6 sm:py-14">
      <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
        Make a set. Study it three ways.{" "}
        <span className="text-teal-700">Remember it.</span>
      </h1>
      <p className="mt-4 max-w-xl text-lg text-stone-600">
        Build flashcard sets by hand or import them from a CSV or HTML file,
        then track what you’ve mastered.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/signup" className="btn-primary px-6">
          Get started
        </Link>
        <Link href="/login" className="btn-secondary px-6">
          Log in
        </Link>
        <Link href="/public" className="btn-ghost px-4">
          Browse public sets →
        </Link>
      </div>
      <ul className="mt-14 grid gap-3 sm:grid-cols-3">
        {modes.map((m) => (
          <li key={m.name} className="surface p-5">
            <h2 className="font-semibold">{m.name}</h2>
            <p className="mt-1 text-sm text-stone-600">{m.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) return <Landing />;

  const sets = await listSets(user.id);
  const now = new Date();

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Your study sets
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            {sets.length === 0
              ? "Nothing here yet."
              : `${sets.length} ${sets.length === 1 ? "set" : "sets"}`}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/import" className="btn-secondary">
            Import
          </Link>
          <Link href="/sets/new" className="btn-primary">
            New set
          </Link>
        </div>
      </div>

      {sets.length === 0 ? (
        <div className="surface flex flex-col items-center px-6 py-14 text-center">
          <h2 className="text-lg font-semibold">Create your first set</h2>
          <p className="mt-1 max-w-sm text-sm text-stone-500">
            Type cards in yourself, or import a CSV or HTML file. Templates for
            both are on the import page.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href="/sets/new" className="btn-primary">
              New set
            </Link>
            <Link href="/import" className="btn-secondary">
              Import from file
            </Link>
          </div>
        </div>
      ) : (
        <SetList
          sets={sets.map((s) => ({
            id: s.id,
            title: s.title,
            description: s.description,
            cardCount: s.cardCount,
            masteredCount: s.masteredCount,
            learningCount: s.learningCount,
            isPublic: s.isPublic,
            activity: s.lastStudiedAt
              ? `Studied ${timeAgo(s.lastStudiedAt, now)}`
              : `Created ${timeAgo(s.updatedAt, now)}`,
          }))}
        />
      )}
    </div>
  );
}
