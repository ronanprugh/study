export type ParsedCard = {
  term: string;
  definition: string;
  /** https:// or data:image URL; see lib/images.ts. */
  termImage?: string;
  definitionImage?: string;
};

export type ParseResult = {
  title?: string;
  description?: string;
  cards: ParsedCard[];
  /** Human-readable notes about rows that were skipped or adjusted. */
  warnings: string[];
};

/** A card side counts as present if it has text or an image. */
export function isCompleteCard(c: ParsedCard): boolean {
  return Boolean(
    (c.term || c.termImage) && (c.definition || c.definitionImage),
  );
}
