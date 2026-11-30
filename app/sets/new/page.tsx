import type { Metadata } from "next";
import Link from "next/link";
import { SetEditor } from "@/components/set-editor";
import { requireUser } from "@/lib/auth/session";
import { createSet } from "@/lib/sets/actions";

export const metadata: Metadata = { title: "New set" };

export default async function NewSetPage() {
  await requireUser();
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">New study set</h1>
        <Link href="/import" className="btn-ghost">
          Import from CSV / HTML instead →
        </Link>
      </div>
      <SetEditor submitLabel="Create set" onSave={createSet} />
    </div>
  );
}
