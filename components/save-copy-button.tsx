"use client";

import { useTransition } from "react";
import { copySet } from "@/lib/sets/actions";

export function SaveCopyButton({ setId }: { setId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className="btn-primary"
      disabled={pending}
      onClick={() => startTransition(() => copySet(setId))}
    >
      {pending ? "Saving…" : "Save a copy to my sets"}
    </button>
  );
}
