import type { Metadata } from "next";
import { Match } from "@/components/match";
import { StudyHeader } from "@/components/study-header";
import { loadStudySet } from "@/lib/sets/study-data";

export const metadata: Metadata = { title: "Match" };

export default async function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const set = await loadStudySet((await params).id);
  return (
    <div>
      <StudyHeader setId={set.id} title={set.title} mode="Match" />
      <Match setId={set.id} cards={set.cards} bestMs={set.bestMatchMs} />
    </div>
  );
}
