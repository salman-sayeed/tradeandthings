"use server";

import { redirect } from "next/navigation";
import { clearAccountMarker, createCustomerClient } from "@/lib/supabase/customer";

/** Signs out this browser's customer session only (the staff session is never touched). */
export async function logOut() {
  const supabase = await createCustomerClient();
  await supabase.auth.signOut({ scope: "local" });
  await clearAccountMarker();
  redirect("/");
}
