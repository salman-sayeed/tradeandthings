"use client";

import { create } from "zustand";
import { hasAccountMarker } from "@/lib/customer-cookies";
import type { CustomerSummary } from "./types";

type AccountState = {
  status: "unknown" | "guest" | "customer";
  customer: CustomerSummary | null;
  /** Re-reads the account after load or navigation. Guests (no marker cookie) cost no request. */
  refresh: () => Promise<void>;
  setGuest: () => void;
};

let inFlight: Promise<void> | null = null;

/** Who is signed in, for the navbar menu and the drawer card. Never on the server (rule 6). */
export const useAccountStore = create<AccountState>((set, get) => ({
  status: "unknown",
  customer: null,
  setGuest: () => set({ status: "guest", customer: null }),
  refresh: async () => {
    if (!hasAccountMarker(document.cookie)) {
      if (get().status !== "guest") set({ status: "guest", customer: null });
      return;
    }
    if (get().status === "customer") return;
    inFlight ??= fetch("/api/account/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { customer: null }))
      .then((body: { customer: CustomerSummary | null }) =>
        set(body.customer ? { status: "customer", customer: body.customer } : { status: "guest", customer: null }),
      )
      .catch(() => set({ status: "guest", customer: null }))
      .finally(() => {
        inFlight = null;
      });
    return inFlight;
  },
}));
