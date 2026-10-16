import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { SETTINGS } from "../schemas";

// Reads for /admin/settings (docs/ADMIN.md 4.10). Callers have already run requireStaff().

/** Current value of every setting this screen edits (missing rows come back as null). */
export async function getSellingSettings(): Promise<Record<string, number | boolean | null>> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("settings").select("key, value").in("key", SETTINGS.map((s) => s.key));
  if (error) throw new Error(`getSellingSettings: ${error.message}`);
  return Object.fromEntries(
    SETTINGS.map((s) => {
      const v = data.find((row) => row.key === s.key)?.value;
      return [s.key, typeof v === "number" || typeof v === "boolean" ? v : null];
    }),
  );
}
