import { z } from "zod";

// Shared by the login forms and their server actions (docs/ADMIN.md section 2).

export const loginSchema = z.object({
  email: z.email().max(254),
  // Length rules (12+) are enforced by Supabase when a password is set; here only a sane bound.
  password: z.string().min(1).max(200),
  turnstileToken: z.string().max(4096),
  next: z.string().max(512).optional(),
});

export const codeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
  next: z.string().max(512).optional(),
});

export type FormState = { error: string | null };

/** The one message for every login failure: never say which part was wrong. */
export const LOGIN_FAILED = "Incorrect login details";
