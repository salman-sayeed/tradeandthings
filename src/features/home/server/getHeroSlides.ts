import "server-only";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";
import { HERO_DEFAULTS, HERO_INTERVAL_RANGE, NAVBAR_TEXT_OPTIONS } from "../constants";
import type { HeroData } from "../types";

/** Active slides in order plus the autoplay and navbar text settings (public settings rows). */
export const getHeroSlides = cachedQuery(
  "home-hero",
  ["hero"],
  async (): Promise<HeroData> => {
    const supabase = createPublicClient();
    const [slides, settings] = await Promise.all([
      supabase
        .from("hero_slides")
        .select("id, desktop_image_url, mobile_image_url, alt, link_url")
        .order("sort_order")
        .order("id")
        .limit(6),
      supabase.from("settings").select("key, value").in("key", ["hero.autoplay", "hero.interval_seconds", "hero.navbar_text"]),
    ]);
    if (slides.error) throw slides.error;
    if (settings.error) throw settings.error;

    const setting = (key: string) => settings.data.find((s) => s.key === key)?.value;
    const autoplay = setting("hero.autoplay");
    const interval = Number(setting("hero.interval_seconds"));
    const navbarText = NAVBAR_TEXT_OPTIONS.find((o) => o === setting("hero.navbar_text"));
    return {
      slides: slides.data.map((s) => ({
        id: String(s.id),
        desktopSrc: s.desktop_image_url,
        mobileSrc: s.mobile_image_url,
        alt: s.alt,
        href: s.link_url,
      })),
      autoplay: typeof autoplay === "boolean" ? autoplay : HERO_DEFAULTS.autoplay,
      intervalSeconds: Number.isFinite(interval)
        ? Math.min(Math.max(interval, HERO_INTERVAL_RANGE.min), HERO_INTERVAL_RANGE.max)
        : HERO_DEFAULTS.intervalSeconds,
      navbarText: navbarText ?? HERO_DEFAULTS.navbarText,
    };
  },
  { slides: [], ...HERO_DEFAULTS },
);
