import type { Metadata } from "next";
import { Importer } from "@/components/importer";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Import" };

export default async function ImportPage() {
  await requireUser();
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Import a study set</h1>
      <p className="mt-1 mb-6 text-sm text-stone-500">
        Upload CSV or HTML files, or a whole folder. One file opens for review
        and editing; several become one set each.
      </p>
      <Importer />
    </div>
  );
}
