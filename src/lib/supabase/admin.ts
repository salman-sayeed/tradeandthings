import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";

/**
 * Trusted server client (the database sees role 'service_role').
 * Use ONLY for the functions granted to the server: place_order, quote_order,
 * submit_payment, get_customer_order, expire_unpaid_orders, staff login checks
 * (supabase/README.md), the new-order push sender (reads push_subscriptions), and the Staff
 * screen's invite (Auth admin API: inviteUserByEmail). It bypasses RLS, so never use it to
 * read data for a page and never pass anything from it to the browser except the exact fields
 * the page needs.
 */
export function createServiceClient() {
  return createClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, serverEnv.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
