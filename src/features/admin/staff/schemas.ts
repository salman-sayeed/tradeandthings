import { z } from "zod";

// Staff screen (docs/ADMIN.md 4.12) and the set-password step.

export const inviteSchema = z.object({
  email: z.email("Enter an email address").max(254).transform((e) => e.toLowerCase()),
  fullName: z.string().trim().min(2, "Name: at least 2 characters").max(80),
});

export const staffIdSchema = z.object({ userId: z.uuid() });
export const staffActiveSchema = z.object({ userId: z.uuid(), active: z.enum(["true", "false"]).transform((v) => v === "true") });

/** Staff passwords: 12 or more characters (Supabase checks the length and leaked passwords too). */
export const newPasswordSchema = z
  .object({
    password: z.string().min(12, "Use at least 12 characters").max(72, "Use at most 72 characters"),
    confirm: z.string(),
  })
  .refine((p) => p.password === p.confirm, { path: ["confirm"], message: "The two passwords do not match" });

/** The link in an invite or password reset email (supabase/templates). */
export const emailLinkSchema = z.object({
  tokenHash: z.string().min(10).max(200).regex(/^[A-Za-z0-9_-]+$/),
  type: z.enum(["invite", "recovery"]),
});
