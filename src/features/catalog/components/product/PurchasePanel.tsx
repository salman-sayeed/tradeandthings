"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import { contact, addToCart as trackAddToCart, viewContent } from "@/features/analytics/track";
import { LOW_STOCK_THRESHOLD, MAX_QTY_PER_LINE } from "@/features/cart/constants";
import { useCart, useCartUi } from "@/features/cart/store";
import { buildWhatsAppLink } from "../../lib/buildWhatsAppLink";
import type { ProductVariant, VariantOption } from "../../types";
import { useVariantSelection } from "../options/useVariantSelection";
import { VariantSelector } from "../options/VariantSelector";
import { ActionButtons } from "./ActionButtons";
import { MobileStickyBar } from "./MobileStickyBar";
import { ProductPrice } from "./ProductPrice";
import { QuantityStepper } from "./QuantityStepper";
import { SizeChartButton } from "./SizeChartButton";
import { SkuLine } from "./SkuLine";

type PurchasePanelProps = {
  productId: string;
  name: string;
  productCode: string;
  /** Cached values: replaced by the live call once it returns */
  price: number;
  oldPrice: number | null;
  inStock: boolean;
  /** Not orderable yet: no live stock call, no size picker or quantity, WhatsApp asks when it arrives */
  upcoming: boolean;
  /** Upcoming only: "Price coming soon" instead of the price */
  priceHidden: boolean;
  variants: ProductVariant[];
  hasSizes: boolean;
  /** Cached chart; the live call may replace it */
  sizeChartUrl: string | null;
  /** Canonical product URL for the WhatsApp message */
  url: string;
  /** 400 px image for the "Added to cart" toast */
  imageSrc: string;
};

/**
 * Everything on the page that needs live data: price, sizes, quantity, SKU and the four
 * buttons, plus the mobile sticky bar (PRODUCT-PAGE.md sections 5 to 8). Live stock and price
 * come from getVariantStock on load (never cached); if that fails, the cached data is used
 * and checkout makes the final check.
 */
export function PurchasePanel(props: PurchasePanelProps) {
  const { productId, name, productCode, price, oldPrice, inStock, upcoming, priceHidden, variants, hasSizes, sizeChartUrl, url, imageSrc } = props;
  const router = useRouter();
  const add = useCart((s) => s.add);
  const showAdded = useCartUi((s) => s.showAdded);
  const sizeLabelId = useId();
  const sizesRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);

  const fallback = useMemo<VariantOption[]>(
    () => variants.map((v) => ({ id: v.id, sku: v.sku, sizeLabel: v.sizeLabel, stock: inStock ? MAX_QTY_PER_LINE : 0, price })),
    [variants, inStock, price],
  );
  const selection = useVariantSelection(productId, !upcoming, fallback);
  const [qty, setQty] = useState(1);
  const live = selection.status === "ready";

  // One-variant products need no choice: their only variant is always the selection
  const only = hasSizes ? null : (selection.variants[0] ?? fallback[0] ?? null);
  const chosen = hasSizes ? selection.selected : only;
  const outOfStock = upcoming || (live ? selection.soldOut : !inStock);
  const stock = chosen && selection.status !== "loading" ? chosen.stock : null;
  const maxQty = Math.max(1, Math.min(stock ?? MAX_QTY_PER_LINE, MAX_QTY_PER_LINE));
  const shownPrice = chosen?.price ?? selection.variants[0]?.price ?? price;
  const chart = selection.sizeChartUrl ?? sizeChartUrl;
  const skuOf = (id: string | undefined) => variants.find((v) => v.id === id)?.sku;
  const sku = (chosen && skuOf(chosen.id)) || (variants.length === 1 ? variants[0]!.sku : productCode);

  useEffect(() => {
    if (qty > maxQty) setQty(maxQty);
  }, [qty, maxQty]);

  // ViewContent / view_item once per product: product code and the cached page price
  useEffect(() => {
    viewContent({ id: productCode, name, price });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  /** The variant to act on, or null after showing "Please select a size" at the size boxes */
  const requireVariant = (): VariantOption | null => {
    if (!hasSizes) return only;
    const variant = selection.requireSelection();
    if (!variant) {
      const first = sizesRef.current?.querySelector<HTMLButtonElement>('[role="radio"]:not([disabled])');
      sizesRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      first?.focus({ preventScroll: true });
    }
    return variant;
  };

  const addToCart = () => {
    const variant = requireVariant();
    if (!variant) return;
    add(variant.id, qty);
    trackAddToCart({ id: variant.sku || skuOf(variant.id) || productCode, name, price: variant.price, qty });
    showAdded({ name, imageSrc });
  };
  const buyNow = () => {
    const variant = requireVariant();
    if (!variant) return;
    trackAddToCart({ id: variant.sku || skuOf(variant.id) || productCode, name, price: variant.price, qty });
    // Only this item and quantity; the cart stays as it was (CHECKOUT.md section 3)
    router.push(`/checkout?buy=${encodeURIComponent(variant.id)}${qty > 1 ? `&qty=${qty}` : ""}`);
  };

  const whatsappHref = buildWhatsAppLink({
    number: siteConfig.contact.whatsapp,
    shopName: siteConfig.name,
    productName: name,
    size: hasSizes && chosen ? chosen.sizeLabel : null,
    quantity: qty,
    price: shownPrice,
    sku,
    url,
    available: !outOfStock,
    upcoming,
  });
  // Out of stock: ask about a restock without choosing a size
  const onWhatsApp = () => {
    const opens = outOfStock || requireVariant() !== null;
    if (opens) contact("whatsapp", productCode);
    return opens;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        {priceHidden ? (
          <p className="text-xl font-semibold text-text-muted">Price coming soon</p>
        ) : (
          <ProductPrice price={shownPrice} oldPrice={oldPrice} />
        )}
        <p className="text-sm text-text-muted">
          Shipping calculated at checkout.{" "}
          <Link href="/payment-shipping" className="underline hover:text-text">Delivery details</Link>
        </p>
      </div>

      {upcoming && hasSizes ? (
        <p className="text-sm">
          <span className="font-semibold">Sizes: </span>
          {variants.map((v) => v.sizeLabel).join(", ")}
        </p>
      ) : hasSizes ? (
        <div ref={sizesRef} className="flex scroll-mt-[calc(var(--navbar-h)+16px)] flex-col gap-2">
          <p id={sizeLabelId} className="text-sm font-semibold">
            Size{chosen ? <span className="font-normal">: {chosen.sizeLabel}</span> : null}
          </p>
          <VariantSelector
            variants={selection.variants}
            selectedId={selection.selected?.id ?? null}
            onSelect={selection.select}
            loading={selection.status === "loading"}
            labelledBy={sizeLabelId}
            skeletonCount={variants.length}
          />
          <p aria-live="polite" className="min-h-5 text-sm text-danger">{selection.needsSize ? "Please select a size" : ""}</p>
          {chart ? <SizeChartButton src={chart} productName={name} /> : null}
        </div>
      ) : null}

      {upcoming ? (
        <p className="flex flex-wrap items-center gap-2 text-sm text-text-muted" role="status">
          <span className="rounded-sm bg-accent px-2 py-0.5 text-sm font-semibold text-on-accent">Upcoming</span>
          Not available to order yet. Ask us on WhatsApp to hear when it arrives.
        </p>
      ) : outOfStock ? (
        <p className="text-base font-semibold text-danger" role="status">Out of stock</p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <QuantityStepper value={qty} max={maxQty} disabled={hasSizes && !chosen} onChange={setQty} />
          {live && stock !== null && stock > 0 && stock <= LOW_STOCK_THRESHOLD ? (
            <p className="text-sm font-semibold text-warning">Only {stock} left</p>
          ) : null}
        </div>
      )}

      <SkuLine sku={sku} />

      <div ref={buttonsRef}>
        <ActionButtons
          canBuy={!outOfStock}
          onAddToCart={addToCart}
          onBuyNow={buyNow}
          whatsappHref={whatsappHref}
          onWhatsApp={onWhatsApp}
          onCall={() => contact("call", productCode)}
        />
      </div>

      <MobileStickyBar target={buttonsRef} canBuy={!outOfStock} onAddToCart={addToCart} onBuyNow={buyNow} />
    </div>
  );
}
