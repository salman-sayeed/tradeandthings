"use client";

import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { SEARCH_MAX, SEARCH_MIN } from "../../schemas";

type SectionSearchProps = {
  /** "Men": placeholder "Search in Men..." */
  categoryName: string;
  value: string;
  onSubmit: (q: string) => void;
  onClose?: () => void;
  autoFocus?: boolean;
};

/** Name and SKU search inside this category. Enter or the button submits; 2 characters minimum (5). */
export function SectionSearch({ categoryName, value, onSubmit, onClose, autoFocus }: SectionSearchProps) {
  const [text, setText] = useState(value);
  const [tooShort, setTooShort] = useState(false);
  useEffect(() => setText(value), [value]);

  return (
    <form
      role="search"
      className="flex min-w-0 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        const q = text.trim();
        if (q && q.length < SEARCH_MIN) return setTooShort(true);
        setTooShort(false);
        onSubmit(q);
      }}
    >
      <div className="flex items-center rounded-md border border-border bg-bg transition-colors focus-within:border-accent focus-within:ring-1 focus-within:ring-inset focus-within:ring-accent">
        <input
          type="search"
          value={text}
          maxLength={SEARCH_MAX}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Search in ${categoryName}...`}
          aria-label={`Search in ${categoryName}`}
          enterKeyHint="search"
          autoFocus={autoFocus}
          className="min-h-11 min-w-0 flex-1 bg-transparent px-3 text-base outline-none lg:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {text || onClose ? (
          <button
            type="button"
            aria-label={text ? "Clear search" : "Close search"}
            onClick={() => {
              setText("");
              if (value) onSubmit("");
              else onClose?.();
            }}
            className="flex min-h-11 min-w-11 items-center justify-center"
          >
            <X aria-hidden size={18} />
          </button>
        ) : null}
        <button type="submit" aria-label="Search" className="flex min-h-11 min-w-11 items-center justify-center">
          <Search aria-hidden size={18} />
        </button>
      </div>
      <p role="status" className="text-xs text-danger">{tooShort ? `Type at least ${SEARCH_MIN} characters` : ""}</p>
    </form>
  );
}
