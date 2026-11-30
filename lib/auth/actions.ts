"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { getDummyHash, hashPassword, verifyPassword } from "./password";
import {
  createSession,
  destroySession,
  requireUser,
  revokeOtherSessions,
} from "./session";
import { changePasswordSchema, loginSchema, signupSchema } from "./validation";

export type AuthFormState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: { username?: string };
} | null;

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MS = 5 * 60 * 1000;

function isLocked(user: User): boolean {
  return !!user.lockedUntil && user.lockedUntil > new Date();
}

/** Counts a wrong password; locks the account after too many in a row. */
async function recordFailedAttempt(user: User): Promise<void> {
  const failed = user.failedLoginCount + 1;
  const lock = failed >= MAX_FAILED_LOGINS;
  await db
    .update(users)
    .set({
      failedLoginCount: lock ? 0 : failed,
      lockedUntil: lock ? new Date(Date.now() + LOCKOUT_MS) : null,
    })
    .where(eq(users.id, user.id));
}

function firstErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

function codesMatch(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function safeNext(next: FormDataEntryValue | null): string {
  const value = typeof next === "string" ? next : "";
  // Only allow same-app relative paths.
  return value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export async function signup(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signupSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
    code: formData.get("code") ?? undefined,
  });
  const username = String(formData.get("username") ?? "");
  if (!parsed.success) {
    return {
      fieldErrors: firstErrors(parsed.error.issues),
      values: { username },
    };
  }

  const requiredCode = process.env.SIGNUP_CODE;
  if (requiredCode && !codesMatch(parsed.data.code ?? "", requiredCode)) {
    return {
      fieldErrors: { code: "That sign-up code isn't right." },
      values: { username },
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const [created] = await db
    .insert(users)
    .values({ username: parsed.data.username, passwordHash })
    .onConflictDoNothing({ target: users.username })
    .returning({ id: users.id });
  if (!created) {
    return {
      fieldErrors: { username: "That username is taken." },
      values: { username },
    };
  }

  await createSession(created.id);
  redirect("/");
}

export async function login(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });
  const username = String(formData.get("username") ?? "");
  if (!parsed.success) {
    return {
      fieldErrors: firstErrors(parsed.error.issues),
      values: { username },
    };
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.username, parsed.data.username))
    .limit(1);

  const invalid: AuthFormState = {
    error: "Wrong username or password.",
    values: { username },
  };

  if (!user) {
    await verifyPassword(parsed.data.password, await getDummyHash());
    return invalid;
  }

  if (isLocked(user)) {
    return {
      error: "Too many failed attempts. Try again in a few minutes.",
      values: { username },
    };
  }

  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) {
    await recordFailedAttempt(user);
    return invalid;
  }

  if (user.failedLoginCount > 0 || user.lockedUntil) {
    await db
      .update(users)
      .set({ failedLoginCount: 0, lockedUntil: null })
      .where(eq(users.id, user.id));
  }

  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}

export type ChangePasswordState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string>>;
  success?: boolean;
} | null;

export async function changePassword(
  _prev: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const sessionUser = await requireUser();
  const parsed = changePasswordSchema.safeParse({
    current: formData.get("current"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { fieldErrors: firstErrors(parsed.error.issues) };
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, sessionUser.id))
    .limit(1);
  if (!user) return { error: "Account not found." };

  // Wrong guesses here count toward the same lockout as logins, so a
  // hijacked session can't be used to brute-force the password.
  if (isLocked(user)) {
    return { error: "Too many failed attempts. Try again in a few minutes." };
  }
  const ok = await verifyPassword(parsed.data.current, user.passwordHash);
  if (!ok) {
    await recordFailedAttempt(user);
    return { fieldErrors: { current: "That's not your current password." } };
  }

  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(parsed.data.password),
      failedLoginCount: 0,
      lockedUntil: null,
    })
    .where(eq(users.id, user.id));
  await revokeOtherSessions(user.id);
  return { success: true };
}
