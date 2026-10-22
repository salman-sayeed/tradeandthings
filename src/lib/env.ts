import { z } from "zod";

// Public settings: safe in the browser (NEXT_PUBLIC_ values are inlined at build time).
// Next.js only inlines NEXT_PUBLIC_ values written out in full, so list each one explicitly.
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().min(1),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  NEXT_PUBLIC_SITE_URL: z.string().min(1),
  // Turnstile guards /admin/login (and checkout only when its switch is on). Optional so the shop
  // project builds without keys; the admin login refuses to work without them.
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1).optional().catch(undefined),
  // Web Push for new-order alerts (ADMIN.md 4.2). Optional: without it the alert switch says "not set up".
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().min(1).optional().catch(undefined),
  // Meta Pixel and Google Analytics 4 (features/analytics). Shop project, Production only: when
  // unset nothing loads and every track call is a no-op (local dev, the admin project).
  NEXT_PUBLIC_META_PIXEL_ID: z.string().regex(/^\d+$/).optional().catch(undefined),
  NEXT_PUBLIC_GA_ID: z.string().regex(/^G-[A-Z0-9]+$/).optional().catch(undefined),
});

export const publicEnv = publicSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined,
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || undefined,
  NEXT_PUBLIC_META_PIXEL_ID: process.env.NEXT_PUBLIC_META_PIXEL_ID || undefined,
  NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID || undefined,
});
