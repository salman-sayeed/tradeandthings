// What one audit entry changed, for the audit log screen (docs/ADMIN.md 4.13). Pure, unit-tested.

type Json = string | number | boolean | null | Json[] | { [key: string]: Json | undefined };
export type FieldChange = { field: string; before: string | null; after: string | null };

// Noise: these change on every write and say nothing about what staff did.
const IGNORED = new Set(["updated_at", "created_at"]);

const show = (v: Json | undefined): string | null => (v === undefined || v === null ? null : typeof v === "string" ? v : JSON.stringify(v));

/** Fields that differ between the old and new row (all fields of an insert or a delete). */
export function changedFields(oldData: Json | null, newData: Json | null): FieldChange[] {
  const before = oldData && typeof oldData === "object" && !Array.isArray(oldData) ? oldData : {};
  const after = newData && typeof newData === "object" && !Array.isArray(newData) ? newData : {};
  const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((f) => !IGNORED.has(f));
  return fields
    .map((field) => ({ field, before: show(before[field]), after: show(after[field]) }))
    .filter((c) => c.before !== c.after);
}

/** Readable action names; unknown ones are shown as stored. */
export const ACTION_LABELS: Record<string, string> = {
  insert: "Added",
  update: "Changed",
  delete: "Deleted",
  login_ok: "Logged in",
  login_failed: "Failed login",
  status_change: "Order status",
  payment_verified: "Payment verified",
  payment_rejected: "Payment rejected",
  payment_recorded: "Payment recorded",
  log_out: "Logged out (by System Admin)",
  log_out_all: "Logged out all staff",
  mfa_reset: "2FA reset",
  invite_sent: "Invite sent",
  password_reset_sent: "Password reset sent",
};
