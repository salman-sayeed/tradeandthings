import { lookupOrder } from "@/features/orders/server/lookupOrder";
import { clientIp } from "@/lib/client-ip";

// Order number + phone lookup (TRACK-ORDER.md section 2). Never cached, rate limited per IP.
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await lookupOrder(body, await clientIp());
  return Response.json(result, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
