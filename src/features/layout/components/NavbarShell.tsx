"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { NavbarText } from "@/features/home/types";

type NavbarShellProps = {
  /** Text colour over the home hero (admin setting); null when there are no slides */
  heroText: NavbarText | null;
  children: React.ReactNode;
};

/**
 * Fixed header. Home page with slides: fully transparent over the hero, text in the admin's
 * dark or light colour, until the page scrolls about 10 px; then solid white with dark text.
 * Every other page, and a home page without slides: solid from the start.
 * Panels inside (dropdowns, search box, drawer) set their own dark text.
 */
export function NavbarShell({ heroText, children }: NavbarShellProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const measure = () => setScrolled(window.scrollY > 10);
    // pageshow: a back/forward-cache restore brings back old state without a scroll event.
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("pageshow", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("pageshow", measure);
    };
  }, []);

  // The shell lives in the layout and survives navigation, so `scrolled` from the last page would
  // carry over. A new route starts at the top (no white flash on arrival at /); the effect below
  // then measures for real (Back may restore a scrolled position).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setScrolled(false);
  }

  // A passive effect runs after the router's layout-phase scroll to the new page; the next frame
  // and a timeout catch a later scroll restore (rAF does not run in a background tab).
  useEffect(() => {
    const measure = () => setScrolled(window.scrollY > 10);
    measure();
    const frame = requestAnimationFrame(measure);
    const timer = setTimeout(measure, 100);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [pathname]);

  const overHero = isHome && heroText !== null;
  const transparent = overHero && !scrolled;
  const look = !transparent
    ? "bg-bg/95 text-text shadow-navbar"
    : heroText === "light"
      ? "bg-transparent text-on-dark"
      : "bg-transparent text-text";
  return (
    <header
      data-navbar-text={transparent ? heroText : "dark"}
      className={`fixed inset-x-0 top-0 z-[var(--z-navbar)] [&_:focus-visible]:outline-current ${look} ${
        overHero ? "transition-colors duration-[var(--duration-base)]" : ""
      }`}
    >
      {children}
    </header>
  );
}
