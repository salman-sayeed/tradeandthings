import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";

// Rate limits through rate_limit_hits (supabase/README.md, ..._customer_accounts.sql).
// Errors fail closed: a database problem never opens the door to unlimited guessing.

export type AuthBucket = "login_id" | "login_ip" | "register_ip" | "reset_email" | "reset_ip" | "password_change";

/** Under the limit? With record (default) the attempt is also counted. */
export async function underLimit(bucket: AuthBucket, key: string, record = true): Promise<boolean> {
  const { data, error } = await createServiceClient().rpc("rate_limit_hit", { p_bucket: bucket, p_key: key, p_record: record });
  return !error && data === true;
}

export async function hitCount(bucket: AuthBucket, key: string): Promise<number> {
  const { data, error } = await createServiceClient().rpc("rate_limit_count", { p_bucket: bucket, p_key: key });
  return error ? Number.MAX_SAFE_INTEGER : (data ?? 0);
}

/** Login asks for Turnstile after this many failures for the identifier or the IP (AUTH.md 4). */
export const TURNSTILE_AFTER_FAILURES = 3;
