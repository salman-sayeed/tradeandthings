"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import type { GalleryImage } from "../../types";

type GalleryLightboxProps = {
  images: GalleryImage[];
  name: string;
  start: number;
  /** Gets the image that was showing, so the gallery can follow it */
  onClose: (index: number) => void;
};

const SWIPE_PX = 50;

/**
 * Full-screen viewer: buttons and arrow keys change the image, Esc closes, "2 / 5" counter,
 * swipe to change, the browser's own pinch zoom, neighbours preloaded (PRODUCT-PAGE.md 4).
 * The native dialog traps focus and returns it to the image that opened it.
 */
export function GalleryLightbox({ images, name, start, onClose }: GalleryLightboxProps) {
  const [index, setIndex] = useState(start);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  // A swipe ends with a click on the backdrop: that click must not close the viewer
  const swiped = useRef(false);
  const count = images.length;
  const go = (step: number) => setIndex((i) => (i + step + count) % count);
  const image = images[index]!;

  useEffect(() => {
    for (const step of [-1, 1]) {
      const neighbour = images[(index + step + count) % count];
      if (neighbour) new Image().src = neighbour.src1200;
    }
  }, [index, images, count]);

  const close = () => onClose(index);
  // Not while zoomed in: then a drag pans the zoomed photo
  const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;

  return (
    <Dialog open onClose={close} label={`${name} images`} className="h-dvh w-screen bg-text! text-on-dark!">
      <div
        className="relative flex flex-1 items-center justify-center"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") go(-1);
          if (e.key === "ArrowRight") go(1);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget && !swiped.current) close();
          swiped.current = false;
        }}
        onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const from = swipe.current;
          swipe.current = null;
          if (!from || zoomed() || count < 2) return;
          const dx = e.clientX - from.x;
          if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - from.y)) {
            swiped.current = true;
            go(dx < 0 ? 1 : -1);
          }
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={image.src1200}
          src={image.src1200}
          alt={image.alt}
          width={1200}
          height={1500}
          draggable={false}
          className="max-h-[calc(100dvh-112px)] w-auto max-w-full select-none object-contain [touch-action:pan-y_pinch-zoom]"
        />
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          autoFocus
          className="absolute right-2 top-2 flex size-11 items-center justify-center rounded-full hover:bg-text-muted"
        >
          <X aria-hidden size={24} />
        </button>
        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous image"
              className="absolute left-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full hover:bg-text-muted"
            >
              <ChevronLeft aria-hidden size={28} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next image"
              className="absolute right-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full hover:bg-text-muted"
            >
              <ChevronRight aria-hidden size={28} />
            </button>
            <p aria-live="polite" className="absolute bottom-[calc(16px+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 text-sm tabular-nums">
              {index + 1} / {count}
            </p>
          </>
        ) : null}
      </div>
    </Dialog>
  );
}
