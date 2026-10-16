import "server-only";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";
import type { Brand } from "../types";

/** Active brands that have a logo, in order. Display only, no links. */
export const getBrands = cachedQuery(
  "home-brands",
  ["brands"],
  async (): Promise<Brand[]> => {
    const { data, error } = await createPublicClient()
      .from("brands")
      .select("id, name, logo_url")
      .not("logo_url", "is", null)
      .order("sort_order")
      .order("id");
    if (error) throw error;
    return data.map((b) => ({ id: String(b.id), name: b.name, logoSrc: b.logo_url ?? "" }));
  },
  [],
);
