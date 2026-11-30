import type { Metadata } from "next";
import { Quiz } from "@/components/quiz";
import { StudyHeader } from "@/components/study-header";
import { loadStudySet } from "@/lib/sets/study-data";

export const metadata: Metadata = { title: "Quiz" };

export default async function QuizPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const set = await loadStudySet((await params).id);
  return (
    <div>
      <StudyHeader setId={set.id} title={set.title} mode="Quiz" />
      <Quiz setId={set.id} cards={set.cards} />
    </div>
  );
}
