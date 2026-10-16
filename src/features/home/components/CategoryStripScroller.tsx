"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Horizontal scroller with left/right buttons from 768 px, disabled at the ends. Mobile swipes. */
export function CategoryStripScroller({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const update = () => {
    const el = ref.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 1);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
  };
  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const page = (direction: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };

  const button = "hidden size-11 shrink-0 items-center justify-center rounded-full border border-border bg-bg disabled:opacity-40 md:flex";
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => page(-1)} disabled={atStart} aria-label="Previous categories" className={button}>
        <ChevronLeft aria-hidden size={20} />
      </button>
      <div ref={ref} onScroll={update} className="no-scrollbar min-w-0 flex-1 snap-x snap-mandatory overflow-x-auto">
        {children}
      </div>
      <button type="button" onClick={() => page(1)} disabled={atEnd} aria-label="Next categories" className={button}>
        <ChevronRight aria-hidden size={20} />
      </button>
    </div>
  );
}
