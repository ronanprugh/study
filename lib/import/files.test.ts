import { describe, expect, it } from "vitest";
import { isSupportedFile, selectImportable } from "./files";

const file = (path: string) => {
  const f = new File(["x"], path.split("/").pop()!);
  Object.defineProperty(f, "webkitRelativePath", { value: path });
  return f;
};

describe("isSupportedFile", () => {
  it("accepts csv, tsv, txt and html", () => {
    for (const n of ["a.csv", "b.TSV", "c.txt", "d.html", "e.htm"]) {
      expect(isSupportedFile(n), n).toBe(true);
    }
  });
  it("skips hidden and other files", () => {
    for (const n of [".DS_Store", "dir/._a.csv", "photo.png", "notes.md"]) {
      expect(isSupportedFile(n), n).toBe(false);
    }
  });
});

describe("selectImportable", () => {
  it("keeps importable files sorted by path and counts the rest", () => {
    const { files, skipped } = selectImportable([
      file("geo/south-america.html"),
      file("geo/.DS_Store"),
      file("geo/africa.html"),
      file("geo/maps/readme.pdf"),
      file("geo/unit 10.csv"),
      file("geo/unit 2.csv"),
    ]);
    expect(files.map((f) => f.webkitRelativePath)).toEqual([
      "geo/africa.html",
      "geo/south-america.html",
      "geo/unit 2.csv",
      "geo/unit 10.csv",
    ]);
    expect(skipped).toBe(2);
  });
});
