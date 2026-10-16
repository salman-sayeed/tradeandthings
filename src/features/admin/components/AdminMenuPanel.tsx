import Link from "next/link";
import { siteConfig } from "@/config/site";
import type { NavGroup } from "../nav";
import { AdminNavLinks } from "./AdminNavLinks";
import { SignOutButton } from "./SignOutButton";

type Props = { groups: NavGroup[]; staffName: string; signOut: () => Promise<void>; showLogo?: boolean };

/** Contents of the desktop sidebar and the phone drawer: logo, grouped links, who is signed in. */
export function AdminMenuPanel({ groups, staffName, signOut, showLogo = true }: Props) {
  return (
    <div className="flex h-full flex-col">
      {showLogo ? (
        <Link href="/admin" className="flex min-h-14 items-center px-4 text-lg font-bold">
          {siteConfig.name}
          <span className="ml-2 text-sm font-normal text-text-muted">Admin</span>
        </Link>
      ) : null}
      <div className="flex-1 overflow-y-auto px-2 py-3">
        <AdminNavLinks groups={groups} />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
        <Link href="/admin/password" title="Change your password" className="min-w-0 truncate text-sm font-semibold underline-offset-2 hover:underline">
          {staffName}
        </Link>
        <SignOutButton action={signOut} />
      </div>
    </div>
  );
}
