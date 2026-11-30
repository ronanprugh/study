function escapeCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Serializes cards in the same format the CSV importer reads. */
export function toCsv(
  title: string,
  description: string,
  cards: {
    term: string;
    definition: string;
    termImage?: string | null;
    definitionImage?: string | null;
  }[],
): string {
  const withImages = cards.some((c) => c.termImage || c.definitionImage);
  const lines = [`# title: ${title.replace(/\r?\n/g, " ")}`];
  if (description) {
    lines.push(`# description: ${description.replace(/\r?\n/g, " ")}`);
  }
  lines.push(
    withImages
      ? "term,definition,term_image,definition_image"
      : "term,definition",
  );
  for (const c of cards) {
    const cells = [c.term, c.definition];
    if (withImages) cells.push(c.termImage ?? "", c.definitionImage ?? "");
    lines.push(cells.map(escapeCell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
