import { ChevronRight, LogOut, MapPin, Package, UserRound } from "lucide-react";
import Link from "next/link";
import { logOut } from "@/features/auth/server/logout";
import { maskPhone } from "../mask";
import type { AccountOrderRow, AccountProfile } from "../types";
import { AccountAvatar } from "./AccountAvatar";
import { OrderList } from "./OrderList";

type Props = {
  profile: AccountProfile;
  recentOrders: AccountOrderRow[];
  /** the new number while a phone change waits for staff */
  pendingPhone: string | null;
};

const LINKS = [
  { href: "/account/orders", label: "My orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/profile", label: "Profile", icon: UserRound },
] as const;

/** /account (ACCOUNT.md section 3): greeting, profile summary, 3 newest orders, section links. */
export function AccountOverview({ profile, recentOrders, pendingPhone }: Props) {
  const firstName = profile.name.split(/\s+/)[0] ?? profile.name;
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-xl font-semibold">Hello, {firstName}</h2>
      <section aria-label="Your details" className="flex items-start gap-3 rounded-md border border-border p-4">
        <AccountAvatar size={48} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="font-semibold">{profile.name}</p>
          <p className="break-all text-sm text-text-muted">{maskPhone(profile.phone)} · {profile.email}</p>
          {pendingPhone ? <p className="text-sm text-warning">Phone change waiting for verification: {pendingPhone}</p> : null}
        </div>
        <Link href="/account/profile" className="flex min-h-11 shrink-0 items-center rounded-sm border border-text px-3 text-sm hover:bg-bg-subtle">Edit profile</Link>
      </section>
      <section aria-labelledby="recent-title" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 id="recent-title" className="text-lg font-semibold">Recent orders</h2>
          {recentOrders.length ? <Link href="/account/orders" className="text-sm text-accent-text hover:underline">See all ›</Link> : null}
        </div>
        <OrderList rows={recentOrders} />
      </section>
      <ul className="grid gap-3 sm:grid-cols-3">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="flex min-h-14 items-center gap-3 rounded-md border border-border px-4 hover:bg-bg-subtle">
              <Icon size={20} aria-hidden /> <span className="flex-1 font-semibold">{label}</span> <ChevronRight size={18} aria-hidden className="text-text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      <form action={logOut} className="lg:hidden">
        <button type="submit" className="flex min-h-11 w-full items-center justify-center gap-2 rounded-sm border border-text px-4 hover:bg-bg-subtle">
          <LogOut size={18} aria-hidden /> Log out
        </button>
      </form>
    </div>
  );
}
