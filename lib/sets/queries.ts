import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { cards, studySets, type Card, type StudySet } from "@/db/schema";

export type SetSummary = {
  id: string;
  title: string;
  description: string;
  cardCount: number;
  masteredCount: number;
  learningCount: number;
  lastStudiedAt: Date | null;
  updatedAt: Date;
};

export async function listSets(userId: string): Promise<SetSummary[]> {
  const rows = await db
    .select({
      id: studySets.id,
      title: studySets.title,
      description: studySets.description,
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
