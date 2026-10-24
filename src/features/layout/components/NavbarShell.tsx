"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";

/**
 * Fixed header. Tracks only whether the page has scrolled past about 10 px (data-scrolled); the
 * look is CSS (.navbar in globals.css): transparent over a home hero that renders
 * data-navbar-over, solid white everywhere else and once scrolled. data-scrolled is never set on
 * the server or at the top, so the first client render matches the prerendered HTML.
 * Panels inside (dropdowns, search box, drawer) set their own dark text.
 */
export function NavbarShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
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

  // The shell lives in the layout and survives navigation. A layout effect runs after the
  // router's layout-phase scroll to the new page (children first) and before paint, so arriving
  // at / from a scrolled page shows no solid frame. The next frame and a timeout catch a later
  // scroll restore (rAF does not run in a background tab).
  useLayoutEffect(() => {
    const measure = () => setScrolled(window.scrollY > 10);
    measure();
    const frame = requestAnimationFrame(measure);
    const timer = setTimeout(measure, 100);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [pathname]);

  return (
    <header
      data-scrolled={scrolled ? "" : undefined}
      className="navbar fixed inset-x-0 top-0 z-[var(--z-navbar)] [&_:focus-visible]:outline-current"
    >
      {children}
    </header>
  );
}
