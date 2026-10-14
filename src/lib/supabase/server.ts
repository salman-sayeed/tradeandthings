import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { publicEnv } from "@/lib/env";

/**
 * Session-aware client for DYNAMIC routes only: /admin pages, admin server actions,
 * route handlers. Reading cookies makes a page dynamic, so never use this in a shop
 * page, a layout, or anything cached (CLAUDE.md rule 6). Use createPublicClient there.
 */
export async function createSessionClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component: cookies are read-only there.
            // The session refresh is handled by middleware (added with /admin).
          }
        },
      },
    },
  );
}
