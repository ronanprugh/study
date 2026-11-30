"use client";

/* eslint-disable @next/next/no-img-element -- user-supplied image URLs */

import { useState } from "react";
import { isAllowedImageSrc, isDataImage } from "@/lib/images";

type Props = {
  /** e.g. "Card 3 term", used for accessible labels. */
  label: string;
  value: string | null | undefined;
  onChange: (value: string | null) => void;
};

/** Add, preview or remove the image on one side of a card. */
export function ImageField({ label, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);

  if (value) {
    return (
      <div className="mt-2 flex items-start gap-3">
        <img
          src={value}
          alt={`${label} image`}
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          onLoad={() => setBroken(false)}
          className="max-h-24 max-w-40 rounded-lg border border-stone-200 object-contain"
        />
        <div className="min-w-0 text-xs text-stone-500">
          <p className="truncate">
            {isDataImage(value) ? "Embedded image" : new URL(value).hostname}
          </p>
          {broken ? (
            <p className="text-red-600">This image couldn’t be loaded.</p>
          ) : null}
          <button
            type="button"
            className="mt-1 font-medium text-stone-600 hover:text-red-600"
            onClick={() => {
              onChange(null);
              setBroken(false);
            }}
            aria-label={`Remove ${label} image`}
          >
            Remove image
          </button>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        className="mt-1 text-xs font-medium text-teal-700 hover:underline"
        onClick={() => setOpen(true)}
        aria-label={`Add an image to ${label}`}
      >
        + Image
      </button>
    );
  }

  const add = () => {
    const url = draft.trim();
    if (!url.startsWith("https://") || !isAllowedImageSrc(url)) {
      setError("Paste a direct image link that starts with https://");
      return;
    }
    onChange(url);
    setOpen(false);
    setDraft("");
    setError(null);
  };

  return (
    <div className="mt-2">
      <div className="flex gap-2">
        <input
          type="url"
          className="input min-h-9 py-1 text-sm"
          placeholder="https://… image link"
          aria-label={`Image link for ${label}`}
          value={draft}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
        />
        <button type="button" className="btn-secondary min-h-9" onClick={add}>
          Add
        </button>
        <button
          type="button"
          className="btn-ghost min-h-9 px-2"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
          aria-label="Cancel adding image"
        >
          ✕
        </button>
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
