import { Check } from "lucide-react";

type CheckboxProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/** A real checkbox with its label; the whole row is the 44 px touch target. Drawn by us (no browser hover). */
export function Checkbox({ label, checked, onChange }: CheckboxProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm lg:min-h-9">
      <span className="grid size-5 shrink-0 place-items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer col-start-1 row-start-1 size-5 cursor-pointer appearance-none rounded-sm border-2 border-text-muted bg-bg transition-colors checked:border-accent checked:bg-accent"
        />
        <Check aria-hidden size={14} strokeWidth={3} className="pointer-events-none col-start-1 row-start-1 hidden text-on-accent peer-checked:block" />
      </span>
      {label}
    </label>
  );
}