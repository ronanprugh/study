import type { CardStatus } from "@/db/schema/study";

export type StudyCard = {
  id: string;
  term: string;
  definition: string;
  termImage: string | null;
  definitionImage: string | null;
  status: CardStatus;
  timesCorrect: number;
};
