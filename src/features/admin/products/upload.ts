"use client";

import { createBrowserSupabase } from "@/lib/supabase/browser";
import { IMAGE_BUCKET } from "./schemas";
import type { UploadTarget } from "./server/actions";

/**
 * Uploads prepared WebP files to the signed upload URLs the server made (SPEC section 12).
 * The token in each URL is the permission; the browser client never writes anything else.
 * File names are new on every upload, so they can be cached for a year.
 */
export async function uploadToTargets(targets: UploadTarget[], blobs: Record<string, Blob>): Promise<Record<string, string>> {
  const bucket = createBrowserSupabase().storage.from(IMAGE_BUCKET);
  const urls: Record<string, string> = {};
  await Promise.all(
    targets.map(async (t) => {
      const blob = blobs[t.size];
      if (!blob) throw new Error(`No file for size ${t.size}`);
      const { error } = await bucket.uploadToSignedUrl(t.path, t.token, blob, {
        contentType: "image/webp",
        cacheControl: "31536000",
      });
      if (error) throw new Error(`Upload failed: ${error.message}`);
      urls[t.size] = t.publicUrl;
    }),
  );
  return urls;
}
