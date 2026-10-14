// Pure staff-access rules (docs/ADMIN.md section 2). No imports, so `npm test` runs it directly.
// session.ts applies the result; the database checks role and aal2 again (RLS).

export type StaffRole = "admin" | "system_admin";

/** The parts of the Supabase access token this file reads. */
export type SessionClaims = {
  aal?: string;
  amr?: { method: string; timestamp: number }[];
};

export type StaffRecord = { active: boolean; roles: string[] };

export type AccessResult =
  | "ok"
  | "login" // no session
  | "expired" // signed in more than 8 hours ago: sign out
  | "verify" // password only (aal1): needs the authenticator code
  | "not_staff" // no active staff row with an admin role: sign out
  | "forbidden"; // staff, but the page needs System Admin

/** An admin session ends 8 hours after sign-in, however active (ADMIN.md section 2). */
export const MAX_SESSION_SECONDS = 8 * 60 * 60;

const ADMIN_ROLES: readonly string[] = ["admin", "system_admin"];

/** Seconds since epoch of the first sign-in step of this session, from the `amr` claim. */
export function signedInAt(claims: SessionClaims): number | null {
  const times = (claims.amr ?? []).map((entry) => entry.timestamp).filter(Number.isFinite);
  return times.length ? Math.min(...times) : null;
}

/** Session checks shared by pages, server actions and the verify step. */
export function checkSession(claims: SessionClaims | null, nowSeconds: number): "ok" | "login" | "expired" {
  if (!claims) return "login";
  const start = signedInAt(claims);
  // No sign-in time means a token we did not expect: treat it as expired.
  if (start === null || nowSeconds - start > MAX_SESSION_SECONDS) return "expired";
  return "ok";
}

export function isActiveAdmin(staff: StaffRecord | null): boolean {
  return !!staff && staff.active && staff.roles.some((role) => ADMIN_ROLES.includes(role));
}

/**
 * Decide whether this request may use an admin page or action.
 * `required` is "any" (Admin or System Admin) or "system_admin".
 */
export function decideAccess(input: {
  claims: SessionClaims | null;
  staff: StaffRecord | null;
  required: "any" | "system_admin";
  nowSeconds: number;
}): AccessResult {
  const session = checkSession(input.claims, input.nowSeconds);
  if (session !== "ok") return session;
  if (input.claims?.aal !== "aal2") return "verify";
  if (!isActiveAdmin(input.staff)) return "not_staff";
  if (input.required === "system_admin" && !input.staff?.roles.includes("system_admin")) return "forbidden";
  return "ok";
}

export const DEFAULT_ADMIN_PATH = "/admin/orders";

/**
 * The `next` path after login: same-site /admin pages only (never the login pages, never
 * another host such as //evil.example or /\evil.example), otherwise /admin/orders.
 */
export function safeNextPath(next: unknown): string {
  if (typeof next !== "string" || next.length > 512) return DEFAULT_ADMIN_PATH;
  if (!/^\/admin(\/|\?|$)/.test(next) || next.includes("\\") || next.includes("//")) return DEFAULT_ADMIN_PATH;
  let url: URL;
  try {
    url = new URL(next, "http://same.invalid");
  } catch {
    return DEFAULT_ADMIN_PATH;
  }
  if (url.origin !== "http://same.invalid") return DEFAULT_ADMIN_PATH;
  if (url.pathname === "/admin/login" || url.pathname.startsWith("/admin/login/")) return DEFAULT_ADMIN_PATH;
  if (!/^\/admin(\/|$)/.test(url.pathname)) return DEFAULT_ADMIN_PATH;
  return url.pathname + url.search;
}
