import type { CSSProperties } from "react";
import { HERO_DESKTOP_MEDIA, HERO_MOBILE_MEDIA, HERO_SIZES } from "../constants";
import type { HeroSlide } from "../types";

type Props = {
  slide: HeroSlide;
  /** First slide: the LCP image, fetched at once with high priority */
  priority: boolean;
  /** Later slides load lazily until the carousel asks for them (the next slide, after page load) */
  eager: boolean;
};

/**
 * One hero image, no crop at upload: object-fit cover fills the full-screen box and the admin's
 * focal point (object-position) stays in view. A phone downloads only the mobile image.
 * Old slides without a small width fall back to the single URL.
 */
export function HeroSlideImage({ slide, priority, eager }: Props) {
  const position = { "--hero-pos-m": slide.mobilePosition, "--hero-pos-d": slide.desktopPosition } as CSSProperties;
  return (
    <picture>
      <source media={HERO_MOBILE_MEDIA} srcSet={slide.mobileSrcSet ?? slide.mobileSrc} sizes={slide.mobileSrcSet ? HERO_SIZES : undefined} />
      <source media={HERO_DESKTOP_MEDIA} srcSet={slide.desktopSrcSet ?? slide.desktopSrc} sizes={slide.desktopSrcSet ? HERO_SIZES : undefined} />
      {/* eslint-disable-next-line @next/next/no-img-element -- files are already sized WebP; no image optimization (CLAUDE.md rule 1) */}
      <img
        src={slide.desktopSrc}
        alt={slide.alt}
        loading={priority || eager ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "low"}
        decoding={priority ? "sync" : "async"}
        draggable={false}
        style={position}
        className="size-full object-cover [object-position:var(--hero-pos-m)] md:[object-position:var(--hero-pos-d)]"
      />
    </picture>
  );
}
