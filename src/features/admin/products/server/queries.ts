import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { lowStockThreshold } from "../../stock/server/queries";
import type { ListQuery, ProductImage } from "../schemas";

// Reads for /admin/products. The session client runs as the signed-in staff member, so the
// admin RLS policies decide what comes back. Callers have already run requireStaff().

export const PAGE_SIZE = 25;

export type ProductRow = {
  id: number;
  slug: string;
  name: string;
  productCode: string;
  categoryName: string;
  price: number;
  inStock: boolean;
  upcoming: boolean;
  /** Active sizes at or below the low-stock setting (still selling, but few left) */
  lowSizes: number;
  removed: boolean;
  thumbUrl: string | null;
  sizes: string[];
};

export type CategoryOption = { id: number; name: string; code: string; parentId: number | null; sizeSets: string[] };
export type SizeSetOption = { code: string; name: string; labels: string[] };
export type FilterGroupOption = { id: number; categoryId: number; name: string; options: { id: number; label: string }[] };
export type StyleOption = { categoryId: number; styleNumber: number; name: string };

export type FormOptions = {
  categories: CategoryOption[];
  sizeSets: SizeSetOption[];
  colours: { code: string; name: string }[];
  brands: { id: number; name: string }[];
  filterGroups: FilterGroupOption[];
  styles: StyleOption[];
  lastStyleNumbers: Record<number, number>;
  consignments: { id: number; number: string; receivedOn: string }[];
  origins: { id: number; name: string }[];
};

export type ProductForEdit = {
  id: number;
  slug: string;
  categoryId: number;
  colourCode: string;
  sizeSet: string;
  styleNumber: number;
  productCode: string;
  brandId: number | null;
  name: string;
  price: number;
  oldPrice: number | null;
  upcoming: boolean;
  showPrice: boolean;
  description: string;
  specs: { label: string; value: string }[];
  sizeChartUrl: string | null;
  seoTitle: string;
  seoDescription: string;
  filterOptionIds: number[];
  images: ProductImage[];
  variants: { label: string; sku: string; stock: number; active: boolean }[];
  removed: boolean;
};

const SORTS: Record<ListQuery["sort"], { column: "created_at" | "name" | "price"; ascending: boolean }> = {
  newest: { column: "created_at", ascending: false },
  name: { column: "name", ascending: true },
  price: { column: "price", ascending: true },
  "price-desc": { column: "price", ascending: false },
};

/** Letters, digits, spaces and hyphens only: enough for names and SKUs, safe inside a filter. */
const cleanSearch = (q: string) => q.replace(/[^A-Za-z0-9 -]/g, " ").replace(/\s+/g, " ").trim();

export async function listProducts(query: ListQuery): Promise<{ rows: ProductRow[]; total: number }> {
  const supabase = await createSessionClient();
  let request = supabase
    .from("products")
    .select(
      "id, slug, name, product_code, price, in_stock, upcoming, deleted_at, categories(name), variants(size_label, sort_order, stock_qty, active), product_images(url_400, position)",
      { count: "exact" },
    );
  const sort = SORTS[query.sort];
  request = request.order(sort.column, { ascending: sort.ascending }).order("id", { ascending: false }).range((query.page - 1) * PAGE_SIZE, query.page * PAGE_SIZE - 1);

  if (query.status === "removed") request = request.not("deleted_at", "is", null);
  else if (query.status === "active") request = request.is("deleted_at", null);

  const threshold = await lowStockThreshold();
  if (query.stock === "out") request = request.eq("in_stock", false);
  if (query.stock === "upcoming") request = request.eq("upcoming", true);
  if (query.stock === "low") {
    // Products still in stock with at least one active size at or below the setting.
    const { data: low } = await supabase.from("variants").select("product_id").eq("active", true).lte("stock_qty", threshold).gt("stock_qty", 0).limit(1000);
    request = request.eq("in_stock", true).in("id", [...new Set((low ?? []).map((v) => v.product_id))]);
  }

  if (query.category) {
    // A top-level category includes its subcategories.
    const { data: children } = await supabase.from("categories").select("id").eq("parent_id", query.category);
    request = request.in("category_id", [query.category, ...(children ?? []).map((c) => c.id)]);
  }

  const q = cleanSearch(query.q);
  if (q) {
    // A full variant SKU is longer than the product code, so match SKUs on the variants table.
    const { data: bySku } = await supabase.from("variants").select("product_id").ilike("sku", `%${q}%`).limit(200);
    const ids = [...new Set((bySku ?? []).map((v) => v.product_id))];
    const filters = [`name.ilike.%${q}%`, `product_code.ilike.%${q}%`];
    if (ids.length) filters.push(`id.in.(${ids.join(",")})`);
    request = request.or(filters.join(","));
  }

  const { data, count, error } = await request;
  if (error) throw new Error(`listProducts: ${error.message}`);
  return {
    total: count ?? 0,
    rows: (data ?? []).map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      productCode: p.product_code,
      categoryName: p.categories?.name ?? "",
      price: p.price,
      inStock: p.in_stock,
      upcoming: p.upcoming,
      lowSizes: p.variants.filter((v) => v.active && v.stock_qty > 0 && v.stock_qty <= threshold).length,
      removed: p.deleted_at !== null,
      thumbUrl: p.product_images.sort((a, b) => a.position - b.position)[0]?.url_400 ?? null,
      sizes: p.variants.sort((a, b) => a.sort_order - b.sort_order).map((v) => v.size_label),
    })),
  };
}

/** Lookup lists for the filters and the form. Small tables; one round trip each, in parallel. */
export async function getFormOptions(): Promise<FormOptions> {
  const supabase = await createSessionClient();
  const [categories, categorySizeSets, sizeLabels, sizeSets, colours, brands, groups, styles, counters, consignments, origins] =
    await Promise.all([
      supabase.from("categories").select("id, name, code, parent_id, sort_order").order("sort_order"),
      supabase.from("category_size_sets").select("category_id, size_set, sort_order").order("sort_order"),
      supabase.from("size_labels").select("size_set, label, sort_order").order("sort_order"),
      supabase.from("size_sets").select("code, name"),
      supabase.from("colours").select("code, name").order("sort_order"),
      supabase.from("brands").select("id, name").order("sort_order"),
      supabase.from("filter_groups").select("id, category_id, name, sort_order, filter_options(id, label, sort_order)").order("sort_order"),
      supabase.from("products").select("category_id, style_number, name").order("style_number").order("id"),
      supabase.from("style_counters").select("category_id, last_number"),
      supabase.from("consignments").select("id, number, received_on").order("received_on", { ascending: false }).limit(50),
      supabase.from("origins").select("id, name").order("sort_order"),
    ]);

  const firstError = [categories, categorySizeSets, sizeLabels, sizeSets, colours, brands, groups, styles, counters, consignments, origins]
    .find((r) => r.error)?.error;
  if (firstError) throw new Error(`getFormOptions: ${firstError.message}`);

  const seenStyles = new Set<string>();
  return {
    categories: (categories.data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      code: c.code,
      parentId: c.parent_id,
      sizeSets: (categorySizeSets.data ?? []).filter((s) => s.category_id === c.id).map((s) => s.size_set),
    })),
    sizeSets: (sizeSets.data ?? []).map((s) => ({
      code: s.code,
      name: s.name,
      labels: (sizeLabels.data ?? []).filter((l) => l.size_set === s.code).map((l) => l.label),
    })),
    colours: colours.data ?? [],
    brands: brands.data ?? [],
    filterGroups: (groups.data ?? []).map((g) => ({
      id: g.id,
      categoryId: g.category_id,
      name: g.name,
      options: g.filter_options.sort((a, b) => a.sort_order - b.sort_order).map((o) => ({ id: o.id, label: o.label })),
    })),
    // One entry per style: the first product's name tells staff which design it is.
    styles: (styles.data ?? []).flatMap((s) => {
      const key = `${s.category_id}-${s.style_number}`;
      if (seenStyles.has(key)) return [];
      seenStyles.add(key);
      return [{ categoryId: s.category_id, styleNumber: s.style_number, name: s.name }];
    }),
    lastStyleNumbers: Object.fromEntries((counters.data ?? []).map((c) => [c.category_id, c.last_number])),
    consignments: (consignments.data ?? []).map((c) => ({ id: c.id, number: c.number, receivedOn: c.received_on })),
    origins: origins.data ?? [],
  };
}

export async function getProduct(id: number): Promise<ProductForEdit | null> {
  const supabase = await createSessionClient();
  const { data: p, error } = await supabase
    .from("products")
    .select(
      "*, variants(size_label, sku, stock_qty, active, sort_order), product_images(position, url_400, url_800, url_1200, blur_data_url), product_filter_options(option_id)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`getProduct: ${error.message}`);
  if (!p) return null;
  return {
    id: p.id,
    slug: p.slug,
    categoryId: p.category_id,
    colourCode: p.colour_code,
    sizeSet: p.size_set,
    styleNumber: p.style_number,
    productCode: p.product_code,
    brandId: p.brand_id,
    name: p.name,
    price: p.price,
    oldPrice: p.old_price,
    upcoming: p.upcoming,
    showPrice: p.show_price,
    description: p.description ?? "",
    specs: Array.isArray(p.specs) ? (p.specs as { label: string; value: string }[]) : [],
    sizeChartUrl: p.size_chart_url,
    seoTitle: p.seo_title ?? "",
    seoDescription: p.seo_description ?? "",
    filterOptionIds: p.product_filter_options.map((o) => o.option_id),
    images: p.product_images
      .sort((a, b) => a.position - b.position)
      .map((i) => ({ url400: i.url_400, url800: i.url_800, url1200: i.url_1200, blurDataUrl: i.blur_data_url })),
    variants: p.variants
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((v) => ({ label: v.size_label, sku: v.sku, stock: v.stock_qty, active: v.active })),
    removed: p.deleted_at !== null,
  };
}
