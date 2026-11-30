import { describe, expect, it } from "vitest";
import { parseHtml } from "./html";
import { parseImport, titleFromFileName } from "./index";

describe("parseHtml", () => {
  it("reads the template's .card layout and metadata", () => {
    const result = parseHtml(`
      <html><head><title>ignored</title>
      <meta name="description" content="From meta"></head><body>
      <h1 data-set-title>Cell biology</h1>
      <div class="card"><div class="term">Mitochondria</div>
        <div class="definition">Powerhouse<br>of the cell</div></div>
      <div class="card"><div class="term">Ribosome</div>
        <div class="definition"><p>Makes proteins</p></div></div>
      <div class="card"><div class="term">Empty</div><div class="definition"> </div></div>
      </body></html>`);
    expect(result.title).toBe("Cell biology");
    expect(result.description).toBe("From meta");
    expect(result.cards).toEqual([
      { term: "Mitochondria", definition: "Powerhouse\nof the cell" },
      { term: "Ribosome", definition: "Makes proteins" },
    ]);
    expect(result.warnings).toHaveLength(1);
  });

  it("reads <dl> lists", () => {
    const result = parseHtml(
      "<dl><dt>A</dt><dd>first</dd><dd>second</dd><dt>B</dt><dd>bee</dd></dl>",
    );
    expect(result.cards).toEqual([
      { term: "A", definition: "first\nsecond" },
      { term: "B", definition: "bee" },
    ]);
  });

  it("reads tables and skips header rows", () => {
    const result = parseHtml(`<table>
      <tr><th>Term</th><th>Definition</th></tr>
      <tr><td>H2O</td><td>Water</td></tr>
      <tr><td>NaCl</td><td>Salt</td></tr></table>`);
    expect(result.cards).toEqual([
      { term: "H2O", definition: "Water" },
      { term: "NaCl", definition: "Salt" },
    ]);
  });

  it("explains when nothing is found", () => {
    const result = parseHtml("<p>hello</p>");
    expect(result.cards).toEqual([]);
    expect(result.warnings[0]).toMatch(/No flashcards found/);
  });

  it("ignores script content", () => {
    const result = parseHtml(
      '<div class="card"><div class="term">x<script>alert(1)</script></div><div class="definition">y</div></div>',
    );
    expect(result.cards).toEqual([{ term: "x", definition: "y" }]);
  });
});

describe("parseImport", () => {
  it("falls back to a title from the file name", () => {
    expect(titleFromFileName("bio-unit_3.csv")).toBe("Bio unit 3");
    expect(parseImport("bio-unit_3.csv", "a,b").title).toBe("Bio unit 3");
  });
  it("detects HTML by extension or content", () => {
    const dl = "<dl><dt>a</dt><dd>b</dd></dl>";
    expect(parseImport("x.html", dl).cards).toEqual([
      { term: "a", definition: "b" },
    ]);
    expect(parseImport("pasted", dl).cards).toEqual([
      { term: "a", definition: "b" },
    ]);
    // .txt is always treated as delimited text.
    expect(parseImport("x.txt", "a\tb").cards).toEqual([
      { term: "a", definition: "b" },
    ]);
  });
});
