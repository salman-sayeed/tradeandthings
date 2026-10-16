import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@/lib/supabase/proxy";

// First of three checks on /admin (docs/ADMIN.md section 1): keeps the session fresh and
// sends anyone without a two-factor (aal2) session to the login. It is only a fast redirect:
// every admin page and action checks again with requireStaff(), and the database checks aal2.
export async function proxy(request: NextRequest) {
  const { response, claims } = await refreshSession(request);
  const { pathname, search } = request.nextUrl;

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
  matcher: ["/admin", "/admin/:path*"],
};
