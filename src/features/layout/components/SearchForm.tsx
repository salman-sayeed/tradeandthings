"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";

type SearchFormProps = {
  autoFocus?: boolean;
  onSubmitted?: () => void;
  className?: string;
};

/** Search box: Enter or the button goes to /search?q=, empty input does nothing. No suggestions at launch. */
export function SearchForm({ autoFocus, onSubmitted, className = "" }: SearchFormProps) {
  const router = useRouter();
  return (
    <form
      role="search"
      action="/search"
      className={`flex items-center rounded-full border border-border bg-bg text-text transition-colors focus-within:border-accent focus-within:ring-1 focus-within:ring-accent ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
        if (!q) return;
        router.push(`/search?q=${encodeURIComponent(q)}`);
        onSubmitted?.();
      }}
    >
      <input
        type="search"
        name="q"
        placeholder="Search products"
        aria-label="Search products"
        autoFocus={autoFocus}
        enterKeyHint="search"
        className="min-h-11 min-w-0 flex-1 bg-transparent pl-4 pr-2 text-base outline-none!"
      />
      <button type="submit" aria-label="Search" className="flex min-h-11 min-w-11 items-center justify-center pr-1 outline-none!">
        <Search aria-hidden size={20} strokeWidth={1.75} />
      </button>
    </form>
  );
}