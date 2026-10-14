import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import { checkSession, decideAccess, isActiveAdmin, type SessionClaims, type StaffRecord } from "./access";

export type StaffMember = { userId: string; email: string; fullName: string; roles: string[] };

type SessionClient = Awaited<ReturnType<typeof createSessionClient>>;

/** The signed-in person's staff row and roles (RLS lets anyone read their own row). */
export async function loadStaff(supabase: SessionClient, userId: string) {
  const { data } = await supabase
    .from("staff")
    .select("user_id, email, full_name, active, staff_roles!staff_roles_user_id_fkey(role_code)")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return null;
  return {
    userId: data.user_id,
    email: data.email,
    fullName: data.full_name,
    active: data.active,
    roles: data.staff_roles.map((r) => r.role_code),
  } satisfies StaffMember & StaffRecord;
}

async function readClaims(supabase: SessionClient) {
  // getClaims verifies the token signature (or asks Auth when it cannot), unlike getSession.
  const { data } = await supabase.auth.getClaims();
  return data?.claims ?? null;
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

async function endSession(supabase: SessionClient): Promise<never> {
  await supabase.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}

/**
 * Call first in EVERY admin page and admin server action (ADMIN.md section 1).
 * Lets in only an active Admin or System Admin with a two-factor (aal2) session that started
 * less than 8 hours ago. Anything else redirects (or 404s for a System Admin page).
 * The proxy checks too, but it can be bypassed, so this is the check that counts.
 */
export const requireStaff = cache(async (required: "any" | "system_admin" = "any"): Promise<StaffMember> => {
  const supabase = await createSessionClient();
  const claims = await readClaims(supabase);
  const staff = claims?.aal === "aal2" ? await loadStaff(supabase, claims.sub) : null;

  switch (decideAccess({ claims: claims as SessionClaims | null, staff, required, nowSeconds: nowSeconds() })) {
    case "ok":
      return { userId: staff!.userId, email: staff!.email, fullName: staff!.fullName, roles: staff!.roles };
    case "login":
      redirect("/admin/login");
    case "verify":
      redirect("/admin/login/verify");
    case "forbidden":
      notFound();
    case "expired":
    case "not_staff":
      return endSession(supabase);
  }
});

/**
 * For the two-factor step only (/admin/login/verify): a password session (aal1 or aal2) of an
 * active staff member. Never use this to protect an admin page or action.
 */
export async function requirePasswordStep() {
  const supabase = await createSessionClient();
  const claims = await readClaims(supabase);
  const session = checkSession(claims as SessionClaims | null, nowSeconds());
  if (session === "login" || !claims) redirect("/admin/login");
  if (session === "expired") return endSession(supabase);
  const staff = await loadStaff(supabase, claims.sub);
  if (!isActiveAdmin(staff)) return endSession(supabase);
  return { supabase, claims, staff: staff! };
}
