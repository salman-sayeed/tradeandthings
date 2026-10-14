"use client";

import { inputClass } from "./classes";

export type SizeRow = {
  label: string;
  checked: boolean;
  openingStock: number;
  existing: { sku: string; stock: number } | null; // set when the product already has this size
};

type Props = { rows: SizeRow[]; onChange: (rows: SizeRow[]) => void };

/**
 * Which sizes exist and their opening stock. A size the product already has shows its SKU and
 * stock; its stock changes only on the stock screen (movement log), and unticking hides it.
 */
export function SizeStockField({ rows, onChange }: Props) {
  const update = (i: number, change: Partial<SizeRow>) =>
    onChange(rows.map((r, j) => (j === i ? { ...r, ...change } : r)));

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold">Sizes and opening stock</legend>
      <ul className="flex flex-col gap-1">
        {rows.map((row, i) => (
          <li key={row.label} className="flex flex-wrap items-center gap-3 text-sm">
            <label className="flex w-20 items-center gap-2">
              <input type="checkbox" checked={row.checked} onChange={(e) => update(i, { checked: e.target.checked })} />
              {row.label}
            </label>
            {row.existing ? (
              <span className="text-text-muted">{row.existing.sku} · {row.existing.stock} in stock</span>
            ) : row.checked ? (
              <label className="flex items-center gap-2">
                Opening stock
                <input type="number" min={0} max={100000} inputMode="numeric" value={row.openingStock}
                  onChange={(e) => update(i, { openingStock: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                  className={`${inputClass} w-24`} />
              </label>
            ) : null}
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
