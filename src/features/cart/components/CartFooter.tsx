import { Lock } from "lucide-react";
import { formatPrice } from "@/lib/format-price";

export type CartFooterProps = {
  subtotal: number;
  /** false while lines are loading, flagged or the data failed to load */
  canCheckout: boolean;
  blockedReason: string | null;
  onCheckout: () => void;
};

/** Pinned footer: Subtotal (never "Total"), delivery note, Checkout (CART.md section 3). */
export function CartFooter({ subtotal, canCheckout, blockedReason, onCheckout }: CartFooterProps) {
  return (
    <div className="flex flex-col gap-3 border-t border-border bg-bg p-4">
      <div className="flex items-baseline justify-between">
        <span className="font-semibold">Subtotal</span>
        <span className="text-lg font-semibold tabular-nums">{formatPrice(subtotal)}</span>
      </div>
      <p className="-mt-2 text-sm text-text-muted">Delivery charge is added at checkout</p>
      {blockedReason ? <p className="text-sm text-danger">{blockedReason}</p> : null}
      <button
        type="button"
        onClick={onCheckout}
        disabled={!canCheckout}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-accent font-semibold text-on-accent hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Lock aria-hidden size={18} /> Checkout
      </button>
    </div>
  );
}
