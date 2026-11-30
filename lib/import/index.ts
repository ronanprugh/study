import { parseCsv } from "./csv";
import { parseHtml } from "./html";
import type { ParseResult } from "./types";

export type { ParseResult, ParsedCard } from "./types";
export { parseCsv, parseHtml };

export type ImportFormat = "csv" | "html";

export function detectFormat(fileName: string, text: string): ImportFormat {
  if (/\.html?$/i.test(fileName)) return "html";
  if (/\.(csv|tsv|txt)$/i.test(fileName)) return "csv";
  return /^\s*</.test(text) ? "html" : "csv";
}

/** Title fallback from a file name: "bio-unit_3.csv" -> "Bio unit 3". */
export function titleFromFileName(fileName: string): string {
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return base ? base[0].toUpperCase() + base.slice(1) : "";
}

export function parseImport(
  fileName: string,
  text: string,
  format: ImportFormat = detectFormat(fileName, text),
): ParseResult {
  const result = format === "html" ? parseHtml(text) : parseCsv(text);
  return {
    ...result,
    title: result.title || titleFromFileName(fileName) || undefined,
  };
}
