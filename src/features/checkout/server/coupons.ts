import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";

// Coupon rules live in quote_order and place_order (CHECKOUT.md section 7). Here: the per-IP
// limit on unknown codes, so codes cannot be guessed. Valid codes never count, so re-quoting
// with an applied coupon (quantity or area changes) is never limited.

/** May this IP have a coupon checked? False when over the limit (or the database is down). */
export async function couponCheckAllowed(ip: string | null): Promise<boolean> {
  const { data, error } = await createServiceClient().rpc("rate_limit_hit", {
    p_bucket: "coupon", p_key: ip ?? "unknown", p_record: false,
  });
  if (error) console.error("[coupon rate limit]", error.message);
  return !error && data === true;
}

/** Count one refused code against this IP. */
export async function recordFailedCoupon(ip: string | null): Promise<void> {
  const { error } = await createServiceClient().rpc("rate_limit_hit", { p_bucket: "coupon", p_key: ip ?? "unknown" });
  if (error) console.error("[coupon rate limit]", error.message);
}
