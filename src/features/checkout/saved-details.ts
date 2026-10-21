import type { SavedDetails } from "./types";

// Guests' last used details, to prefill the next checkout (CHECKOUT.md section 4). Browser only.

const KEY = "tt-checkout-details";
const FIELDS = ["customerName", "phone", "email", "districtId", "areaId", "address"] as const;

export function readSavedDetails(): Partial<SavedDetails> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!raw || typeof raw !== "object") return {};
    const out: Partial<SavedDetails> = {};
    for (const f of FIELDS) {
      const v = (raw as Record<string, unknown>)[f];
      if (typeof v === "string" && v.length <= 300) out[f] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveDetails(details: SavedDetails) {
  try {
    localStorage.setItem(KEY, JSON.stringify(details));
  } catch {
    // storage full or blocked: prefill is only a convenience
  }
}
