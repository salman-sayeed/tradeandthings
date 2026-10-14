import "server-only";
import type { Factor } from "@supabase/supabase-js";
import { requirePasswordStep } from "./session";

/** The factor to check codes against: the verified TOTP factor, else the one being enrolled. */
export function pickTotpFactor(all: Factor[]): Factor | undefined {
  const totp = all.filter((f) => f.factor_type === "totp");
  return totp.find((f) => f.status === "verified") ?? totp.findLast((f) => f.status === "unverified");
}

export type TwoFactorStep =
  | { kind: "verify" }
  | { kind: "enrol"; qrCode: string; secret: string }
  | { kind: "done" };

/**
 * Data for /admin/login/verify. A person with no verified authenticator gets a fresh
 * enrolment (old unfinished ones are removed first, so reloading the page is safe).
 */
export async function getTwoFactorStep(): Promise<TwoFactorStep> {
  const { supabase, claims, staff } = await requirePasswordStep();
  if (claims.aal === "aal2") return { kind: "done" };

  const { data } = await supabase.auth.mfa.listFactors();
  const all = data?.all ?? [];
  if (all.some((f) => f.factor_type === "totp" && f.status === "verified")) return { kind: "verify" };

  for (const stale of all.filter((f) => f.factor_type === "totp" && f.status === "unverified")) {
    await supabase.auth.mfa.unenroll({ factorId: stale.id });
  }
  const { data: enrolled, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    issuer: "Trade & Things admin",
    friendlyName: `Authenticator ${new Date().toISOString().slice(0, 16)}`,
  });
  if (error || !enrolled) throw new Error(`2FA enrolment failed for ${staff.email}`);
  return { kind: "enrol", qrCode: enrolled.totp.qr_code, secret: enrolled.totp.secret };
}
