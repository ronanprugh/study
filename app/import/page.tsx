import type { Metadata } from "next";
import { Importer } from "@/components/importer";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Import" };

export default async function ImportPage() {
  await requireUser();
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Import a study set</h1>
      <p className="mt-1 mb-6 text-sm text-stone-500 dark:text-stone-400">
        Upload a CSV or HTML file. You can review and edit every card before
        it’s saved.
      </p>
      <Importer />
    </div>
  );
}
