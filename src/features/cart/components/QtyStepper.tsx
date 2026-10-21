import { Minus, Plus } from "lucide-react";

export type QtyStepperProps = {
  qty: number;
  /** `+` is disabled at this quantity: min(live stock, 10) */
  max: number;
  name: string;
  onChange: (qty: number) => void;
  disabled?: boolean;
};

/** `−` qty `+`, minimum 1 (remove is a separate button). Used by the cart and checkout. */
export function QtyStepper({ qty, max, name, onChange, disabled }: QtyStepperProps) {
  const button = "flex size-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="inline-flex items-center self-start rounded-sm border border-border">
      <button type="button" className={button} disabled={disabled || qty <= 1} onClick={() => onChange(qty - 1)}
        aria-label={`One less ${name}`}>
        <Minus aria-hidden size={16} />
      </button>
      <span className="min-w-8 text-center text-sm tabular-nums" aria-live="polite" aria-label={`Quantity ${qty}`}>
        {qty}
      </span>
      <button type="button" className={button} disabled={disabled || qty >= max} onClick={() => onChange(qty + 1)}
        aria-label={`One more ${name}`}>
        <Plus aria-hidden size={16} />
      </button>
    </div>
  );
}
