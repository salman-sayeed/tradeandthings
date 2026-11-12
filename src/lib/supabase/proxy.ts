import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ACCOUNT_MARKER, customerCookieOptions, withPersistence } from "@/lib/customer-cookies";
import type { Database } from "@/lib/database.types";
import { publicEnv } from "@/lib/env";

/**
 * For src/proxy.ts only: refreshes the Supabase session cookies on the way through and
 * returns the verified token claims (null when signed out or the session has ended).
 */
export async function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
        },
      },
    },
  );
  const { data } = await supabase.auth.getClaims();
  return { response, claims: data?.claims ?? null };
}

/**
 * For src/proxy.ts only, on the shop's account routes and /checkout: refreshes the CUSTOMER
 * session (its own cookie name, docs/layouts/AUTH.md). Never touches the staff session.
 */
export async function refreshCustomerSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const marker = request.cookies.get(ACCOUNT_MARKER)?.value;
  const supabase = createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: customerCookieOptions(),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, withPersistence(options, marker));
          for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
        },
      },
    },
  );
  await supabase.auth.getClaims();
  return response;
}
