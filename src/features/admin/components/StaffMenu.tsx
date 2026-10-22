import { Bell, ChevronDown, KeyRound, LogOut } from "lucide-react";
import Link from "next/link";
import { MenuButton } from "./MenuButton";
import { menuItemClass } from "./classes";

type Props = { staffName: string; roleLabel: string; signOut: () => Promise<void> };

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join("") || "?";

/** The signed-in person in the top bar: change password, order alerts, log out (ADMIN-UI.md 2.3). */
export function StaffMenu({ staffName, roleLabel, signOut }: Props) {
  return (
    <MenuButton
      label={`${staffName}, account menu`}
      triggerClassName="flex h-10 items-center gap-2 rounded-md px-2 text-sm hover:bg-bg-subtle"
      trigger={
        <>
          <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-neutral-subtle text-xs font-semibold">
            {initials(staffName)}
          </span>
          <span className="hidden max-w-40 truncate font-medium sm:inline">{staffName}</span>
          <ChevronDown aria-hidden size={16} className="text-text-muted" />
        </>
      }
    >
      <div className="border-b border-border px-4 py-2">
        <p className="truncate text-sm font-semibold">{staffName}</p>
        <p className="text-xs text-text-muted">{roleLabel}</p>
      </div>
      <Link href="/admin/password" className={menuItemClass}>
        <KeyRound aria-hidden size={18} strokeWidth={1.75} /> Change password
      </Link>
      <Link href="/admin#alerts" className={menuItemClass}>
        <Bell aria-hidden size={18} strokeWidth={1.75} /> Order alerts on this device
      </Link>
      <form action={signOut} className="border-t border-border pt-1">
        <button type="submit" className={`${menuItemClass} w-full`}>
          <LogOut aria-hidden size={18} strokeWidth={1.75} /> Log out
        </button>
      </form>
    </MenuButton>
  );
}
