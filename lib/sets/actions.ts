"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { CARD_STATUSES, cards, studySets, type CardStatus } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { RECENT_RESULTS_LIMIT } from "@/lib/study/accuracy";
import { findCopy, getPublicSet } from "./queries";
import { setInputSchema, type SetInput } from "./validation";

export type SaveSetResult = { error: string } | undefined;

const INSERT_CHUNK = 500;

async function ownedSetOrThrow(userId: string, setId: string) {
  const [set] = await db
    .select({ id: studySets.id })
    .from(studySets)
    .where(and(eq(studySets.id, setId), eq(studySets.userId, userId)))
    .limit(1);
  if (!set) throw new Error("Set not found.");
  return set;
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

type ParsedSet = ReturnType<typeof setInputSchema.parse>;

/** Inserts a set and its cards for `userId`; returns the new set's id. */
async function insertSet(
  userId: string,
  data: ParsedSet,
  extra: { isPublic?: boolean; sourceSetId?: string } = {},
): Promise<string> {
  const [set] = await db
    .insert(studySets)
    .values({
      userId,
      title: data.title,
      description: data.description,
      isPublic: extra.isPublic ?? false,
      sourceSetId: extra.sourceSetId ?? null,
    })
    .returning({ id: studySets.id });

  try {
    const rows = data.cards.map((c, i) => ({
      setId: set.id,
      position: i,
      term: c.term,
      definition: c.definition,
      termImage: c.termImage,
      definitionImage: c.definitionImage,
    }));
    for (const part of chunk(rows, INSERT_CHUNK)) {
      await db.insert(cards).values(part);
    }
  } catch (err) {
    // No interactive transactions on neon-http: undo the set by hand.
    await db.delete(studySets).where(eq(studySets.id, set.id));
    throw err;
  }
  return set.id;
}

export async function createSet(input: SetInput): Promise<SaveSetResult> {
  const user = await requireUser();
  const parsed = setInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const id = await insertSet(user.id, parsed.data);
  revalidatePath("/");
  redirect(`/sets/${id}`);
}

export type ImportSetResult = { id: string } | { error: string };

/**
 * Creates one set without redirecting, for bulk import (the client calls
 * this once per file so each request stays under the body size limit).
 */
export async function importSet(
  input: SetInput,
  options: { isPublic?: boolean } = {},
): Promise<ImportSetResult> {
  const user = await requireUser();
  const parsed = setInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const id = await insertSet(user.id, parsed.data, {
    isPublic: options.isPublic === true,
  });
  revalidatePath("/");
  if (options.isPublic) revalidatePath("/public");
  return { id };
}

/** Lists a set on /public, or takes it off. */
export async function setSetPublic(
  setId: string,
  isPublic: boolean,
): Promise<void> {
  const user = await requireUser();
  await ownedSetOrThrow(user.id, setId);
  await db.update(studySets).set({ isPublic }).where(eq(studySets.id, setId));
  revalidatePath(`/sets/${setId}`);
  revalidatePath("/public");
  revalidatePath(`/public/${setId}`);
  revalidatePath("/");
}

/**
 * Saves a private copy of a public set to the signed-in user's sets (with
 * fresh progress) and opens it. Reuses an existing copy; opening your own
 * set just goes to it.
 */
export async function copySet(sourceId: string): Promise<void> {
  const user = await requireUser();
  const source = await getPublicSet(sourceId);
  if (!source) throw new Error("That set isn't public.");
  if (source.userId === user.id) redirect(`/sets/${source.id}`);

  const existing = await findCopy(user.id, source.id);
  if (existing) redirect(`/sets/${existing}`);

  const id = await insertSet(
    user.id,
    {
      title: source.title,
      description: source.description,
      cards: source.cards.map((c) => ({
        term: c.term,
        definition: c.definition,
        termImage: c.termImage,
        definitionImage: c.definitionImage,
      })),
    },
    { sourceSetId: source.id },
  );
  revalidatePath("/");
  redirect(`/sets/${id}`);
}

export async function updateSet(
  setId: string,
  input: SetInput,
): Promise<SaveSetResult> {
  const user = await requireUser();
  await ownedSetOrThrow(user.id, setId);
  const parsed = setInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // Only trust card ids that already belong to this set; anything else is
  // treated as a new card (so a forged id can't touch another user's card).
  const existing = await db
    .select({ id: cards.id })
    .from(cards)
    .where(eq(cards.setId, setId));
  const existingIds = new Set(existing.map((c) => c.id));

  const rows = parsed.data.cards.map((c, i) => ({
    ...(c.id && existingIds.has(c.id) ? { id: c.id } : {}),
    setId,
    position: i,
    term: c.term,
    definition: c.definition,
    termImage: c.termImage,
    definitionImage: c.definitionImage,
  }));
  const keptIds = rows.flatMap((r) => ("id" in r && r.id ? [r.id] : []));

  // Upsert first, then delete removed cards, so a failure part-way never
  // loses data.
  for (const part of chunk(rows, INSERT_CHUNK)) {
    await db
      .insert(cards)
      .values(part)
      .onConflictDoUpdate({
        target: cards.id,
        set: {
          position: sql`excluded.position`,
          term: sql`excluded.term`,
          definition: sql`excluded.definition`,
          termImage: sql`excluded.term_image`,
          definitionImage: sql`excluded.definition_image`,
        },
      });
  }
  // Delete only previously-existing cards the user removed (newly inserted
  // rows got fresh ids and are never in `existingIds`).
  const keep = new Set(keptIds);
  const removed = [...existingIds].filter((id) => !keep.has(id));
  if (removed.length > 0) {
    await db
      .delete(cards)
      .where(and(eq(cards.setId, setId), inArray(cards.id, removed)));
  }

  await db
    .update(studySets)
    .set({
      title: parsed.data.title,
      description: parsed.data.description,
      updatedAt: new Date(),
    })
    .where(eq(studySets.id, setId));

  revalidatePath("/");
  revalidatePath(`/sets/${setId}`);
  redirect(`/sets/${setId}`);
}

export async function deleteSet(setId: string): Promise<void> {
  const user = await requireUser();
  await db
    .delete(studySets)
    .where(and(eq(studySets.id, setId), eq(studySets.userId, user.id)));
  revalidatePath("/");
  redirect("/");
}

export async function resetProgress(setId: string): Promise<void> {
  const user = await requireUser();
  await ownedSetOrThrow(user.id, setId);
  await db
    .update(cards)
    .set({
      status: "new",
      timesCorrect: 0,
      timesIncorrect: 0,
      recentResults: "",
      lastReviewedAt: null,
    })
    .where(eq(cards.setId, setId));
  revalidatePath(`/sets/${setId}`);
  revalidatePath("/");
}

export type CardResult = {
  cardId: string;
  status: CardStatus;
  /** Whether this review counts as a correct or incorrect answer. */
  correct?: boolean;
};

/**
 * Persist study results for one or more cards in a set. Deliberately doesn't
 * revalidate: study modes keep their own state, and every page is rendered
 * per-request (session cookie), so the next navigation shows fresh data.
 */
export async function recordResults(
  setId: string,
  results: CardResult[],
): Promise<void> {
  const user = await requireUser();
  await ownedSetOrThrow(user.id, setId);
  const now = new Date();
  for (const r of results.slice(0, 500)) {
    if (!CARD_STATUSES.includes(r.status)) continue;
    await db
      .update(cards)
      .set({
        status: r.status,
        lastReviewedAt: now,
        ...(r.correct === true
          ? { timesCorrect: sql`${cards.timesCorrect} + 1` }
          : r.correct === false
            ? { timesIncorrect: sql`${cards.timesIncorrect} + 1` }
            : {}),
        // Graded answers also go into the rolling recent-results window.
        ...(typeof r.correct === "boolean"
          ? {
              recentResults: sql`right(${cards.recentResults} || ${r.correct ? "1" : "0"}, ${RECENT_RESULTS_LIMIT})`,
            }
          : {}),
      })
      .where(and(eq(cards.id, r.cardId), eq(cards.setId, setId)));
  }
  await db
    .update(studySets)
    .set({ lastStudiedAt: now })
    .where(eq(studySets.id, setId));
}

/**
 * Manually marks a card mastered, or unmarks it (back to learning, or to
 * new if it has never been answered).
 */
export async function setCardMastered(
  setId: string,
  cardId: string,
  mastered: boolean,
): Promise<void> {
  const user = await requireUser();
  await ownedSetOrThrow(user.id, setId);
  await db
    .update(cards)
    .set({
      status: mastered
        ? "mastered"
        : sql`case when ${cards.timesCorrect} + ${cards.timesIncorrect} = 0 then 'new' else 'learning' end`,
    })
    .where(and(eq(cards.id, cardId), eq(cards.setId, setId)));
  revalidatePath(`/sets/${setId}`);
  revalidatePath("/");
}

/** Records a Match time; returns the (possibly new) best time. */
export async function saveMatchTime(
  setId: string,
  ms: number,
): Promise<number> {
  const user = await requireUser();
  await ownedSetOrThrow(user.id, setId);
  const time = Math.max(0, Math.round(ms));
  const [row] = await db
    .update(studySets)
    .set({
      lastStudiedAt: new Date(),
      bestMatchMs: sql`least(coalesce(${studySets.bestMatchMs}, ${time}), ${time})`,
    })
    .where(eq(studySets.id, setId))
    .returning({ best: studySets.bestMatchMs });
  return row?.best ?? time;
}
