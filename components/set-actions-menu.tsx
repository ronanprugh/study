"use client";

import { useTransition } from "react";
import { deleteSet, resetProgress } from "@/lib/sets/actions";

export function DangerActions({
  setId,
  title,
}: {
  setId: string;
  title: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <>
      <button
        type="button"
        className="btn-secondary"
        disabled={pending}
        onClick={() => {
          if (confirm("Reset progress on every card in this set?")) {
            startTransition(() => resetProgress(setId));
          }
        }}
      >
        Reset progress
      </button>
      <button
        type="button"
        className="btn-danger"
        disabled={pending}
        onClick={() => {
          if (confirm(`Delete “${title}”? This can't be undone.`)) {
            startTransition(() => deleteSet(setId));
          }
        }}
      >
        Delete
      </button>
    </>
  );
}
