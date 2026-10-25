import Link from "next/link";
import type { NavLink } from "../../types";

/** One heading and its links. Used for Information, Shop By and Consumer Policy. */
export function FooterLinkColumn({ title, links }: { title: string; links: NavLink[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="inline-flex min-h-11 items-center text-sm transition-colors hover:text-accent-text lg:min-h-9">
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
