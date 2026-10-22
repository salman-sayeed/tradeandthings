import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { buildCsp } from "../../lib/csp.ts";
import { addToCart, initAnalytics, pageView, purchase, resetAnalyticsForTests, viewContent } from "./track.ts";

type FakeWindow = { fbq?: { queue: unknown[][] }; dataLayer?: IArguments[]; localStorage: Storage };

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

const g = globalThis as unknown as { window?: FakeWindow };
const order = { orderNumber: "TT-482916037524", total: 1350, items: [{ id: "MN-PNJ-101-RED-M", name: "Panjabi - Red", price: 1250, qty: 1 }] };
const metaEvents = () => (g.window!.fbq?.queue ?? []).filter((a) => a[0] === "track").map((a) => a[1]);
const gaEvents = () => (g.window!.dataLayer ?? []).map((a) => [...a]).filter((a) => a[0] === "event").map((a) => a[1]);

beforeEach(() => {
  resetAnalyticsForTests();
  g.window = { localStorage: memoryStorage() };
});
afterEach(() => {
  delete g.window;
});

test("no ids: every call is a no-op and nothing is stored", () => {
  initAnalytics({});
  pageView("/");
  viewContent({ id: "MN-PNJ-101", name: "Panjabi", price: 1250 });
  addToCart({ id: "MN-PNJ-101-RED-M", name: "Panjabi", price: 1250, qty: 1 });
  assert.equal(purchase(order), false);
  assert.equal(g.window!.fbq, undefined);
  assert.equal(g.window!.dataLayer, undefined);
  assert.equal(g.window!.localStorage.length, 0);
});

test("no window (server render): calls do nothing and do not throw", () => {
  delete g.window;
  initAnalytics({ pixelId: "1", gaId: "G-TEST" });
  assert.equal(purchase(order), false);
});

test("events go to both Meta and GA in BDT", () => {
  initAnalytics({ pixelId: "1664215891880481", gaId: "G-TEST" });
  addToCart({ id: "MN-PNJ-101-RED-M", name: "Panjabi", price: 1250, qty: 2 });
  assert.deepEqual(metaEvents(), ["AddToCart"]);
  assert.deepEqual(gaEvents(), ["add_to_cart"]);
  const ga = [...g.window!.dataLayer!.at(-1)!][2] as { value: number; currency: string; items: { item_id: string }[] };
  assert.equal(ga.value, 2500);
  assert.equal(ga.currency, "BDT");
  assert.equal(ga.items[0]!.item_id, "MN-PNJ-101-RED-M");
});

test("Meta PageView once per pathname (first load and Strict Mode repeats)", () => {
  initAnalytics({ pixelId: "1" });
  pageView("/");
  pageView("/");
  pageView("/men");
  assert.deepEqual(metaEvents(), ["PageView", "PageView"]);
});

test("Purchase only once per order number, with the order number as event id", () => {
  initAnalytics({ pixelId: "1", gaId: "G-TEST" });
  assert.equal(purchase(order), true);
  assert.equal(purchase(order), false);
  resetAnalyticsForTests(); // a later visit: new page, same browser storage
  initAnalytics({ pixelId: "1", gaId: "G-TEST" });
  assert.equal(purchase(order), false);
  assert.deepEqual(metaEvents(), ["Purchase"]);
  assert.deepEqual(gaEvents(), ["purchase"]);
  const meta = g.window!.fbq!.queue.find((a) => a[1] === "Purchase")!;
  assert.deepEqual(meta[3], { eventID: "TT-482916037524" });
  const ga = [...g.window!.dataLayer!.find((a) => a[1] === "purchase")!][2] as { transaction_id: string; value: number };
  assert.equal(ga.transaction_id, "TT-482916037524");
  assert.equal(ga.value, 1350);
  assert.equal(purchase({ ...order, orderNumber: "TT-000000000001" }), true);
});

test("Purchase still sends when localStorage is blocked", () => {
  g.window!.localStorage = { getItem: () => { throw new Error("blocked"); } } as unknown as Storage;
  initAnalytics({ pixelId: "1" });
  assert.equal(purchase(order), true);
});

test("CSP: locked down, analytics and Turnstile hosts allowed, no eval in production", () => {
  const csp = buildCsp({ supabaseUrl: "https://abc.supabase.co", dev: false });
  for (const part of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", "frame-src https://challenges.cloudflare.com"]) {
    assert.ok(csp.includes(part), part);
  }
  assert.ok(csp.includes("wss://abc.supabase.co"));
  assert.ok(csp.includes("https://connect.facebook.net") && csp.includes("https://www.googletagmanager.com"));
  assert.ok(!csp.includes("unsafe-eval"));
  assert.ok(!csp.includes("placehold.co"));
});
