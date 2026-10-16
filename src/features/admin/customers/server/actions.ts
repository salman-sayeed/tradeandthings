"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "../../server/session";

// Customer writes (docs/ADMIN.md 4.4): the staff note is the only one (audited by a trigger).
// Block and unblock live in the blocklist feature.

const noteSchema = z.object({ customerId: z.coerce.number().int().positive(), note: z.string().trim().max(2000).catch("") });

export async function saveCustomerNote(_prev: { error: string | null }, formData: FormData): Promise<{ error: string | null; done?: string }> {
  await requireStaff();
  const parsed = noteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Unknown customer." };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("customers").update({ note: parsed.data.note || null }).eq("id", parsed.data.customerId);
  if (error) return { error: "Could not save the note. Try again." };
  revalidatePath("/admin", "layout");
  return { error: null, done: "Note saved." };
}
