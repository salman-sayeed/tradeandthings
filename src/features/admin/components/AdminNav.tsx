import Link from "next/link";
import { OrderAlerts } from "../alerts/components/OrderAlerts";
import { getUnconfirmedCount } from "../alerts/server/actions";
import { signOut } from "../server/login";
import { SignOutButton } from "./SignOutButton";

/** Admin menu on every panel page. The Orders link carries the live unconfirmed count (4.2). */
export function AdminNav() {
  const links = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/orders", label: "Orders", alerts: true },
    { href: "/admin/customers", label: "Customers" },
    { href: "/admin/products", label: "Products" },
    { href: "/admin/stock", label: "Stock" },
    { href: "/admin/blocklist", label: "Blocklist" },
  ];
  return (
    <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border pb-3 text-sm">
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="text-accent-text underline">
          {l.label}
          {l.alerts ? <OrderAlerts getCount={getUnconfirmedCount} /> : null}
        </Link>
      ))}
      <span className="ml-auto"><SignOutButton action={signOut} /></span>
    </nav>
  );
}
