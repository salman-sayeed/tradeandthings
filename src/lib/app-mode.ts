// Deployment split (docs/SPEC.md section 4): one repo, two Vercel projects. APP_MODE is "shop",
// "admin" or unset (development: both halves on localhost). ADMIN_HOST is the admin address
// without https://, for example sysadmin.tradeandthings.com.
// No imports, so src/proxy.ts, next.config.ts and `npm test` can all use it.

export type AppMode = "shop" | "admin" | null;

export function appMode(value = process.env.APP_MODE): AppMode {
  return value === "shop" || value === "admin" ? value : null;
}

/** Paths that belong to the admin project. The shop answers 404 for them. */
export const ADMIN_PATHS = ["/admin", "/api/cron", "/admin-sw.js", "/admin.webmanifest"];
/** Shop routes where src/proxy.ts refreshes the customer session (docs/layouts/AUTH.md). */
export const CUSTOMER_PATHS = ["/login", "/register", "/forgot-password", "/reset-password", "/complete-profile", "/auth", "/checkout", "/account", "/api/account"];
/** Served by both projects. */
export const SHARED_PATHS = ["/api/health", "/_next", "/favicon.ico", "/brand"];

const under = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
export const isAdminPath = (pathname: string) => ADMIN_PATHS.some((p) => under(pathname, p));

export type RouteDecision = "pass" | "not_found";

/**
 * The proxy's check for admin paths (the only paths it runs on, so shop pages stay cached and
 * cost no function call). The shop refuses them; the admin serves them on ADMIN_HOST only.
 * The cron is exempt from the host check: Vercel calls it on the project's own deployment
 * address, and the route checks CRON_SECRET itself.
 */
export function routeFor(mode: AppMode, adminHost: string | undefined, host: string, pathname: string): RouteDecision {
  if (mode === "shop") return "not_found";
  if (mode === "admin" && adminHost && host.toLowerCase() !== adminHost.toLowerCase() && !under(pathname, "/api/cron")) {
    return "not_found";
  }
  return "pass";
}

/**
 * Admin project only, applied by next.config.ts at the edge (no function call): every path
 * that is not an admin or shared path redirects to /admin (`/` gets its own rule).
 */
export const ADMIN_REDIRECT_SOURCE = `/:path((?!(?:${[...ADMIN_PATHS, ...SHARED_PATHS]
  .map((p) => p.slice(1).replace(/[.]/g, "\\."))
  .join("|")})(?:/|$)).+)`;

/**
 * The admin address for links in staff emails and push alerts: https://ADMIN_HOST, or the
 * site address in development (both halves on one host).
 */
export function adminUrl(path = ""): string {
  const host = process.env.ADMIN_HOST;
  const base = host ? `https://${host}` : (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
  return `${base.replace(/\/$/, "")}${path}`;
}
