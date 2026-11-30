import type { ParseResult } from "./types";

const DELIMITERS = ["\t", ",", ";", "|"] as const;
const TERM_HEADERS = /^(term|terms|front|question|word|prompt)$/i;
const DEF_HEADERS = /^(definition|definitions|back|answer|meaning|response)$/i;
const META_LINE = /^#\s*(title|description)\s*:\s*(.*)$/i;

/** Counts delimiter occurrences outside quotes on the first data line. */
export function detectDelimiter(text: string): string {
  const firstLine =
    text
      .split(/\r?\n/)
      .find((l) => l.trim() !== "" && !META_LINE.test(l.trim())) ?? "";
  let best: string = ",";
  let bestCount = 0;
  for (const d of DELIMITERS) {
    let count = 0;
    let inQuotes = false;
    for (const ch of firstLine) {
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === d && !inQuotes) count++;
    }
    if (count > bestCount) {
      best = d;
      bestCount = count;
    }
  }
  return best;
}

/** RFC 4180-style parser: quoted fields, "" escapes, newlines in quotes. */
export function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field.trim() === "") {
      field = "";
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/**
 * Parses CSV / TSV flashcards. Column 1 is the term, column 2 the
 * definition. Optional extras:
 *  - a header row like `term,definition` (skipped)
 *  - leading `# title: ...` / `# description: ...` lines
 */
export function parseCsv(input: string): ParseResult {
  const warnings: string[] = [];
  let text = input.replace(/^﻿/, "");
  let title: string | undefined;
  let description: string | undefined;

  // Peel off metadata lines at the top.
  const lines = text.split(/\r?\n/);
  let start = 0;
  while (start < lines.length) {
    const line = lines[start].trim();
    const meta = META_LINE.exec(line);
    if (meta) {
      if (meta[1].toLowerCase() === "title") title = meta[2].trim();
      else description = meta[2].trim();
      start++;
    } else if (line === "") {
      start++;
    } else {
      break;
    }
  }
  text = lines.slice(start).join("\n");

  const delimiter = detectDelimiter(text);
  const rows = parseDelimited(text, delimiter);

  if (
    rows.length > 0 &&
    TERM_HEADERS.test(rows[0][0]?.trim() ?? "") &&
    DEF_HEADERS.test(rows[0][1]?.trim() ?? "")
  ) {
    rows.shift();
  }

  const cards: ParseResult["cards"] = [];
  let skipped = 0;
  let extraColumns = false;
  rows.forEach((cells) => {
    if (cells.every((c) => c.trim() === "")) return;
    const term = (cells[0] ?? "").trim();
    const definition = (cells[1] ?? "").trim();
    if (!term || !definition) {
      skipped++;
      return;
    }
    if (cells.slice(2).some((c) => c.trim() !== "")) extraColumns = true;
    cards.push({ term, definition });
  });

  if (skipped > 0) {
    warnings.push(
      `Skipped ${skipped} row${skipped === 1 ? "" : "s"} missing a term or definition.`,
    );
  }
  if (extraColumns) {
    warnings.push(
      "Only the first two columns are used; extra columns were ignored.",
    );
  }
  return { title, description, cards, warnings };
}
