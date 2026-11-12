"use client";

import { LayoutDashboard, LogOut, MapPin, Package, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logOut } from "@/features/auth/server/logout";

const ITEMS = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/orders", label: "My orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/profile", label: "Profile", icon: UserRound },
] as const;

const isCurrent = (pathname: string, href: string) => (href === "/account" ? pathname === href : pathname.startsWith(href));

/**
 * Account menu (ACCOUNT.md section 3): a side menu from 1024 px, a scrollable tab row below.
 * The active item comes from the URL, so the account layout stays free of the session.
 */
export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="My account" className="min-w-0">
      <ul className="-mx-[var(--gutter)] flex gap-1 overflow-x-auto border-b border-border px-[var(--gutter)] lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:border-0 lg:px-0">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const current = isCurrent(pathname, href);
          return (
            <li key={href} className="shrink-0">
              <Link href={href} aria-current={current ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2 whitespace-nowrap px-3 text-sm lg:rounded-sm ${
                  current ? "border-b-2 border-accent font-semibold lg:border-0 lg:bg-neutral-subtle" : "border-b-2 border-transparent hover:bg-bg-subtle lg:border-0"
                }`}>
                <Icon size={18} aria-hidden className="max-lg:hidden" />
                {label}
              </Link>
            </li>
          );
        })}
        <li className="mt-2 border-t border-border pt-2 max-lg:hidden">
          <form action={logOut}>
            <button type="submit" className="flex min-h-11 w-full items-center gap-2 rounded-sm px-3 text-sm hover:bg-bg-subtle">
              <LogOut size={18} aria-hidden /> Log out
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
