import type { ParseResult, ParsedCard } from "./types";

const BLOCK_TAGS = new Set([
  "P",
  "DIV",
  "LI",
  "UL",
  "OL",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "TR",
  "BLOCKQUOTE",
  "PRE",
]);
const HEADER_WORDS =
  /^(term|terms|front|question|word|definition|definitions|back|answer|meaning)$/i;

/** Visible text of an element, keeping <br> and block breaks as newlines. */
export function textOf(el: Element): string {
  let out = "";
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      out += (node.textContent ?? "").replace(/\s+/g, " ");
      return;
    }
    if (node.nodeType !== 1) return;
    const element = node as Element;
    const tag = element.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEMPLATE") return;
    if (tag === "BR") {
      out += "\n";
      return;
    }
    const block = BLOCK_TAGS.has(tag);
    if (block) out += "\n";
    element.childNodes.forEach(walk);
    if (block) out += "\n";
  };
  walk(el);
  return out
    .split("\n")
    .map((l) => l.trim())
    .filter((l, i, arr) => l !== "" || (i > 0 && arr[i - 1] !== ""))
    .join("\n")
    .trim();
}

function fromCardElements(doc: Document): ParsedCard[] {
  const containers = doc.querySelectorAll(".card, [data-card], .flashcard");
  const out: ParsedCard[] = [];
  containers.forEach((card) => {
    const termEl = card.querySelector(".term, [data-term], .front");
    const defEl = card.querySelector(".definition, [data-definition], .back");
    if (!termEl || !defEl) return;
    out.push({ term: textOf(termEl), definition: textOf(defEl) });
  });
  return out;
}

function fromDefinitionLists(doc: Document): ParsedCard[] {
  const out: ParsedCard[] = [];
  doc.querySelectorAll("dl").forEach((dl) => {
    let current: ParsedCard | null = null;
    Array.from(dl.children).forEach((child) => {
      const target =
        child.tagName === "DIV" ? Array.from(child.children) : [child];
      target.forEach((el) => {
        if (el.tagName === "DT") {
          if (current) out.push(current);
          current = { term: textOf(el), definition: "" };
        } else if (el.tagName === "DD" && current) {
          const text = textOf(el);
          current.definition = current.definition
            ? `${current.definition}\n${text}`
            : text;
        }
      });
    });
    if (current) out.push(current);
  });
  return out;
}

function fromTables(doc: Document): ParsedCard[] {
  const out: ParsedCard[] = [];
  doc.querySelectorAll("table").forEach((table) => {
    table.querySelectorAll("tr").forEach((tr) => {
      const cells = Array.from(tr.children).filter(
        (c) => c.tagName === "TD" || c.tagName === "TH",
      );
      if (cells.length < 2) return;
      const term = textOf(cells[0]);
      const definition = textOf(cells[1]);
      const isHeader =
        cells.every((c) => c.tagName === "TH") ||
        (HEADER_WORDS.test(term) && HEADER_WORDS.test(definition));
      if (isHeader) return;
      out.push({ term, definition });
    });
  });
  return out;
}

/**
 * Parses flashcards out of an HTML document. Supported layouts, tried in
 * order (the first one that yields cards wins):
 *  1. `.card` elements containing `.term` and `.definition` (the template)
 *  2. `<dl>` lists of `<dt>` term / `<dd>` definition pairs
 *  3. `<table>` rows: first cell term, second cell definition
 *
 * Set title comes from `[data-set-title]`, then `<h1>`, then `<title>`;
 * description from `[data-set-description]` or `<meta name="description">`.
 */
export function parseHtml(html: string): ParseResult {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const warnings: string[] = [];

  let raw = fromCardElements(doc);
  if (raw.length === 0) raw = fromDefinitionLists(doc);
  if (raw.length === 0) raw = fromTables(doc);

  const cards = raw.filter((c) => c.term && c.definition);
  const skipped = raw.length - cards.length;
  if (skipped > 0) {
    warnings.push(
      `Skipped ${skipped} card${skipped === 1 ? "" : "s"} missing a term or definition.`,
    );
  }
  if (raw.length === 0) {
    warnings.push(
      "No flashcards found. Use the HTML template, a <dl> list, or a two-column <table>.",
    );
  }

  const titleEl =
    doc.querySelector("[data-set-title]") ?? doc.querySelector("h1");
  const title =
    (titleEl ? textOf(titleEl) : "") || doc.title.trim() || undefined;
  const descEl = doc.querySelector("[data-set-description]");
  const description =
    (descEl ? textOf(descEl) : "") ||
    doc
      .querySelector('meta[name="description"]')
      ?.getAttribute("content")
      ?.trim() ||
    undefined;

  return { title, description, cards, warnings };
}
