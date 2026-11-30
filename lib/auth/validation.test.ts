import { describe, expect, it } from "vitest";
import { changePasswordSchema, signupSchema } from "./validation";

const issuePaths = (r: {
  success: boolean;
  error?: { issues: { path: PropertyKey[] }[] };
}) => r.error?.issues.map((i) => String(i.path[0])) ?? [];

describe("changePasswordSchema", () => {
  it("accepts a valid change", () => {
    const r = changePasswordSchema.safeParse({
      current: "old-password",
      password: "brand-new-pass",
      confirm: "brand-new-pass",
    });
    expect(r.success).toBe(true);
  });

  it("requires the current password", () => {
    const r = changePasswordSchema.safeParse({
      current: "",
      password: "brand-new-pass",
      confirm: "brand-new-pass",
    });
    expect(issuePaths(r)).toContain("current");
  });

  it("rejects short, mismatched, or unchanged passwords", () => {
    expect(
      issuePaths(
        changePasswordSchema.safeParse({
          current: "old-password",
          password: "short",
          confirm: "short",
        }),
      ),
    ).toContain("password");
    expect(
      issuePaths(
        changePasswordSchema.safeParse({
          current: "old-password",
          password: "brand-new-pass",
          confirm: "brand-new-pas",
        }),
      ),
    ).toContain("confirm");
    expect(
      issuePaths(
        changePasswordSchema.safeParse({
          current: "same-password",
          password: "same-password",
          confirm: "same-password",
        }),
      ),
    ).toContain("password");
  });
});

describe("signupSchema", () => {
  it("normalizes usernames and rejects invalid characters", () => {
    const ok = signupSchema.safeParse({
      username: "  Ronan_P ",
      password: "long-enough",
      confirm: "long-enough",
    });
    expect(ok.success && ok.data.username).toBe("ronan_p");
    expect(
      issuePaths(
        signupSchema.safeParse({
          username: "no spaces!",
          password: "long-enough",
          confirm: "long-enough",
        }),
      ),
    ).toContain("username");
  });
});
