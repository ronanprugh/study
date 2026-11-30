"use client";

import { useRef, useState } from "react";
import { BulkImport, type BulkItem } from "./bulk-import";
import { CardFace } from "./card-face";
import { SetEditor } from "./set-editor";
import { createSet } from "@/lib/sets/actions";
import { withBase } from "@/lib/base-path";
import type { ImportFormat, ParseResult } from "@/lib/import";
import {
  displayPath,
  filesFromDrop,
  selectImportable,
} from "@/lib/import/files";
import { loadImport, MAX_FILE_BYTES } from "@/lib/import/load";

type Parsed = ParseResult & { source: string };

export function Importer() {
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [bulk, setBulk] = useState<BulkItem[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pasted, setPasted] = useState("");
  const [pasteFormat, setPasteFormat] = useState<ImportFormat | "auto">("auto");
  const [preparing, setPreparing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);

  const handle = async (name: string, text: string, format?: ImportFormat) => {
    setError(null);
    const result = await loadImport(name, text, format, setPreparing);
    if (result.cards.length === 0) {
      setParsed(null);
      setError(
        result.warnings[0] ??
          "No flashcards found. Check the file matches one of the templates.",
      );
      return;
    }
    setParsed({ ...result, source: name });
  };

  /** One file opens the review/editor; several (or a folder) go to bulk. */
  const readFiles = async (all: File[]) => {
    setError(null);
    const { files, skipped } = selectImportable(all);
    if (files.length === 0) {
      setError(
        all.length > 0
          ? "None of those files can be imported. Use .csv, .tsv, .txt or .html files."
          : "No files found.",
      );
      return;
    }
    if (files.length === 1 && skipped === 0) {
      const file = files[0];
      if (file.size > MAX_FILE_BYTES) {
        setError("That file is over 20 MB.");
        return;
      }
      await handle(file.name, await file.text());
      return;
    }
    setPreparing(true);
    const items: BulkItem[] = [];
    try {
      for (const [i, file] of files.entries()) {
        const fileName = displayPath(file);
        if (file.size > MAX_FILE_BYTES) {
          items.push({
            key: `${i}`,
            fileName,
            result: null,
            problem: "Over 20 MB.",
          });
          continue;
        }
        const result = await loadImport(file.name, await file.text());
        items.push({
          key: `${i}`,
          fileName,
          result,
          problem:
            result.cards.length === 0
              ? (result.warnings[0] ?? "No flashcards found.")
              : undefined,
        });
      }
    } finally {
      setPreparing(false);
    }
    if (skipped > 0) {
      setError(
        `Skipped ${skipped} file${skipped === 1 ? "" : "s"} that ${skipped === 1 ? "isn't" : "aren't"} .csv, .tsv, .txt or .html.`,
      );
    }
    setBulk(items);
  };

  if (bulk) {
    return (
      <div className="space-y-4">
        {error ? (
          <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {error}
          </p>
        ) : null}
        <BulkImport
          items={bulk}
          onCancel={() => {
            setBulk(null);
            setError(null);
          }}
        />
      </div>
    );
  }

  if (parsed && editing) {
    return (
      <div>
        <button
          type="button"
          className="btn-ghost -ml-3 mb-4 text-sm"
          onClick={() => setEditing(false)}
        >
          ← Back to preview
        </button>
        <SetEditor
          submitLabel="Create set"
          onSave={createSet}
          initial={{
            title: parsed.title ?? "",
            description: parsed.description ?? "",
            cards: parsed.cards,
          }}
        />
      </div>
    );
  }

  if (parsed) {
    return (
      <div>
        <div className="surface p-5">
          <p className="text-sm text-stone-500">From {parsed.source}</p>
          <h2 className="mt-1 text-xl font-bold">
            {parsed.title || "Untitled set"}
          </h2>
          {parsed.description ? (
            <p className="mt-1 text-stone-600">{parsed.description}</p>
          ) : null}
          <p className="mt-3 font-medium text-teal-700">
            {parsed.cards.length} {parsed.cards.length === 1 ? "card" : "cards"}{" "}
            found
          </p>
          {parsed.warnings.length > 0 ? (
            <ul className="mt-3 space-y-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              {parsed.warnings.map((w) => (
                <li key={w}>⚠︎ {w}</li>
              ))}
            </ul>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={() => setEditing(true)}
            >
              Review and create
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setParsed(null)}
            >
              Choose a different file
            </button>
          </div>
        </div>
        <ol className="mt-6 space-y-2">
          {parsed.cards.slice(0, 50).map((c, i) => (
            <li
              key={i}
              className="surface grid gap-1 p-3 text-sm sm:grid-cols-[2rem_1fr_2fr] sm:gap-4"
            >
              <span className="text-stone-400 tabular-nums">{i + 1}</span>
              <CardFace
                className="items-start!"
                text={c.term}
                image={c.termImage}
                imageClassName="max-h-20"
                textClassName="font-medium"
              />
              <CardFace
                className="items-start!"
                text={c.definition}
                image={c.definitionImage}
                imageClassName="max-h-20"
                textClassName="text-stone-600"
              />
            </li>
          ))}
        </ol>
        {parsed.cards.length > 50 ? (
          <p className="mt-3 text-center text-sm text-stone-500">
            …and {parsed.cards.length - 50} more
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const dt = e.dataTransfer;
          void filesFromDrop(dt).then(readFiles);
        }}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
          dragging ? "border-teal-600 bg-teal-50" : "border-stone-300 bg-white"
        }`}
      >
        <div className="text-3xl" aria-hidden>
          ⬆︎
        </div>
        <p className="mt-2 font-semibold" aria-live="polite">
          {preparing ? "Reading files…" : "Drop files or a folder here"}
        </p>
        <p className="mt-1 text-sm text-stone-500">
          .csv, .tsv, .txt, .html. Several files become several sets.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            className="btn-primary"
            disabled={preparing}
            onClick={() => fileRef.current?.click()}
          >
            Choose files
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={preparing}
            onClick={() => folderRef.current?.click()}
          >
            Choose folder
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept=".csv,.tsv,.txt,.html,.htm,text/csv,text/html,text/plain"
          className="sr-only"
          aria-label="Choose files to import"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            void readFiles(files);
          }}
        />
        <input
          ref={folderRef}
          type="file"
          multiple
          className="sr-only"
          aria-label="Choose a folder to import"
          {...{ webkitdirectory: "" }}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            void readFiles(files);
          }}
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}

      <div className="surface p-5">
        <h2 className="font-semibold">Templates</h2>
        <p className="mt-1 text-sm text-stone-600">
          Download a template, fill it in, and upload it above.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <a
            href={withBase("/templates/flashcards-template.csv")}
            download
            className="rounded-xl border border-stone-200 p-4 transition hover:border-teal-600/50 hover:bg-stone-50"
          >
            <div className="font-semibold">CSV template ↓</div>
            <p className="mt-1 text-sm text-stone-500">
              Column 1 term, column 2 definition. Works with Excel, Google
              Sheets and Numbers. Tab-separated text works too.
            </p>
          </a>
          <a
            href={withBase("/templates/flashcards-template.html")}
            download
            className="rounded-xl border border-stone-200 p-4 transition hover:border-teal-600/50 hover:bg-stone-50"
          >
            <div className="font-semibold">HTML template ↓</div>
            <p className="mt-1 text-sm text-stone-500">
              One <code>.card</code> block per flashcard. Also reads{" "}
              <code>&lt;dl&gt;</code> lists and two-column tables. Images work
              too, as <code>https://</code> links or embedded in the file.
            </p>
          </a>
        </div>
      </div>

      <details className="surface group p-5">
        <summary className="cursor-pointer font-semibold">
          Or paste text
        </summary>
        <div className="mt-4 space-y-3">
          <textarea
            className="input min-h-48 font-mono text-sm"
            placeholder={"term,definition\nhola,hello\nadiós,goodbye"}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            aria-label="Paste flashcards"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              className="input w-auto"
              value={pasteFormat}
              onChange={(e) =>
                setPasteFormat(e.target.value as ImportFormat | "auto")
              }
              aria-label="Pasted text format"
            >
              <option value="auto">Detect format</option>
              <option value="csv">CSV / tab-separated</option>
              <option value="html">HTML</option>
            </select>
            <button
              type="button"
              className="btn-primary"
              disabled={!pasted.trim()}
              onClick={() =>
                void handle(
                  "Pasted text",
                  pasted,
                  pasteFormat === "auto" ? undefined : pasteFormat,
                )
              }
            >
              Import pasted text
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}
