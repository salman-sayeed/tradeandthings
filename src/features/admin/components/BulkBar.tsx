"use client";

import { Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { buttonClass, dangerButtonClass, iconButtonClass } from "./classes";
import { ConfirmDialog, type ConfirmOptions } from "./ConfirmDialog";
import type { FormAction } from "./RowActionButton";
import { useToast } from "./Toaster";
import { useActionForm } from "./useActionForm";

/**
 * One bulk button: sends `op=value` and the ticked ids to the list's bulk action. `extra` adds
 * fields to its confirm dialog (a cancel reason); give them data-bulk-extra and a name.
 */
export type BulkAction = { value: string; label: string; danger?: boolean; confirm?: ConfirmOptions; extra?: React.ReactNode };

type Props = {
  /** The form id the row checkboxes point at (their form attribute) */
  formId: string;
  action: FormAction;
  noun: [singular: string, plural: string];
  actions: BulkAction[];
};

const boxes = (formId: string) => [...document.querySelectorAll<HTMLInputElement>(`input[name="ids"][form="${formId}"]`)];
// The table and the phone cards both hold a box per row: count only the ones on screen.
const visible = (formId: string) => boxes(formId).filter((i) => i.offsetParent !== null);

/**
 * The bar that rises from the bottom when rows are ticked (ADMIN-UI.md 3.5). This page only
 * (at most 25 rows); the server runs the normal database function once per row.
 */
export function BulkBar({ formId, action, noun, actions }: Props) {
  const [count, setCount] = useState(0);
  const [asking, setAsking] = useState<BulkAction | null>(null);
  const toast = useToast();

  const sync = () => {
    const shown = visible(formId);
    const n = shown.filter((i) => i.checked).length;
    setCount(n);
    document.querySelectorAll<HTMLInputElement>(`input[data-select-all][form="${formId}"]`).forEach((box) => {
      box.checked = n > 0 && n === shown.length;
      box.indeterminate = n > 0 && n < shown.length;
    });
  };
  const clear = () => {
    boxes(formId).forEach((i) => (i.checked = false));
    sync();
  };
  const { state, pending, submitData } = useActionForm(action, { error: null }, {
    reset: false,
    onSaved: (result) => {
      clear();
      if (result.done) toast?.({ text: result.done });
    },
  });

  useEffect(() => {
    const onChange = (event: Event) => {
      const input = event.target as HTMLInputElement;
      if (input.getAttribute("form") !== formId) return;
      if (input.dataset.selectAll !== undefined) visible(formId).forEach((i) => (i.checked = input.checked));
      sync();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) clear();
    };
    document.addEventListener("change", onChange);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("change", onChange);
      document.removeEventListener("keydown", onKey);
    };
  });

  useEffect(() => {
    if (state.error) toast?.({ tone: "danger", text: state.error });
  }, [state, toast]);

  const run = (op: string) => {
    const data = new FormData();
    for (const input of visible(formId)) if (input.checked) data.append("ids", input.value);
    data.append("op", op);
    document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-bulk-extra]").forEach((f) => data.append(f.name, f.value));
    submitData(data);
  };

  return (
    <form
      id={formId}
      onSubmit={(event) => event.preventDefault()}
      hidden={count === 0}
      aria-label="Bulk actions"
      className="sticky bottom-3 z-[var(--z-floating)] mx-auto flex w-full max-w-2xl flex-wrap items-center gap-2 rounded-lg border border-border bg-bg p-2 pl-4 shadow-popover animate-[toast-in_var(--duration-base)_var(--ease-standard)]"
    >
      <p role="status" className="flex-1 text-sm font-semibold">
        {count} {count === 1 ? noun[0] : noun[1]} selected
      </p>
      {pending ? <Loader2 aria-hidden size={18} className="animate-spin text-text-muted" /> : null}
      {actions.map((a) => (
        <button key={a.value} type="button" disabled={pending} onClick={() => (a.confirm ? setAsking(a) : run(a.value))}
          className={a.danger ? dangerButtonClass : buttonClass}>
          {a.label}
        </button>
      ))}
      <button type="button" onClick={clear} aria-label="Clear selection" className={iconButtonClass}><X aria-hidden size={18} /></button>
      {asking?.confirm ? (
        <ConfirmDialog {...asking.confirm} open onCancel={() => setAsking(null)}
          // Read the extra fields while the dialog is still open, then close it.
          onConfirm={() => { run(asking.value); setAsking(null); }}>
          {asking.extra}
        </ConfirmDialog>
      ) : null}
    </form>
  );
}
