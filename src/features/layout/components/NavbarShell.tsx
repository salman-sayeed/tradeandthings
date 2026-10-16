"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Fixed header. Home page: transparent over the hero (white-to-transparent gradient) until
 * the page scrolls about 10 px, then solid. Every other page: solid from the start.
 */
export function NavbarShell({ children }: { children: React.ReactNode }) {
  const isHome = usePathname() === "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const transparent = isHome && !scrolled;
  return (
    <header
      className={`fixed inset-x-0 top-0 z-[var(--z-navbar)] ${
        transparent
          ? "bg-linear-to-b from-bg to-transparent"
          : "bg-bg/95 shadow-navbar"
      } ${isHome ? "transition-colors duration-[var(--duration-base)]" : ""}`}
    >
      {children}
    </header>
  );
}
