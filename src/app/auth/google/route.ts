import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { googleSignInUrl } from "@/features/auth/server/google";

// The Google button's link (AUTH.md section 6): starts Supabase's Google sign-in and leaves for
// Google's consent page. A plain link, so the CSP form-action rule never meets the Google host.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const url = await googleSignInUrl(request.nextUrl.searchParams.get("next"));
  redirect(url ?? "/login?error=google");
}
