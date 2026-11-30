import { isCompleteCard, type ParseResult, type ParsedCard } from "./types";

const DELIMITERS = ["\t", ",", ";", "|"] as const;
const TERM_HEADERS = /^(term|terms|front|question|word|prompt)$/i;
const DEF_HEADERS = /^(definition|definitions|back|answer|meaning|response)$/i;
const TERM_IMAGE_HEADERS = /^(term|front)[ _-]?image$/i;
const DEF_IMAGE_HEADERS = /^((definition|back)[ _-]?)?image$/i;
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

  // Columns: term, definition by default. A header row can also name
  // optional term_image / definition_image columns (https:// links).
  let termImageCol = -1;
  let defImageCol = -1;
  const knownCols = new Set([0, 1]);
  if (
    rows.length > 0 &&
    TERM_HEADERS.test(rows[0][0]?.trim() ?? "") &&
    DEF_HEADERS.test(rows[0][1]?.trim() ?? "")
  ) {
    const header = rows.shift()!.map((h) => h.trim());
    termImageCol = header.findIndex((h) => TERM_IMAGE_HEADERS.test(h));
    defImageCol = header.findIndex((h) => DEF_IMAGE_HEADERS.test(h));
    if (termImageCol >= 0) knownCols.add(termImageCol);
    if (defImageCol >= 0) knownCols.add(defImageCol);
  }

  const cell = (cells: string[], i: number) =>
    i >= 0 ? (cells[i] ?? "").trim() : "";

  const cards: ParsedCard[] = [];
  let skipped = 0;
  let extraColumns = false;
  rows.forEach((cells) => {
    if (cells.every((c) => c.trim() === "")) return;
    const termImage = cell(cells, termImageCol);
    const definitionImage = cell(cells, defImageCol);
    const card: ParsedCard = {
      term: cell(cells, 0),
      definition: cell(cells, 1),
      ...(termImage ? { termImage } : {}),
      ...(definitionImage ? { definitionImage } : {}),
    };
    if (!isCompleteCard(card)) {
      skipped++;
      return;
    }
    if (cells.some((c, i) => !knownCols.has(i) && c.trim() !== "")) {
      extraColumns = true;
    }
    cards.push(card);
  });

  if (skipped > 0) {
    warnings.push(
      `Skipped ${skipped} row${skipped === 1 ? "" : "s"} missing a term or definition.`,
    );
  }
  if (extraColumns) {
    warnings.push(
      "Only the term, definition and image columns are used; extra columns were ignored.",
    );
  }
  return { title, description, cards, warnings };
}
