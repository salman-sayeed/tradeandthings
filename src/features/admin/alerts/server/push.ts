import "server-only";
import webpush from "web-push";
import { adminUrl } from "@/lib/app-mode";
import { createServiceClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
import { newOrderPayload, sendToAll, type PushPayload, type Subscription } from "../payload";

// Web Push sender (docs/ADMIN.md 4.2). Free: browsers' own push services, VAPID keys from env.
// The service client reads every device; only active staff, and only devices saved after the
// person's last forced logout, receive alerts.

export const pushConfigured = () =>
  !!(publicEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY && serverEnv.VAPID_PRIVATE_KEY && serverEnv.VAPID_SUBJECT);

const TTL_SECONDS = 6 * 60 * 60; // a phone that is off for longer than this does not need the old alert

async function deliver(subscriptions: Subscription[], payload: PushPayload) {
  if (!subscriptions.length) return { delivered: [], dead: [] };
  // Orders are placed on the shop; the tap must open the admin address (SPEC section 4).
  const body = JSON.stringify({ ...payload, url: adminUrl(payload.url) });
  const options = {
    TTL: TTL_SECONDS,
    urgency: "high" as const,
    vapidDetails: {
      subject: serverEnv.VAPID_SUBJECT!,
      publicKey: publicEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
      privateKey: serverEnv.VAPID_PRIVATE_KEY!,
    },
  };
  const result = await sendToAll(subscriptions, async (s) => {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, options);
  });

  const db = createServiceClient();
  if (result.dead.length) await db.from("push_subscriptions").delete().in("id", result.dead);
  if (result.delivered.length) {
    await db.from("push_subscriptions").update({ last_success_at: new Date().toISOString() }).in("id", result.delivered);
  }
  return result;
}

/** Devices that may get alerts: active staff, saved after their last forced logout. */
async function liveSubscriptions(userId?: string): Promise<Subscription[]> {
  let request = createServiceClient()
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth, created_at, staff!inner(active, sessions_revoked_at)")
    .eq("staff.active", true);
  if (userId) request = request.eq("user_id", userId);
  const { data, error } = await request;
  if (error) throw new Error(`push subscriptions: ${error.message}`);
  return (data ?? [])
    .filter((s) => !s.staff.sessions_revoked_at || s.created_at > s.staff.sessions_revoked_at)
    .map(({ id, endpoint, p256dh, auth }) => ({ id, endpoint, p256dh, auth }));
}

/**
 * Tell every staff device about a new website order. Call it AFTER place_order returns, with
 * next/server `after()`, so checkout never waits for it:
 *   after(() => notifyNewOrder(result.order_number));
 * Never throws; problems are logged.
 */
export async function notifyNewOrder(orderNumber: string): Promise<void> {
  if (!pushConfigured()) return;
  try {
    const { data: order } = await createServiceClient()
      .from("orders")
      .select("order_number, total, district_name")
      .eq("order_number", orderNumber)
      .maybeSingle();
    if (!order) return;
    await deliver(await liveSubscriptions(), newOrderPayload({ orderNumber: order.order_number, total: order.total, district: order.district_name }));
  } catch (error) {
    console.error("notifyNewOrder failed", error instanceof Error ? error.message : error);
  }
}

/** "Send a test alert" for one staff member's devices. Returns how many devices got it. */
export async function sendTestAlert(userId: string): Promise<number> {
  if (!pushConfigured()) return 0;
  const result = await deliver(await liveSubscriptions(userId), {
    title: "Order alerts are on",
    body: "New website orders will show here.",
    url: "/admin/orders",
    tag: "test",
  });
  return result.delivered.length;
}
