import { preload } from "react-dom";
import { getHeroSlides } from "../server/getHeroSlides";
import { HeroCarousel } from "./HeroCarousel";

/** Full-width hero under the transparent navbar. No active slides: renders nothing. */
export async function HeroSection() {
  const hero = await getHeroSlides();
  const first = hero.slides[0];
  if (!first) return null;

  // First slide is the LCP image: preload only the version this screen will show.
  preload(first.desktopSrc, { as: "image", media: "(min-width: 768px)", fetchPriority: "high" });
  preload(first.mobileSrc, { as: "image", media: "(max-width: 767px)", fetchPriority: "high" });

  return (
    <section aria-roledescription="carousel" aria-label="Featured" className="-mt-[var(--navbar-h)]">
      <HeroCarousel slides={hero.slides} autoplay={hero.autoplay} intervalSeconds={hero.intervalSeconds} />
    </section>
  );
}
