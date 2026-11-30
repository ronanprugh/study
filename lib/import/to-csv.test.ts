import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv";
import { toCsv } from "./to-csv";

describe("toCsv", () => {
  it("round-trips through the CSV importer", () => {
    const cards = [
      { term: "plain", definition: "simple" },
      { term: 'has "quotes"', definition: "comma, and\nnewline" },
    ];
    const parsed = parseCsv(toCsv("My set", "About it", cards));
    expect(parsed.title).toBe("My set");
    expect(parsed.description).toBe("About it");
    expect(parsed.cards).toEqual(cards);
  });
});
