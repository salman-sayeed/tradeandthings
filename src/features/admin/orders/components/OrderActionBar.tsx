"use client";

import { primaryButtonClass } from "../../components/classes";
import { nextStatuses, type OrderStatus } from "../status";

const VERB: Partial<Record<OrderStatus, string>> = {
  confirmed: "Confirm order", packed: "Mark packed", shipped: "Mark shipped", delivered: "Mark delivered",
};

/**
 * Below 768 px: the order's main next move stays at the bottom of the screen (ADMIN-UI.md 2.5).
 * It opens that move in the Status section, where the person checks and submits it.
 */
export function OrderActionBar({ status }: { status: string }) {
  const next = nextStatuses(status).find((s) => s !== "cancelled" && s !== "returned");
  if (!next) return null;
  return (
    <div className="sticky bottom-0 z-[var(--z-floating)] -mx-[var(--gutter)] border-t border-border bg-bg px-[var(--gutter)] py-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
      <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("admin:order-move", { detail: next }))}
        className={`${primaryButtonClass} w-full`}>
        {VERB[next]}
      </button>
    </div>
  );
}
