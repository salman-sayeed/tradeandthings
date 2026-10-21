import { getCheckoutQuote } from "@/features/checkout/server/getCheckoutQuote";
import { clientIp } from "@/lib/client-ip";

// Checkout preview (CHECKOUT.md section 1). Never cached: prices, stock and coupons change.
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await getCheckoutQuote(body, await clientIp());
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
