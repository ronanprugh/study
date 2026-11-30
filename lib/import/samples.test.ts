import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isAllowedImageSrc } from "@/lib/images";
import { parseHtml } from "./html";

const dir = path.resolve(import.meta.dirname, "../../samples/geography");
const expected: Record<string, number> = {
  "africa.html": 54,
  "asia.html": 48,
  "europe.html": 46,
  "north-america.html": 23,
  "oceania.html": 14,
  "south-america.html": 12,
};

describe("geography sample sets", () => {
  it("has one file per continent", () => {
    expect(readdirSync(dir).sort()).toEqual(Object.keys(expected).sort());
  });

  for (const [file, count] of Object.entries(expected)) {
    it(`${file} imports cleanly`, () => {
      const result = parseHtml(readFileSync(path.join(dir, file), "utf8"));
      expect(result.warnings).toEqual([]);
      expect(result.title).toMatch(/^Countries of /);
      expect(result.cards).toHaveLength(count);
      for (const card of result.cards) {
        expect(card.term).toBe("");
        expect(card.definition).not.toBe("");
        expect(isAllowedImageSrc(card.termImage ?? "")).toBe(true);
        expect(card.termImage).toMatch(/^https:\/\/[a-z.]*wikimedia\.org\//);
      }
      const names = result.cards.map((c) => c.definition);
      expect(new Set(names).size).toBe(names.length);
    });
  }
});
