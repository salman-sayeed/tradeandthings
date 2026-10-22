// Meta Pixel + Google Analytics 4 events (CHECKOUT.md section 9, SPEC section 15). Every call
// is a no-op until initAnalytics() ran with at least one id, and is safe on the server.
// Never pass a name, phone, address or email here: no advanced matching, no customer data.

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue: unknown[]; push: unknown; loaded: boolean; version: string };
type AnalyticsWindow = { fbq?: Fbq; _fbq?: Fbq; gtag?: (...args: unknown[]) => void; dataLayer?: unknown[]; localStorage?: Storage };

export type AnalyticsIds = { pixelId?: string; gaId?: string };
/** One product line. `id` is the variant SKU, or the product code before a size is chosen. */
export type TrackItem = { id: string; name: string; price: number; qty: number };

const CURRENCY = "BDT";
const PURCHASES_KEY = "tt-purchases-sent";
const MAX_PURCHASES = 20;

let ids: AnalyticsIds = {};
let lastPath: string | null = null;

function win(): AnalyticsWindow | null {
  return typeof window === "undefined" ? null : (window as unknown as AnalyticsWindow);
}

/**
 * Sets the ids and installs the official queue stubs, so events fired before fbevents.js and
 * gtag.js arrive are kept and sent once they load. Safe to call more than once.
 */
export function initAnalytics(next: AnalyticsIds) {
  const w = win();
  if (!w || (ids.pixelId === next.pixelId && ids.gaId === next.gaId)) return;
  ids = next;
  if (next.pixelId && !w.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    } as Fbq;
    Object.assign(fbq, { push: fbq, loaded: true, version: "2.0", queue: [] });
    w.fbq = fbq;
    w._fbq = fbq;
    // autoConfig off: Meta must not collect button text or page metadata on its own
    fbq("set", "autoConfig", false, next.pixelId);
    fbq("init", next.pixelId);
  }
  if (next.gaId && !w.gtag) {
    w.dataLayer = w.dataLayer ?? [];
    // gtag.js only reads `arguments` objects, not arrays (Google's snippet)
    w.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
    w.gtag("js", new Date());
    // Enhanced measurement counts client-side route changes itself: no manual page_view.
    // Signals and ad personalisation off: GA only, matching the Content-Security-Policy.
    w.gtag("config", next.gaId, { allow_google_signals: false, allow_ad_personalization_signals: false });
  }
}

function fbq(...args: unknown[]) {
  const w = win();
  if (ids.pixelId && w?.fbq) w.fbq(...args);
}

function gtag(...args: unknown[]) {
  const w = win();
  if (ids.gaId && w?.gtag) w.gtag(...args);
}

const gaItems = (items: TrackItem[]) =>
  items.map((i) => ({ item_id: i.id, item_name: i.name, price: i.price, quantity: i.qty }));
const metaContents = (items: TrackItem[], contentType = "product") => ({
  content_ids: items.map((i) => i.id),
  contents: items.map((i) => ({ id: i.id, quantity: i.qty, item_price: i.price })),
  content_type: contentType,
  num_items: items.reduce((n, i) => n + i.qty, 0),
});
const total = (items: TrackItem[]) => items.reduce((sum, i) => sum + i.price * i.qty, 0);

/** Meta PageView once per pathname (GA counts route changes itself). Repeats are ignored. */
export function pageView(pathname: string) {
  if (pathname === lastPath) return;
  lastPath = pathname;
  fbq("track", "PageView");
}

/** Product page opened: `id` is the product code (PRODUCT-PAGE.md section 11). */
export function viewContent(item: Omit<TrackItem, "qty">) {
  const line = { ...item, qty: 1 };
  fbq("track", "ViewContent", { ...metaContents([line], "product_group"), content_name: item.name, value: item.price, currency: CURRENCY });
  gtag("event", "view_item", { currency: CURRENCY, value: item.price, items: gaItems([line]) });
}

/** A successful add: product page, size popup or card button, and Buy now. */
export function addToCart(item: TrackItem) {
  const value = item.price * item.qty;
  fbq("track", "AddToCart", { ...metaContents([item]), content_name: item.name, value, currency: CURRENCY });
  gtag("event", "add_to_cart", { currency: CURRENCY, value, items: gaItems([item]) });
}

/** WhatsApp or Call pressed on the product page; `productCode` only, never the shopper's number. */
export function contact(method: "whatsapp" | "call", productCode: string) {
  fbq("track", "Contact", { content_ids: [productCode], content_type: "product_group" });
  gtag("event", "contact", { method, item_id: productCode });
}

/** /checkout opened with items; `value` is the server quote's subtotal. Once per visit (caller). */
export function initiateCheckout(items: TrackItem[], value = total(items)) {
  if (items.length === 0) return;
  fbq("track", "InitiateCheckout", { ...metaContents(items), value, currency: CURRENCY });
  gtag("event", "begin_checkout", { currency: CURRENCY, value, items: gaItems(items) });
}

function readSent(storage: Storage): string[] {
  const raw: unknown = JSON.parse(storage.getItem(PURCHASES_KEY) ?? "[]");
  return Array.isArray(raw) ? raw.filter((n): n is string => typeof n === "string") : [];
}

/**
 * The order the server just created, with its saved total (CHECKOUT.md section 9). Sent once per
 * order number: the order number is Meta's eventID and GA's transaction_id, and a flag in
 * localStorage stops a refresh or a later visit from sending it again. Returns true when sent.
 */
export function purchase(order: { orderNumber: string; total: number; items: TrackItem[] }): boolean {
  const w = win();
  if (!w || (!ids.pixelId && !ids.gaId)) return false;
  let storage: Storage | null = null;
  let sent: string[] = [];
  try {
    storage = w.localStorage ?? null;
    if (storage) sent = readSent(storage);
  } catch {
    storage = null;
  }
  if (sent.includes(order.orderNumber)) return false;

  fbq("track", "Purchase", { ...metaContents(order.items), value: order.total, currency: CURRENCY }, { eventID: order.orderNumber });
  gtag("event", "purchase", {
    transaction_id: order.orderNumber,
    currency: CURRENCY,
    value: order.total,
    items: gaItems(order.items),
  });
  try {
    storage?.setItem(PURCHASES_KEY, JSON.stringify([...sent, order.orderNumber].slice(-MAX_PURCHASES)));
  } catch {}
  return true;
}

/** Tests only: forget ids and the last page view. */
export function resetAnalyticsForTests() {
  ids = {};
  lastPath = null;
}
