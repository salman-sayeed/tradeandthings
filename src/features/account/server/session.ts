import "server-only";
import { createClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { underLimit } from "@/features/auth/server/limits";
import { getCustomer } from "@/features/auth/server/session";
import { completeProfileHref } from "@/features/auth/google";
import type { Customer, PhonedCustomer } from "@/features/auth/types";
import { clientIp } from "@/lib/client-ip";
import type { Database } from "@/lib/database.types";
import { publicEnv } from "@/lib/env";

/**
 * Every /account page (ACCOUNT.md section 9) and /checkout for a signed-in customer: the customer
 * with an active profile and a phone. Signed out: /login?next=<path>. No phone yet (a new Google
 * user, or released by staff): /complete-profile?next=<path> (AUTH.md section 6). Reads cookies,
 * so pages and actions only, never a layout or cached page.
 */
export async function requireCustomer(path: string): Promise<PhonedCustomer> {
  const customer = await getCustomer();
  if (!customer) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (!hasPhone(customer)) redirect(completeProfileHref(path));
  return customer;
}

export const hasPhone = (c: Customer): c is PhonedCustomer => typeof c.phone === "string" && c.phone.length > 0;

export type PasswordCheck = "ok" | "wrong" | "limited";

/**
 * Is this the account's current password? (password change and delete account). Signs in on a
 * throwaway client, so the browser's session is untouched, then ends that extra session. Wrong
 * answers count per account and per IP (bucket password_change, 10 minutes).
 */
export async function checkCurrentPassword(customer: Customer, password: string): Promise<PasswordCheck> {
  const ip = (await clientIp()) ?? "unknown";
  const keys = [`u:${customer.userId}`, `ip:${ip}`];
  const open = await Promise.all(keys.map((k) => underLimit("password_change", k, false)));
  if (open.includes(false)) return "limited";

  const probe = createClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await probe.auth.signInWithPassword({ email: customer.email, password });
  if (error || data.user?.id !== customer.userId) {
    await Promise.all(keys.map((k) => underLimit("password_change", k)));
    return "wrong";
  }
  await probe.auth.signOut({ scope: "local" });
  return "ok";
}
