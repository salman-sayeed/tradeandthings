import { getCartLines } from "@/features/cart/server/getCartLines";

// Live cart data for the drawer (CART.md section 5). Never cached: prices and stock change.
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await getCartLines(body);
  return Response.json(result, {
    status: result.ok ? 200 : 400,
    headers: { "Cache-Control": "no-store" },
  });
}
