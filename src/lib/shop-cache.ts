import "server-only";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { appMode } from "@/lib/app-mode";
import type { ShopCacheTag } from "@/lib/cached-query";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";

/**
 * Expire shop cache tags now (SPEC section 4: instant revalidation on admin edits). The admin
 * project has its own cache, so there it also asks the shop's /api/revalidate, after the
 * response is sent. A failed call is logged; the shop then catches up within 300 seconds.
 */
export function expireShopTags(tags: ShopCacheTag[]) {
  if (!tags.length) return;
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  if (appMode() !== "admin") return;
  after(async () => {
    if (!serverEnv.REVALIDATE_SECRET) return console.error("[expireShopTags] REVALIDATE_SECRET is not set");
    try {
      const res = await fetch(new URL("/api/revalidate", publicEnv.NEXT_PUBLIC_SITE_URL), {
        method: "POST",
        headers: { authorization: `Bearer ${serverEnv.REVALIDATE_SECRET}`, "content-type": "application/json" },
        body: JSON.stringify({ tags }),
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      });
      if (!res.ok) console.error("[expireShopTags] shop answered", res.status);
    } catch (error) {
      console.error("[expireShopTags]", error instanceof Error ? error.message : error);
    }
  });
}
