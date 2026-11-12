"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { initiateCheckout } from "@/features/analytics/track";
import { lineStatus } from "@/features/cart/cart-lines";
import { CartEmpty } from "@/features/cart/components/CartEmpty";
import { Turnstile } from "@/components/ui/Turnstile";
import { normalizePhone } from "../schemas";
import type { CheckoutAddress, DistrictOption, PaymentMethodOption } from "../types";
import { CouponBox } from "./CouponBox";
import { MobileTotalBar } from "./MobileTotalBar";
import { OrderReview } from "./OrderReview";
import { OrderSummary } from "./OrderSummary";
import { PaymentMethods } from "./PaymentMethods";
import { PlaceOrderButton } from "./PlaceOrderButton";
import { SaveAddressBox } from "./SaveAddressBox";
import { SavedAddressPicker } from "./SavedAddressPicker";
import { ShippingForm } from "./ShippingForm";
import { TermsCheckbox } from "./TermsCheckbox";
import { addressFill, preferredAddress, useAddressChoice } from "./useAddressChoice";
import { useCheckoutItems } from "./useCheckoutItems";
import { usePlaceOrder } from "./usePlaceOrder";
import { useQuote } from "./useQuote";
import { useShipping, type ProfilePrefill } from "./useShipping";

export type CheckoutPageProps = {
  districts: DistrictOption[];
  paymentMethods: PaymentMethodOption[];
  /** null when the bot check is switched off (emergency setting) */
  turnstileSiteKey: string | null;
  /** Buy Now: only this variant, the cart untouched */
  buyVariantId: string | null;
  /** Logged in: name, phone and email prefill the form (still editable). null for guests. */
  profile: ProfilePrefill | null;
  /** Logged in: saved addresses, default first (ACCOUNT.md section 7). Empty for guests. */
  savedAddresses: CheckoutAddress[];
};

/** /checkout (CHECKOUT.md): two columns from 1024 px, one column and a sticky total bar below. */
export function CheckoutPage({ districts, paymentMethods, turnstileSiteKey, buyVariantId, profile, savedAddresses }: CheckoutPageProps) {
  const checkout = useCheckoutItems(buyVariantId);
  const preferred = preferredAddress(savedAddresses);
  const shipping = useShipping(profile, preferred ? addressFill(preferred) : null);
  const choice = useAddressChoice(savedAddresses, profile, shipping.fill);
  const [paymentMethod, setPaymentMethod] = useState(paymentMethods[0]?.code ?? "");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [terms, setTerms] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const { values } = shipping;
  const items = checkout.items;
  const phone = normalizePhone(values.phone);
  const quoteRequest = useMemo(
    () =>
      items.length
        ? {
            items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
            districtId: values.districtId && values.areaId ? Number(values.districtId) : null,
            areaId: values.districtId && values.areaId ? Number(values.areaId) : null,
            couponCode: appliedCoupon,
            phone: appliedCoupon ? phone : null, // only matters for per-phone coupon limits
          }
        : null,
    [items, values.districtId, values.areaId, appliedCoupon, phone],
  );
  const quote = useQuote(checkout.ready ? quoteRequest : null);

  const byId = new Map((quote.quote?.lines ?? []).map((l) => [l.variantId, l]));
  const lines = items.map((i) => ({ variantId: i.variantId, qty: i.qty, data: byId.get(i.variantId), status: lineStatus(i.qty, byId.get(i.variantId)) }));
  const quoteFresh = quote.status === "ready" && !!quote.quote;
  const linesOk = quoteFresh && lines.every((l) => l.status.problem === null);
  const couponResult = quote.quote?.coupon ?? null;
  const method = paymentMethods.find((m) => m.code === paymentMethod);

  // InitiateCheckout / begin_checkout once per visit, with the server's first quote (prices, SKUs)
  const checkoutTracked = useRef(false);
  useEffect(() => {
    const q = quote.quote;
    if (checkoutTracked.current || quote.status !== "ready" || !q || q.lines.length === 0) return;
    checkoutTracked.current = true;
    const qtyOf = new Map(items.map((i) => [i.variantId, i.qty]));
    initiateCheckout(
      q.lines.map((l) => ({ id: l.sku, name: l.name, price: l.unitPrice, qty: qtyOf.get(l.variantId) ?? 1 })),
      q.subtotal,
    );
  }, [quote.status, quote.quote, items]);

  // A coupon the server refuses is dropped (so it is not re-sent), keeping its message.
  const [couponNote, setCouponNote] = useState<string | null>(null);
  useEffect(() => {
    if (quote.status === "ready" && appliedCoupon && couponResult && !couponResult.valid) {
      setCouponNote(couponResult.message);
      setAppliedCoupon(null);
    }
  }, [quote.status, appliedCoupon, couponResult]);
  const couponMessage =
    appliedCoupon && couponResult?.valid && quote.status === "ready"
      ? { text: couponResult.message, valid: true }
      : (shipping.errors.coupon ?? couponNote)
        ? { text: (shipping.errors.coupon ?? couponNote)!, valid: false }
        : null;

  const place = usePlaceOrder({
    formRef, checkout, shipping, paymentMethod, terms, turnstileOn: !!turnstileSiteKey,
    couponCode: couponResult?.valid ? couponResult.code : null,
    expectedTotal: quote.quote?.total ?? null,
    refreshQuote: quote.refresh,
    saveAddressLabel: choice.saveLabel,
  });
  const canPlace = linesOk && quote.quote?.deliveryCharge != null && terms && !!method && place.tokenReady;

  if (!checkout.ready) return <div className="container-page min-h-[60vh] py-8" aria-busy />;
  if (items.length === 0) {
    return (
      <div className="container-page py-8">
        <CartEmpty continueHref="/" />
      </div>
    );
  }

  return (
    <form id="checkout-form" ref={formRef} noValidate onSubmit={place.submit}
      className="container-page grid gap-8 pb-28 pt-4 lg:grid-cols-[3fr_2fr] lg:pb-12">
      <div className="flex min-w-0 flex-col gap-8">
        <OrderReview lines={lines} loading={quote.status === "loading" || quote.status === "idle"}
          onQtyChange={(id, qty) => checkout.setQty(id, Math.min(qty, lineStatus(qty, byId.get(id)).maxQty || qty))}
          onRemove={checkout.remove} />
        {quote.status === "error" ? (
          <p role="alert" className="text-sm text-danger">
            Could not load the latest prices.{" "}
            <button type="button" onClick={quote.refresh} className="min-h-11 underline">Try again</button>
          </p>
        ) : null}
        <ShippingForm values={values} errors={shipping.errors} districts={districts} areas={shipping.areas}
          areasLoading={shipping.areasLoading} onChange={shipping.onChange}
          picker={savedAddresses.length ? <SavedAddressPicker addresses={savedAddresses} selected={choice.selected} onSelect={choice.select} /> : null}
          saveBox={choice.showSave ? (
            <SaveAddressBox checked={choice.save} label={choice.label} error={shipping.errors.saveAddressLabel}
              onChecked={choice.setSave} onLabel={(v) => { choice.setLabel(v); shipping.clearError("saveAddressLabel"); }} />
          ) : null} />
      </div>

      <div className="flex min-w-0 flex-col gap-8 lg:sticky lg:top-[calc(var(--navbar-h)+16px)] lg:self-start">
        <PaymentMethods methods={paymentMethods} value={paymentMethod} error={shipping.errors.paymentMethod}
          onChange={(code) => { setPaymentMethod(code); shipping.clearError("paymentMethod"); }} />
        <CouponBox input={couponInput} applied={appliedCoupon} checking={!!appliedCoupon && quote.status === "loading"}
          message={couponMessage}
          onInput={(v) => { setCouponInput(v); setCouponNote(null); shipping.clearError("coupon"); }}
          onApply={() => { setCouponNote(null); setAppliedCoupon(couponInput.trim().toUpperCase() || null); }}
          onRemove={() => { setAppliedCoupon(null); setCouponInput(""); }} />
        <OrderSummary subtotal={quote.quote?.subtotal ?? null} deliveryCharge={quote.quote?.deliveryCharge ?? null}
          discount={quote.quote?.discount ?? 0} total={quote.quote?.total ?? null}
          paysNow={!!method?.needsPaymentProof} loading={quote.status === "loading"} />
        <TermsCheckbox checked={terms} error={shipping.errors.acceptedTerms}
          onChange={(v) => { setTerms(v); shipping.clearError("acceptedTerms"); }} />
        {/* Honeypot (CHECKOUT.md 9): hidden from people and screen readers; bots fill it. */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>Website<input ref={place.honeypotRef} name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
        </div>
        {turnstileSiteKey ? <Turnstile key={place.attempt} siteKey={turnstileSiteKey} onToken={place.setToken} /> : null}
        {place.formError ? <p role="alert" className="text-sm text-danger">{place.formError}</p> : null}
        {!linesOk && quoteFresh ? <p className="text-sm text-danger">Remove or fix the flagged items to continue.</p> : null}
        <PlaceOrderButton disabled={!canPlace} pending={place.pending} className="max-lg:hidden" />
      </div>
      <MobileTotalBar total={quote.quote?.deliveryCharge != null ? quote.quote.total : null} disabled={!canPlace} pending={place.pending} />
    </form>
  );
}
