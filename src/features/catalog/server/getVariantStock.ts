"use server";

import { createPublicClient } from "@/lib/supabase/public";
import { productIdSchema } from "../schemas";
import type { VariantOption } from "../types";

export type VariantStockResult =
  | { ok: true; variants: VariantOption[]; sizeChartUrl: string | null }
  | { ok: false };

/**
 * Live sizes and stock for the size popup, read on every open and never cached (cached pages
 * can be minutes old). Size chart: the product's own, else its subcategory's (PRODUCT-CARD.md 5).
 */
export async function getVariantStock(productId: string): Promise<VariantStockResult> {
  const parsed = productIdSchema.safeParse(productId);
  if (!parsed.success) return { ok: false };
  const id = Number(parsed.data);

  const supabase = createPublicClient();
  const [stock, product] = await Promise.all([
    supabase.rpc("get_variant_stock", { p_product_id: id }),
    supabase.from("products").select("size_chart_url, categories(size_chart_url), variants(id, sku)").eq("id", id).maybeSingle(),
  ]);
  if (stock.error || product.error) {
    console.error("[getVariantStock]", stock.error ?? product.error);
    return { ok: false };
  }

  const skus = new Map((product.data?.variants ?? []).map((v) => [v.id, v.sku]));
  return {
    ok: true,
    variants: stock.data.map((v) => ({
      id: String(v.variant_id),
      sku: skus.get(v.variant_id) ?? "",
      sizeLabel: v.size_label,
      stock: v.stock_qty,
      price: v.price,
    })),
    sizeChartUrl: product.data?.size_chart_url ?? product.data?.categories?.size_chart_url ?? null,
  };
}
