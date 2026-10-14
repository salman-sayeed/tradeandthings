"use client";

import type { FormOptions } from "../server/queries";
import { inputClass, labelClass } from "./classes";

/** The picks that make up the SKU (docs/SKU.md section 8). Locked once the product exists. */
export type Identity = {
  topId: number | null;
  subId: number | null;
  styleNumber: number | null; // null = new style
  colourCode: string;
  sizeSet: string;
};

type Props = {
  options: FormOptions;
  value: Identity;
  onChange: (value: Identity) => void;
  nextStyle: number | null;
};

const toId = (v: string) => (v ? Number(v) : null);

export function IdentityFields({ options, value, onChange, nextStyle }: Props) {
  const tops = options.categories.filter((c) => c.parentId === null);
  const subs = options.categories.filter((c) => c.parentId !== null && c.parentId === value.topId);
  const leafId = subs.length ? value.subId : value.topId;
  const leaf = options.categories.find((c) => c.id === leafId);
  const styles = options.styles.filter((s) => s.categoryId === leafId);

  // Changing the category starts the style and size set again: both depend on it.
  const pickLeaf = (topId: number | null, subId: number | null) => {
    const children = options.categories.filter((c) => c.parentId !== null && c.parentId === topId);
    const newLeaf = options.categories.find((c) => c.id === (children.length ? subId : topId));
    onChange({ ...value, topId, subId, styleNumber: null, sizeSet: newLeaf?.sizeSets[0] ?? "" });
  };

  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="mb-2 text-sm font-semibold">SKU</legend>
      <label className={labelClass}>
        Category
        <select required value={value.topId ?? ""} onChange={(e) => pickLeaf(toId(e.target.value), null)} className={inputClass}>
          <option value="">Choose…</option>
          {tops.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
        </select>
      </label>
      {subs.length ? (
        <label className={labelClass}>
          Subcategory
          <select required value={value.subId ?? ""} onChange={(e) => pickLeaf(value.topId, toId(e.target.value))} className={inputClass}>
            <option value="">Choose…</option>
            {subs.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
          </select>
        </label>
      ) : null}
      <label className={labelClass}>
        Style
        <select value={value.styleNumber ?? ""} disabled={!leaf}
          onChange={(e) => onChange({ ...value, styleNumber: toId(e.target.value) })} className={inputClass}>
          <option value="">New style{nextStyle ? ` (${nextStyle})` : ""}</option>
          {styles.map((s) => <option key={s.styleNumber} value={s.styleNumber}>{s.styleNumber}: another colour of {s.name}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Colour
        <select required value={value.colourCode} onChange={(e) => onChange({ ...value, colourCode: e.target.value })} className={inputClass}>
          <option value="">Choose…</option>
          {options.colours.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Size set
        <select required value={value.sizeSet} disabled={!leaf}
          onChange={(e) => onChange({ ...value, sizeSet: e.target.value })} className={inputClass}>
          {(leaf?.sizeSets ?? []).map((code) => <option key={code} value={code}>{code}</option>)}
        </select>
      </label>
    </fieldset>
  );
}
