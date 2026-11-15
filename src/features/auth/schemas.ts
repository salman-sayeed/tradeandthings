import { z } from "zod";
import { normalizePhone, phoneSchema, shippingSchema } from "../checkout/schemas.ts";

// Shared by the browser and the server (docs/layouts/AUTH.md sections 4 and 5).

/** 8 to 32 characters. Never trimmed: spaces are part of the password. */
export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(32, "Use at most 32 characters");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

/** Same rule as the checkout name (2 to 80, letters incl. Bangla, spaces, . - '). */
export const fullNameSchema = shippingSchema.shape.customerName;

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
const turnstileToken = z.string().max(4096).optional().default("");
const nextPath = z.string().max(512).optional();

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email or phone number").max(254),
  // Login checks only that something was typed; the rules apply when a password is set.
  password: z.string().min(1, "Enter your password").max(72),
  remember: checkbox,
  next: nextPath,
  turnstileToken,
});
export type LoginInput = z.input<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: fullNameSchema,
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    confirm: z.string(),
    next: nextPath,
    turnstileToken,
    website: z.string().max(200).optional().default(""), // honeypot: people leave it empty
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The two passwords do not match" });
export type RegisterInput = z.input<typeof registerSchema>;

/** /complete-profile (AUTH.md section 6): one field, the same phone rule as register. */
export const completePhoneSchema = z.object({ phone: phoneSchema, next: nextPath });

export const forgotPasswordSchema = z.object({ email: emailSchema, turnstileToken });

export const resetPasswordSchema = z
  .object({
    tokenHash: z.string().min(1).max(512),
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The two passwords do not match" });

/** Field errors for the forms: the first message per field. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0]?.toString() ?? "form";
    out[key] ??= issue.message;
  }
  return out;
}

export type Identifier = { kind: "email"; email: string } | { kind: "phone"; phone: string };

/**
 * The login box (AUTH.md section 4): with "@" it is an email, otherwise a phone normalised like
 * checkout (01XXXXXXXXX). Null when it is neither; the caller still answers "Incorrect login details".
 */
export function parseIdentifier(input: string): Identifier | null {
  const value = input.trim();
  if (value.includes("@")) {
    const email = emailSchema.safeParse(value);
    return email.success ? { kind: "email", email: email.data } : null;
  }
  const phone = normalizePhone(value);
  return phone ? { kind: "phone", phone } : null;
}

/** Rate-limit key for an identifier: one bucket per account whichever way it is typed. */
export const identifierKey = (id: Identifier) => (id.kind === "email" ? `e:${id.email}` : `p:${id.phone}`);

/** Where login and register land without a `next` (ACCOUNT.md section 1). */
export const DEFAULT_AFTER_LOGIN = "/account";

/**
 * Same-site paths only (AUTH.md section 4): must start with one "/", no "//", no backslash,
 * not an auth page and not /admin. Anything else gives the default.
 */
export function safeNext(next: unknown): string {
  if (typeof next !== "string" || next.length === 0 || next.length > 512) return DEFAULT_AFTER_LOGIN;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return DEFAULT_AFTER_LOGIN;
  let url: URL;
  try {
    url = new URL(next, "http://same.invalid");
  } catch {
    return DEFAULT_AFTER_LOGIN;
  }
  if (url.origin !== "http://same.invalid") return DEFAULT_AFTER_LOGIN;
  const path = url.pathname;
  if (/^\/(login|register|forgot-password|reset-password|complete-profile|auth|admin)(\/|$)/.test(path)) return DEFAULT_AFTER_LOGIN;
  return path + url.search;
}
