import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { ACCOUNT_MARKER, customerCookieOptions, markerCookie, withPersistence, type MarkerValue } from "@/lib/customer-cookies";
import { publicEnv } from "@/lib/env";

/**
 * The CUSTOMER session client (docs/layouts/AUTH.md): its own cookie name, never the staff
 * session. For the auth actions, /checkout, the account route handler and (part C) /account
 * only. It reads cookies, so never use it in a layout or a cached shop page (CLAUDE.md rule 6).
 */
export async function createCustomerClient(persistence?: MarkerValue) {
  const store = await cookies();
  return createServerClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: customerCookieOptions(),
    cookies: {
      getAll() {
        return store.getAll();
      },
      setAll(cookiesToSet) {
        // A sign-in passes its Remember me choice; later refreshes read it from the marker.
        const marker = persistence ?? store.get(ACCOUNT_MARKER)?.value;
        try {
          for (const { name, value, options } of cookiesToSet) store.set(name, value, withPersistence(options, marker));
        } catch {
          // Server Component: cookies are read-only there; the proxy refreshes on these routes.
        }
      },
    },
  });
}

/** Set before signing in, so the session cookies get the right lifetime (Remember me). */
export async function setAccountMarker(remember: boolean) {
  const { name, value, options } = markerCookie(remember);
  (await cookies()).set(name, value, options);
}

export async function clearAccountMarker() {
  (await cookies()).delete(ACCOUNT_MARKER);
}
