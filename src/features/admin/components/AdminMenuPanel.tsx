import Link from "next/link";
import { siteConfig } from "@/config/site";
import type { NavGroup } from "../nav";
import { AdminNavLinks } from "./AdminNavLinks";

type Props = { groups: NavGroup[]; showLogo?: boolean };

/** Contents of the desktop sidebar and the phone drawer: logo and the grouped links. */
export function AdminMenuPanel({ groups, showLogo = true }: Props) {
  return (
    <div className="flex h-full flex-col">
      {showLogo ? (
        <Link href="/admin" className="flex h-[var(--admin-topbar-h)] shrink-0 items-center gap-2 border-b border-border px-5 text-lg font-bold">
          {siteConfig.name}
          <span className="rounded-sm bg-neutral-subtle px-1.5 text-xs font-semibold text-text-muted">Admin</span>
        </Link>
      ) : null}
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <AdminNavLinks groups={groups} />
      </div>
    </div>
  );
}
