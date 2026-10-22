"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { buttonClass, primaryButtonClass } from "./classes";

type Props = {
  dirty: boolean;
  pending: boolean;
  saveLabel?: string;
  /** Extra line next to the buttons ("Will create 4 SKUs") */
  summary?: React.ReactNode;
  onDiscard?: () => void;
};

/** Sticky bottom bar of an edit form (ADMIN-UI.md 3.6): unsaved state, Discard and Save. */
export function SaveBar({ dirty, pending, saveLabel = "Save", summary, onDiscard }: Props) {
  const save = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Ctrl/Cmd+S saves the form you are in (or the only one on the page) instead of saving the web page.
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "s" || !(event.metaKey || event.ctrlKey)) return;
      const form = save.current?.form;
      const only = document.querySelectorAll("[data-save-bar]").length === 1;
      if (!form || !(only || form.contains(document.activeElement))) return;
      event.preventDefault();
      if (!save.current?.disabled) form.requestSubmit(save.current);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div data-save-bar className="sticky bottom-0 z-[var(--z-floating)] -mx-[var(--gutter)] mt-2 flex flex-wrap items-center gap-3 border-t border-border bg-bg px-[var(--gutter)] py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:mx-0 sm:rounded-md sm:border sm:shadow-popover">
      <p className="flex min-w-0 flex-1 items-center gap-2 text-sm text-text-muted">
        {dirty ? (
          <>
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-warning" />
            Unsaved changes
          </>
        ) : (
          "No changes"
        )}
        {summary ? <span className="ml-2 truncate">{summary}</span> : null}
      </p>
      {onDiscard ? (
        <button type="button" disabled={!dirty || pending} onClick={onDiscard} className={buttonClass}>Discard</button>
      ) : null}
      <button ref={save} type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? <Loader2 aria-hidden size={16} className="animate-spin" /> : null}
        {pending ? "Saving…" : saveLabel}
      </button>
    </div>
  );
}
