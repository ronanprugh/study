import { describe, expect, it } from "vitest";
import { initialStage, nextStage, writtenQuestion } from "./learn";
import type { StudyCard } from "./types";

const card = (over: Partial<StudyCard> = {}): StudyCard => ({
  id: "c1",
  term: "hola",
  definition: "hello",
  termImage: null,
  definitionImage: null,
  status: "new",
  timesCorrect: 0,
  ...over,
});

describe("writtenQuestion", () => {
  it("asks for the term by default", () => {
    expect(writtenQuestion(card())).toEqual({
      show: "definition",
      answer: "hola",
    });
  });
  it("asks for the definition when the term is image-only", () => {
    expect(
      writtenQuestion(
        card({
          term: "",
          termImage: "https://x.org/map.png",
          definition: "Peru",
        }),
      ),
    ).toEqual({ show: "term", answer: "Peru" });
  });
  it("is null when neither side has text", () => {
    expect(
      writtenQuestion(
        card({
          term: "",
          definition: "",
          termImage: "https://a",
          definitionImage: "https://b",
        }),
      ),
    ).toBeNull();
  });
});

describe("stages", () => {
  it("goes multiple choice -> written -> mastered", () => {
    const c = card();
    expect(initialStage(c, true)).toBe(0);
    expect(nextStage({ card: c, stage: 0 }, true)).toEqual({
      stage: 1,
      mastered: false,
    });
    expect(nextStage({ card: c, stage: 1 }, true)).toEqual({
      stage: 1,
      mastered: true,
    });
    expect(nextStage({ card: c, stage: 1 }, false)).toEqual({
      stage: 1,
      mastered: false,
    });
  });

  it("masters image-only cards after multiple choice", () => {
    const c = card({
      term: "",
      definition: "",
      termImage: "https://a",
      definitionImage: "https://b",
    });
    expect(initialStage(c, true)).toBe(0);
    expect(nextStage({ card: c, stage: 0 }, true)).toEqual({
      stage: 1,
      mastered: true,
    });
  });

  it("skips multiple choice when there are no distractors", () => {
    expect(initialStage(card(), false)).toBe(1);
  });
});
