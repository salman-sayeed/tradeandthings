// Google sign-in rules (docs/layouts/AUTH.md sections 6 and 7). Pure, so `npm test` covers them.
import { safeNext } from "./schemas.ts";

/**
 * What /auth/callback does with a fresh Google session:
 * - "staff": a staff email. Refused with the /login message, no session left.
 * - "linked": the login also has another identity (an email/password account that Supabase linked
 *   Google into automatically, since that cannot be switched off). Google is removed again and the
 *   person is told to log in with email and password. Never merged.
 * - "ok": a Google-only login: sign in (and create the profile on the first visit).
 */
export type GoogleDecision = "staff" | "linked" | "ok";

export function googleSignInDecision(input: { providers: string[]; isStaff: boolean }): GoogleDecision {
  if (input.isStaff) return "staff";
  if (!input.providers.includes("google")) return "linked"; // not a Google login at all: refuse
  if (input.providers.some((p) => p !== "google")) return "linked";
  return "ok";
}

/** Where a signed-in customer goes next: the phone step while the profile has no phone. */
export function afterSignIn(phone: string | null, next: unknown): string {
  const target = safeNext(next);
  return phone ? target : completeProfileHref(target);
}

export function completeProfileHref(next: string): string {
  const target = safeNext(next);
  return target === "/account" ? "/complete-profile" : `/complete-profile?next=${encodeURIComponent(target)}`;
}

/** /login?error=… values the callback may send. Fixed codes, never text from the URL. */
export const LOGIN_ERRORS = ["google_linked", "google", "login"] as const;
export type LoginError = (typeof LOGIN_ERRORS)[number];
export const isLoginError = (v: unknown): v is LoginError => LOGIN_ERRORS.includes(v as LoginError);

/** The Google button's address: /auth/google, carrying a same-site `next`. */
export function googleStartHref(next?: string): string {
  return next && safeNext(next) !== "/account" ? `/auth/google?next=${encodeURIComponent(safeNext(next))}` : "/auth/google";
}
