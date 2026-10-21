import { formatPrice } from "@/lib/format-price";
import { PlaceOrderButton } from "./PlaceOrderButton";

export type MobileTotalBarProps = { total: number | null; disabled: boolean; pending: boolean };

/** Below 1024 px: the total and Place Order stay pinned to the bottom (CHECKOUT.md section 2). */
export function MobileTotalBar({ total, disabled, pending }: MobileTotalBarProps) {
  return (
    <div className="bottom-bar fixed inset-x-0 bottom-0 z-[var(--z-floating)] flex items-center gap-3 border-t border-border bg-bg px-[var(--gutter)] pb-[calc(8px+env(safe-area-inset-bottom))] pt-2 lg:hidden">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs text-text-muted">Total</span>
        <span className="text-lg font-semibold tabular-nums">{total === null ? "—" : formatPrice(total)}</span>
      </div>
      <PlaceOrderButton disabled={disabled} pending={pending} />
    </div>
  );
}
