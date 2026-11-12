// Customer session cookies (docs/layouts/AUTH.md section 1). No imports, so the proxy, server
// code, client components and `npm test` can all use it.
//
// The customer session has its own cookie name, so it never mixes with the staff session (both
// run on localhost in development) and the admin never reads it. The auth cookies are httpOnly;
// the browser only sees ACCOUNT_MARKER, which says "someone may be signed in" so the navbar asks
// the server for the name. Guests carry no marker and cause no request.

export const CUSTOMER_AUTH_COOKIE = "sb-tt-customer";
/** "1" = remember me (long-lived cookies), "s" = session cookies that end with the browser. */
export const ACCOUNT_MARKER = "tt-account";
export type MarkerValue = "1" | "s";

const LONG_MAX_AGE = 400 * 24 * 60 * 60; // the browser maximum, as @supabase/ssr uses

type CookieOptions = { maxAge?: number; expires?: Date; [key: string]: unknown };

export function customerCookieOptions(production = process.env.NODE_ENV === "production") {
  return { name: CUSTOMER_AUTH_COOKIE, path: "/", sameSite: "lax" as const, httpOnly: true, secure: production };
}

/**
 * Remember me off: drop the lifetime so the browser deletes the cookie when it closes. A cookie
 * being deleted (maxAge 0 or an expiry in the past) keeps its lifetime, or it would not be deleted.
 */
export function withPersistence<T extends CookieOptions>(options: T, marker: string | undefined): T {
  if (marker !== "s") return options;
  if (options.maxAge === 0 || (options.expires && options.expires.getTime() <= Date.now())) return options;
  const { maxAge: _maxAge, expires: _expires, ...rest } = options;
  return rest as T;
}

export function markerCookie(remember: boolean, production = process.env.NODE_ENV === "production") {
  const value: MarkerValue = remember ? "1" : "s";
  return {
    name: ACCOUNT_MARKER,
    value,
    options: { path: "/", sameSite: "lax" as const, httpOnly: false, secure: production, ...(remember ? { maxAge: LONG_MAX_AGE } : {}) },
  };
}

/** For client components: is the marker present in document.cookie? */
export function hasAccountMarker(cookieHeader: string): boolean {
  return cookieHeader.split(";").some((c) => c.trim().startsWith(`${ACCOUNT_MARKER}=`));
}
