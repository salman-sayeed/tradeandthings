import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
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
 * The checkout bot check's switch (setting checkout.turnstile_enabled, staff-only). Off by
 * default (decided Oct 21): Turnstile guards the admin login only. On only when the switch is
 * on AND the shop has both Turnstile keys; if the setting cannot be read, the check stays on.
 */
export async function isTurnstileEnabled(): Promise<boolean> {
  if (!publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY || !serverEnv.TURNSTILE_SECRET_KEY) return false;
  const { data, error } = await createServiceClient()
    .from("settings")
    .select("value")
    .eq("key", "checkout.turnstile_enabled")
    .maybeSingle();
  if (error) return true;
  return data?.value === true;
}
