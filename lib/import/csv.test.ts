import { describe, expect, it } from "vitest";
import { detectDelimiter, parseCsv, parseDelimited } from "./csv";

describe("parseDelimited", () => {
  it("handles quotes, escaped quotes and embedded newlines", () => {
    const rows = parseDelimited('a,"b, c"\n"say ""hi""","line1\nline2"\n', ",");
    expect(rows).toEqual([
      ["a", "b, c"],
      ['say "hi"', "line1\nline2"],
    ]);
  });

  it("handles CRLF line endings", () => {
    expect(parseDelimited("a,b\r\nc,d", ",")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });
});

describe("detectDelimiter", () => {
  it("prefers tabs for tab-separated exports", () => {
    expect(detectDelimiter("dog\ta furry animal, loyal")).toBe("\t");
  });
  it("ignores delimiters inside quotes", () => {
    expect(detectDelimiter('"a;b;c",d')).toBe(",");
  });
});

describe("parseCsv", () => {
  it("skips a header row and reads metadata lines", () => {
    const result = parseCsv(
      "# title: Spanish 1\n# description: Unit 1 vocab\nterm,definition\nhola,hello\nadiós,goodbye\n",
    );
    expect(result.title).toBe("Spanish 1");
    expect(result.description).toBe("Unit 1 vocab");
    expect(result.cards).toEqual([
      { term: "hola", definition: "hello" },
      { term: "adiós", definition: "goodbye" },
    ]);
    expect(result.warnings).toEqual([]);
  });

  it("warns about incomplete rows and extra columns", () => {
    const result = parseCsv("a,1\nb,\n,c\nd,4,extra\n\n");
    expect(result.cards).toHaveLength(2);
    expect(result.warnings).toHaveLength(2);
  });

  it("strips a UTF-8 BOM", () => {
    expect(parseCsv("﻿term,definition\nx,y").cards).toEqual([
      { term: "x", definition: "y" },
    ]);
  });
});
