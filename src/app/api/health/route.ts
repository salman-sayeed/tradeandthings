import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

// Quick check that the app reaches the database with the shoppers' (public) access.
// GET /api/health -> { ok: true, categories: 7 }
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = createPublicClient();
  const { count, error } = await supabase
    .from("categories")
    .select("id", { count: "exact", head: true })
    .is("parent_id", null);

  if (error) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  return NextResponse.json({ ok: true, categories: count });
}
