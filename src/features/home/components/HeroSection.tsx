import { preload } from "react-dom";
import { HERO_DESKTOP_MEDIA, HERO_MOBILE_MEDIA, HERO_SIZES } from "../constants";
import { getHeroSlides } from "../server/getHeroSlides";
import { HeroCarousel } from "./HeroCarousel";

/**
 * Full-screen hero under the transparent navbar. No active slides: renders nothing.
 * data-navbar-over tells the navbar's CSS to go transparent with the admin's text colour.
 */
export async function HeroSection() {
  const hero = await getHeroSlides();
  const first = hero.slides[0];
  if (!first) return null;

  // First slide is the LCP image: preload only the version this screen will show, with the same
  // srcset and sizes as the <picture> so the browser fetches the same file once.
  preload(first.desktopSrc, {
    as: "image", media: HERO_DESKTOP_MEDIA, fetchPriority: "high",
    imageSrcSet: first.desktopSrcSet ?? undefined, imageSizes: first.desktopSrcSet ? HERO_SIZES : undefined,
  });
  preload(first.mobileSrc, {
    as: "image", media: HERO_MOBILE_MEDIA, fetchPriority: "high",
    imageSrcSet: first.mobileSrcSet ?? undefined, imageSizes: first.mobileSrcSet ? HERO_SIZES : undefined,
  });

  return (
    <section aria-roledescription="carousel" aria-label="Featured" data-navbar-over={hero.navbarText} className="-mt-[var(--navbar-h)]">
      <HeroCarousel slides={hero.slides} autoplay={hero.autoplay} intervalSeconds={hero.intervalSeconds} />
    </section>
  );
}
