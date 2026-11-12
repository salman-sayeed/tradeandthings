"use client";

import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { purchase } from "@/features/analytics/track";
import { hasAccountMarker } from "@/lib/customer-cookies";
import { fetchAccountOrder, fetchOrder } from "../fetch-order";
import { findRecentPhone, isJustPlaced, rememberOrder } from "../recent-orders";
import { submitAccountPayment, submitPayment } from "../server/submitPayment";
import { showPaymentPanel } from "../timeline";
import type { OrderView } from "../types";
import { OrderItems } from "./OrderItems";
import { OrderSummary } from "./OrderSummary";
import { OrderTimeline } from "./OrderTimeline";
import { PaymentForm } from "./PaymentForm";
import { PaymentInstructions } from "./PaymentInstructions";
import { PlacedBanner } from "./PlacedBanner";
import { ShippingDetails } from "./ShippingDetails";
import { TrackLookupForm } from "./TrackLookupForm";

const WIDE = "(min-width: 1024px)";
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

type State =
  | { kind: "starting" }
  | { kind: "ask_phone" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; order: OrderView };

/**
 * /order/[number]: confirmation and tracking in one (TRACK-ORDER.md). Opens directly when this
 * browser placed or looked up the order, or when it belongs to the signed-in account
 * (ACCOUNT.md section 4); otherwise asks for the phone. Data loads after the page.
 */
export function OrderPage({ number }: { number: string }) {
  const [phone, setPhone] = useState<string | null>(null);
  /** opened as the account's own order: reloads and payments go through the session, no phone */
  const [owned, setOwned] = useState(false);
  const [state, setState] = useState<State>({ kind: "starting" });
  const [placed, setPlaced] = useState(false);
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);

  const load = useCallback(async (n: string, p: string | null) => {
    setState((s) => (s.kind === "ready" ? s : { kind: "loading" }));
    const result = p ? await fetchOrder(n, p) : await fetchAccountOrder(n);
    setState(result.ok ? { kind: "ready", order: result.order } : { kind: "error", message: result.message });
  }, []);

  useEffect(() => {
    setPlaced(isJustPlaced(number));
    const saved = findRecentPhone(number);
    if (saved) {
      setPhone(saved);
      void load(number, saved);
      return;
    }
    if (!hasAccountMarker(document.cookie)) return setState({ kind: "ask_phone" });
    let current = true;
    void fetchAccountOrder(number).then((result) => {
      if (!current) return;
      if (!result.ok) return setState({ kind: "ask_phone" });
      setOwned(true);
      setState({ kind: "ready", order: result.order });
    });
    return () => {
      current = false;
    };
  }, [number, load]);

  // Purchase / purchase: only right after this browser placed the order (the server created it),
  // from the saved order; track.ts keeps a per-order flag so it is never sent twice.
  const placedOrder = placed && state.kind === "ready" && state.order.orderNumber === number ? state.order : null;
  useEffect(() => {
    if (!placedOrder) return;
    purchase({
      orderNumber: placedOrder.orderNumber,
      total: placedOrder.total,
      items: placedOrder.items.map((i) => ({ id: i.sku, name: i.name, price: i.unitPrice, qty: i.qty })),
    });
  }, [placedOrder]);

  if (state.kind === "starting" || state.kind === "loading") {
    return <div aria-busy className="min-h-[50vh]" />;
  }
  if (state.kind === "ask_phone" || (state.kind === "error" && !phone && !owned)) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4 py-4">
        <p>Enter the phone number used for this order to see it.</p>
        <TrackLookupForm initialNumber={number} submitLabel="Show order"
          onLookup={async (v) => {
            const result = await fetchOrder(v.number, v.phone);
            if (!result.ok) return result.message;
            rememberOrder(result.order.orderNumber, result.phone!, Date.parse(result.order.placedAt));
            setPhone(result.phone!);
            setState({ kind: "ready", order: result.order });
            return null;
          }} />
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div className="flex flex-col items-start gap-3 py-4">
        <p role="alert" className="text-danger">{state.message}</p>
        <button type="button" onClick={() => load(number, phone)} className="min-h-11 rounded-md border border-text px-4">Try again</button>
      </div>
    );
  }

  const o = state.order;
  const payment = showPaymentPanel(o) ? (
    <PaymentInstructions {...o}>
      <PaymentForm method={o.paymentMethod}
        initialReference={o.paymentStatus === "awaiting_verification" && o.lastPayment?.status === "submitted" ? (o.lastPayment.reference ?? "") : ""}
        onSubmit={async (v) => {
          const result = phone
            ? await submitPayment({ number: o.orderNumber, phone, ...v })
            : await submitAccountPayment({ number: o.orderNumber, ...v });
          if (result.ok) await load(o.orderNumber, phone);
          return result;
        }} />
    </PaymentInstructions>
  ) : null;

  return (
    <div className="flex flex-col gap-6">
      {placed ? <PlacedBanner /> : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg font-semibold">Order {o.orderNumber}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => load(o.orderNumber, phone)}
            className="flex min-h-11 items-center gap-2 rounded-md border border-border px-3 text-sm hover:bg-bg-subtle">
            <RefreshCw aria-hidden size={16} /> Refresh
          </button>
          <Link href="/track-order" className="flex min-h-11 items-center rounded-md border border-border px-3 text-sm hover:bg-bg-subtle">
            Track another
          </Link>
        </div>
      </div>
      {/* Each section renders once; the order changes with the width (TRACK-ORDER.md section 3). */}
      {wide ? (
        <div className="grid grid-cols-[3fr_2fr] gap-8">
          <div className="flex min-w-0 flex-col gap-8">
            <OrderTimeline {...o} />
            <OrderItems items={o.items} />
          </div>
          <div className="flex min-w-0 flex-col gap-8">
            <OrderSummary {...o} />
            {payment}
            <ShippingDetails {...o} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          <OrderTimeline {...o} />
          {payment}
          <OrderSummary {...o} />
          <OrderItems items={o.items} />
          <ShippingDetails {...o} />
        </div>
      )}
    </div>
  );
}
