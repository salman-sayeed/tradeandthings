import { getHeroSlides } from "@/features/home/server/getHeroSlides";
import { NavbarShell } from "./NavbarShell";
import { getNavCategories } from "../server/getNavCategories";
import { CategoryBar } from "./desktop/CategoryBar";
import { MainBar } from "./desktop/MainBar";
import { MobileHeader } from "./mobile/MobileHeader";

/**
 * Desktop and mobile parts are both rendered; CSS shows one. Reads no cookies or session: the
 * hero's navbar colour comes from the same cached query as the hero (tag `hero`).
 */
export async function Navbar() {
  const [categories, hero] = await Promise.all([getNavCategories(), getHeroSlides()]);
  return (
    <NavbarShell heroText={hero.slides.length > 0 ? hero.navbarText : null}>
      <nav aria-label="Main">
        <div className="hidden lg:block">
          <MainBar />
          <CategoryBar categories={categories} />
        </div>
        <div className="lg:hidden">
          <MobileHeader categories={categories} />
        </div>
      </nav>
    </NavbarShell>
  );
}
