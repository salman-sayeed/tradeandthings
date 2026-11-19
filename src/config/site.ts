/**
 * Single source for the shop's name and contact details (navbar, footer, contact page,
 * WhatsApp links). Real values, set Oct 22. A social network with an empty URL is not shown anywhere.
 */
export const siteConfig = {
  name: "Trade & Things",
  description:
    "Trade & Things is an e-commerce platform dedicated to providing quality and reliable lifestyle items to every home.",
  copyrightYear: 2026,
  /** Footer credit: the text, then the name linked to the developer's GitHub (new tab). */
  credit: { text: "Handcrafted for Trade&Things by", name: "</ SALMAN>", url: "https://github.com/salman-sayeed" },
  contact: {
    address: "House H16 (Floor 4A, 4B), Lalmatia Aarong Rd, Dhaka 1207",
    mapUrl: "https://maps.app.goo.gl/LEDf6jHUwvcZ5jU76", // Google Maps pin; the address links here (new tab)
    phone: "+880 1327 941177",         // shown and used in tel: links
    email: "tradeandthingsbd@gmail.com",
    whatsapp: "8801327941177",          // digits only with country code, for wa.me links
  },
  /** Product page "Shipping and returns" note (PRODUCT-PAGE.md section 9); links are added by the page */
  shippingNote:
    "Delivery charges depend on your area and are shown at checkout. Payment, delivery and return rules are on the pages below.",
  social: {
    facebook: "https://www.facebook.com/tradeandthings",
    instagram: "https://www.instagram.com/tradeandthings/",
    youtube: "https://www.youtube.com/@TRADEANDTHINGS",
    x: "https://x.com/TradeandThing",
    tiktok: "https://www.tiktok.com/@tradethingsbd",
  },
} as const;
