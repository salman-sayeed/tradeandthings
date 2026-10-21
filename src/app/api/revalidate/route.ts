import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { bearerMatches } from "@/lib/bearer";
import { SHOP_CACHE_TAGS } from "@/lib/cached-query";
import { serverEnv } from "@/lib/env.server";

// The shop's cache, expired from outside (the admin project now, the ERP later). SPEC section 4.
// POST { "tags": ["products"] } with Authorization: Bearer REVALIDATE_SECRET.
export const dynamic = "force-dynamic";

const bodySchema = z.object({ tags: z.array(z.enum(SHOP_CACHE_TAGS)).min(1).max(SHOP_CACHE_TAGS.length) });

export async function POST(request: Request) {
  if (!bearerMatches(request.headers.get("authorization"), serverEnv.REVALIDATE_SECRET)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  for (const tag of new Set(parsed.data.tags)) revalidateTag(tag, { expire: 0 });
  return NextResponse.json({ ok: true });
}
