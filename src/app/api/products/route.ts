import { NextResponse, type NextRequest } from "next/server";
import { getProductsForQuery } from "@/features/catalog/server/productsApi";

// Filtered listings and Load more (CATEGORY-LISTING.md section 9). Public data, cached by the
// CDN per URL so an ad burst repeating the same filters does not reach the database.
export async function GET(request: NextRequest) {
  const { status, body } = await getProductsForQuery(request.nextUrl.searchParams);
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": status === 200 ? "public, s-maxage=60, stale-while-revalidate=300" : "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
