"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePassword } from "@/lib/auth/actions";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-sm text-red-600">{message}</p>;
}

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, null);
  const formRef = useRef<HTMLFormElement>(null);
  const fe = state?.fieldErrors ?? {};

  // Clear the password fields once the change goes through.
  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4" noValidate>
      <div>
        <label htmlFor="current" className="label">
          Current password
        </label>
        <input
          id="current"
          name="current"
          type="password"
          className="input"
          autoComplete="current-password"
          required
          aria-invalid={!!fe.current}
        />
        <FieldError message={fe.current} />
      </div>
      <div>
        <label htmlFor="password" className="label">
          New password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          autoComplete="new-password"
          required
          aria-invalid={!!fe.password}
        />
        <FieldError message={fe.password} />
        {!fe.password ? (
          <p className="mt-1.5 text-xs text-stone-500">
            At least 8 characters.
          </p>
        ) : null}
      </div>
      <div>
        <label htmlFor="confirm" className="label">
          Confirm new password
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

      {state?.error ? (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p
          role="status"
          className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800"
        >
          Password changed. Any other devices you were signed in on have been
          signed out.
        </p>
      ) : null}

      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Changing…" : "Change password"}
      </button>
    </form>
  );
}
