"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

const DRAG_THRESHOLD_PX = 5;
const INTERVAL_MS = 3000; // autoplay speed: one page every 4 seconds

/**
 * "Shop by Category" carousel: native scroll-snap (touch swipes natively), mouse drag, arrows on
 * pointer devices, page dots, and autoplay that loops. Autoplay keeps going on hover; it pauses on
 * touch-hold, keyboard focus, hidden tab and the pause button, and never runs with reduced motion.
 * One "page" is one screen-width of cards (about 2.5 on mobile, 4 on tablet, 5 to 6 on PC).
 */
export function CategoryStripScroller({ children }: { children: React.ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [pages, setPages] = useState(1);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false); // touch-hold or keyboard focus
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const multiple = pages > 1;

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const count = max <= 1 ? 1 : Math.ceil(max / el.clientWidth - 0.01) + 1;
    setPages(count);
    setActive(max <= 1 ? 0 : el.scrollLeft >= max - 2 ? count - 1 : Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth)));
  }, []);

  const scrollToLeft = useCallback((left: number, smooth = true) => {
    const el = scroller.current;
    if (!el) return;
    // Scrolls the strip only, never the window.
    el.scrollTo({ left, top: 0, behavior: smooth && !reducedMotion ? "smooth" : "auto" });
  }, [reducedMotion]);

  const goTo = useCallback((page: number) => {
    const el = scroller.current;
    if (!el) return;
    const target = (page + pages) % pages; // loops both ways
    scrollToLeft(Math.min(target * el.clientWidth, el.scrollWidth - el.clientWidth));
  }, [pages, scrollToLeft]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      query.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!multiple || !playing || held || hidden || reducedMotion) return;
    const timer = setInterval(() => goTo(active + 1), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [multiple, playing, held, hidden, reducedMotion, active, goTo]);

  return (
    <div
      className="relative"
      onTouchStart={() => setHeld(true)}
      onTouchEnd={() => setHeld(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        ref={scroller}
        className="no-scrollbar snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain data-[dragging]:snap-none"
        onScroll={measure}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !multiple) return;
          drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > DRAG_THRESHOLD_PX && !d.moved) {
            d.moved = true;
            e.currentTarget.dataset.dragging = "";
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          if (d.moved) e.currentTarget.scrollLeft = d.left - dx;
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d) return;
          const el = e.currentTarget;
          delete el.dataset.dragging;
          if (d.moved) {
            // Settle on the nearest card after a drag.
            const cards = Array.from(el.querySelectorAll<HTMLElement>(":scope > ul > li"));
            const nearest = cards.reduce(
              (best, card) => (Math.abs(card.offsetLeft - el.scrollLeft) < Math.abs(best - el.scrollLeft) ? card.offsetLeft : best),
              0,
            );
            scrollToLeft(Math.min(nearest, el.scrollWidth - el.clientWidth));
          }
          setTimeout(() => (drag.current = null)); // after the click event below
        }}
        onClickCapture={(e) => {
          if (drag.current?.moved) e.preventDefault(); // a drag is not a click on the card link
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {children}
      </div>

      {multiple ? (
        <>
          <button type="button" onClick={() => goTo(active - 1)} aria-label="Previous categories" className="absolute left-2 top-[calc(50%-24px)] hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-gray-100/90 shadow-[0_2px_6px_rgba(0,0,0,0.2)] transition-colors hover:bg-gray-200/90 [@media(hover:hover)]:flex">
            <ChevronLeft aria-hidden size={24} color="#7b7b7b" />
          </button>
          <button type="button" onClick={() => goTo(active + 1)} aria-label="Next categories" className="absolute right-2 top-[calc(50%-24px)] hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-gray-100/90 shadow-[0_2px_6px_rgba(0,0,0,0.2)] transition-colors hover:bg-gray-200/90 [@media(hover:hover)]:flex">
            <ChevronRight aria-hidden size={24} color="#7b7b7b" />
          </button>

          <div className="mt-3 flex items-center justify-center">
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} type="button" onClick={() => goTo(i)} aria-label={`Go to page ${i + 1}`} aria-current={i === active} className="flex size-8 items-center justify-center">
                <span className={`block size-2.5 rounded-full transition-colors ${i === active ? "bg-accent" : "bg-[#E5E7EB]"}`} />
              </button>
            ))}
            {!reducedMotion ? (
              <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause categories" : "Play categories"} className="ml-1 flex size-8 items-center justify-center rounded-full text-[#9CA3AF] transition-colors hover:text-text">
                {playing ? <Pause aria-hidden size={14} /> : <Play aria-hidden size={14} />}
              </button>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}