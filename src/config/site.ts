/**
 * Single source for the shop's name and contact details (navbar, footer, contact page,
 * WhatsApp links). DEVELOPMENT VALUES: replace every one before launch (SPEC section 18).
 * A social network with an empty URL is not shown anywhere.
 */
export const siteConfig = {
  name: "Trade & Things",
  description:
    "Trade & Things is an e-commerce platform dedicated to providing quality and reliable lifestyle items to every home.",
  copyrightYear: 2026,
  credit: "Handcrafted for Trade & Things by Ylvante",
  contact: {
    address: "PLACEHOLDER address, Dhaka",
    phone: "01XXXXXXXXX",              // shown and used in tel: links
    email: "hello@tradeandthings.com",
    whatsapp: "8801XXXXXXXXX",          // digits only with country code, for wa.me links
  },
  /** Product page "Shipping and returns" note (PRODUCT-PAGE.md section 9); links are added by the page */
  shippingNote:
    "Delivery charges depend on your area and are shown at checkout. Payment, delivery and return rules are on the pages below.",
  social: {
    facebook: "",
    instagram: "",
    youtube: "",
    x: "",
    tiktok: "",
  },
} as const;
