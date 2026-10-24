import "server-only";
import { cachedQuery } from "@/lib/cached-query";
import { focalToObjectPosition } from "@/lib/focal-point";
import { createPublicClient } from "@/lib/supabase/public";
import { HERO_DEFAULTS, HERO_INTERVAL_RANGE, NAVBAR_TEXT_OPTIONS } from "../constants";
import type { HeroData } from "../types";

/** Two widths for srcset (DESIGN-TOKENS.md section 5); null for slides uploaded before Oct 24. */
function srcSet(small: string | null, smallWidth: number, large: string, largeWidth: number): string | null {
  return small ? `${small} ${smallWidth}w, ${large} ${largeWidth}w` : null;
}

/** Active slides in order plus the autoplay and navbar text settings (public settings rows). */
export const getHeroSlides = cachedQuery(
  "home-hero",
  ["hero"],
  async (): Promise<HeroData> => {
    const supabase = createPublicClient();
    const [slides, settings] = await Promise.all([
      supabase
        .from("hero_slides")
        .select(
          "id, desktop_image_url, desktop_image_url_1280, mobile_image_url, mobile_image_url_720, alt, link_url, desktop_focal_x, desktop_focal_y, mobile_focal_x, mobile_focal_y",
        )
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
        desktopSrcSet: srcSet(s.desktop_image_url_1280, 1280, s.desktop_image_url, 1920),
        mobileSrcSet: srcSet(s.mobile_image_url_720, 720, s.mobile_image_url, 1080),
        desktopPosition: focalToObjectPosition({ x: s.desktop_focal_x, y: s.desktop_focal_y }),
        mobilePosition: focalToObjectPosition({ x: s.mobile_focal_x, y: s.mobile_focal_y }),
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
