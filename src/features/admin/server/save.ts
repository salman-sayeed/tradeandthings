import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import type { ShopCacheTag } from "@/lib/cached-query";
import { createSessionClient } from "@/lib/supabase/server";
import { storagePathOf } from "../products/image-url";
import { IMAGE_BUCKET, IMAGE_URL_PREFIX } from "../products/schemas";

// Shared by the admin settings actions (ADMIN.md section 1: every write revalidates the shop's
// cache tags). Callers have already run requireStaff().

/** Expire the shop's cached reads now and refresh the admin screens. */
export function refreshAfterSave(tags: ShopCacheTag[] = []) {
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  revalidatePath("/admin", "layout");
}

/** Deletes our own image files that a save no longer uses. Best effort: the save already happened. */
export async function removeReplacedImages(oldUrls: (string | null | undefined)[], keptUrls: (string | null | undefined)[]) {
  const kept = new Set(keptUrls.filter(Boolean));
  const paths = oldUrls
    .filter((u): u is string => !!u && !kept.has(u))
    .flatMap((u) => storagePathOf(u, IMAGE_URL_PREFIX) ?? []);
  if (!paths.length) return;
  const supabase = await createSessionClient();
  await supabase.storage.from(IMAGE_BUCKET).remove(paths);
}

/** Database error -> what staff read: the first known code the message starts with. */
export function dbErrorMessage(
  error: { message: string; code?: string } | null,
  messages: Record<string, string>,
  fallback: string,
): string {
  if (!error) return fallback;
  if (error.code === "23505" && messages.duplicate) return messages.duplicate;
  if (error.code === "23503" && messages.in_use) return messages.in_use;
  if (error.code === "42501") return "Your session has no permission for this. Log in again.";
  const key = Object.keys(messages).find((k) => error.message.startsWith(k));
  return key ? messages[key]! : fallback;
}
