"use client";

import { usePathname } from "next/navigation";
import { startTransition, useEffect } from "react";
import { useAccountStore } from "../account-store";
import { logOut } from "../server/logout";

/** The account state for the navbar, re-checked after each navigation (login and logout redirect). */
export function useAccount() {
  const pathname = usePathname();
  const status = useAccountStore((s) => s.status);
  const customer = useAccountStore((s) => s.customer);
  const refresh = useAccountStore((s) => s.refresh);

  useEffect(() => {
    void refresh();
  }, [pathname, refresh]);

  const signOut = () => {
    useAccountStore.getState().setGuest();
    startTransition(() => logOut());
  };
  return { status, customer, signOut };
}
