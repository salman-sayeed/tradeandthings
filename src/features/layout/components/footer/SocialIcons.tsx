import { FaFacebookF, FaInstagram, FaTiktok, FaXTwitter, FaYoutube } from "react-icons/fa6";
import { siteConfig } from "@/config/site";

const NETWORKS = [
  { key: "facebook", name: "Facebook", Icon: FaFacebookF },
  { key: "instagram", name: "Instagram", Icon: FaInstagram },
  { key: "youtube", name: "YouTube", Icon: FaYoutube },
  { key: "x", name: "X", Icon: FaXTwitter },
  { key: "tiktok", name: "TikTok", Icon: FaTiktok },
] as const;

/** Circle social links in a fixed order. A network with no URL in the config is not shown. */
export function SocialIcons() {
  const links = NETWORKS.filter((n) => siteConfig.social[n.key]);
  if (links.length === 0) return null;
  return (
    <ul className="flex gap-3">
      {links.map(({ key, name, Icon }) => (
        <li key={key}>
          <a
            href={siteConfig.social[key]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${siteConfig.name} on ${name}`}
            className="flex size-11 items-center justify-center rounded-full bg-bg text-text hover:bg-accent hover:text-on-accent focus-visible:bg-accent focus-visible:text-on-accent"
          >
            <Icon aria-hidden size={18} />
          </a>
        </li>
      ))}
    </ul>
  );
}
