"use client";

import { useState } from "react";
import { primaryButtonClass, inputClass, labelClass } from "../../components/classes";
import { useActionForm } from "../../components/useActionForm";
import { ADJUST_KINDS, type ActionState, type AdjustKind } from "../schemas";
import type { StockOptions } from "../server/queries";
import { ConsignmentFields } from "./ConsignmentFields";

type Props = {
  variantId: number;
  options: StockOptions;
  today: string;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
};

/** Adjust: + or - with a reason, only through adjust_stock. Stock in picks or creates a consignment. */
export function AdjustForm({ variantId, options, today, action }: Props) {
  const [kind, setKind] = useState<AdjustKind>("stock_in");
  const [consignment, setConsignment] = useState("");
  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null }, { onSaved: () => setConsignment("") });
  const rule = ADJUST_KINDS[kind];

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="variantId" value={variantId} />
      <label className={labelClass}>
        Reason
        <select name="kind" value={kind} onChange={(e) => setKind(e.target.value as AdjustKind)} className={inputClass}>
          {(Object.keys(ADJUST_KINDS) as AdjustKind[]).map((k) => <option key={k} value={k}>{ADJUST_KINDS[k].label}</option>)}
        </select>
      </label>
      <div className="flex items-end gap-2">
        {rule.direction === "either" ? (
          <label className={labelClass}>
            Change
            <select name="direction" defaultValue="add" className={inputClass}>
              <option value="add">+ Add</option>
              <option value="remove">− Remove</option>
            </select>
          </label>
        ) : (
          <span className="pb-2 text-lg font-semibold" aria-label={rule.direction === "add" ? "Add" : "Remove"}>
            {rule.direction === "add" ? "+" : "−"}
          </span>
        )}
        <label className={`${labelClass} flex-1`}>
          Units
          <input name="qty" type="number" inputMode="numeric" min={1} max={100000} step={1} required className={inputClass} />
        </label>
      </div>
      <label className={`${labelClass} sm:col-span-2`}>
        Note{kind === "recount" ? "" : " (optional)"}
        <input name="note" maxLength={200} required={kind === "recount"} className={inputClass}
          placeholder={kind === "whatsapp_sale" || kind === "phone_sale" ? "Customer or order reference" : undefined} />
      </label>
      {kind === "stock_in" ? (
        <>
          <label className={`${labelClass} sm:col-span-2`}>
            Consignment
            <select name="consignment" required value={consignment} onChange={(e) => setConsignment(e.target.value)} className={inputClass}>
              <option value="">Choose…</option>
              {options.consignments.map((c) => <option key={c.id} value={c.id}>{c.number} ({c.receivedOn})</option>)}
              <option value="new">New consignment…</option>
            </select>
          </label>
          {consignment === "new" ? <ConsignmentFields origins={options.origins} today={today} /> : null}
        </>
      ) : null}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className={primaryButtonClass}>{pending ? "Saving…" : "Save change"}</button>
        <p role="status" className={state.error ? "text-sm text-danger" : "text-sm text-success"}>{state.error ?? state.done ?? ""}</p>
      </div>
    </form>
  );
}
