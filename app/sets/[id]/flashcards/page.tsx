import type { Metadata } from "next";
import { Flashcards } from "@/components/flashcards";
import { StudyHeader } from "@/components/study-header";
import { loadStudySet } from "@/lib/sets/study-data";

export const metadata: Metadata = { title: "Flashcards" };

export default async function FlashcardsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const set = await loadStudySet((await params).id);
  return (
    <div>
      <StudyHeader setId={set.id} title={set.title} mode="Flashcards" />
      <Flashcards setId={set.id} cards={set.cards} />
    </div>
  );
}
