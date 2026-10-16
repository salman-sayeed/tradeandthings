"use client";

import { useState } from "react";
import { siteConfig } from "@/config/site";
import type { ProductCardData, ProductCardVariant } from "../types";

const SIZES: Record<ProductCardVariant, string> = {
  compact: "(min-width: 768px) 25vw, 50vw",
  listing: "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
};

type CardImageProps = {
  image: ProductCardData["image"];
  hoverImage?: ProductCardData["hoverImage"];
  variant: ProductCardVariant;
  priority: boolean;
  faded: boolean;
};

/**
 * 4:5 image box. Compact: the photo zooms slightly on hover. Listing: image 2 is requested
 * on the first hover or focus only, then crossfades in (PRODUCT-CARD.md section 3a).
 */
export function CardImage({ image, hoverImage, variant, priority, faded }: CardImageProps) {
  const [wantHover, setWantHover] = useState(false);
  const [hoverLoaded, setHoverLoaded] = useState(false);
  const useHoverImage = variant === "listing" && hoverImage;

  const startHover = () => {
    if (!useHoverImage || wantHover) return;
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    setWantHover(true);
  };

  return (
    <div
      className="relative aspect-[4/5] overflow-hidden bg-bg-subtle"
      onPointerEnter={startHover}
      onFocusCapture={startHover}
    >
      {image.src400 ? (
        // Plain <img> with srcset: images are pre-sized WebP, never Vercel-optimized (SPEC section 12).
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image.src400}
          srcSet={`${image.src400} 400w, ${image.src800} 800w`}
          sizes={SIZES[variant]}
          alt={image.alt}
          width={400}
          height={500}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
          style={image.blurDataUrl ? { backgroundImage: `url(${image.blurDataUrl})`, backgroundSize: "cover" } : undefined}
          className={`absolute inset-0 size-full object-cover ${faded ? "opacity-60" : ""} ${
            variant === "compact"
              ? "motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] [@media(hover:hover)]:group-hover:scale-105"
              : ""
          }`}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-text-muted">
          {siteConfig.name}
        </span>
      )}
      {useHoverImage && wantHover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={hoverImage.src800}
          alt=""
          width={800}
          height={1000}
          onLoad={() => setHoverLoaded(true)}
          className={`absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-[var(--duration-base)] ${
            hoverLoaded ? "group-hover:opacity-100 group-focus-within:opacity-100" : ""
          }`}
        />
      ) : null}
    </div>
  );
}
