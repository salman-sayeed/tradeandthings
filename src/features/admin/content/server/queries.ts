import "server-only";
import type { NavbarText } from "../schemas";
import type { FocalPoint } from "@/lib/focal-point";
import { createSessionClient } from "@/lib/supabase/server";

// Reads for /admin/home (docs/ADMIN.md 4.9). Admin RLS returns inactive rows too.
// Callers have already run requireStaff().

export type HeroSlideRow = {
  id: number; desktopImageUrl: string; mobileImageUrl: string; alt: string; linkUrl: string | null; sortOrder: number; active: boolean;
  /** Null on slides uploaded before Oct 24 */
  desktopImageUrl1280: string | null; mobileImageUrl720: string | null;
  desktopFocal: FocalPoint; mobileFocal: FocalPoint;
};
export type HomeCardRow = { id: number; label: string; imageUrl: string; categoryId: number; sortOrder: number; active: boolean };
export type BrandRow = { id: number; name: string; logoUrl: string | null; sortOrder: number; active: boolean; products: number };
export type HomeContent = {
  heroAutoplay: boolean;
  heroIntervalSeconds: number;
  heroNavbarText: NavbarText;
  slides: HeroSlideRow[];
  cards: HomeCardRow[];
  brands: BrandRow[];
  categories: { id: number; label: string }[];
};

export async function getHomeContent(): Promise<HomeContent> {
  const supabase = await createSessionClient();
  const [settings, slides, cards, brands, categories, branded] = await Promise.all([
    supabase.from("settings").select("key, value").in("key", ["hero.autoplay", "hero.interval_seconds", "hero.navbar_text"]),
    supabase.from("hero_slides").select("id, desktop_image_url, desktop_image_url_1280, mobile_image_url, mobile_image_url_720, desktop_focal_x, desktop_focal_y, mobile_focal_x, mobile_focal_y, alt, link_url, sort_order, active").order("sort_order").order("id"),
    supabase.from("home_category_cards").select("id, label, image_url, category_id, sort_order, active").order("sort_order").order("id"),
    supabase.from("brands").select("id, name, logo_url, sort_order, active").order("sort_order").order("id"),
    supabase.from("categories").select("id, parent_id, name").order("sort_order").order("id"),
    supabase.from("products").select("brand_id").not("brand_id", "is", null),
  ]);
  for (const r of [settings, slides, cards, brands, categories, branded]) if (r.error) throw new Error(`getHomeContent: ${r.error.message}`);

  const setting = (key: string) => settings.data!.find((s) => s.key === key)?.value;
  const cats = categories.data!;
  const parentName = (id: number | null) => cats.find((c) => c.id === id)?.name;
  return {
    heroAutoplay: setting("hero.autoplay") !== false,
    heroIntervalSeconds: Number(setting("hero.interval_seconds")) || 5,
    heroNavbarText: setting("hero.navbar_text") === "light" ? "light" : "dark",
    slides: slides.data!.map((s) => ({
      id: s.id, desktopImageUrl: s.desktop_image_url, mobileImageUrl: s.mobile_image_url, alt: s.alt,
      linkUrl: s.link_url, sortOrder: s.sort_order, active: s.active,
      desktopImageUrl1280: s.desktop_image_url_1280, mobileImageUrl720: s.mobile_image_url_720,
      desktopFocal: { x: s.desktop_focal_x, y: s.desktop_focal_y }, mobileFocal: { x: s.mobile_focal_x, y: s.mobile_focal_y },
    })),
    cards: cards.data!.map((c) => ({
      id: c.id, label: c.label, imageUrl: c.image_url, categoryId: c.category_id, sortOrder: c.sort_order, active: c.active,
    })),
    brands: brands.data!.map((b) => ({
      id: b.id, name: b.name, logoUrl: b.logo_url, sortOrder: b.sort_order, active: b.active,
      products: branded.data!.filter((p) => p.brand_id === b.id).length,
    })),
    categories: cats.map((c) => ({ id: c.id, label: c.parent_id ? `${parentName(c.parent_id)} › ${c.name}` : c.name })),
  };
}
