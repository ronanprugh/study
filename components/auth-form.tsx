"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { AuthFormState } from "@/lib/auth/actions";

type Props = {
  mode: "login" | "signup";
  action: (prev: AuthFormState, data: FormData) => Promise<AuthFormState>;
  requireCode?: boolean;
  next?: string;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1.5 text-sm text-red-600 dark:text-red-400">{message}</p>
  );
}

export function AuthForm({ mode, action, requireCode, next }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const fe = state?.fieldErrors ?? {};
  const isSignup = mode === "signup";

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold tracking-tight">
        {isSignup ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
        {isSignup
          ? "Pick a username and password to start saving study sets."
          : "Log in to get back to your study sets."}
      </p>

      <form
        action={formAction}
        className="surface mt-6 space-y-4 p-5"
        noValidate
      >
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <div>
          <label htmlFor="username" className="label">
            Username
          </label>
          <input
            id="username"
            name="username"
            className="input"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            defaultValue={state?.values?.username}
            aria-invalid={!!fe.username}
          />
          <FieldError message={fe.username} />
        </div>
        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            className="input"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            aria-invalid={!!fe.password}
          />
          <FieldError message={fe.password} />
        </div>
        {isSignup ? (
          <div>
            <label htmlFor="confirm" className="label">
              Confirm password
            </label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              className="input"
              autoComplete="new-password"
              required
              aria-invalid={!!fe.confirm}
            />
            <FieldError message={fe.confirm} />
          </div>
        ) : null}
        {isSignup && requireCode ? (
          <div>
            <label htmlFor="code" className="label">
              Sign-up code
            </label>
            <input
              id="code"
              name="code"
              className="input"
              autoComplete="off"
              required
              aria-invalid={!!fe.code}
            />
            <FieldError message={fe.code} />
          </div>
        ) : null}

        {state?.error ? (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300"
          >
            {state.error}
          </p>
        ) : null}

        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending
            ? isSignup
              ? "Creating account…"
              : "Logging in…"
            : isSignup
              ? "Create account"
              : "Log in"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-stone-500 dark:text-stone-400">
        {isSignup ? "Already have an account? " : "New here? "}
        <Link
          href={isSignup ? "/login" : "/signup"}
          className="font-medium text-teal-700 hover:underline dark:text-teal-400"
        >
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
