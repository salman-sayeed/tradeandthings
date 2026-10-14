"use client";

import type { FormOptions } from "../server/queries";
import { inputClass, labelClass } from "./classes";

export type ConsignmentChoice = { selected: string; number: string; originId: string }; // selected: "", an id, or "new"

type Props = {
  options: Pick<FormOptions, "consignments" | "origins">;
  value: ConsignmentChoice;
  onChange: (value: ConsignmentChoice) => void;
};

/** Opening stock arrives in a consignment (SPEC section 11): pick one or create it here. */
export function ConsignmentField({ options, value, onChange }: Props) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="mb-2 text-sm font-semibold">Consignment for the opening stock</legend>
      <label className={labelClass}>
        Consignment
        <select required value={value.selected} onChange={(e) => onChange({ ...value, selected: e.target.value })} className={inputClass}>
          <option value="">Choose…</option>
          {options.consignments.map((c) => <option key={c.id} value={c.id}>{c.number} ({c.receivedOn})</option>)}
          <option value="new">New consignment…</option>
        </select>
      </label>
      {value.selected === "new" ? (
        <>
          <label className={labelClass}>
            Consignment number
            <input required maxLength={40} value={value.number}
              onChange={(e) => onChange({ ...value, number: e.target.value })} className={inputClass} />
          </label>
          <label className={labelClass}>
            Origin
            <select value={value.originId} onChange={(e) => onChange({ ...value, originId: e.target.value })} className={inputClass}>
              <option value="">Not set</option>
              {options.origins.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
        </>
      ) : null}
    </fieldset>
  );
}
