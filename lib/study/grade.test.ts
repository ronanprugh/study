import { describe, expect, it } from "vitest";
import { isCorrectAnswer, levenshtein, normalizeAnswer } from "./grade";
import { buildChoices, seededRandom, shuffle } from "./random";

describe("normalizeAnswer", () => {
  it("ignores case, accents, punctuation and spacing", () => {
    expect(normalizeAnswer("  Adiós,   Amigo! ")).toBe("adios amigo");
  });
});

describe("levenshtein", () => {
  it("computes edit distance", () => {
    expect(levenshtein("kitten", "sitting")).toBe(3);
    expect(levenshtein("", "abc")).toBe(3);
  });
});

describe("isCorrectAnswer", () => {
  it("accepts exact and lightly-misspelled answers", () => {
    expect(isCorrectAnswer("mitochondria", "Mitochondria")).toBe(true);
    expect(isCorrectAnswer("mitocondria", "Mitochondria")).toBe(true);
  });
  it("is strict on short answers", () => {
    expect(isCorrectAnswer("cat", "car")).toBe(false);
    expect(isCorrectAnswer("Car", "car")).toBe(true);
  });
  it("rejects wrong and empty answers", () => {
    expect(isCorrectAnswer("ribosome", "mitochondria")).toBe(false);
    expect(isCorrectAnswer("   ", "x")).toBe(false);
  });
  it("accepts any listed alternative", () => {
    expect(isCorrectAnswer("hi", "hello / hi")).toBe(true);
    expect(isCorrectAnswer("hello / hi", "hello / hi")).toBe(true);
  });
});

describe("buildChoices", () => {
  it("includes the answer and distinct distractors", () => {
    const choices = buildChoices("a", ["a", "b", "B", "c", "d", "e"]);
    expect(choices).toHaveLength(4);
    expect(choices).toContain("a");
    expect(new Set(choices.map((c) => c.toLowerCase())).size).toBe(4);
  });
  it("returns fewer options when the pool is small", () => {
    expect(buildChoices("a", ["a", "b"]).sort()).toEqual(["a", "b"]);
  });
});

describe("shuffle", () => {
  it("keeps every item", () => {
    expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });
});

describe("seededRandom", () => {
  it("is deterministic per seed", () => {
    const a = seededRandom("card-1:0:1");
    const b = seededRandom("card-1:0:1");
    const c = seededRandom("card-2:0:1");
    const seqA = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(seqA);
    expect([c(), c(), c()]).not.toEqual(seqA);
    expect(seqA.every((n) => n >= 0 && n < 1)).toBe(true);
  });
});
