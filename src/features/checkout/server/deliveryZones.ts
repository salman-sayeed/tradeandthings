"use server";

import { createPublicClient } from "@/lib/supabase/public";
import type { AreaOption, DistrictOption } from "../types";

// Address choices for checkout (CHECKOUT.md sections 4 and 5). The delivery charge itself is
// computed by quote_order from the chosen district and area; the browser never sends a charge.

/** The 64 districts, by name. */
export async function getDistricts(): Promise<DistrictOption[]> {
  const { data, error } = await createPublicClient().from("districts").select("id, name").order("name");
  if (error) {
    console.error("[getDistricts]", error.message);
    return [];
  }
  return data;
}

/** Areas/thanas of one district, by name. Called when the customer picks a district. */
export async function getAreas(districtId: number): Promise<AreaOption[]> {
  if (!Number.isInteger(districtId) || districtId <= 0) return [];
  const { data, error } = await createPublicClient()
    .from("areas")
    .select("id, name")
    .eq("district_id", districtId)
    .order("name");
  if (error) {
    console.error("[getAreas]", error.message);
    return [];
  }
  return data;
}
