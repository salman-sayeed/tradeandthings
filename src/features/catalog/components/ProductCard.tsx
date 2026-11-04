import Link from "next/link";
import type { ProductCardData, ProductCardVariant } from "../types";
import { CardActions } from "./CardActions";
import { CardImage } from "./CardImage";
import { DiscountBadge } from "./DiscountBadge";
import { Price } from "./Price";

type ProductCardProps = {
  product: ProductCardData;
  variant: ProductCardVariant;
};

/**
 * Product card (PRODUCT-CARD.md section 3). Presentational: knows nothing about the database.
 * The name is a stretched link covering the card; the buttons sit above it.
 */
export function ProductCard({ product, variant }: ProductCardProps) {
  const { id, slug, name, image, hoverImage, price, oldPrice, inStock, upcoming, priceHidden, hasOptions, defaultVariantId, defaultSku, priority } = product;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-md border border-border bg-bg [@media(hover:hover)]:hover:shadow-card-hover motion-safe:transition-shadow motion-safe:duration-[var(--duration-base)]">
      <div className="relative">
        <CardImage image={image} hoverImage={hoverImage} variant={variant} priority={priority ?? false} faded={!inStock && !upcoming} />
        <div className="absolute left-2 top-2">
          {upcoming ? (
            // Dark text on green: white on green fails contrast. Not faded: shoppers should see what is coming.
            <span className="rounded-sm bg-accent px-2 py-0.5 text-xs font-semibold text-on-accent">Upcoming</span>
          ) : inStock ? (
            <DiscountBadge price={price} oldPrice={oldPrice} />
          ) : (
            <span className="rounded-sm bg-text-muted px-2 py-0.5 text-xs font-semibold text-on-dark">Out of stock</span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2 md:p-3">
        {priceHidden ? (
          <p className="text-sm font-semibold leading-7 text-text-muted">Price coming soon</p>
        ) : (
          <Price price={price} oldPrice={oldPrice} />
        )}
        <h3 className="line-clamp-2 min-h-10 text-sm">
          <Link href={`/product/${slug}`} className="after:absolute after:inset-0">
            {name}
          </Link>
        </h3>
        <div className="mt-auto pt-1">
          <CardActions
            productId={id}
            name={name}
            price={price}
            imageSrc={image.src400}
            popupImageSrc={image.src800}
            inStock={inStock}
            hasOptions={hasOptions}
            defaultVariantId={defaultVariantId}
            defaultSku={defaultSku}
          />
        </div>
      </div>
    </article>
  );
}
