"use client";

import { Menu, Search } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import type { NavCategory } from "../../types";
import { CartButton } from "../CartButton";
import { MobileDrawer } from "./MobileDrawer";
import { MobileSearchBar } from "./MobileSearchBar";

/** Below 1024 px: menu | centered logo | search, cart (NAVBAR.md section 5). */
export function MobileHeader({ categories }: { categories: NavCategory[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();

  // Any navigation closes the menu and the search bar.
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  return (
    <>
      <div className="container-page grid h-14 grid-cols-[1fr_auto_1fr] items-center">
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="Menu" className="flex min-h-11 min-w-11 items-center justify-self-start">
          <Menu aria-hidden size={24} />
        </button>
        <Logo size="compact" followsNavbar priority className="justify-self-center" />
        <div className="flex items-center justify-self-end">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search"
            aria-expanded={searchOpen}
            className="flex min-h-11 min-w-11 items-center justify-center"
          >
            <Search aria-hidden size={22} strokeWidth={1.75} />
          </button>
          <CartButton showLabel={false} />
        </div>
      </div>
      {searchOpen ? <MobileSearchBar onClose={() => setSearchOpen(false)} /> : null}
      <MobileDrawer open={menuOpen} onClose={() => setMenuOpen(false)} categories={categories} />
    </>
  );
}
