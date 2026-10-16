// Pure staff-access rules (docs/ADMIN.md section 2). No imports, so `npm test` runs it directly.
// session.ts applies the result; the database checks role and aal2 again (RLS).

export type StaffRole = "admin" | "system_admin";

/** The parts of the Supabase access token this file reads. */
export type SessionClaims = {
  aal?: string;
  iat?: number; // seconds since epoch the token was issued
};

/** `sessionsRevokedAt`: seconds since epoch of the last forced logout (staff.sessions_revoked_at). */
export type StaffRecord = { active: boolean; roles: string[]; sessionsRevokedAt?: number | null };

export type AccessResult =
  | "ok"
  | "login" // no session
  | "revoked" // token issued before a System Admin logged this person out: sign out
  | "verify" // password only (aal1): needs the authenticator code
  | "not_staff" // no active staff row with an admin role: sign out
  | "forbidden"; // staff, but the page needs System Admin

// Sessions have no time limit (decided Oct 16, ADMIN.md section 2). A System Admin ends them
// with log_out_staff / log_out_all_staff, which set sessions_revoked_at.

const ADMIN_ROLES: readonly string[] = ["admin", "system_admin"];

/**
 * True when this token predates the person's last forced logout. A token without `iat` is not
 * one we expect, so it counts as revoked once any logout happened. Same rule as private.has_role.
 */
export function isRevoked(claims: SessionClaims, staff: StaffRecord | null): boolean {
  const revokedAt = staff?.sessionsRevokedAt;
  if (revokedAt == null) return false;
  return !(typeof claims.iat === "number" && claims.iat > revokedAt);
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
}): AccessResult {
  if (!input.claims) return "login";
  if (input.claims.aal !== "aal2") return "verify";
  if (!isActiveAdmin(input.staff)) return "not_staff";
  if (isRevoked(input.claims, input.staff)) return "revoked";
  if (input.required === "system_admin" && !input.staff?.roles.includes("system_admin")) return "forbidden";
  return "ok";
}

export const DEFAULT_ADMIN_PATH = "/admin";

/**
 * The `next` path after login: same-site /admin pages only (never the login pages, never
 * another host such as //evil.example or /\evil.example), otherwise the dashboard /admin.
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
