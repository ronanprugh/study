function escapeCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Serializes cards in the same format the CSV importer reads. */
export function toCsv(
  title: string,
  description: string,
  cards: { term: string; definition: string }[],
): string {
  const lines = [`# title: ${title.replace(/\r?\n/g, " ")}`];
  if (description) {
    lines.push(`# description: ${description.replace(/\r?\n/g, " ")}`);
  }
  lines.push("term,definition");
  for (const c of cards) {
    lines.push(`${escapeCell(c.term)},${escapeCell(c.definition)}`);
  }
  return lines.join("\r\n") + "\r\n";
}
