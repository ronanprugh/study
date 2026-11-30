import { describe, expect, it } from "vitest";
import {
  answerFor,
  promptFor,
  quizEligibility,
  quizUnavailableReason,
  statusAfterQuiz,
} from "./quiz";
import type { StudyCard } from "./types";

let seq = 0;
const card = (over: Partial<StudyCard> = {}): StudyCard => ({
  id: `c${++seq}`,
  term: "hola",
  definition: "hello",
  termImage: null,
  definitionImage: null,
  status: "new",
  timesCorrect: 0,
  ...over,
});

describe("quizEligibility", () => {
  it("allows both directions for short text cards", () => {
    const cards = [card(), card({ term: "adiós", definition: "goodbye" })];
    expect(quizEligibility(cards, "term").available).toBe(true);
    expect(quizEligibility(cards, "definition").available).toBe(true);
  });

  it("requires answers under 100 characters", () => {
    const cards = [
      card({ definition: "x".repeat(99) }),
      card({ definition: "y".repeat(100) }),
    ];
    const e = quizEligibility(cards, "definition");
    expect(e).toEqual({ available: false, tooLong: 1, noText: 0 });
    expect(quizUnavailableReason(e, "definition")).toBe(
      "1 definition is 100+ characters",
    );
    // The other direction only depends on the terms.
    expect(quizEligibility(cards, "term").available).toBe(true);
  });

  it("ignores surrounding whitespace when measuring", () => {
    expect(
      quizEligibility([card({ term: `  ${"a".repeat(99)}  ` })], "term")
        .available,
    ).toBe(true);
  });

  it("rejects image-only answers", () => {
    const cards = [
      card({
        term: "",
        termImage: "https://x.org/map.png",
        definition: "Peru",
      }),
      card({ term: "", termImage: "https://x.org/b.png", definition: "Chile" }),
    ];
    const e = quizEligibility(cards, "term");
    expect(e.available).toBe(false);
    expect(quizUnavailableReason(e, "term")).toBe("2 terms have no text");
    expect(quizEligibility(cards, "definition").available).toBe(true);
  });

  it("is unavailable for an empty set", () => {
    const e = quizEligibility([], "term");
    expect(e.available).toBe(false);
    expect(quizUnavailableReason(e, "term")).toBe("This set has no cards");
  });
});

describe("prompt and answer", () => {
  it("shows the opposite side, including its image", () => {
    const c = card({
      term: "",
      termImage: "https://x.org/m.png",
      definition: "Peru",
    });
    expect(answerFor(c, "definition")).toBe("Peru");
    expect(promptFor(c, "definition")).toEqual({
      text: "",
      image: "https://x.org/m.png",
    });
    expect(promptFor(c, "term")).toEqual({ text: "Peru", image: null });
  });
});

describe("statusAfterQuiz", () => {
  it("demotes on a miss and never masters on a hit", () => {
    expect(statusAfterQuiz(card({ status: "mastered" }), false)).toBe(
      "learning",
    );
    expect(statusAfterQuiz(card({ status: "new" }), true)).toBe("learning");
    expect(statusAfterQuiz(card({ status: "mastered" }), true)).toBe(
      "mastered",
    );
  });
});
