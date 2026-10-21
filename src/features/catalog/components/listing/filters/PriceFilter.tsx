"use client";

import { useEffect, useState } from "react";
import { correctPriceRange } from "../../../listing-params";
import type { PriceBounds } from "../../../types";
import { FilterGroup } from "./FilterGroup";

type PriceFilterProps = {
  bounds: PriceBounds;
  min: number | null;
  max: number | null;
  onChange: (range: { min: number | null; max: number | null }) => void;
};

const STEP = 50;

// Thumb styles for both engines; the track is drawn by the wrapper so two inputs can overlap.
const RANGE =
  "pointer-events-none absolute inset-x-0 top-1/2 h-0 w-full -translate-y-1/2 appearance-none bg-transparent " +
  "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none " +
  "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-text " +
  "[&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:cursor-pointer " +
  "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full " +
  "[&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-text [&::-moz-range-thumb]:bg-accent";

/**
 * Two-handle slider plus min and max inputs (the inputs are the main control on phones).
 * Applies on release, blur or Enter, never on every drag; values are corrected first (4.2).
 */
export function PriceFilter({ bounds, min, max, onChange }: PriceFilterProps) {
  const [lo, setLo] = useState(min ?? bounds.min);
  const [hi, setHi] = useState(max ?? bounds.max);
  const [loText, setLoText] = useState(String(min ?? bounds.min));
  const [hiText, setHiText] = useState(String(max ?? bounds.max));

  // Outside changes (chip removed, Clear all) reset the drafts
  useEffect(() => {
    setLo(min ?? bounds.min);
    setHi(max ?? bounds.max);
    setLoText(String(min ?? bounds.min));
    setHiText(String(max ?? bounds.max));
  }, [min, max, bounds.min, bounds.max]);

  const commit = (nextLo: number | null, nextHi: number | null) => {
    const range = correctPriceRange(nextLo, nextHi, bounds);
    setLo(range.min ?? bounds.min);
    setHi(range.max ?? bounds.max);
    setLoText(String(range.min ?? bounds.min));
    setHiText(String(range.max ?? bounds.max));
    if (range.min !== min || range.max !== max) onChange(range);
  };
  const parse = (text: string) => (text.trim() === "" ? null : Number(text));
  const commitSlider = () => commit(lo, hi);
  const span = bounds.max - bounds.min;
  const pct = (v: number) => ((v - bounds.min) / span) * 100;

  return (
    <FilterGroup title="Price range" active={min !== null || max !== null} onClear={() => onChange({ min: null, max: null })}>
      <div className="relative mx-3 my-4 h-6">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-border" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary"
          style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }}
        />
        <input
          type="range"
          aria-label="Minimum price"
          min={bounds.min}
          max={bounds.max}
          step={STEP}
          value={lo}
          onChange={(e) => {
            const v = Math.min(Number(e.target.value), hi);
            setLo(v);
            setLoText(String(v));
          }}
          onPointerUp={commitSlider}
          onKeyUp={commitSlider}
          className={RANGE}
        />
        <input
          type="range"
          aria-label="Maximum price"
          min={bounds.min}
          max={bounds.max}
          step={STEP}
          value={hi}
          onChange={(e) => {
            const v = Math.max(Number(e.target.value), lo);
            setHi(v);
            setHiText(String(v));
          }}
          onPointerUp={commitSlider}
          onKeyUp={commitSlider}
          className={RANGE}
        />
      </div>
      <div className="flex items-center gap-2">
        <PriceInput label="Minimum price" value={loText} onChange={setLoText} onCommit={() => commit(parse(loText), hi)} />
        <span aria-hidden className="text-text-muted">–</span>
        <PriceInput label="Maximum price" value={hiText} onChange={setHiText} onCommit={() => commit(lo, parse(hiText))} />
      </div>
    </FilterGroup>
  );
}

type PriceInputProps = { label: string; value: string; onChange: (v: string) => void; onCommit: () => void };

function PriceInput({ label, value, onChange, onCommit }: PriceInputProps) {
  return (
    <label className="flex min-w-0 flex-1 items-center rounded-md border border-border px-2 focus-within:border-text">
      <span aria-hidden className="text-sm text-text-muted">৳</span>
      <span className="sr-only">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        step={STEP}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onCommit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onCommit();
          }
        }}
        className="min-h-11 w-full min-w-0 bg-transparent px-1 text-base tabular-nums outline-none lg:text-sm"
      />
    </label>
  );
}
