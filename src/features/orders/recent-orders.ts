// "Your recent orders" (TRACK-ORDER.md section 2): up to 10 {number, phone, placedAt} in
// localStorage, dropped after 90 days. Convenience only; the order lives in the database.
// Pure list logic is exported for tests; read/write touch localStorage (browser only).

export type RecentOrder = { number: string; phone: string; placedAt: number };

const KEY = "tt-recent-orders";
const MAX = 10;
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
const JUST_PLACED_KEY = "tt-just-placed";

export function cleanRecent(stored: unknown, now: number): RecentOrder[] {
  if (!Array.isArray(stored)) return [];
  return stored
    .filter(
      (o): o is RecentOrder =>
        !!o &&
        typeof o.number === "string" && /^TT-\d{12}$/.test(o.number) &&
        typeof o.phone === "string" && /^01[3-9]\d{8}$/.test(o.phone) &&
        typeof o.placedAt === "number" && now - o.placedAt <= MAX_AGE_MS,
    )
    .slice(0, MAX);
}

/** Newest first, one entry per order number, at most 10. */
export function addRecent(list: RecentOrder[], order: RecentOrder): RecentOrder[] {
  return [order, ...list.filter((o) => o.number !== order.number)].slice(0, MAX);
}

export function readRecentOrders(): RecentOrder[] {
  try {
    return cleanRecent(JSON.parse(localStorage.getItem(KEY) ?? "[]"), Date.now());
  } catch {
    return [];
  }
}

export function rememberOrder(number: string, phone: string, placedAt: number = Date.now()) {
  try {
    const list = addRecent(readRecentOrders(), { number, phone, placedAt });
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // storage blocked: the order page will ask for the phone instead
  }
}

export function findRecentPhone(number: string): string | null {
  return readRecentOrders().find((o) => o.number === number)?.phone ?? null;
}

/** The "Order placed" banner shows once, right after checkout (not on a later refresh). */
export function markJustPlaced(number: string) {
  try {
    sessionStorage.setItem(JUST_PLACED_KEY, number);
  } catch {}
}

/** True right after checkout. The flag is cleared when the page is left or reloaded. */
export function isJustPlaced(number: string): boolean {
  try {
    if (sessionStorage.getItem(JUST_PLACED_KEY) !== number) return false;
    window.addEventListener("pagehide", () => sessionStorage.removeItem(JUST_PLACED_KEY), { once: true });
    return true;
  } catch {
    return false;
  }
}
