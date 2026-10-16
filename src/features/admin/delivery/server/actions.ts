"use server";

import { createSessionClient } from "@/lib/supabase/server";
import type { FormResult } from "../../components/useActionForm";
import { firstIssue } from "../../form-fields";
import { dbErrorMessage, refreshAfterSave } from "../../server/save";
import { requireStaff } from "../../server/session";
import { cityThanasSchema, zoneSchema } from "../schemas";
import { DHAKA_DISTRICT, getDeliverySettings } from "./queries";

// Writes for /admin/delivery (docs/ADMIN.md 4.10). delivery_zones and zone_mappings have audit
// triggers. No cache tag: checkout reads the charge live (quote_order).

export async function saveZone(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = zoneSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("delivery_zones")
    .update({ charge: parsed.data.charge, free_over: parsed.data.freeOver })
    .eq("id", parsed.data.id);
  if (error) return { error: dbErrorMessage(error, {}, "Could not save the zone.") };
  refreshAfterSave();
  return { error: null, done: "Saved." };
}

/** The ticked Dhaka thanas map to Inside Dhaka city; the rest of Dhaka district falls to the default zone. */
export async function saveCityThanas(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = cityThanasSchema.safeParse({ areaIds: formData.getAll("areaIds") });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { cityZone, dhakaAreas } = await getDeliverySettings();
  if (!cityZone || !dhakaAreas) return { error: "The Dhaka city zone or the Dhaka district is missing." };

  const supabase = await createSessionClient();
  const { data: district } = await supabase.from("districts").select("id").eq("name", DHAKA_DISTRICT).single();
  if (!district) return { error: "The Dhaka district is missing." };
  const known = new Set(dhakaAreas.map((a) => a.id));
  const ticked = new Set(parsed.data.areaIds.filter((id) => known.has(id)));
  const add = dhakaAreas.filter((a) => ticked.has(a.id) && !a.isCity).map((a) => a.id);
  const drop = dhakaAreas.filter((a) => !ticked.has(a.id) && a.isCity).map((a) => a.id);

  if (drop.length) {
    const { error } = await supabase.from("zone_mappings").delete().eq("district_id", district.id).in("area_id", drop);
    if (error) return { error: dbErrorMessage(error, {}, "Could not save the thanas.") };
  }
  if (add.length) {
    const { error } = await supabase
      .from("zone_mappings")
      .upsert(add.map((area_id) => ({ district_id: district.id, area_id, zone_id: cityZone.id })), { onConflict: "district_id,area_id" });
    if (error) return { error: dbErrorMessage(error, {}, "Could not save the thanas.") };
  }
  refreshAfterSave();
  return { error: null, done: `Saved: ${ticked.size} city thana${ticked.size === 1 ? "" : "s"}.` };
}
