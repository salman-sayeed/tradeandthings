"use server";

import { createSessionClient } from "@/lib/supabase/server";
import type { FormResult } from "../../components/useActionForm";
import { firstIssue } from "../../form-fields";
import { dbErrorMessage, refreshAfterSave } from "../../server/save";
import { requireStaff } from "../../server/session";
import { contentPageSchema } from "../schemas";

// Writes for /admin/content (docs/layouts/CONTENT.md). content_pages has an audit trigger.
// Tag: content (the six shop pages and the sitemap).

export async function saveContentPage(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = contentPageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("content_pages").upsert(parsed.data, { onConflict: "slug" });
  if (error) return { error: dbErrorMessage(error, {}, "Could not save the page.") };
  refreshAfterSave(["content"]);
  return { error: null, done: parsed.data.published ? "Saved. The page is live." : "Saved as a draft (not shown on the shop)." };
}
