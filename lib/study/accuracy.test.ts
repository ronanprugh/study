import { describe, expect, it } from "vitest";
import { appendResult, RECENT_RESULTS_LIMIT, recentAccuracy } from "./accuracy";

describe("recentAccuracy", () => {
  it("is null with no attempts", () => {
    expect(recentAccuracy("")).toBeNull();
  });

  it("computes percent correct", () => {
    expect(recentAccuracy("1101")).toEqual({
      attempts: 4,
      correct: 3,
      percent: 75,
    });
    expect(recentAccuracy("0")).toEqual({
      attempts: 1,
      correct: 0,
      percent: 0,
    });
  });

  it("only counts the most recent 20", () => {
    const old = "0".repeat(10);
    const recent = "1".repeat(RECENT_RESULTS_LIMIT);
    expect(recentAccuracy(old + recent)).toEqual({
      attempts: 20,
      correct: 20,
      percent: 100,
    });
  });
});

describe("appendResult", () => {
  it("appends and keeps the last 20", () => {
    expect(appendResult("", true)).toBe("1");
    let s = "";
    for (let i = 0; i < 25; i++) s = appendResult(s, i % 2 === 0);
    expect(s).toHaveLength(RECENT_RESULTS_LIMIT);
    expect(s.endsWith("1")).toBe(true); // i = 24 was correct
  });
});
