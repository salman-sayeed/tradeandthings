import { MessageCircle, Phone, ShoppingBag, ShoppingCart } from "lucide-react";
import { siteConfig } from "@/config/site";
import { telHref } from "@/features/layout/links";

type ActionButtonsProps = {
  /** Add to cart and Buy now are disabled when out of stock; WhatsApp and Call never are */
  canBuy: boolean;
  onAddToCart: () => void;
  onBuyNow: () => void;
  whatsappHref: string;
  /** Called before the WhatsApp link opens; return false to stop it (no size chosen) */
  onWhatsApp: () => boolean;
  /** Called when Call for order is pressed (analytics) */
  onCall: () => void;
};

const base = "flex min-h-12 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";

/** Add to cart | Buy now / Order on WhatsApp | Call for order, in a 2 x 2 grid (section 6) */
export function ActionButtons({ canBuy, onAddToCart, onBuyNow, whatsappHref, onWhatsApp, onCall }: ActionButtonsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" disabled={!canBuy} onClick={onAddToCart} className={`${base} bg-accent text-on-accent hover:bg-primary`}>
        <ShoppingBag aria-hidden size={18} />
        Add to cart
      </button>
      <button type="button" disabled={!canBuy} onClick={onBuyNow} className={`${base} bg-text text-on-dark hover:opacity-90`}>
        <ShoppingCart aria-hidden size={18} />
        Buy now
      </button>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => {
          if (!onWhatsApp()) e.preventDefault();
        }}
        className={`${base} border border-text text-center hover:bg-bg-subtle`}
      >
        <MessageCircle aria-hidden size={18} className="shrink-0" />
        <span>Order on WhatsApp</span>
      </a>
      <a href={telHref} onClick={onCall} className={`${base} border border-text text-center hover:bg-bg-subtle`}>
        <Phone aria-hidden size={18} className="shrink-0" />
        <span>
          Call for order
          {/* Laptops cannot place calls: show the number from 1024 px */}
          <span className="hidden lg:inline"> {siteConfig.contact.phone}</span>
        </span>
      </a>
    </div>
  );
}
