"use client";

import {
  Ban, Boxes, FileText, FolderTree, House, LayoutDashboard, Package, ScrollText, Settings, ShoppingBag,
  TicketPercent, Truck, UserCog, Users, Wallet, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";
import { OrderBadge } from "../alerts/components/OrderBadge";
import { isCurrentLink, type NavGroup, type NavIcon } from "../nav";

const ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard, orders: ShoppingBag, customers: Users, blocklist: Ban,
  products: Package, stock: Boxes, categories: FolderTree,
  home: House, content: FileText, delivery: Truck, coupons: TicketPercent, payments: Wallet, settings: Settings,
  staff: UserCog, audit: ScrollText,
};

type Props = { groups: NavGroup[] };

/**
 * The grouped admin links (ADMIN-UI.md 2.1): green group headings that are not links, indented
 * icon links, the current page on light grey with a green bar. Used by the sidebar and the drawer.
 */
export function AdminNavLinks({ groups }: Props) {
  const pathname = usePathname();
  // The sidebar and the drawer can both be in the page: keep the heading ids unique.
  const idPrefix = useId();
  return (
    <nav aria-label="Admin" className="flex flex-col gap-6">
      {groups.map((group) => {
        const headingId = `${idPrefix}-${group.label}`;
        return (
          <div key={group.label} className="flex flex-col gap-2">
            <p id={headingId} className="px-3 text-xs font-bold uppercase tracking-wider text-accent-text">{group.label}</p>
            <ul aria-labelledby={headingId} className="flex flex-col gap-0.5 pl-3">
              {group.links.map((link) => {
                const current = isCurrentLink(pathname, link.href);
                const Icon = ICONS[link.icon];
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={current ? "page" : undefined}
                      className={`relative flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors duration-[var(--duration-fast)] ${
                        current
                          ? "bg-neutral-subtle font-semibold before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-accent-text"
                          : "hover:bg-bg-subtle"
                      }`}
                    >
                      <Icon aria-hidden size={20} strokeWidth={1.75} className={current ? "text-accent-text" : "text-text-muted"} />
                      <span className="flex-1 truncate">{link.label}</span>
                      {link.orderBadge ? <OrderBadge /> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
