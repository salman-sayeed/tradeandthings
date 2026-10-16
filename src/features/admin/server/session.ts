import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import { decideAccess, isActiveAdmin, isRevoked, type SessionClaims, type StaffRecord } from "./access";

export type StaffMember = { userId: string; email: string; fullName: string; roles: string[] };

type SessionClient = Awaited<ReturnType<typeof createSessionClient>>;

/** The signed-in person's staff row and roles (RLS lets anyone read their own row). */
export async function loadStaff(supabase: SessionClient, userId: string) {
  const { data } = await supabase
    .from("staff")
    .select("user_id, email, full_name, active, sessions_revoked_at, staff_roles!staff_roles_user_id_fkey(role_code)")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return null;
  return {
    userId: data.user_id,
    email: data.email,
    fullName: data.full_name,
    active: data.active,
    roles: data.staff_roles.map((r) => r.role_code),
    sessionsRevokedAt: data.sessions_revoked_at ? Date.parse(data.sessions_revoked_at) / 1000 : null,
  } satisfies StaffMember & StaffRecord;
}

async function readClaims(supabase: SessionClient) {
  // getClaims verifies the token signature (or asks Auth when it cannot), unlike getSession.
  const { data } = await supabase.auth.getClaims();
  return data?.claims ?? null;
}

async function endSession(supabase: SessionClient): Promise<never> {
  await supabase.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}

/**
 * Call first in EVERY admin page and admin server action (ADMIN.md section 1).
 * Lets in only an active Admin or System Admin with a two-factor (aal2) session issued after
 * their last forced logout. Anything else redirects (or 404s for a System Admin page).
 * The proxy checks too, but it can be bypassed, so this is the check that counts.
 */
export const requireStaff = cache(async (required: "any" | "system_admin" = "any"): Promise<StaffMember> => {
  const supabase = await createSessionClient();
  const claims = await readClaims(supabase);
  const staff = claims?.aal === "aal2" ? await loadStaff(supabase, claims.sub) : null;

  switch (decideAccess({ claims: claims as SessionClaims | null, staff, required })) {
    case "ok":
      return { userId: staff!.userId, email: staff!.email, fullName: staff!.fullName, roles: staff!.roles };
    case "login":
      redirect("/admin/login");
    case "verify":
      redirect("/admin/login/verify");
    case "forbidden":
      notFound();
    case "revoked":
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
  if (!claims) redirect("/admin/login");
  const staff = await loadStaff(supabase, claims.sub);
  if (!isActiveAdmin(staff) || isRevoked(claims as SessionClaims, staff)) return endSession(supabase);
  return { supabase, claims, staff: staff! };
}
