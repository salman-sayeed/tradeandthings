"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass, inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import { FormMessage } from "../../components/FormMessage";
import { useActionForm, type FormResult } from "../../components/useActionForm";
import { nextStatuses, type OrderStatus } from "../status";

type Props = {
  orderId: number;
  status: string;
  items: { id: number; name: string; sizeLabel: string; qty: number }[];
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
};

const VERB: Partial<Record<OrderStatus, string>> = {
  confirmed: "Confirm",
  packed: "Mark packed",
  shipped: "Mark shipped",
  delivered: "Mark delivered",
  cancelled: "Cancel order",
  returned: "Mark returned",
};

/**
 * Only the moves allowed from the current status (TRACK-ORDER.md 7). Shipped asks for the
 * courier, Cancelled for a reason, Returned for Restock or Damaged per line (default Damaged).
 */
export function StatusActions({ orderId, status, items, action }: Props) {
  const [chosen, setChosen] = useState<OrderStatus | null>(null);
  const root = useRef<HTMLDivElement>(null);
  // The phone's sticky action bar (OrderActionBar) picks a move here and scrolls to the form.
  useEffect(() => {
    const onMove = (event: Event) => {
      setChosen((event as CustomEvent<OrderStatus>).detail);
      root.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    window.addEventListener("admin:order-move", onMove);
    return () => window.removeEventListener("admin:order-move", onMove);
  }, []);
  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null }, { onSaved: () => setChosen(null) });
  const moves = nextStatuses(status);
  if (!moves.length) return <p className="text-sm text-text-muted">No further status changes.</p>;

  return (
    <div ref={root} className="flex scroll-mt-20 flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {moves.map((s) => (
          <button key={s} type="button" onClick={() => setChosen(s)} aria-pressed={chosen === s}
            className={`${s === "cancelled" ? `${buttonClass} border-danger text-danger` : buttonClass} ${chosen === s ? "bg-bg-subtle" : ""}`}>
            {VERB[s]}
          </button>
        ))}
      </div>
      {chosen ? (
        <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-3 rounded-md border border-border bg-bg-subtle p-3">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="status" value={chosen} />
          {chosen === "shipped" ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={labelClass}>Courier<input name="courierName" required maxLength={60} className={inputClass} /></label>
              <label className={labelClass}>Tracking number<input name="trackingNumber" maxLength={60} className={inputClass} /></label>
              <label className={labelClass}>Tracking link (optional)<input name="trackingUrl" type="url" maxLength={300} placeholder="https://" className={inputClass} /></label>
            </div>
          ) : null}
          {chosen === "returned" ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold">Each returned line</legend>
              {items.map((i) => (
                <label key={i.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>{i.name} · {i.sizeLabel} × {i.qty}</span>
                  <select name={`return_${i.id}`} defaultValue="damaged" className={inputClass}>
                    <option value="damaged">Damaged (not sellable)</option>
                    <option value="restock">Restock</option>
                  </select>
                </label>
              ))}
            </fieldset>
          ) : null}
          <label className={labelClass}>
            {chosen === "cancelled" ? "Reason (required)" : "Note (optional)"}
            <input name="note" maxLength={300} required={chosen === "cancelled"} className={inputClass} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={pending} className={primaryButtonClass}>
              {pending ? "Saving…" : `${VERB[chosen]} now`}
            </button>
            <button type="button" onClick={() => setChosen(null)} className={buttonClass}>Back</button>
          </div>
        </form>
      ) : null}
      <FormMessage state={state} />
    </div>
  );
}
