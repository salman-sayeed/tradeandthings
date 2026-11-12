import { NextResponse } from "next/server";
import { getCustomer } from "@/features/auth/server/session";
import type { CustomerSummary } from "@/features/auth/types";
import { clearAccountMarker } from "@/lib/supabase/customer";

// GET /api/account/me -> { customer: { name, phone } | null }. Called by the navbar account menu
// after the page loads, and only when the tt-account marker cookie exists, so guests never call
// it. Refreshes the customer session cookies when needed; clears the marker when signed out.
export const dynamic = "force-dynamic";

export async function GET() {
  const customer = await getCustomer();
  if (!customer) await clearAccountMarker();
  const body: { customer: CustomerSummary | null } = {
    customer: customer ? { name: customer.name, phone: customer.phone } : null,
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
