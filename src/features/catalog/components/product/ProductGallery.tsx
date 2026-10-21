"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import type { GalleryImage } from "../../types";

// The lightbox and its 1200 px images load only when someone opens it.
const GalleryLightbox = dynamic(() => import("./GalleryLightbox").then((m) => m.GalleryLightbox));

const MAIN_SIZES = "(min-width: 1024px) 40vw, 100vw";

/**
 * Desktop: thumbnails on the left (click to switch), main image with hover/focus arrows that
 * loop. Below 1024 px: one swipe carousel with dots and a counter. Click or tap opens the
 * lightbox (PRODUCT-PAGE.md section 4). One <img> per photo serves both layouts.
 */
export function ProductGallery({ images, name }: { images: GalleryImage[]; name: string }) {
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const track = useRef<HTMLUListElement>(null);
  const count = images.length;

  if (count === 0) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-md bg-bg-subtle text-sm font-semibold text-text-muted">
        {siteConfig.name}
      </div>
    );
  }

  const show = (index: number) => setActive(((index % count) + count) % count);
  // Mobile: the swipe position decides the active photo
  const onScroll = () => {
    const el = track.current;
    if (!el || !el.clientWidth) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    if (index !== active && index >= 0 && index < count) setActive(index);
  };
  const goTo = (index: number, behavior: ScrollBehavior = "smooth") => {
    show(index);
    const el = track.current;
    if (el && getComputedStyle(el).overflowX !== "hidden") el.scrollTo({ left: index * el.clientWidth, behavior });
  };

  return (
    <div className="flex gap-3">
      {count > 1 ? (
        <ul className="hidden w-[72px] shrink-0 flex-col gap-2 lg:flex" aria-label="Product images">
          {images.map((image, i) => (
            <li key={image.src400}>
              <button
                type="button"
                onClick={() => show(i)}
                aria-label={`Show image ${i + 1} of ${count}`}
                aria-current={i === active}
                className={`block aspect-[4/5] w-full overflow-hidden rounded-sm bg-bg-subtle outline-2 outline-offset-2 ${
                  i === active ? "outline outline-primary" : "hover:opacity-80"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.src400} alt="" width={400} height={500} loading="lazy" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="group relative min-w-0 flex-1">
        <ul
          ref={track}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto rounded-md [scrollbar-width:none] lg:overflow-hidden [&::-webkit-scrollbar]:hidden"
        >
          {images.map((image, i) => (
            <li key={image.src800} className={`w-full shrink-0 snap-start ${i === active ? "" : "lg:hidden"}`}>
              <button
                type="button"
                onClick={() => setLightbox(i)}
                aria-label={`Open image ${i + 1} of ${count} full screen`}
                className="relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-bg-subtle"
              >
                {/* Pre-sized WebP, never Vercel-optimized (SPEC section 12). Only image 1 has priority. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.src800}
                  srcSet={`${image.src800} 800w, ${image.src1200} 1200w`}
                  sizes={MAIN_SIZES}
                  alt={image.alt}
                  width={800}
                  height={1000}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : undefined}
                  decoding={i === 0 ? "sync" : "async"}
                  style={image.blurDataUrl ? { backgroundImage: `url(${image.blurDataUrl})`, backgroundSize: "cover" } : undefined}
                  className="absolute inset-0 size-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>

        {count > 1 ? (
          <>
            {[
              { label: "Previous image", icon: ChevronLeft, to: active - 1, side: "left-2" },
              { label: "Next image", icon: ChevronRight, to: active + 1, side: "right-2" },
            ].map(({ label, icon: Icon, to, side }) => (
              <button
                key={label}
                type="button"
                onClick={() => goTo(to)}
                aria-label={label}
                className={`absolute top-1/2 ${side} hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-bg/90 opacity-0 shadow-popover focus-visible:opacity-100 group-hover:opacity-100 lg:flex motion-safe:transition-opacity`}
              >
                <Icon aria-hidden size={22} />
              </button>
            ))}
            <div className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-col items-center gap-1 lg:hidden">
              <span className="rounded-full bg-bg/90 px-2 text-xs tabular-nums" aria-hidden>
                {active + 1} / {count}
              </span>
              <span className="flex gap-1.5" aria-hidden>
                {images.map((image, i) => (
                  <span key={image.src400} className={`size-2 rounded-full ${i === active ? "bg-text" : "bg-bg/90"}`} />
                ))}
              </span>
            </div>
            <p className="sr-only" aria-live="polite">Image {active + 1} of {count}</p>
          </>
        ) : null}
      </div>

      {lightbox !== null ? (
        <GalleryLightbox
          images={images}
          name={name}
          start={lightbox}
          onClose={(index) => {
            setLightbox(null);
            goTo(index, "instant");
            // Focus returns to the main image now showing (section 4), whatever opened the viewer
            setTimeout(() => track.current?.querySelectorAll("button")[index]?.focus({ preventScroll: true }));
          }}
        />
      ) : null}
    </div>
  );
}
