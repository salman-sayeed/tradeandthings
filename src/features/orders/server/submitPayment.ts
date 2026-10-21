"use server";

import { clientIp } from "@/lib/client-ip";
import { createServiceClient } from "@/lib/supabase/admin";
import { paymentSchema } from "../schemas";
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
  const p = parsed.data;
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
