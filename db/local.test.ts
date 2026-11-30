import { afterEach, describe, expect, it, vi } from "vitest";
import { isNeonUrl, LOCAL_DATABASE_URL, resolveDatabaseUrl } from "./local";

afterEach(() => vi.unstubAllEnvs());

describe("resolveDatabaseUrl", () => {
  it("prefers DATABASE_URL", () => {
    vi.stubEnv("DATABASE_URL", "postgres://x@y/z");
    expect(resolveDatabaseUrl()).toBe("postgres://x@y/z");
  });
  it("falls back to the local container outside production", () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(resolveDatabaseUrl()).toBe(LOCAL_DATABASE_URL);
  });
  it("refuses to fall back in production", () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CI", "");
    expect(() => resolveDatabaseUrl()).toThrow(/DATABASE_URL/);
  });
});

describe("isNeonUrl", () => {
  it("detects Neon hosts", () => {
    expect(
      isNeonUrl("postgres://u:p@ep-cool-1.us-east-2.aws.neon.tech/db"),
    ).toBe(true);
    expect(isNeonUrl(LOCAL_DATABASE_URL)).toBe(false);
    expect(isNeonUrl("not a url")).toBe(false);
  });
});
