"use client";

import { useOptimistic, useTransition } from "react";
import { setCardMastered } from "@/lib/sets/actions";

/** "Mark mastered" / "Unmark" button for one card in the terms list. */
export function MasteryToggle({
  setId,
  cardId,
  mastered,
}: {
  setId: string;
  cardId: string;
  mastered: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(mastered);

  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={optimistic}
      onClick={() =>
        startTransition(async () => {
          setOptimistic(!optimistic);
          await setCardMastered(setId, cardId, !optimistic);
        })
      }
      className={`btn min-h-9 px-3 text-xs ${
        optimistic
          ? "text-stone-500 hover:bg-stone-100 hover:text-stone-800"
          : "border border-teal-600/40 text-teal-800 hover:bg-teal-50"
      }`}
    >
      {optimistic ? "Unmark" : "✓ Mark mastered"}
    </button>
  );
}
