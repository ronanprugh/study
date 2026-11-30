import "server-only";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { cards, studySets, users, type Card, type StudySet } from "@/db/schema";

export type SetSummary = {
  id: string;
  title: string;
  description: string;
  cardCount: number;
  masteredCount: number;
  learningCount: number;
  isPublic: boolean;
  lastStudiedAt: Date | null;
  updatedAt: Date;
};

export async function listSets(userId: string): Promise<SetSummary[]> {
  const rows = await db
    .select({
      id: studySets.id,
      title: studySets.title,
      description: studySets.description,
      isPublic: studySets.isPublic,
      lastStudiedAt: studySets.lastStudiedAt,
      updatedAt: studySets.updatedAt,
      cardCount: sql<number>`count(${cards.id})::int`,
      masteredCount: sql<number>`count(${cards.id}) filter (where ${cards.status} = 'mastered')::int`,
      learningCount: sql<number>`count(${cards.id}) filter (where ${cards.status} = 'learning')::int`,
    })
    .from(studySets)
    .leftJoin(cards, eq(cards.setId, studySets.id))
    .where(eq(studySets.userId, userId))
    .groupBy(studySets.id)
    .orderBy(
      desc(sql`coalesce(${studySets.lastStudiedAt}, ${studySets.updatedAt})`),
    );
  return rows.map((r) => ({
    ...r,
    cardCount: Number(r.cardCount),
    masteredCount: Number(r.masteredCount),
    learningCount: Number(r.learningCount),
  }));
}

export type SetWithCards = StudySet & { cards: Card[] };

/** A set and its cards, or null if it doesn't exist or isn't this user's. */
export async function getSet(
  userId: string,
  setId: string,
): Promise<SetWithCards | null> {
  if (!/^[0-9a-f-]{36}$/i.test(setId)) return null;
  const [set] = await db
    .select()
    .from(studySets)
    .where(and(eq(studySets.id, setId), eq(studySets.userId, userId)))
    .limit(1);
  if (!set) return null;
  const setCards = await db
    .select()
    .from(cards)
    .where(eq(cards.setId, setId))
    .orderBy(asc(cards.position));
  return { ...set, cards: setCards };
}

const UUID = /^[0-9a-f-]{36}$/i;

export type PublicSetSummary = {
  id: string;
  title: string;
  description: string;
  author: string;
  cardCount: number;
  updatedAt: Date;
};

/** Public sets, newest first, optionally filtered by title/description. */
export async function listPublicSets(
  query = "",
  limit = 60,
): Promise<PublicSetSummary[]> {
  const q = query.trim();
  const pattern = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  const rows = await db
    .select({
      id: studySets.id,
      title: studySets.title,
      description: studySets.description,
      author: users.username,
      updatedAt: studySets.updatedAt,
      cardCount: sql<number>`count(${cards.id})::int`,
    })
    .from(studySets)
    .innerJoin(users, eq(users.id, studySets.userId))
    .leftJoin(cards, eq(cards.setId, studySets.id))
    .where(
      and(
        eq(studySets.isPublic, true),
        q
          ? or(
              ilike(studySets.title, pattern),
              ilike(studySets.description, pattern),
            )
          : undefined,
      ),
    )
    .groupBy(studySets.id, users.username)
    .orderBy(desc(studySets.updatedAt))
    .limit(limit);
  return rows.map((r) => ({ ...r, cardCount: Number(r.cardCount) }));
}

export type PublicSet = StudySet & { author: string; cards: Card[] };

/** A public set with its cards and author, or null if missing/private. */
export async function getPublicSet(setId: string): Promise<PublicSet | null> {
  if (!UUID.test(setId)) return null;
  const [row] = await db
    .select({ set: studySets, author: users.username })
    .from(studySets)
    .innerJoin(users, eq(users.id, studySets.userId))
    .where(and(eq(studySets.id, setId), eq(studySets.isPublic, true)))
    .limit(1);
  if (!row) return null;
  const setCards = await db
    .select()
    .from(cards)
    .where(eq(cards.setId, setId))
    .orderBy(asc(cards.position));
  return { ...row.set, author: row.author, cards: setCards };
}

/** The id of the user's saved copy of `sourceId`, if they have one. */
export async function findCopy(
  userId: string,
  sourceId: string,
): Promise<string | null> {
  const [row] = await db
    .select({ id: studySets.id })
    .from(studySets)
    .where(
      and(eq(studySets.userId, userId), eq(studySets.sourceSetId, sourceId)),
    )
    .limit(1);
  return row?.id ?? null;
}
