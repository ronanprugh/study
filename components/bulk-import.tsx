"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ParseResult } from "@/lib/import";
import { importSet } from "@/lib/sets/actions";

/** One file in a bulk import. */
export type BulkItem = {
  key: string;
  fileName: string;
  result: ParseResult | null;
  /** Why the file can't be imported (unreadable, no cards, too large). */
  problem?: string;
};

type Row = BulkItem & {
  title: string;
  include: boolean;
  status: "idle" | "saving" | "done" | "error";
  setId?: string;
  saveError?: string;
};

// Each set is saved in its own request; Vercel caps bodies at ~4.5 MB.
const MAX_SAVE_BYTES = 3.8 * 1024 * 1024;

export function BulkImport({
  items,
  onCancel,
}: {
  items: BulkItem[];
  onCancel: () => void;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() =>
    items.map((item) => ({
      ...item,
      title: item.result?.title ?? item.fileName,
      include: !item.problem,
      status: "idle",
    })),
  );
  const [makePublic, setMakePublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState(false);

  const update = (key: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const selected = rows.filter((r) => r.include && !r.problem);
  const totalCards = selected.reduce(
    (n, r) => n + (r.result?.cards.length ?? 0),
    0,
  );

  const createAll = async () => {
    setSaving(true);
    for (const row of selected) {
      if (!row.result) continue;
      const input = {
        title: row.title.trim() || row.fileName,
        description: row.result.description ?? "",
        cards: row.result.cards,
      };
      if (new Blob([JSON.stringify(input)]).size > MAX_SAVE_BYTES) {
        update(row.key, {
          status: "error",
          saveError: "Too large to save (embedded images).",
        });
        continue;
      }
      update(row.key, { status: "saving" });
      try {
        const res = await importSet(input, { isPublic: makePublic });
        if ("id" in res) update(row.key, { status: "done", setId: res.id });
        else update(row.key, { status: "error", saveError: res.error });
      } catch {
        update(row.key, {
          status: "error",
          saveError: "Couldn’t save this set. Try again.",
        });
      }
    }
    setSaving(false);
    setFinished(true);
    router.refresh();
  };

  const created = rows.filter((r) => r.status === "done").length;
  const failed = rows.filter((r) => r.status === "error").length;

  return (
    <div>
      <div className="surface p-5">
        <h2 className="text-lg font-semibold">
          {finished
            ? `Created ${created} ${created === 1 ? "set" : "sets"}${failed ? `, ${failed} failed` : ""}`
            : `${items.length} files selected`}
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          {finished
            ? "Open a set below, or head back to all your sets."
            : "Each file becomes its own set. Edit titles or untick files to skip them."}
        </p>
      </div>

      <ul className="mt-4 space-y-2">
        {rows.map((row) => {
          const count = row.result?.cards.length ?? 0;
          const locked = saving || finished || !!row.problem;
          return (
            <li
              key={row.key}
              className={`surface flex flex-wrap items-start gap-3 p-4 ${row.problem ? "opacity-70" : ""}`}
            >
              <input
                type="checkbox"
                className="mt-3 size-5 accent-teal-700"
                checked={row.include && !row.problem}
                disabled={locked}
                onChange={(e) => update(row.key, { include: e.target.checked })}
                aria-label={`Import ${row.fileName}`}
              />
              <div className="min-w-0 flex-1">
                <input
                  className="input font-semibold"
                  value={row.title}
                  disabled={locked}
                  maxLength={200}
                  onChange={(e) => update(row.key, { title: e.target.value })}
                  aria-label={`Title for ${row.fileName}`}
                />
                <p className="mt-1 text-xs text-stone-500">
                  {row.fileName}
                  {row.result
                    ? ` · ${count} ${count === 1 ? "card" : "cards"}`
                    : ""}
                </p>
                {row.problem ? (
                  <p className="mt-1 text-sm text-red-600">{row.problem}</p>
                ) : null}
                {row.result?.warnings.length && !row.problem ? (
                  <ul className="mt-1 space-y-0.5 text-xs text-amber-800">
                    {row.result.warnings.map((w) => (
                      <li key={w}>⚠︎ {w}</li>
                    ))}
                  </ul>
                ) : null}
                {row.saveError ? (
                  <p className="mt-1 text-sm text-red-600">{row.saveError}</p>
                ) : null}
              </div>
              <div className="mt-2 min-w-20 text-right text-sm">
                {row.status === "saving" ? (
                  <span className="text-stone-500">Saving…</span>
                ) : row.status === "done" && row.setId ? (
                  <Link
                    href={`/sets/${row.setId}`}
                    className="font-medium text-teal-700 hover:underline"
                  >
                    ✓ Open
                  </Link>
                ) : row.status === "error" ? (
                  <span className="text-red-600">Failed</span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="sticky bottom-0 -mx-4 mt-4 border-t border-stone-200 bg-white/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur">
        {finished ? (
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Import more
            </button>
            <Link href="/" className="btn-primary">
              Go to your sets
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-5 accent-teal-700"
                checked={makePublic}
                disabled={saving}
                onChange={(e) => setMakePublic(e.target.checked)}
              />
              Make these sets public
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-ghost"
                disabled={saving}
                onClick={onCancel}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={saving || selected.length === 0}
                onClick={() => void createAll()}
              >
                {saving
                  ? "Creating…"
                  : `Create ${selected.length} ${selected.length === 1 ? "set" : "sets"} (${totalCards} cards)`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
