import "server-only";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import type { StudyCard } from "@/lib/study/types";
import { getSet } from "./queries";

/** Loads a set for a study page, trimmed to what the client needs. */
export async function loadStudySet(id: string) {
  const user = await requireUser();
  const set = await getSet(user.id, id);
  if (!set) notFound();
  const cards: StudyCard[] = set.cards.map((c) => ({
    id: c.id,
    term: c.term,
    definition: c.definition,
    termImage: c.termImage,
    definitionImage: c.definitionImage,
    status: c.status,
    timesCorrect: c.timesCorrect,
  }));
  return {
    id: set.id,
    title: set.title,
    bestMatchMs: set.bestMatchMs,
    cards,
  };
}
