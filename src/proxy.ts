import { NextResponse, type NextRequest } from "next/server";
import { appMode, isAdminPath, routeFor } from "@/lib/app-mode";
import { refreshCustomerSession, refreshSession } from "@/lib/supabase/proxy";

// First of three checks on /admin (docs/ADMIN.md section 1): keeps the session fresh and
// sends anyone without a two-factor (aal2) session to the login. It is only a fast redirect:
// every admin page and action checks again with requireStaff(), and the database checks aal2.
//
// Before that, the deployment split (docs/SPEC.md section 4): the shop answers 404 for admin
// paths, the admin serves them only on ADMIN_HOST. Other paths never reach the proxy, so shop
// pages stay cached; the admin project redirects them to /admin in next.config.ts.
//
// The shop's account routes and /checkout (CUSTOMER_PATHS) only refresh the customer session,
// which has its own cookie (docs/layouts/AUTH.md). Cached pages never reach the proxy.
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!isAdminPath(pathname)) return refreshCustomerSession(request);

  // The Host header as the visitor sent it (nextUrl.hostname can be the server's own name).
  const host = (request.headers.get("host") ?? "").replace(/:\d+$/, "");
  if (routeFor(appMode(), process.env.ADMIN_HOST, host, pathname) === "not_found") {
    return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  if (pathname !== "/admin" && !pathname.startsWith("/admin/")) return NextResponse.next();

  const { response, claims } = await refreshSession(request);

  // The login form and the email link step (invite or reset) work without a session.
  if (pathname === "/admin/login" || pathname === "/admin/login/set-password") return response;
  const onVerify = pathname === "/admin/login/verify";

  let target: string | null = null;
  if (!claims) target = "/admin/login";
  else if (!onVerify && claims.aal !== "aal2") target = "/admin/login/verify";
  if (!target) return response;

  const url = new URL(target, request.url);
  if (!onVerify) url.searchParams.set("next", pathname + search);
  const redirect = NextResponse.redirect(url);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // Keep in step with ADMIN_PATHS and CUSTOMER_PATHS in src/lib/app-mode.ts (a matcher must be a literal).
  matcher: [
    "/admin", "/admin/:path*", "/api/cron/:path*", "/admin-sw.js", "/admin.webmanifest",
    "/login", "/register", "/forgot-password", "/reset-password", "/complete-profile", "/auth/:path*", "/checkout",
    "/account", "/account/:path*", "/api/account/:path*",
  ],
};
