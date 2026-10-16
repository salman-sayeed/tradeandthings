import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { changedFields, type FieldChange } from "../changes";
import type { AuditQuery } from "../schemas";

// Reads for /admin/audit (docs/ADMIN.md 4.13). RLS lets only a System Admin read the log;
// callers have already run requireStaff("system_admin").

export const PAGE_SIZE = 25;

export type AuditRow = {
  id: number;
  at: string;
  who: string;
  action: string;
  table: string | null;
  recordId: string | null;
  note: string | null;
  ip: string | null;
  changes: FieldChange[];
};

/** Dhaka midnight of a yyyy-mm-dd date, as an ISO timestamp. */
const dhakaStart = (day: string) => new Date(`${day}T00:00:00+06:00`).toISOString();
const nextDay = (day: string) => new Date(new Date(`${day}T00:00:00+06:00`).getTime() + 86_400_000).toISOString();

export async function listAudit(q: AuditQuery): Promise<{ rows: AuditRow[]; total: number }> {
  const supabase = await createSessionClient();
  let request = supabase
    .from("audit_log")
    .select("id, at, actor_label, action, table_name, record_id, note, ip, old_data, new_data", { count: "exact" })
    .order("at", { ascending: false })
    .order("id", { ascending: false })
    .range((q.page - 1) * PAGE_SIZE, q.page * PAGE_SIZE - 1);
  if (q.person) request = request.eq("actor_label", q.person.toLowerCase());
  if (q.action) request = request.eq("action", q.action);
  if (q.from) request = request.gte("at", dhakaStart(q.from));
  if (q.to) request = request.lt("at", nextDay(q.to));
  const { data, count, error } = await request;
  if (error) throw new Error(`listAudit: ${error.message}`);
  return {
    total: count ?? 0,
    rows: data.map((r) => ({
      id: r.id,
      at: r.at,
      who: r.actor_label ?? "Unknown",
      action: r.action,
      table: r.table_name,
      recordId: r.record_id,
      note: r.note,
      ip: r.ip as string | null,
      changes: changedFields(r.old_data, r.new_data),
    })),
  };
}

/** Staff emails for the person filter (login entries use the typed email, so any email works too). */
export async function listStaffEmails(): Promise<{ email: string; name: string }[]> {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("staff").select("email, full_name").order("full_name");
  return (data ?? []).map((s) => ({ email: s.email, name: s.full_name }));
}
