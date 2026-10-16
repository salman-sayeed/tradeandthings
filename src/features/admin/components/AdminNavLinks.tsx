"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OrderBadge } from "../alerts/components/OrderBadge";
import { isCurrentLink, type NavGroup } from "../nav";

type Props = { groups: NavGroup[] };

/** The grouped admin links with the current page highlighted. Used by the sidebar and the drawer. */
export function AdminNavLinks({ groups }: Props) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex flex-col gap-5">
      {groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <h2 className="px-3 text-xs font-semibold uppercase text-text-muted">{group.label}</h2>
          <ul className="flex flex-col">
            {group.links.map((link) => {
              const current = isCurrentLink(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={current ? "page" : undefined}
                    className={`flex min-h-11 items-center justify-between gap-2 rounded-sm px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary ${
                      current ? "bg-accent font-semibold text-on-accent" : "hover:bg-bg-subtle"
                    }`}
                  >
                    {link.label}
                    {link.orderBadge ? <OrderBadge /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
