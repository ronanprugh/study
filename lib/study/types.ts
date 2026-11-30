import type { CardStatus } from "@/db/schema/study";

export type StudyCard = {
  id: string;
  term: string;
  definition: string;
  status: CardStatus;
  timesCorrect: number;
};
