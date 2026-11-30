"use client";

import { useRef, useState, useTransition } from "react";
import type { CardInput, SetInput } from "@/lib/sets/validation";
import type { SaveSetResult } from "@/lib/sets/actions";
import { ImageField } from "./image-field";

const MAX_SAVE_BYTES = 3.8 * 1024 * 1024;

type Row = CardInput & { key: string };

type Props = {
  initial?: Partial<SetInput>;
  submitLabel: string;
  onSave: (input: SetInput) => Promise<SaveSetResult>;
  onCancelHref?: string;
};

let keySeq = 0;
const newKey = () => `k${++keySeq}`;
const blankRows = (n: number): Row[] =>
  Array.from({ length: n }, () => ({
    key: newKey(),
    term: "",
    definition: "",
  }));

function AutoTextarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  return (
    <textarea
      rows={1}
      {...props}
      className={`input field-sizing-content min-h-11 resize-none ${props.className ?? ""}`}
    />
  );
}

export function SetEditor({
  initial,
  submitLabel,
  onSave,
  onCancelHref,
}: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [rows, setRows] = useState<Row[]>(() =>
    initial?.cards?.length
      ? initial.cards.map((c) => ({ ...c, key: newKey() }))
      : blankRows(3),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const listRef = useRef<HTMLOListElement>(null);

  const update = (key: string, patch: Partial<CardInput>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const addRow = (focus = true) => {
    setRows((rs) => [...rs, ...blankRows(1)]);
    if (focus) {
      requestAnimationFrame(() => {
        const inputs = listRef.current?.querySelectorAll<HTMLTextAreaElement>(
          "textarea[data-field='term']",
        );
        inputs?.[inputs.length - 1]?.focus();
      });
    }
  };

  const move = (index: number, delta: number) =>
    setRows((rs) => {
      const target = index + delta;
      if (target < 0 || target >= rs.length) return rs;
      const copy = [...rs];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });

  const swapAll = () =>
    setRows((rs) =>
      rs.map((r) => ({
        ...r,
        term: r.definition,
        definition: r.term,
        termImage: r.definitionImage,
        definitionImage: r.termImage,
      })),
    );

  const filled = rows.filter(
    (r) =>
      r.term.trim() || r.definition.trim() || r.termImage || r.definitionImage,
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const incomplete = filled.findIndex(
      (r) =>
        !(r.term.trim() || r.termImage) ||
        !(r.definition.trim() || r.definitionImage),
    );
    if (incomplete !== -1) {
      setError(
        `Card ${rows.indexOf(filled[incomplete]) + 1} needs both a term and a definition (text or an image).`,
      );
      return;
    }
    if (filled.length === 0) {
      setError("Add at least one card.");
      return;
    }
    const cards = filled.map(
      ({ id, term, definition, termImage, definitionImage }) => ({
        id,
        term,
        definition,
        termImage: termImage ?? null,
        definitionImage: definitionImage ?? null,
      }),
    );
    // Server actions on Vercel accept about 4 MB; only many large embedded
    // images get near that.
    const size = new Blob([JSON.stringify(cards)]).size;
    if (size > MAX_SAVE_BYTES) {
      setError(
        `This set is too large to save (${(size / 1e6).toFixed(1)} MB), usually because of embedded images. Remove some, or use https:// image links instead.`,
      );
      return;
    }
    startTransition(async () => {
      const result = await onSave({ title, description, cards });
      if (result?.error) setError(result.error);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="surface space-y-4 p-5">
        <div>
          <label htmlFor="title" className="label">
            Title
          </label>
          <input
            id="title"
            className="input text-lg font-semibold"
            placeholder="e.g. Biology — Chapter 3"
            value={title}
            maxLength={200}
            required
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="description" className="label">
            Description <span className="text-stone-400">(optional)</span>
          </label>
          <AutoTextarea
            id="description"
            placeholder="What's this set for?"
            value={description}
            maxLength={2000}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">
          Cards{" "}
          <span className="font-normal text-stone-500">({filled.length})</span>
        </h2>
        <button type="button" className="btn-ghost" onClick={swapAll}>
          ⇄ Swap terms and definitions
        </button>
      </div>

      <ol ref={listRef} className="space-y-3">
        {rows.map((row, i) => (
          <li key={row.key} className="surface p-4">
            <div className="mb-3 flex items-center justify-between text-sm text-stone-500">
              <span className="font-semibold tabular-nums">{i + 1}</span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  className="btn-ghost min-w-11 px-2"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label={`Move card ${i + 1} up`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn-ghost min-w-11 px-2"
                  onClick={() => move(i, 1)}
                  disabled={i === rows.length - 1}
                  aria-label={`Move card ${i + 1} down`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn-ghost min-w-11 px-2 hover:text-red-600"
                  onClick={() =>
                    setRows((rs) =>
                      rs.length === 1
                        ? blankRows(1)
                        : rs.filter((r) => r.key !== row.key),
                    )
                  }
                  aria-label={`Delete card ${i + 1}`}
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <AutoTextarea
                  data-field="term"
                  aria-label={`Card ${i + 1} term`}
                  placeholder="Term"
                  value={row.term}
                  onChange={(e) => update(row.key, { term: e.target.value })}
                />
                <span className="mt-1 block text-xs tracking-wide text-stone-400 uppercase">
                  Term
                </span>
                <ImageField
                  label={`card ${i + 1} term`}
                  value={row.termImage}
                  onChange={(v) => update(row.key, { termImage: v })}
                />
              </div>
              <div>
                <AutoTextarea
                  aria-label={`Card ${i + 1} definition`}
                  placeholder="Definition"
                  value={row.definition}
                  onChange={(e) =>
                    update(row.key, { definition: e.target.value })
                  }
                  onKeyDown={(e) => {
                    // Tab out of the last definition adds a new card.
                    if (
                      e.key === "Tab" &&
                      !e.shiftKey &&
                      i === rows.length - 1
                    ) {
                      e.preventDefault();
                      addRow();
                    }
                  }}
                />
                <span className="mt-1 block text-xs tracking-wide text-stone-400 uppercase">
                  Definition
                </span>
                <ImageField
                  label={`card ${i + 1} definition`}
                  value={row.definitionImage}
                  onChange={(v) => update(row.key, { definitionImage: v })}
                />
              </div>
            </div>
          </li>
        ))}
      </ol>

      <button
        type="button"
        className="btn-secondary w-full border-dashed py-6"
        onClick={() => addRow()}
      >
        + Add card
      </button>

      <div className="sticky bottom-0 -mx-4 border-t border-stone-200 bg-white/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur">
        <div className="flex flex-wrap items-center justify-end gap-3">
          {error ? (
            <p role="alert" className="mr-auto text-sm text-red-600">
              {error}
            </p>
          ) : null}
          {onCancelHref ? (
            <a href={onCancelHref} className="btn-ghost">
              Cancel
            </a>
          ) : null}
          <button type="submit" className="btn-primary px-6" disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
