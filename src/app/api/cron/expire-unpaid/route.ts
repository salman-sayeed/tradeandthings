import { NextResponse } from "next/server";
import { bearerMatches } from "@/lib/bearer";
import { serverEnv } from "@/lib/env.server";
import { expireShopTags } from "@/lib/shop-cache";
import { createServiceClient } from "@/lib/supabase/admin";

// Hourly Vercel cron (vercel.json, admin project; docs/ADMIN.md section 6). Vercel calls it with
// GET and Authorization: Bearer CRON_SECRET. Cancels unpaid bKash and bank orders past the
// expiry setting through set_order_status, which puts the stock back.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!bearerMatches(request.headers.get("authorization"), serverEnv.CRON_SECRET)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const { data, error } = await createServiceClient().rpc("expire_unpaid_orders");
  if (error) {
    console.error("[cron expire-unpaid]", error.message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  if (data > 0) expireShopTags(["products"]); // restored stock changes in-stock badges
  return NextResponse.json({ ok: true, cancelled: data });
}
