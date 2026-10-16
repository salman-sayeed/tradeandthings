"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "../../server/session";
import { pushSubscriptionSchema } from "../schemas";
import { sendTestAlert } from "./push";

// Order alerts (docs/ADMIN.md 4.2): the 30-second panel check and each device's push switch.

/** Orders waiting for confirmation: the panel badge, tab title and sound. One indexed count. */
export async function getUnconfirmedCount(): Promise<number> {
  await requireStaff();
  const supabase = await createSessionClient();
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending_confirmation");
  return count ?? 0;
}

/** Save this browser as one of the signed-in person's alert devices. */
export async function savePushSubscription(input: unknown): Promise<{ error: string | null }> {
  await requireStaff();
  const parsed = pushSubscriptionSchema.safeParse(input);
  if (!parsed.success) return { error: "This browser gave an unexpected subscription." };
  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("save_push_subscription", {
    p_endpoint: parsed.data.endpoint,
    p_p256dh: parsed.data.keys.p256dh,
    p_auth: parsed.data.keys.auth,
    p_user_agent: (await headers()).get("user-agent") ?? undefined,
  });
  return { error: error ? "Could not save this device. Try again." : null };
}

/** Turn alerts off for this browser (RLS: only your own devices). */
export async function removePushSubscription(endpoint: string): Promise<{ error: string | null }> {
  await requireStaff();
  const parsed = z.url().max(1000).safeParse(endpoint);
  if (!parsed.success) return { error: null };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", parsed.data);
  return { error: error ? "Could not turn alerts off. Try again." : null };
}

/** Is this browser saved for the signed-in person? (It may have been removed as dead.) */
export async function isPushSubscriptionSaved(endpoint: string): Promise<boolean> {
  await requireStaff();
  const parsed = z.url().max(1000).safeParse(endpoint);
  if (!parsed.success) return false;
  const supabase = await createSessionClient();
  const { count } = await supabase.from("push_subscriptions").select("id", { count: "exact", head: true }).eq("endpoint", parsed.data);
  return (count ?? 0) > 0;
}

export async function sendTestPush(): Promise<{ error: string | null; sent: number }> {
  const staff = await requireStaff();
  const sent = await sendTestAlert(staff.userId);
  return { error: sent ? null : "No device of yours got it. Turn alerts on again on this device.", sent };
}
