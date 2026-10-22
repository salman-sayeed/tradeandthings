import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { ContactPage } from "@/features/content/components/ContactPage";
import { contactLines, hasSocialLinks } from "@/features/content/server/contact";

// Contact Us (docs/layouts/CONTENT.md section 4). Static: reads only config/site.ts. No form.
export const metadata: Metadata = {
  title: "Contact Us",
  description: `Call, WhatsApp or email ${siteConfig.name}. Address, phone and social links.`,
  alternates: { canonical: "/contact" },
  openGraph: { title: `Contact ${siteConfig.name}`, url: "/contact" },
};

export default function ContactRoute() {
  return <ContactPage lines={contactLines()} showSocials={hasSocialLinks()} />;
}
