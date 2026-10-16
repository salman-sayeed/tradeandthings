// Pure parts of the new-order push (docs/ADMIN.md 4.2). No imports, so `npm test` runs it directly.

export type PushPayload = { title: string; body: string; url: string; tag: string };

const taka = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Order number, total and district only: never the phone or the address (ADMIN.md 4.2). */
export function newOrderPayload(order: { orderNumber: string; total: number; district: string }): PushPayload {
  return {
    title: "New order",
    body: `${order.orderNumber} · ৳${taka.format(order.total)} · ${order.district}`,
    url: `/admin/orders/${order.orderNumber}`,
    tag: order.orderNumber, // the same order never shows twice on one device
  };
}

export type Subscription = { id: number; endpoint: string; p256dh: string; auth: string };

/** The push service answers 404 or 410 for a device that unsubscribed: delete it. */
export const isDeadSubscription = (statusCode: number | undefined) => statusCode === 404 || statusCode === 410;

/**
 * Send one payload to every device. Never throws: a failing device must not stop the others.
 * Returns which subscriptions worked and which are dead.
 */
export async function sendToAll(
  subscriptions: Subscription[],
  send: (subscription: Subscription) => Promise<void>,
): Promise<{ delivered: number[]; dead: number[] }> {
  const results = await Promise.allSettled(subscriptions.map((s) => send(s)));
  const delivered: number[] = [];
  const dead: number[] = [];
  results.forEach((r, i) => {
    const id = subscriptions[i]!.id;
    if (r.status === "fulfilled") delivered.push(id);
    else if (isDeadSubscription((r.reason as { statusCode?: number } | undefined)?.statusCode)) dead.push(id);
  });
  return { delivered, dead };
}
