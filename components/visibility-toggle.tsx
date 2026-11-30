"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { setSetPublic } from "@/lib/sets/actions";

/** Public/private switch shown on the owner's set page. */
export function VisibilityToggle({
  setId,
  isPublic,
}: {
  setId: string;
  isPublic: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(isPublic);

  return (
    <div className="surface flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="font-semibold">
          {optimistic ? "Public" : "Private"}
          <span
            className={`ml-2 inline-block size-2 rounded-full align-middle ${optimistic ? "bg-teal-600" : "bg-stone-300"}`}
            aria-hidden
          />
        </p>
        <p className="text-sm text-stone-500">
          {optimistic ? (
            <>
              Anyone can view this set’s cards and save a copy.{" "}
              <Link
                href={`/public/${setId}`}
                className="font-medium text-teal-700 hover:underline"
              >
                View public page
              </Link>
            </>
          ) : (
            "Only you can see this set."
          )}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={optimistic}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setOptimistic(!optimistic);
            await setSetPublic(setId, !optimistic);
          })
        }
        className={optimistic ? "btn-secondary" : "btn-primary"}
      >
        {optimistic ? "Make private" : "Make public"}
      </button>
    </div>
  );
}
