"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { HeroData } from "../types";
import { HeroSlideImage } from "./HeroSlideImage";

const DRAG_THRESHOLD_PX = 5;

/**
 * Hero carousel: native scroll-snap (touch swipes natively), mouse drag, arrows on pointer
 * devices, dots, and optional autoplay that pauses on hover, touch, focus, hidden tab and the
 * pause button, and never runs with reduced motion (LANDING.md section 2). Each slide is the full
 * screen height (100svh) under the navbar; from 768 px capped at 16:9 (the height of a 16:9
 * image at full width), so screens taller than 16:9 show the whole photo instead of cropping its sides.
 */
export function HeroCarousel({ slides, autoplay, intervalSeconds }: Omit<HeroData, "navbarText">) {
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [active, setActive] = useState(0);
  const [loadedUpTo, setLoadedUpTo] = useState(0); // slides up to here load eagerly; the next one after page load
  const [playing, setPlaying] = useState(autoplay);
  const [held, setHeld] = useState(false); // hover, touch or focus
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const multiple = slides.length > 1;

  const goTo = useCallback((index: number, smooth = true) => {
    const el = scroller.current;
    if (!el) return;
    const target = (index + slides.length) % slides.length; // loops both ways
    // Scrolls the slide strip only, never the window (no scrollIntoView, no focus()): a window
    // scroll would flip the home navbar from transparent to solid.
    el.scrollTo({ left: target * el.clientWidth, top: 0, behavior: smooth && !reducedMotion ? "smooth" : "auto" });
  }, [slides.length, reducedMotion]);

  useEffect(() => {
    // Only slide 1 competes with the page for bandwidth; the next slide loads once the page has,
    // so the first autoplay step or swipe never shows a blank frame.
    const loadNext = () => setLoadedUpTo((n) => Math.max(n, 1));
    if (document.readyState === "complete") loadNext();
    else window.addEventListener("load", loadNext, { once: true });
    return () => window.removeEventListener("load", loadNext);
  }, []);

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
    if (!multiple || !autoplay || !playing || held || hidden || reducedMotion) return;
    const timer = setInterval(() => goTo(active + 1), intervalSeconds * 1000);
    return () => clearInterval(timer);
  }, [multiple, autoplay, playing, held, hidden, reducedMotion, active, intervalSeconds, goTo]);

  if (slides.length === 0) return null;

  return (
    <div
      className="relative"
      // onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      // onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}  ===== > On mouse hover 
      onTouchStart={() => setHeld(true)}
      onTouchEnd={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        ref={scroller}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain data-[dragging]:snap-none"
        onScroll={(e) => {
          const el = e.currentTarget;
          const index = Math.round(el.scrollLeft / el.clientWidth);
          setActive(index);
          setLoadedUpTo((n) => Math.max(n, index + 1));
        }}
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
          delete e.currentTarget.dataset.dragging;
          if (d.moved) goTo(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth));
          setTimeout(() => (drag.current = null)); // after the click event below
        }}
        onClickCapture={(e) => {
          if (drag.current?.moved) e.preventDefault(); // a drag is not a click on the slide link
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {slides.map((slide, i) => {
          const image = <HeroSlideImage slide={slide} priority={i === 0} eager={i > 0 && i <= loadedUpTo} />;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}`}
              className="h-svh w-full shrink-0 snap-start bg-bg-subtle md:aspect-video md:h-auto md:max-h-svh"
            >
              {slide.href ? <a href={slide.href} className="block size-full">{image}</a> : image}
            </div>
          );
        })}
      </div>

      {multiple ? (
        <>
          <button type="button" onClick={() => goTo(active - 1)} aria-label="Previous slide" className="absolute left-[var(--gutter)] top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-bg/50 [@media(hover:hover)]:flex">
            <ChevronLeft aria-hidden size={24} color="#9c9c9c"/>
          </button>
          <button type="button" onClick={() => goTo(active + 1)} aria-label="Next slide" className="absolute right-[var(--gutter)] top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-bg/50 [@media(hover:hover)]:flex">
            <ChevronRight aria-hidden size={24} color="#9c9c9c"/>
          </button>
          <div className="absolute inset-x-0 bottom-2 flex items-center justify-center">
            {slides.map((slide, i) => (
              <button key={slide.id} type="button" onClick={() => goTo(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === active} className="flex size-8 items-center justify-center">
                <span className={`block size-2.5 rounded-full ${i === active ? "bg-[#FFFFFF]/70" : "bg-[#E5E7EB]"}`} />
              </button>
            ))}
          </div>
          {autoplay && !reducedMotion ? (
            <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause slideshow" : "Play slideshow"} className="absolute bottom-2 right-[var(--gutter)] flex size-8 items-center justify-center rounded-full bg-bg/70 text-white backdrop-blur-sm">
              {playing ? <Pause aria-hidden size={14} color="#9c9c9c" /> : <Play aria-hidden size={14} />}
            </button>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
