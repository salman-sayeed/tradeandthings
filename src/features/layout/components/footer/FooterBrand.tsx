import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { siteConfig } from "@/config/site";
import { telHref } from "../../links";
import { SocialIcons } from "./SocialIcons";

const line = "flex min-h-11 items-center gap-3 text-sm";

/** Column 1: logo, description, address, phone, email, social icons. */
export function FooterBrand() {
  const { address, mapUrl, phone, email } = siteConfig.contact;
  return (
    <div className="flex flex-col gap-3">
      <Logo size="footer" className="self-start" />
      <p className="text-sm text-text-muted">{siteConfig.description}</p>
      <address className="not-italic">
        <a href={mapUrl} target="_blank" rel="noopener noreferrer" className={`${line} w-fit transition-colors hover:text-accent-text`}>
          <MapPin aria-hidden size={18} className="shrink-0" />{address}
        </a>
        <a href={telHref} className={`${line} w-fit transition-colors hover:text-accent-text`}>
          <Phone aria-hidden size={18} className="shrink-0" />{phone}
        </a>
        <a href={`mailto:${email}`} className={`${line} w-fit transition-colors hover:text-accent-text`}>
          <Mail aria-hidden size={18} className="shrink-0" />{email}
        </a>
      </address>
      <SocialIcons />
    </div>
  );
}
