import "server-only";
import { createSessionClient } from "@/lib/supabase/server";

// Reads for /admin/delivery (docs/ADMIN.md 4.10, CHECKOUT.md 5). Callers have already run
// requireStaff().

export type ZoneRow = { id: number; name: string; charge: number; freeOver: number | null; isDefault: boolean; active: boolean };
export type DeliverySettings = {
  zones: ZoneRow[];
  /** The zone the ticked thanas map to: the one that is not the default (Inside Dhaka city). */
  cityZone: ZoneRow | null;
  /** Dhaka district's areas; null when the district is not in the database yet. */
  dhakaAreas: { id: number; name: string; isCity: boolean }[] | null;
};

export const DHAKA_DISTRICT = "Dhaka";

export async function getDeliverySettings(): Promise<DeliverySettings> {
  const supabase = await createSessionClient();
  const [zones, district] = await Promise.all([
    supabase.from("delivery_zones").select("id, name, charge, free_over, is_default, active").order("id"),
    supabase.from("districts").select("id").eq("name", DHAKA_DISTRICT).maybeSingle(),
  ]);
  if (zones.error) throw new Error(`getDeliverySettings: ${zones.error.message}`);
  const rows = zones.data.map((z) => ({
    id: z.id, name: z.name, charge: z.charge, freeOver: z.free_over, isDefault: z.is_default, active: z.active,
  }));
  const cityZone = rows.find((z) => !z.isDefault && z.active) ?? null;

  let dhakaAreas: DeliverySettings["dhakaAreas"] = null;
  if (district.data) {
    const [areas, mappings] = await Promise.all([
      supabase.from("areas").select("id, name").eq("district_id", district.data.id).order("name"),
      supabase.from("zone_mappings").select("area_id, zone_id").eq("district_id", district.data.id).not("area_id", "is", null),
    ]);
    const city = new Set((mappings.data ?? []).filter((m) => m.zone_id === cityZone?.id).map((m) => m.area_id));
    dhakaAreas = (areas.data ?? []).map((a) => ({ id: a.id, name: a.name, isCity: city.has(a.id) }));
  }
  return { zones: rows, cityZone, dhakaAreas };
}
