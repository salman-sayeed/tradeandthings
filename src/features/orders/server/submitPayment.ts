"use server";

import { getCustomer } from "@/features/auth/server/session";
import { clientIp } from "@/lib/client-ip";
import { createServiceClient } from "@/lib/supabase/admin";
import { paymentSchema, type PaymentInput } from "../schemas";
import type { PaymentResult } from "../types";

/**
 * The customer sends a bKash TrxID or bank reference (TRACK-ORDER.md section 5). The number and
 * phone must match (checked inside submit_payment); the order becomes Awaiting verification.
 */
export async function submitPayment(input: unknown): Promise<PaymentResult> {
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: issue?.message ?? "Check the details and try again", field: issue?.path[0]?.toString() };
  }
  return send(parsed.data);
}

/**
 * The same, for an order opened from the account (ACCOUNT.md section 4): the browser has no
 * phone, so the server takes it from the order after checking it belongs to the signed-in account.
 */
export async function submitAccountPayment(input: Omit<PaymentInput, "phone">): Promise<PaymentResult> {
  const customer = await getCustomer();
  const number = typeof input?.number === "string" ? input.number : "";
  const { data } = customer
    ? await createServiceClient().from("orders").select("phone").eq("order_number", number.trim().toUpperCase())
        .eq("user_id", customer.userId).maybeSingle()
    : { data: null };
  if (!data) return { ok: false, message: "Could not send your payment details. Please refresh the page." };
  return submitPayment({ ...input, phone: data.phone });
}

async function send(p: { number: string; phone: string; reference: string; sender?: string }): Promise<PaymentResult> {
  const db = createServiceClient();
  const limit = await db.rpc("rate_limit_hit", { p_bucket: "payment", p_key: (await clientIp()) ?? "unknown" });
  if (limit.error || limit.data !== true) return { ok: false, message: "Too many tries. Please wait a few minutes and try again." };

  const { error } = await db.rpc("submit_payment", {
    p_order_number: p.number,
    p_phone: p.phone,
    p_reference: p.reference,
    p_sender: p.sender ?? "",
  });
  if (!error) return { ok: true };
  switch (error.message) {
    case "invalid_reference":
      return { ok: false, field: "reference", message: "Enter the TrxID or transfer reference (4 to 40 characters)" };
    case "payment_closed":
      return { ok: false, message: "This order no longer takes a payment. Please refresh the page." };
    case "no_payment_needed":
      return { ok: false, message: "This order is paid on delivery." };
    default:
      if (error.message !== "order_not_found") console.error("[submit_payment]", error.message);
      return { ok: false, message: "Could not send your payment details. Please try again." };
  }
}
