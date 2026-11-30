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

describe("toCsv with images", () => {
  it("adds image columns and round-trips them", () => {
    const cards = [
      {
        term: "",
        definition: "France",
        termImage: "https://upload.wikimedia.org/a.png",
        definitionImage: null,
      },
      {
        term: "Paris",
        definition: "Capital",
        termImage: null,
        definitionImage: null,
      },
    ];
    const csv = toCsv("Maps", "", cards);
    expect(csv).toContain("term,definition,term_image,definition_image");
    expect(parseCsv(csv).cards).toEqual([
      {
        term: "",
        definition: "France",
        termImage: "https://upload.wikimedia.org/a.png",
      },
      { term: "Paris", definition: "Capital" },
    ]);
  });

  it("treats a bare 'image' column as the definition image", () => {
    expect(
      parseCsv("term,definition,image\nOwl,Bird,https://x.org/owl.jpg").cards,
    ).toEqual([
      {
        term: "Owl",
        definition: "Bird",
        definitionImage: "https://x.org/owl.jpg",
      },
    ]);
  });
});
