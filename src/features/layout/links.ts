import { siteConfig } from "@/config/site";
import type { NavLink } from "./types";

/** Static link lists shared by the navbar, drawer and footer. */
export const telHref = `tel:${siteConfig.contact.phone}`;
export const whatsappHref = `https://wa.me/${siteConfig.contact.whatsapp}`;

export const footerInformation: NavLink[] = [
  { name: "About Us", href: "/about" },
  { name: "Contact Us", href: "/contact" },
  { name: "Terms and Conditions", href: "/terms" },
  { name: "Privacy Policy", href: "/privacy" },
];

export const footerPolicies: NavLink[] = [
  { name: "Return & Refund", href: "/return-refund" },
  { name: "Payment & Shipping", href: "/payment-shipping" },
  { name: "FAQ", href: "/faq" },
];

/** "Policies" in the More menu and drawer is one link (NAVBAR.md assumptions 2 and 3). */
export const policiesHref = "/return-refund";
