export type ParsedCard = { term: string; definition: string };

export type ParseResult = {
  title?: string;
  description?: string;
  cards: ParsedCard[];
  /** Human-readable notes about rows that were skipped or adjusted. */
  warnings: string[];
};
