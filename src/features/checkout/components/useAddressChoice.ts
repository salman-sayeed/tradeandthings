"use client";

import { useState } from "react";
import type { CheckoutAddress } from "../types";
import type { AddressFill, ProfilePrefill } from "./useShipping";

const MAX_ADDRESSES = 2; // the database enforces it too (ACCOUNT.md section 6)

export const preferredAddress = (addresses: CheckoutAddress[]) => addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;

export const addressFill = (a: CheckoutAddress): AddressFill => ({
  customerName: a.fullName, phone: a.phone, districtId: a.districtId, areaId: a.areaId, address: a.address ?? "",
});

/**
 * Logged-in checkout (ACCOUNT.md section 7): which saved address is picked (the default first),
 * and whether a new one is saved after ordering. Guests: no addresses, nothing to save.
 */
export function useAddressChoice(addresses: CheckoutAddress[], profile: ProfilePrefill | null, fill: (a: AddressFill) => void) {
  const preferred = preferredAddress(addresses);
  const [selected, setSelected] = useState<number | "new">(preferred?.id ?? "new");
  const canSave = !!profile && addresses.length < MAX_ADDRESSES;
  const [save, setSave] = useState(canSave && addresses.length === 0);
  const [label, setLabel] = useState(addresses.length === 0 ? "Home" : "");

  const select = (choice: number | "new") => {
    setSelected(choice);
    const address = addresses.find((a) => a.id === choice);
    fill(address ? addressFill(address) : {
      customerName: profile?.customerName ?? "", phone: profile?.phone ?? "", districtId: "", areaId: "", address: "",
    });
  };

  return {
    selected,
    select,
    showSave: canSave && selected === "new",
    save,
    setSave,
    label,
    setLabel,
    /** for placeOrder: null when nothing is to be saved */
    saveLabel: canSave && selected === "new" && save ? label : null,
  };
}
