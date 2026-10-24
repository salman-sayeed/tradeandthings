"use client";

import { useRef, useState } from "react";
import { clampFocal, type FocalPoint } from "@/lib/focal-point";
import { inputClass, labelClass } from "../../components/classes";

type Props = {
  src: string;
  focal: FocalPoint;
  onChange: (focal: FocalPoint) => void;
  /** Form field names for X and Y (percent) */
  names: { x: string; y: string };
  /** Pixel size of the file, shown under the image */
  size: { width: number; height: number } | null;
};

/**
 * The whole image (never cropped here) with a dot to click or drag onto the part that must stay
 * in view, plus X and Y number fields for the keyboard (LANDING.md section 2).
 */
export function FocalPointPicker({ src, focal, onChange, names, size }: Props) {
  const box = useRef<HTMLDivElement>(null);
  // While a field is being typed in it may be empty; the focal point updates on every valid value.
  const [draft, setDraft] = useState<{ axis: "x" | "y"; text: string } | null>(null);

  function pick(clientX: number, clientY: number) {
    const rect = box.current?.getBoundingClientRect();
    if (!rect?.width || !rect.height) return;
    setDraft(null);
    onChange({ x: clampFocal(((clientX - rect.left) / rect.width) * 100), y: clampFocal(((clientY - rect.top) / rect.height) * 100) });
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={box}
        className="relative mx-auto w-fit max-w-full cursor-crosshair touch-none select-none overflow-hidden rounded-sm border border-border bg-bg-subtle"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e.clientX, e.clientY);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an uploaded file */}
        <img src={src} alt="" draggable={false} className="block h-auto max-h-72 w-auto max-w-full" />
        <span
          aria-hidden
          className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-accent shadow-md"
          style={{ left: `${focal.x}%`, top: `${focal.y}%` }}
        />
      </div>
      {size ? <p className="text-center text-xs text-text-muted">{size.width} x {size.height} px</p> : null}
      <div className="grid grid-cols-2 gap-3">
        {(["x", "y"] as const).map((axis) => (
          <label key={axis} className={labelClass}>
            Focal point {axis.toUpperCase()} (%)
            <input type="number" name={names[axis]} min={0} max={100} step={1} required inputMode="numeric" className={inputClass}
              value={draft?.axis === axis ? draft.text : focal[axis]}
              onChange={(e) => {
                setDraft({ axis, text: e.target.value });
                if (e.target.value !== "") onChange({ ...focal, [axis]: clampFocal(e.target.valueAsNumber) });
              }}
              onBlur={() => setDraft(null)} />
          </label>
        ))}
      </div>
    </div>
  );
}
