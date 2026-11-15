import "server-only";
import { cookies } from "next/headers";
import { CUSTOMER_AUTH_COOKIE } from "@/lib/customer-cookies";
import { createServiceClient } from "@/lib/supabase/admin";
import { clearAccountMarker, createCustomerClient, setAccountMarker } from "@/lib/supabase/customer";
import { publicEnv } from "@/lib/env";
import { afterSignIn, googleSignInDecision, type LoginError } from "../google";
import { safeNext } from "../schemas";

// Google login (docs/layouts/AUTH.md sections 6 and 7). Called by the thin route handlers
// /auth/google (start) and /auth/callback (finish). Customer session only (sb-tt-customer).

/** Where to go after Google: kept in a short httpOnly cookie, so the redirect URL stays fixed. */
const NEXT_COOKIE = "tt-oauth-next";

/** Start: the Google consent URL, or null when Supabase refuses (provider off, misconfigured). */
export async function googleSignInUrl(next: unknown): Promise<string | null> {
  const store = await cookies();
  store.set(NEXT_COOKIE, safeNext(next), {
    path: "/auth", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600,
  });
  const supabase = await createCustomerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/auth/callback`,
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("[google] start:", error?.code ?? error?.message ?? "no url");
    return null;
  }
  return data.url;
}

type Finish = { redirect: string };
const refused = (code: LoginError): Finish => ({ redirect: `/login?error=${code}` });

/**
 * Finish: exchange the code, then apply the rules. Staff are refused like /login; a Google
 * identity that Supabase linked into a password account is removed again and the person is told
 * to use their password (never merged); a first-time Google user gets a profile with no phone and
 * goes to /complete-profile. Every refusal leaves no session behind.
 */
export async function finishGoogleSignIn(code: string | null): Promise<Finish> {
  const store = await cookies();
  const next = store.get(NEXT_COOKIE)?.value;
  store.delete({ name: NEXT_COOKIE, path: "/auth" });
  if (!code) return refused("google");

  // Remember me is on for Google, as for a new registration (AUTH.md assumption).
  await setAccountMarker(true);
  const supabase = await createCustomerClient("1");
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user || !data.session) {
    await clearAccountMarker();
    console.warn("[google] exchange:", error?.code ?? error?.message);
    return refused("google");
  }
  const user = data.user;
  const service = createServiceClient();

  const { data: isStaff, error: staffError } = await service.rpc("is_staff_login", { p_user_id: user.id });
  const providers = (user.identities ?? []).map((i) => i.provider);
  const decision = staffError ? "staff" : googleSignInDecision({ providers, isStaff: !!isStaff });

  if (decision !== "ok") {
    await endSession(user.id, sessionId(data.session.access_token));
    return refused(decision === "linked" ? "google_linked" : "login");
  }

  const { data: profile } = await service.from("profiles").select("phone, deleted_at").eq("user_id", user.id).maybeSingle();
  if (profile?.deleted_at) {
    await endSession(user.id, sessionId(data.session.access_token));
    return refused("login");
  }
  if (!profile) {
    const meta = user.user_metadata ?? {};
    const name = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : "";
    const { error: createError } = await service.rpc("create_google_profile", { p_user_id: user.id, p_full_name: name });
    if (createError) {
      console.error("[google] profile:", createError.message);
      await endSession(user.id, sessionId(data.session.access_token));
      return refused(createError.message.includes("not_google") ? "google_linked" : "login");
    }
  }
  return { redirect: afterSignIn(profile?.phone ?? null, next) };
}

/** The session id inside the access token (claim session_id), so only this session is ended. */
function sessionId(accessToken: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(accessToken.split(".")[1] ?? "", "base64url").toString("utf8"));
    return typeof payload.session_id === "string" ? payload.session_id : null;
  } catch {
    return null;
  }
}

/** Refuse: remove a linked Google identity (database), end this session and clear the cookies. */
async function endSession(userId: string, session: string | null) {
  const service = createServiceClient();
  const { error } = await service.rpc("refuse_google_sign_in", {
    p_user_id: userId,
    p_session_id: session ?? "00000000-0000-0000-0000-000000000000",
  });
  if (error) console.error("[google] refuse:", error.message);
  const supabase = await createCustomerClient();
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  const store = await cookies();
  for (const c of store.getAll()) if (c.name.startsWith(CUSTOMER_AUTH_COOKIE)) store.delete(c.name);
  await clearAccountMarker();
}
