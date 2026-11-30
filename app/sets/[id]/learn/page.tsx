import type { Metadata } from "next";
import { Learn } from "@/components/learn";
import { StudyHeader } from "@/components/study-header";
import { loadStudySet } from "@/lib/sets/study-data";

export const metadata: Metadata = { title: "Learn" };

export default async function LearnPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const set = await loadStudySet((await params).id);
  return (
    <div>
      <StudyHeader setId={set.id} title={set.title} mode="Learn" />
      <Learn setId={set.id} cards={set.cards} />
    </div>
  );
}
