import { siteConfig } from "@/config/site";
import type { ContactLine } from "../types";

/** Contact lines from config/site.ts, the only source (CONTENT.md section 4). Empty values are left out. */
export function contactLines(): ContactLine[] {
  const { phone, whatsapp, email, address, mapUrl } = siteConfig.contact;
  const lines: ContactLine[] = [
    { kind: "phone", label: "Call", value: phone, href: `tel:${phone}` },
    { kind: "whatsapp", label: "WhatsApp", value: "Chat with us", href: `https://wa.me/${whatsapp}` },
    { kind: "email", label: "Email", value: email, href: `mailto:${email}` },
    { kind: "address", label: "Address", value: address, href: mapUrl || null },
  ];
  return lines.filter((l) => ({ phone, whatsapp, email, address })[l.kind]);
}

/** The "Follow us" row shows only when at least one network has a URL. */
export const hasSocialLinks = () => Object.values(siteConfig.social).some(Boolean);
