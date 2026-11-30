import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CardFace } from "@/components/card-face";
import { SaveCopyButton } from "@/components/save-copy-button";
import { getCurrentUser } from "@/lib/auth/session";
import { findCopy, getPublicSet } from "@/lib/sets/queries";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const set = await getPublicSet((await params).id);
  return { title: set?.title ?? "Set not found" };
}

export default async function PublicSetPage({ params }: Params) {
  const { id } = await params;
  const set = await getPublicSet(id);
  if (!set) notFound();
  const user = await getCurrentUser();
  const isOwner = user?.id === set.userId;
  const copyId = user && !isOwner ? await findCopy(user.id, set.id) : null;

  return (
    <div>
      <Link href="/public" className="btn-ghost -ml-3 mb-2 text-sm">
        ← Public sets
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
        {set.title}
      </h1>
      <p className="mt-1 text-sm text-stone-500">
        By @{set.author} · {set.cards.length}{" "}
        {set.cards.length === 1 ? "card" : "cards"}
      </p>
      {set.description ? (
        <p className="mt-2 max-w-2xl whitespace-pre-wrap text-stone-600">
          {set.description}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {isOwner ? (
          <Link href={`/sets/${set.id}`} className="btn-primary">
            This is your set. Open it
          </Link>
        ) : copyId ? (
          <Link href={`/sets/${copyId}`} className="btn-primary">
            Open your copy
          </Link>
        ) : user ? (
          <SaveCopyButton setId={set.id} />
        ) : (
          <>
            <Link
              href={`/login?next=${encodeURIComponent(`/public/${set.id}`)}`}
              className="btn-primary"
            >
              Log in to save a copy
            </Link>
            <span className="text-sm text-stone-500">
              Saving a copy lets you study it with Flashcards, Learn, Match and
              Quiz.
            </span>
          </>
        )}
      </div>

      <section className="mt-10">
        <h2 className="mb-3 font-semibold">
          Terms in this set{" "}
          <span className="font-normal text-stone-500">
            ({set.cards.length})
          </span>
        </h2>
        <ul className="space-y-2">
          {set.cards.map((c) => (
            <li
              key={c.id}
              className="surface grid gap-2 p-4 sm:grid-cols-[1fr_2fr] sm:items-start sm:gap-6"
            >
              <CardFace
                text={c.term}
                image={c.termImage}
                className="items-start!"
                imageClassName="max-h-28"
                textClassName="font-medium"
              />
              <CardFace
                text={c.definition}
                image={c.definitionImage}
                className="items-start!"
                imageClassName="max-h-28"
                textClassName="text-stone-600"
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
