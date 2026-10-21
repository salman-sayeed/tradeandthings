"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { countItems, lineStatus, validSubtotal } from "../cart-lines";
import type { CartItem } from "../schemas";
import { useCart, useCartUi } from "../store";
import { CartEmpty } from "./CartEmpty";
import { CartFooter } from "./CartFooter";
import { CartLine } from "./CartLine";
import { CartLineSkeleton } from "./CartLineSkeleton";
import { UndoBar } from "./UndoBar";
import { useCartLines } from "./useCartLines";

const UNDO_MS = 5000;
const MOBILE = "(max-width: 767px)";

type Removed = { item: CartItem; index: number; name: string };

/**
 * The cart drawer (CART.md). Loaded with next/dynamic on first open (CartDrawerHost), so it is
 * not in the initial page bundle. Live data comes from POST /api/cart on every open.
 */
export function CartDrawer() {
  const titleId = useId();
  const router = useRouter();
  const open = useCartUi((s) => s.drawerOpen);
  const closeCart = useCartUi((s) => s.closeCart);
  const items = useCart((s) => s.items);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const restore = useCart((s) => s.restore);
  const data = useCartLines(items, open);
  const [removed, setRemoved] = useState<Removed | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pushedHistory = useRef(false);

  // Mobile: the browser Back button closes the drawer instead of leaving the page.
  useEffect(() => {
    if (!open || !window.matchMedia(MOBILE).matches) return;
    // Keep Next's own state in the entry, so coming back to it later is a normal navigation.
    window.history.pushState({ ...window.history.state, cartDrawer: true }, "");
    pushedHistory.current = true;
    const onPop = () => {
      pushedHistory.current = false;
      closeCart();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open, closeCart]);

  // Undo is final when the drawer closes.
  useEffect(() => {
    if (open) return;
    clearTimeout(undoTimer.current);
    setRemoved(null);
  }, [open]);

  // Arrow, Esc, backdrop: also take back the history entry. Following a link or Checkout
  // leaves it (it is the same page), so a pending back() can never undo the navigation.
  const close = () => {
    if (pushedHistory.current) {
      pushedHistory.current = false;
      window.history.back(); // popstate is no longer listened to once the drawer is closed
    }
    closeCart();
  };
  const closeForNavigation = () => {
    pushedHistory.current = false;
    closeCart();
  };

  const byId = new Map(data.lines.map((l) => [l.variantId, l]));
  const statuses = items.map((item) => lineStatus(item.qty, byId.get(item.variantId)));
  const flagged = data.status === "ready" && statuses.some((s) => s.problem !== null);
  const canCheckout = data.status === "ready" && items.length > 0 && !flagged;

  const onRemove = (variantId: string, name: string) => {
    const result = remove(variantId);
    if (!result) return;
    clearTimeout(undoTimer.current);
    setRemoved({ ...result, name });
    undoTimer.current = setTimeout(() => setRemoved(null), UNDO_MS);
  };
  const onUndo = () => {
    if (!removed) return;
    clearTimeout(undoTimer.current);
    restore(removed.item, removed.index);
    setRemoved(null);
  };
  const goToCheckout = () => {
    closeForNavigation();
    router.push("/checkout");
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      labelledBy={titleId}
      className="drawer-in ml-auto h-dvh w-full md:w-[420px]"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <h2 id={titleId} className="text-lg font-semibold">
          Shopping Cart <span className="tabular-nums">({countItems(items)})</span>
        </h2>
        <button type="button" onClick={close} aria-label="Close cart" className="-mr-2 flex size-11 items-center justify-center">
          <ArrowRight aria-hidden size={22} />
        </button>
      </div>

      {items.length === 0 ? (
        <>
          <CartEmpty onContinue={close} />
          {removed ? <UndoBar name={removed.name} onUndo={onUndo} /> : null}
        </>
      ) : (
        <>
          <ul className="flex-1 overflow-y-auto overscroll-contain px-4">
            {items.map((item, i) => {
              const line = byId.get(item.variantId);
              if (!line) return data.status === "loading" ? <CartLineSkeleton key={item.variantId} /> : null;
              return (
                <CartLine
                  key={item.variantId}
                  line={line}
                  qty={item.qty}
                  status={statuses[i]!}
                  onQtyChange={(qty) => setQty(item.variantId, Math.min(qty, statuses[i]!.maxQty))}
                  onRemove={() => onRemove(item.variantId, line.available ? line.name : "Item")}
                  onNavigate={closeForNavigation}
                />
              );
            })}
            {data.status === "error" ? (
              <li className="flex flex-col items-start gap-2 py-4 text-sm">
                <p>You have {countItems(items)} {countItems(items) === 1 ? "item" : "items"} in your cart.</p>
                <p className="text-danger">Could not load your cart.</p>
                <button type="button" onClick={data.retry}
                  className="min-h-11 rounded-md border border-text px-4 hover:bg-bg-subtle">
                  Try again
                </button>
              </li>
            ) : null}
          </ul>
          {removed ? <UndoBar name={removed.name} onUndo={onUndo} /> : null}
          <CartFooter
            subtotal={validSubtotal(items, data.lines)}
            canCheckout={canCheckout}
            blockedReason={flagged ? "Remove or fix the flagged items to continue." : null}
            onCheckout={goToCheckout}
          />
        </>
      )}
    </Dialog>
  );
}
