"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { expireShopTags } from "@/lib/shop-cache";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "../../server/session";
import { CONTENT_FILES, storagePathOf } from "../image-url";
import type { FormResult } from "../../components/useActionForm";
import { firstIssue } from "../../form-fields";
import { bulkProductsSchema, IMAGE_BUCKET, IMAGE_URL_PREFIX, productInputSchema, type ProductInput, type SaveResult } from "../schemas";

// Writes for the temporary product form (docs/ADMIN.md 4.2). Every action checks the staff
// session itself; the database checks role and 2FA again (RLS, admin_save_product).
// Audit: the products table has an audit trigger; price changes go to price_history.

/** Storage path of one of our image URLs, or null for anything else. */
const storagePath = (url: string) => storagePathOf(url, IMAGE_URL_PREFIX);

// Database error codes (supabase/README.md) -> what staff read.
const SAVE_ERRORS: Record<string, string> = {
  images_required: "Add 1 to 5 images.",
  image_url_invalid: "Images must be uploaded with this form.",
  storage_url_not_set: "Image storage is not set up for this site yet (setting storage.product_images_url).",
  sizes_required: "Choose at least one size.",
  style_not_found: "That style does not exist in this subcategory.",
  product_exists: "This style already exists in this colour. Edit that product instead.",
  filter_option_invalid: "A filter option does not belong to this subcategory.",
  consignment_required: "Opening stock needs a consignment.",
  size_set_not_allowed: "That size set is not allowed in this category.",
  product_category_not_leaf: "Choose a subcategory.",
  product_identity_locked: "Category, style, colour and size set cannot change. Remove the product and create a new one.",
  not_authorized: "Your session has no permission for this. Log in again.",
};

function saveErrorMessage(message: string, code: string | undefined): string {
  if (code === "23505" && message.includes("consignments_number_key")) return "A consignment with that number already exists. Pick it from the list.";
  const key = Object.keys(SAVE_ERRORS).find((k) => message.startsWith(k));
  return key ? SAVE_ERRORS[key]! : "Could not save the product. Check the fields and try again.";
}

function revalidateShop() {
  // Shop pages cache catalog reads under this tag; expire now so the edit shows on the next visit.
  expireShopTags(["products"]);
}

export async function saveProduct(input: ProductInput): Promise<SaveResult> {
  await requireStaff();
  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the fields and try again." };
  const p = parsed.data;

  // The schema accepts only files in our own bucket; the database checks again.
  const imageUrls = p.images.flatMap((i) => [i.url400, i.url800, i.url1200]);

  const supabase = await createSessionClient();

  // Files the product used before this save, so the ones no longer used can be deleted after it.
  let oldUrls: string[] = [];
  if (p.id) {
    const { data } = await supabase
      .from("products")
      .select("size_chart_url, product_images(url_400, url_800, url_1200)")
      .eq("id", p.id)
      .maybeSingle();
    oldUrls = [
      ...(data?.product_images ?? []).flatMap((i) => [i.url_400, i.url_800, i.url_1200]),
      ...(data?.size_chart_url ? [data.size_chart_url] : []),
    ];
  }

  const { data: id, error } = await supabase.rpc("admin_save_product", {
    p: {
      id: p.id ?? null,
      category_id: p.categoryId,
      colour_code: p.colourCode,
      size_set: p.sizeSet,
      style_number: p.styleNumber,
      brand_id: p.brandId,
      name: p.name,
      price: p.price,
      old_price: p.oldPrice,
      description: p.description,
      specs: p.specs,
      size_chart_url: p.sizeChartUrl,
      seo_title: p.seoTitle,
      seo_description: p.seoDescription,
      filter_option_ids: p.filterOptionIds,
      images: p.images.map((i) => ({ url_400: i.url400, url_800: i.url800, url_1200: i.url1200, blur_data_url: i.blurDataUrl })),
      sizes: p.sizes.map((s) => ({ label: s.label, active: s.active, opening_stock: s.openingStock })),
      consignment_id: p.consignmentId,
      new_consignment: p.newConsignment.number ? { number: p.newConsignment.number, origin_id: p.newConsignment.originId } : null,
    },
  });
  if (error || !id) return { error: saveErrorMessage(error?.message ?? "", error?.code) };

  const kept = new Set([...imageUrls, ...(p.sizeChartUrl ? [p.sizeChartUrl] : [])]);
  const unused = oldUrls.filter((u) => !kept.has(u)).flatMap((u) => storagePath(u) ?? []);
  if (unused.length) await supabase.storage.from(IMAGE_BUCKET).remove(unused); // best effort: the product is saved

  revalidateShop();
  redirect(`/admin/products/${id}?saved=1`);
}

async function setRemoved(id: number, removed: boolean) {
  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("products")
    .update({ deleted_at: removed ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) throw new Error(`setRemoved: ${error.message}`);
  revalidateShop();
  redirect(`/admin/products/${id}`);
}

/** Soft delete (SPEC section 11): the product leaves the shop but stays in the database and in orders. */
export async function removeProduct(id: number) {
  await requireStaff();
  await setRemoved(z.number().int().positive().parse(id), true);
}

export async function restoreProduct(id: number) {
  await requireStaff();
  await setRemoved(z.number().int().positive().parse(id), false);
}

/**
 * Remove or Restore from the list, one row or a ticked page (ADMIN-UI.md 3.5). One update for
 * all of them; the audit trigger records each product.
 */
export async function setProductsRemoved(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = bulkProductsSchema.safeParse({ ids: formData.getAll("ids"), op: formData.get("op") });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { ids, op } = parsed.data;
  const supabase = await createSessionClient();
  let request = supabase.from("products").update({ deleted_at: op === "remove" ? new Date().toISOString() : null }).in("id", ids);
  // Only rows that change, so the count and the audit log stay honest.
  request = op === "remove" ? request.is("deleted_at", null) : request.not("deleted_at", "is", null);
  const { data, error } = await request.select("id");
  if (error) return { error: "Could not update the products. Try again." };
  revalidateShop();
  revalidatePath("/admin/products", "layout");
  const n = data.length;
  const noun = n === 1 ? "product" : "products";
  return { error: null, done: op === "remove" ? `Removed ${n} ${noun} from the shop.` : `Restored ${n} ${noun} to the shop.` };
}

export type UploadTarget = { size: string; path: string; token: string; publicUrl: string };

const uploadKindSchema = z.enum(["product", "size-chart", ...CONTENT_FILES]);
export type UploadKind = z.infer<typeof uploadKindSchema>;

/** The files one upload of this kind creates. */
function uploadFiles(kind: UploadKind, folder: string) {
  if (kind === "product") return ["400", "800", "1200"].map((size) => ({ size, path: `products/${folder}/${size}.webp` }));
  if (kind === "size-chart") return [{ size: "full", path: `size-charts/${folder}/full.webp` }];
  return [{ size: kind, path: `content/${folder}/${kind}.webp` }];
}

/**
 * Signed upload URLs for one image (SPEC section 12), also for size charts and home content: the browser uploads the WebP files
 * straight to Storage, so they never pass through Vercel. Each upload gets a new random folder,
 * so a replaced image always has a new URL and files can be cached for a year.
 */
export async function createImageUpload(kind: UploadKind): Promise<UploadTarget[]> {
  await requireStaff();
  const files = uploadFiles(uploadKindSchema.parse(kind), randomUUID());

  const bucket = (await createSessionClient()).storage.from(IMAGE_BUCKET);
  return Promise.all(
    files.map(async ({ size, path }) => {
      // Signed with the staff member's own session: Storage checks the admin + 2FA policy here.
      const { data, error } = await bucket.createSignedUploadUrl(path);
      if (error || !data) throw new Error("Upload not allowed. Log in again.");
      return { size, path, token: data.token, publicUrl: bucket.getPublicUrl(path).data.publicUrl };
    }),
  );
}
