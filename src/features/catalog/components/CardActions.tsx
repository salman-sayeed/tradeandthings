"use client";

import dynamic from "next/dynamic";
import { Check, ShoppingCart, ShoppingCartPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { addToCart as trackAddToCart } from "@/features/analytics/track";
import { useCart, useCartUi } from "@/features/cart/store";
import type { VariantOption } from "../types";

// The popup (and its live stock call) loads only when a product with sizes is clicked.
const OptionsPopup = dynamic(() => import("./options/OptionsPopup").then((m) => m.OptionsPopup));

type CardActionsProps = {
  productId: string;
  name: string;
  price: number;
  imageSrc: string;
  popupImageSrc: string;
  inStock: boolean;
  hasOptions: boolean;
  defaultVariantId: string;
  defaultSku: string;
};

const ADDED_MS = 1500;

/**
 * Buy now + circle add-to-cart. One variant: Buy now goes to checkout with only that item
 * (cart untouched); add puts it in the cart with a toast. Several: both open the size popup.
 */
export function CardActions(props: CardActionsProps) {
  const { productId, name, price, imageSrc, popupImageSrc, inStock, hasOptions, defaultVariantId, defaultSku } = props;
  const router = useRouter();
  const add = useCart((s) => s.add);
  const showAdded = useCartUi((s) => s.showAdded);
  const [popupOpen, setPopupOpen] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), ADDED_MS);
    return () => clearTimeout(t);
  }, [added]);

  // The one variant of a card without options, priced as the card shows it
  const single: VariantOption = { id: defaultVariantId, sku: defaultSku, sizeLabel: "", stock: 1, price };
  const buyNow = (variant: VariantOption) => {
    trackAddToCart({ id: variant.sku, name, price: variant.price, qty: 1 });
    router.push(`/checkout?buy=${encodeURIComponent(variant.id)}`);
  };
  const addToCart = (variant: VariantOption) => {
    add(variant.id);
    trackAddToCart({ id: variant.sku, name, price: variant.price, qty: 1 });
    showAdded({ name, imageSrc });
    setAdded(true);
  };

  return (
    <div className="@container relative z-10 flex items-center gap-2">
      <button
        type="button"
        disabled={!inStock}
        onClick={() => (hasOptions ? setPopupOpen(true) : buyNow(single))}
        className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md bg-accent px-2 text-sm font-semibold text-on-accent hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        {/* Narrow cards (360 px phones) drop the icon so "Buy now" fits (PRODUCT-CARD.md section 3) */}
        <ShoppingCart aria-hidden size={16} className="hidden shrink-0 @min-[12rem]:block" />
        <span className="whitespace-nowrap">Buy now</span>
      </button>
      <button
        type="button"
        disabled={!inStock}
        onClick={() => (hasOptions ? setPopupOpen(true) : addToCart(single))}
        aria-label={added ? `Added ${name} to cart` : `Add ${name} to cart`}
        className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border hover:border-accent hover:bg-accent hover:text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
      >
        {added ? <Check aria-hidden size={18} /> : <ShoppingCartPlus aria-hidden size={18} />}
      </button>
      {hasOptions && popupOpen ? (
        <OptionsPopup
          open={popupOpen}
          onClose={() => setPopupOpen(false)}
          productId={productId}
          name={name}
          price={price}
          imageSrc={popupImageSrc}
          onBuyNow={buyNow}
          onAddToCart={(variant) => {
            addToCart(variant);
            setPopupOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
