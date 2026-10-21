import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import type { PaymentMethodOption } from "../types";

/** Enabled payment methods in their admin order (CHECKOUT.md section 6). Data, never code. */
export async function getPaymentMethods(): Promise<PaymentMethodOption[]> {
  const { data, error } = await createPublicClient()
    .from("payment_methods")
    .select("code, label, needs_payment_proof")
    .eq("enabled", true)
    .order("sort_order");
  if (error) {
    console.error("[getPaymentMethods]", error.message);
    return [];
  }
  return data.map((m) => ({ code: m.code, label: m.label, needsPaymentProof: m.needs_payment_proof }));
}

/**
 * The checkout bot check's emergency switch (setting checkout.turnstile_enabled, staff-only).
 * Fails closed: if the setting cannot be read, the check stays on.
 */
export async function isTurnstileEnabled(): Promise<boolean> {
  const { data, error } = await createServiceClient()
    .from("settings")
    .select("value")
    .eq("key", "checkout.turnstile_enabled")
    .maybeSingle();
  if (error || !data) return true;
  return data.value !== false;
}
