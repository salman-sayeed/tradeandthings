import "server-only";
import { createSessionClient } from "@/lib/supabase/server";

// Reads for /admin/users (docs/ADMIN.md 4.12). System Admin only: callers have already run
// requireStaff("system_admin"); the database checks again (staff_mfa_status).

export type StaffRow = {
  userId: string;
  fullName: string;
  email: string;
  roles: string[];
  isSystemAdmin: boolean;
  active: boolean;
  hasTwoFactor: boolean;
  createdAt: string;
};

export async function listStaff(): Promise<StaffRow[]> {
  const supabase = await createSessionClient();
  const [staff, mfa] = await Promise.all([
    supabase
      .from("staff")
      .select("user_id, full_name, email, active, created_at, staff_roles!staff_roles_user_id_fkey(role_code)")
      .order("created_at"),
    supabase.rpc("staff_mfa_status"),
  ]);
  if (staff.error) throw new Error(`listStaff: ${staff.error.message}`);
  if (mfa.error) throw new Error(`listStaff 2FA: ${mfa.error.message}`);
  const withTotp = new Set(mfa.data.filter((m) => m.has_totp).map((m) => m.user_id));
  return staff.data.map((s) => {
    const roles = s.staff_roles.map((r) => r.role_code);
    return {
      userId: s.user_id,
      fullName: s.full_name,
      email: s.email,
      roles,
      isSystemAdmin: roles.includes("system_admin"),
      active: s.active,
      hasTwoFactor: withTotp.has(s.user_id),
      createdAt: s.created_at,
    };
  });
}
