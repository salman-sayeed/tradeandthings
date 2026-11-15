import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { finishGoogleSignIn } from "@/features/auth/server/google";

// Google returns here (AUTH.md sections 6 and 7). All rules live in finishGoogleSignIn.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { redirect: target } = await finishGoogleSignIn(request.nextUrl.searchParams.get("code"));
  redirect(target);
}
