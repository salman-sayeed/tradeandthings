"use client";

import dynamic from "next/dynamic";
import { Check, ShoppingCart, ShoppingCartPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart, useCartUi } from "@/features/cart/store";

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
};

const ADDED_MS = 1500;

/**
 * Buy now + circle add-to-cart. One variant: Buy now goes to checkout with only that item
 * (cart untouched); add puts it in the cart with a toast. Several: both open the size popup.
 */
export function CardActions(props: CardActionsProps) {
  const { productId, name, price, imageSrc, popupImageSrc, inStock, hasOptions, defaultVariantId } = props;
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

  const buyNow = (variantId: string) => router.push(`/checkout?buy=${encodeURIComponent(variantId)}`);
  const addToCart = (variantId: string) => {
    add(variantId);
    showAdded({ name, imageSrc });
    setAdded(true);
  };

  return (
    <div className="@container relative z-10 flex items-center gap-2">
      <button
        type="button"
        disabled={!inStock}
        onClick={() => (hasOptions ? setPopupOpen(true) : buyNow(defaultVariantId))}
        className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md bg-accent px-2 text-sm font-semibold text-on-accent hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        {/* Narrow cards (360 px phones) drop the icon so "Buy now" fits (PRODUCT-CARD.md section 3) */}
        <ShoppingCart aria-hidden size={16} className="hidden shrink-0 @min-[12rem]:block" />
        <span className="whitespace-nowrap">Buy now</span>
      </button>
      <button
        type="button"
        disabled={!inStock}
        onClick={() => (hasOptions ? setPopupOpen(true) : addToCart(defaultVariantId))}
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
          onBuyNow={(variant) => buyNow(variant.id)}
          onAddToCart={(variant) => {
            addToCart(variant.id);
            setPopupOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
