import "server-only";
import { createCustomerClient } from "@/lib/supabase/customer";
import type { Customer } from "../types";

/**
 * The signed-in customer with their profile, or null. Reads cookies: dynamic routes only
 * (/checkout, auth pages, the account route handler), never a layout or cached page.
 * A login without an active profile (staff, or a deleted account) counts as signed out.
 */
export async function getCustomer(): Promise<Customer | null> {
  const supabase = await createCustomerClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const { data: profile } = await supabase.from("profiles").select("full_name, phone").eq("user_id", claims.sub).is("deleted_at", null).maybeSingle();
  if (!profile) return null;
  return { userId: claims.sub, email: typeof claims.email === "string" ? claims.email : "", name: profile.full_name, phone: profile.phone };
}
