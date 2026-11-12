import { NextResponse, type NextRequest } from "next/server";
import { getCustomer } from "@/features/auth/server/session";
import { parseCustomerOrder } from "@/features/orders/server/lookupOrder";
import { normalizeOrderNumber } from "@/features/orders/schemas";
import type { LookupResult } from "@/features/orders/types";
import { createCustomerClient } from "@/lib/supabase/customer";

// GET /api/account/order?number=TT-… -> the order when it belongs to the signed-in account
// (orders.user_id), so the order page opens without the phone prompt (ACCOUNT.md section 4).
// Anything else answers "not found" and the page falls back to number + phone.
export const dynamic = "force-dynamic";

const NOT_FOUND: LookupResult = { ok: false, message: "not_found" };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
  const number = normalizeOrderNumber(request.nextUrl.searchParams.get("number") ?? "");
  if (!number || !(await getCustomer())) return NextResponse.json(NOT_FOUND, { headers });
  const supabase = await createCustomerClient();
  const { data, error } = await supabase.rpc("account_order", { p_order_number: number });
  if (error) console.error("[account_order]", error.message);
  const order = error ? null : parseCustomerOrder(data);
  const body: LookupResult = order ? { ok: true, order } : NOT_FOUND;
  return NextResponse.json(body, { headers });
}
