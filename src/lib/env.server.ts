import "server-only";
import { z } from "zod";

// Server-only secrets. Importing this file from a client component fails the build.
const serverSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1),
  // Optional for the shop build; without it every Turnstile check fails (fails closed).
  TURNSTILE_SECRET_KEY: z.string().min(1).optional().catch(undefined),
  // Web Push (ADMIN.md 4.2). Optional: without them no push is sent.
  VAPID_PRIVATE_KEY: z.string().min(1).optional().catch(undefined),
  VAPID_SUBJECT: z.string().regex(/^(mailto:|https:\/\/)/).optional().catch(undefined),
  // Shared by the two Vercel projects: the admin sends it to the shop's /api/revalidate.
  REVALIDATE_SECRET: z.string().min(32).optional().catch(undefined),
  // Vercel sends it to the cron route (admin project). Without it the route refuses every call.
  CRON_SECRET: z.string().min(16).optional().catch(undefined),
  // Brevo HTTP API key (order confirmation email, shop project only). Without it no email is sent.
  BREVO_API_KEY: z.string().min(1).optional().catch(undefined),
});

export const serverEnv = serverSchema.parse({
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY || undefined,
  VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY || undefined,
  VAPID_SUBJECT: process.env.VAPID_SUBJECT || undefined,
  REVALIDATE_SECRET: process.env.REVALIDATE_SECRET || undefined,
  CRON_SECRET: process.env.CRON_SECRET || undefined,
  BREVO_API_KEY: process.env.BREVO_API_KEY || undefined,
});
