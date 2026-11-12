"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useAccount } from "@/features/auth/components/useAccount";

/**
 * Top of the mobile drawer (NAVBAR.md section 5). Logged in: name and phone (a link to
 * /account, part C), and Log out. Logged out: "Hello There" with Sign in and Register.
 */
export function DrawerProfileCard() {
  const { status, customer, signOut } = useAccount();
  const loggedIn = status === "customer" && customer;

  return (
    <div className="flex items-center gap-3 border-b border-border px-4 py-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-bg-subtle text-text-muted">
        <UserRound aria-hidden size={22} />
      </span>
      {loggedIn ? (
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <Link href="/account" className="min-w-0 flex-1 hover:underline" aria-label={`My account: ${customer.name}`}>
            <p className="truncate font-semibold">{customer.name}</p>
            <p className="text-sm text-text-muted">{customer.phone}</p>
          </Link>
          <button type="button" onClick={signOut} className="min-h-11 shrink-0 px-2 text-sm text-accent-text">
            Log out
          </button>
        </div>
      ) : (
        <div className="min-w-0">
          <p className="font-semibold">Hello There</p>
          <p className="text-sm">
            <Link href="/login" className="text-accent-text hover:underline">Sign in</Link>
            <span className="text-text-muted"> or </span>
            <Link href="/register" className="text-accent-text hover:underline">Register</Link>
          </p>
        </div>
      )}
    </div>
  );
}
