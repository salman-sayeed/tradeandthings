import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { pageOpenGraph } from "@/lib/seo";
import { ContactPage } from "@/features/content/components/ContactPage";
import { contactLines, hasSocialLinks } from "@/features/content/server/contact";

// Contact Us (docs/layouts/CONTENT.md section 4). Static: reads only config/site.ts. No form.
const description = `Call, WhatsApp or email ${siteConfig.name}. Address, phone and social links.`;

export const metadata: Metadata = {
  title: "Contact Us",
  description,
  alternates: { canonical: "/contact" },
  openGraph: pageOpenGraph({ title: `Contact ${siteConfig.name}`, description, url: "/contact" }),
};

export default function ContactRoute() {
  return <ContactPage lines={contactLines()} showSocials={hasSocialLinks()} />;
}
