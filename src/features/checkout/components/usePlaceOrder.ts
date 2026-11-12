"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { useCart } from "@/features/cart/store";
import { markJustPlaced, rememberOrder } from "@/features/orders/recent-orders";
import { saveDetails } from "../saved-details";
import { shippingSchema } from "../schemas";
import { placeOrder } from "../server/placeOrder";
import type { useCheckoutItems } from "./useCheckoutItems";
import type { useShipping } from "./useShipping";

type Options = {
  formRef: RefObject<HTMLFormElement | null>;
  checkout: ReturnType<typeof useCheckoutItems>;
  shipping: ReturnType<typeof useShipping>;
  paymentMethod: string;
  terms: boolean;
  turnstileOn: boolean;
  couponCode: string | null;
  expectedTotal: number | null;
  refreshQuote: () => void;
  /** logged in, "Save this address" ticked: the name to save it under ("" = not named yet) */
  saveAddressLabel: string | null;
};

/**
 * Place Order (CHECKOUT.md sections 8 and 9): validates with the shared Zod schema, locks,
 * sends one idempotency key per checkout visit (a double click or retry makes one order),
 * then opens /order/TT-… and removes the ordered lines from the cart.
 */
export function usePlaceOrder(o: Options) {
  const router = useRouter();
  const removeMany = useCart((s) => s.removeMany);
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const startedAt = useRef(0);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const focus = (field: string) => {
    const el = o.formRef.current?.querySelector<HTMLElement>(`#${field}, [name="${field}"]`);
    el?.focus();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const { values } = o.shipping;
    const errors: Record<string, string> = {};
    const parsed = shippingSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]);
        errors[field] ??= issue.message;
      }
    }
    if (!o.paymentMethod) errors.paymentMethod = "Choose a payment method";
    if (!o.terms) errors.acceptedTerms = "Please accept the terms to place your order";
    if (o.saveAddressLabel !== null && !o.saveAddressLabel.trim()) errors.saveAddressLabel = "Give this address a name, for example Home";
    if (Object.keys(errors).length) {
      o.shipping.setErrors(errors);
      focus(Object.keys(errors)[0]!);
      return;
    }
    if (o.expectedTotal === null || !parsed.success) return;

    setPending(true);
    setFormError(null);
    const result = await placeOrder({
      ...values,
      items: o.checkout.items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
      paymentMethod: o.paymentMethod,
      couponCode: o.couponCode ?? undefined,
      idempotencyKey,
      expectedTotal: o.expectedTotal,
      turnstileToken: token,
      website: honeypotRef.current?.value ?? "",
      fillMs: Date.now() - startedAt.current,
      acceptedTerms: true,
      saveAddressLabel: o.saveAddressLabel ?? undefined,
    }).catch(() => ({ ok: false as const, message: "Could not reach the shop. Check your connection and try again." }));

    if (result.ok) {
      const d = parsed.data;
      saveDetails({ customerName: d.customerName, phone: d.phone, email: d.email ?? "", districtId: values.districtId, areaId: values.areaId, address: d.address ?? "" });
      rememberOrder(result.orderNumber, result.phone);
      markJustPlaced(result.orderNumber);
      if (!o.checkout.isBuyNow) removeMany(o.checkout.items.map((i) => i.variantId));
      router.push(`/order/${result.orderNumber}`);
      return; // stays locked while the order page opens
    }

    setPending(false);
    setToken("");
    setAttempt((n) => n + 1); // a Turnstile token works once: get a new one
    if ("refreshQuote" in result && result.refreshQuote) o.refreshQuote();
    if ("field" in result && result.field && result.field !== "turnstile") {
      o.shipping.setErrors({ [result.field]: result.message });
      focus(result.field);
    } else {
      setFormError(result.message);
    }
  };

  return {
    submit,
    pending,
    formError,
    attempt,
    setToken,
    tokenReady: !o.turnstileOn || token !== "",
    honeypotRef,
  };
}
