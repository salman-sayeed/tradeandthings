import { NavbarShell } from "./NavbarShell";
import { getNavCategories } from "../server/getNavCategories";
import { CategoryBar } from "./desktop/CategoryBar";
import { MainBar } from "./desktop/MainBar";
import { MobileHeader } from "./mobile/MobileHeader";

/**
 * Desktop and mobile parts are both rendered; CSS shows one. Reads no cookies or session. The look
 * over the home hero comes from CSS keyed off the hero's data-navbar-over marker.
 */
export async function Navbar() {
  const categories = await getNavCategories();
  return (
    <NavbarShell>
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
