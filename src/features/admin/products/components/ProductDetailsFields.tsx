"use client";

import { inputClass, labelClass } from "./classes";

export type Details = { name: string; price: string; oldPrice: string; brandId: string; description: string };

type Props = { value: Details; onChange: (next: Details) => void; brands: { id: number; name: string }[] };

/** Name, prices, brand and description: the Details tab of the product form. */
export function ProductDetailsFields({ value, onChange, brands }: Props) {
  const set = (change: Partial<Details>) => onChange({ ...value, ...change });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className={`${labelClass} sm:col-span-2`}>
        Name
        <input required minLength={2} maxLength={120} value={value.name} onChange={(e) => set({ name: e.target.value })}
          placeholder="Polo T-Shirt - Green" className={inputClass} />
      </label>
      <label className={labelClass}>
        Price (৳)
        <input required type="number" min={1} step={1} inputMode="numeric" value={value.price} onChange={(e) => set({ price: e.target.value })} className={inputClass} />
      </label>
      <label className={labelClass}>
        Old price (৳, optional)
        <input type="number" min={1} step={1} inputMode="numeric" value={value.oldPrice} onChange={(e) => set({ oldPrice: e.target.value })} className={inputClass} />
      </label>
      <label className={labelClass}>
        Brand
        <select value={value.brandId} onChange={(e) => set({ brandId: e.target.value })} className={inputClass}>
          <option value="">None</option>
          {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </label>
      <label className={`${labelClass} sm:col-span-2`}>
        Description
        <textarea rows={6} maxLength={5000} value={value.description} onChange={(e) => set({ description: e.target.value })} className={inputClass} />
      </label>
    </div>
  );
}
