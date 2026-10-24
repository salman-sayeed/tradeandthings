import Link from "next/link";
import { policiesHref, telHref, whatsappHref } from "../../links";

const row = "flex min-h-11 items-center px-4 text-base";

/** Track Order, About Us, Policies, Call Us, WhatsApp (NAVBAR.md section 5). */
export function DrawerQuickLinks() {
  return (
    <nav aria-label="Quick links" className="border-t border-border py-2">
      <ul>
        <li><Link href="/track-order" className={row}>Track Order</Link></li>
        <li><Link href="/about" className={row}>About Us</Link></li>
        <li><Link href={policiesHref} className={row}>Policies</Link></li>
        <li><a href={telHref} className={row}>Call Us</a></li>
        <li><a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={row}>WhatsApp</a></li>
      </ul>
    </nav>
  );
}
