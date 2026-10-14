"use client";

import { inputClass, smallButtonClass } from "./classes";

export type Spec = { label: string; value: string };

type Props = { specs: Spec[]; onChange: (specs: Spec[]) => void };

/** Specifications shown as a label/value list on the product page (for example Fabric: Cotton). */
export function SpecsField({ specs, onChange }: Props) {
  const update = (i: number, change: Partial<Spec>) => onChange(specs.map((s, j) => (j === i ? { ...s, ...change } : s)));

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold">Specifications</legend>
      {specs.map((spec, i) => (
        <div key={i} className="flex flex-wrap gap-2">
          <input aria-label="Label" placeholder="Fabric" value={spec.label} maxLength={60}
            onChange={(e) => update(i, { label: e.target.value })} className={`${inputClass} w-36`} />
          <input aria-label="Value" placeholder="Cotton" value={spec.value} maxLength={300}
            onChange={(e) => update(i, { value: e.target.value })} className={`${inputClass} min-w-0 flex-1`} />
          <button type="button" onClick={() => onChange(specs.filter((_, j) => j !== i))} className={smallButtonClass}>Remove</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...specs, { label: "", value: "" }])} className={`${smallButtonClass} self-start`}>
        Add specification
      </button>
    </fieldset>
  );
}
