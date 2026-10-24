"use server";

import { createSessionClient } from "@/lib/supabase/server";
import type { FormResult } from "../../components/useActionForm";
import { firstIssue, moveSchema } from "../../form-fields";
import { moveInOrder } from "../../reorder";
import { dbErrorMessage, refreshAfterSave, removeReplacedImages } from "../../server/save";
import { requireStaff } from "../../server/session";
import { brandSchema, deleteSchema, heroSettingsSchema, heroSlideSchema, homeCardSchema } from "../schemas";

// Writes for /admin/home (docs/ADMIN.md 4.9). hero_slides, home_category_cards, brands and
// settings have audit triggers. Tags: hero (slides, autoplay and navbar text), categories (home cards are
// read with the category tree), brands (+ products, which show the brand name).

const fields = (formData: FormData) => Object.fromEntries(formData);
const ERRORS: Record<string, string> = { duplicate: "That name is already used.", in_use: "Products still use this brand. Switch it off instead." };

export async function saveHeroSettings(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = heroSettingsSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const supabase = await createSessionClient();
  const results = await Promise.all([
    supabase.from("settings").update({ value: parsed.data.autoplay }).eq("key", "hero.autoplay"),
    supabase.from("settings").update({ value: parsed.data.intervalSeconds }).eq("key", "hero.interval_seconds"),
    supabase.from("settings").update({ value: parsed.data.navbarText }).eq("key", "hero.navbar_text"),
  ]);
  const error = results.find((r) => r.error)?.error ?? null;
  if (error) return { error: dbErrorMessage(error, {}, "Could not save the slider settings.") };
  refreshAfterSave(["hero"]);
  return { error: null, done: "Saved." };
}

export async function saveHeroSlide(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = heroSlideSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { id, ...s } = parsed.data;
  const row = {
    desktop_image_url: s.desktopImageUrl, desktop_image_url_1280: s.desktopImageUrl1280,
    mobile_image_url: s.mobileImageUrl, mobile_image_url_720: s.mobileImageUrl720,
    desktop_focal_x: s.desktopFocalX, desktop_focal_y: s.desktopFocalY, mobile_focal_x: s.mobileFocalX, mobile_focal_y: s.mobileFocalY,
    alt: s.alt, link_url: s.linkUrl, sort_order: s.sortOrder, active: s.active,
  };
  const supabase = await createSessionClient();
  const old = id
    ? (await supabase.from("hero_slides").select("desktop_image_url, desktop_image_url_1280, mobile_image_url, mobile_image_url_720").eq("id", id).maybeSingle()).data
    : null;
  const { error } = id ? await supabase.from("hero_slides").update(row).eq("id", id) : await supabase.from("hero_slides").insert(row);
  if (error) return { error: dbErrorMessage(error, ERRORS, "Could not save the slide.") };
  await removeReplacedImages(
    [old?.desktop_image_url, old?.desktop_image_url_1280, old?.mobile_image_url, old?.mobile_image_url_720],
    [s.desktopImageUrl, s.desktopImageUrl1280, s.mobileImageUrl, s.mobileImageUrl720],
  );
  refreshAfterSave(["hero"]);
  return { error: null, done: id ? "Saved." : "Slide added." };
}

export async function deleteHeroSlide(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = deleteSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: "Unknown slide." };
  const supabase = await createSessionClient();
  const { data: old, error } = await supabase.from("hero_slides").delete().eq("id", parsed.data.id).select("desktop_image_url, desktop_image_url_1280, mobile_image_url, mobile_image_url_720").maybeSingle();
  if (error) return { error: dbErrorMessage(error, ERRORS, "Could not delete the slide.") };
  await removeReplacedImages([old?.desktop_image_url, old?.desktop_image_url_1280, old?.mobile_image_url, old?.mobile_image_url_720], []);
  refreshAfterSave(["hero"]);
  return { error: null, done: "Deleted." };
}

export async function saveHomeCard(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = homeCardSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { id, ...c } = parsed.data;
  const row = { label: c.label, image_url: c.imageUrl, category_id: c.categoryId, sort_order: c.sortOrder, active: c.active };
  const supabase = await createSessionClient();
  const old = id ? (await supabase.from("home_category_cards").select("image_url").eq("id", id).maybeSingle()).data : null;
  const { error } = id ? await supabase.from("home_category_cards").update(row).eq("id", id) : await supabase.from("home_category_cards").insert(row);
  if (error) return { error: dbErrorMessage(error, ERRORS, "Could not save the card.") };
  await removeReplacedImages([old?.image_url], [c.imageUrl]);
  refreshAfterSave(["categories"]);
  return { error: null, done: id ? "Saved." : "Card added." };
}

export async function deleteHomeCard(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = deleteSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: "Unknown card." };
  const supabase = await createSessionClient();
  const { data: old, error } = await supabase.from("home_category_cards").delete().eq("id", parsed.data.id).select("image_url").maybeSingle();
  if (error) return { error: dbErrorMessage(error, ERRORS, "Could not delete the card.") };
  await removeReplacedImages([old?.image_url], []);
  refreshAfterSave(["categories"]);
  return { error: null, done: "Deleted." };
}

export async function saveBrand(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = brandSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { id, ...b } = parsed.data;
  const row = { name: b.name, logo_url: b.logoUrl, sort_order: b.sortOrder, active: b.active };
  const supabase = await createSessionClient();
  const old = id ? (await supabase.from("brands").select("logo_url").eq("id", id).maybeSingle()).data : null;
  const { error } = id ? await supabase.from("brands").update(row).eq("id", id) : await supabase.from("brands").insert(row);
  if (error) return { error: dbErrorMessage(error, ERRORS, "Could not save the brand.") };
  await removeReplacedImages([old?.logo_url], [b.logoUrl]);
  refreshAfterSave(["brands", "products"]);
  return { error: null, done: id ? "Saved." : `Added ${b.name}.` };
}

export async function deleteBrand(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = deleteSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: "Unknown brand." };
  const supabase = await createSessionClient();
  const { data: old, error } = await supabase.from("brands").delete().eq("id", parsed.data.id).select("logo_url").maybeSingle();
  if (error) return { error: dbErrorMessage(error, ERRORS, "Could not delete the brand.") };
  await removeReplacedImages([old?.logo_url], []);
  refreshAfterSave(["brands", "products"]);
  return { error: null, done: "Deleted." };
}

type Ordered = "hero_slides" | "home_category_cards" | "brands";

/** Up or down in one of the home lists, re-spacing it 10, 20, 30 (ADMIN-UI.md 3.3). */
async function moveRow(table: Ordered, formData: FormData, tags: Parameters<typeof refreshAfterSave>[0]): Promise<FormResult> {
  const parsed = moveSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: "Unknown row." };
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from(table).select("id, sort_order");
  if (error) return { error: "Could not move it. Try again." };
  for (const change of moveInOrder(data.map((r) => ({ id: r.id, sortOrder: r.sort_order })), parsed.data.id, parsed.data.direction)) {
    const { error: e } = await supabase.from(table).update({ sort_order: change.sortOrder }).eq("id", change.id);
    if (e) return { error: "Could not move it. Try again." };
  }
  refreshAfterSave(tags);
  return { error: null };
}

export async function moveHeroSlide(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  return moveRow("hero_slides", formData, ["hero"]);
}

export async function moveHomeCard(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  return moveRow("home_category_cards", formData, ["categories"]);
}

export async function moveBrand(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  return moveRow("brands", formData, ["brands", "products"]);
}
