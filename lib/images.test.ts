import { describe, expect, it } from "vitest";
import { isAllowedImageSrc, MAX_DATA_IMAGE_LENGTH } from "./images";

describe("isAllowedImageSrc", () => {
  it("allows https links and embedded images", () => {
    expect(isAllowedImageSrc("https://example.com/cell.png")).toBe(true);
    expect(isAllowedImageSrc("data:image/png;base64,iVBORw0KGgo=")).toBe(true);
    expect(isAllowedImageSrc("data:image/svg+xml;base64,PHN2Zy8+")).toBe(true);
  });

  it("rejects other schemes and relative paths", () => {
    for (const src of [
      "http://example.com/a.png",
      "javascript:alert(1)",
      "file:///Users/me/a.png",
      "images/a.png",
      "/a.png",
      "data:text/html;base64,PHNjcmlwdD4=",
      "data:image/png,not-base64",
    ]) {
      expect(isAllowedImageSrc(src), src).toBe(false);
    }
  });

  it("caps embedded image size", () => {
    const big = "data:image/png;base64," + "A".repeat(MAX_DATA_IMAGE_LENGTH);
    expect(isAllowedImageSrc(big)).toBe(false);
  });
});
