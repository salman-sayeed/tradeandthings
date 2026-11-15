"use server";

import { after } from "next/server";
import { siteConfig } from "@/config/site";
import { notifyNewOrder } from "@/features/admin/alerts/server/push";
import { getCustomer } from "@/features/auth/server/session";
import { sendOrderConfirmation } from "@/features/orders/server/sendOrderConfirmation";
import { clientIp } from "@/lib/client-ip";
import { createServiceClient } from "@/lib/supabase/admin";
import { createCustomerClient } from "@/lib/supabase/customer";
import { verifyTurnstile } from "@/lib/turnstile";
import { placeOrderSchema } from "../schemas";
import type { PlaceOrderResult } from "../types";
import { botSignal, turnstileDecision } from "./antiFraud";
import { isTurnstileEnabled } from "./getCheckoutSettings";
import { errorCode, GENERIC_ERROR, orderErrorMessage } from "./orderErrors";

/**
 * Place Order (CHECKOUT.md section 9), in this order: Zod, honeypot and fill time, Turnstile,
 * then ONE call to place_order, which re-checks and recalculates everything in one transaction.
 * The staff alert and the customer's confirmation email run after the response is sent.
 */
export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: issue?.message ?? GENERIC_ERROR, field: issue?.path[0]?.toString() };
  }
  const p = parsed.data;

  const bot = botSignal(p);
  if (bot) {
    console.warn("[placeOrder] rejected:", bot);
    return bot === "too_fast"
      ? { ok: false, message: "Please check your details, then place the order again." }
      : { ok: false, message: GENERIC_ERROR };
  }

  const ip = await clientIp();
  const check = await turnstileDecision(await isTurnstileEnabled(), () => verifyTurnstile(p.turnstileToken, ip));
  if (!check.allowed) {
    return { ok: false, field: "turnstile", message: "We could not confirm you are not a robot. Please try again." };
  }

  // Logged in: the order also belongs to the account (part C lists it). Guests stay guests.
  const customer = await getCustomer();
  // Safety net behind the /checkout redirect (AUTH.md section 6): an account without a phone
  // adds one first. Guests are unaffected.
  if (customer && !customer.phone) {
    return { ok: false, message: "Please add your phone number to your account first, then place the order." };
  }

  const { data, error } = await createServiceClient().rpc("place_order", {
    p: {
      items: p.items.map((i) => ({ variant_id: Number(i.variantId), qty: i.qty })),
      customer_name: p.customerName,
      phone: p.phone,
      email: p.email ?? null,
      district_id: p.districtId,
      area_id: p.areaId,
      address: p.address ?? null,
      note: p.note ?? null,
      payment_method: p.paymentMethod,
      coupon_code: p.couponCode ?? null,
      ip,
      idempotency_key: p.idempotencyKey,
      expected_total: p.expectedTotal,
      unverified: check.unverified,
      channel: "website",
      user_id: customer?.userId ?? null,
    },
  });
  if (error) {
    const code = errorCode(error.message);
    if (!["cart_problems", "price_changed", "coupon_invalid", "out_of_stock", "rate_limited"].includes(code)) {
      console.error("[place_order]", error.message);
    }
    return orderErrorMessage(code, error.details || null, siteConfig.contact.phone);
  }

  const result = data as { order_number: string; duplicate: boolean };
  // "Save this address" (ACCOUNT.md section 7): only once the order exists, with the customer's
  // own session (RLS, limit of 2 in the database). A failure here never fails the order.
  if (customer && p.saveAddressLabel && !result.duplicate) {
    const supabase = await createCustomerClient();
    const { error: saveError } = await supabase.from("customer_addresses").insert({
      user_id: customer.userId, label: p.saveAddressLabel, full_name: p.customerName, phone: p.phone,
      district_id: p.districtId, area_id: p.areaId, address: p.address ?? null,
    });
    if (saveError) console.warn("[placeOrder] address not saved:", saveError.message);
  }
  // A repeated idempotency key returns the first order and alerts nobody twice.
  if (!result.duplicate) {
    after(() => notifyNewOrder(result.order_number));
    if (p.email) after(() => sendOrderConfirmation(result.order_number));
  }
  return { ok: true, orderNumber: result.order_number, phone: p.phone };
}
