import "server-only";
import { createSessionClient } from "@/lib/supabase/server";

// Reads for /admin/blocklist (docs/ADMIN.md 4.5). Callers have already run requireStaff().

export const PAGE_SIZE = 25;

export type BlockRow = { id: number; kind: "phone" | "ip"; value: string; reason: string; addedBy: string; addedAt: string };

export async function listBlocks(page: number, q: string, kind?: "phone" | "ip"): Promise<{ rows: BlockRow[]; total: number }> {
  const supabase = await createSessionClient();
  let request = supabase
    .from("blocked_contacts")
    .select("id, kind, value, reason, created_by, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const clean = q.replace(/[^0-9a-fA-F.:]/g, "");
  if (clean) request = request.ilike("value", `%${clean}%`);
  if (kind) request = request.eq("kind", kind);
  const { data, count, error } = await request;
  if (error) throw new Error(`listBlocks: ${error.message}`);

  const ids = [...new Set((data ?? []).map((b) => b.created_by).filter((v): v is string => !!v))];
  const { data: staff } = ids.length
    ? await supabase.from("staff").select("user_id, full_name").in("user_id", ids)
    : { data: [] };
  const names = new Map((staff ?? []).map((s) => [s.user_id, s.full_name]));
  return {
    total: count ?? 0,
    rows: (data ?? []).map((b) => ({
      id: b.id,
      kind: b.kind as "phone" | "ip",
      value: b.value,
      reason: b.reason,
      addedBy: b.created_by ? (names.get(b.created_by) ?? "Staff") : "System",
      addedAt: b.created_at,
    })),
  };
}

/** The block entry for one value, if any (order and customer screens). */
export async function findBlock(kind: "phone" | "ip", value: string | null): Promise<{ id: number; reason: string } | null> {
  if (!value) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase.from("blocked_contacts").select("id, reason").eq("kind", kind).eq("value", value).maybeSingle();
  return data;
}
