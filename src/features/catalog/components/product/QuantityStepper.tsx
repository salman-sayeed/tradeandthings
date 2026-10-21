"use client";

import { Minus, Plus } from "lucide-react";
import { useId } from "react";

type QuantityStepperProps = {
  value: number;
  max: number;
  disabled: boolean;
  onChange: (value: number) => void;
};

/** minus, number, plus. Minimum 1; maximum is live stock or the per-line cap (section 5) */
export function QuantityStepper({ value, max, disabled, onChange }: QuantityStepperProps) {
  const id = useId();
  const set = (v: number) => onChange(Math.min(Math.max(1, Math.floor(v) || 1), Math.max(1, max)));
  const button = "flex size-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="text-sm font-semibold">Quantity</label>
      <div className="flex items-center rounded-md border border-border">
        <button type="button" aria-label="Decrease quantity" disabled={disabled || value <= 1} onClick={() => set(value - 1)} className={button}>
          <Minus aria-hidden size={16} />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          value={value}
          disabled={disabled}
          onChange={(e) => set(Number(e.target.value))}
          className="h-11 w-12 bg-transparent text-center text-base tabular-nums outline-none disabled:opacity-40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button type="button" aria-label="Increase quantity" disabled={disabled || value >= max} onClick={() => set(value + 1)} className={button}>
          <Plus aria-hidden size={16} />
        </button>
      </div>
    </div>
  );
}
