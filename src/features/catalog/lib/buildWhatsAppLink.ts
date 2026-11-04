import { formatPrice } from "../../../lib/format-price.ts";

export type WhatsAppOrder = {
  /** Digits only with country code (config/site.ts) */
  number: string;
  shopName: string;
  productName: string;
  /** null for products without sizes: the Size line is left out */
  size: string | null;
  quantity: number;
  price: number;
  /** Variant SKU, or the product code when no size applies */
  sku: string;
  url: string;
  /** false: "is this item available again?" with product, SKU and link only */
  available: boolean;
  /** Upcoming product (not available): asks when it arrives instead of "available again" */
  upcoming?: boolean;
};

/** Click-to-chat link with the order prefilled (PRODUCT-PAGE.md section 6). Real line breaks, no padding. */
export function buildWhatsAppLink(order: WhatsAppOrder): string {
  const lines = order.available
    ? [
        `Hello ${order.shopName}, I'm interested in:`,
        `Product: ${order.productName}`,
        ...(order.size ? [`Size: ${order.size}`] : []),
        `Quantity: ${order.quantity}`,
        `Price: ${formatPrice(order.price)}`,
        `SKU: ${order.sku}`,
        `Link: ${order.url}`,
      ]
    : [
        order.upcoming
          ? `Hello ${order.shopName}, when will this upcoming item be available?`
          : `Hello ${order.shopName}, is this item available again?`,
        `Product: ${order.productName}`,
        `SKU: ${order.sku}`,
        `Link: ${order.url}`,
      ];
  return `https://wa.me/${order.number}?text=${encodeURIComponent(lines.join("\n"))}`;
}
