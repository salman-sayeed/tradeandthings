"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { useAccount } from "@/features/auth/components/useAccount";
import { useHoverMenu } from "../useHoverMenu";

/**
 * Desktop "Sign in" / "Account" button with its menu (NAVBAR.md section 3, AUTH.md part A).
 * Logged out: Login, Register. Logged in: the name, My account (part C) and Log out.
 * Decided in the browser after load; the label keeps its width so nothing jumps.
 */
export function AccountMenu() {
  const { status, customer, signOut } = useAccount();
  const { open, setOpen, rootRef, triggerRef, hoverProps, close } = useHoverMenu<HTMLDivElement>();
  const panelId = useId();
  const item = "flex min-h-11 w-full items-center px-4 text-left text-sm hover:bg-bg-subtle";
  const loggedIn = status === "customer" && customer;

  return (
    <div ref={rootRef} className="relative" {...hoverProps}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 text-sm transition-colors duration-200 hover:text-accent-text focus-visible:text-accent-text aria-expanded:text-accent-text"
      >
        <UserRound aria-hidden size={22} strokeWidth={1.75} />
        <span>{loggedIn ? "Account" : "Sign in"}</span>
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute right-0 top-full z-[var(--z-dropdown)] w-56 rounded-md bg-bg py-2 text-text shadow-popover"
      >
        {loggedIn ? (
          <ul>
            <li className="border-b border-border px-4 pb-2 pt-1">
              <span className="block truncate text-sm font-semibold">{customer.name}</span>
              <span className="block text-xs text-text-muted">{customer.phone}</span>
            </li>
            <li><Link href="/account" className={item} onClick={close}>My account</Link></li>
            <li>
              <button type="button" className={item} onClick={() => { close(); signOut(); }}>
                Log out
              </button>
            </li>
          </ul>
        ) : (
          <ul onClick={close}>
            <li><Link href="/login" className={item}>Login</Link></li>
            <li><Link href="/register" className={item}>Register</Link></li>
          </ul>
        )}
      </div>
    </div>
  );
}
