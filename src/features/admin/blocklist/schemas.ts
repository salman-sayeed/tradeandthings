import { isIP } from "node:net";
import { z } from "zod";

// Blocklist entries (docs/ADMIN.md 4.5). Values are stored in the exact form place_order
// compares: phones as 01XXXXXXXXX (private.normalize_phone), IPs as Postgres host(inet) text.

/** Same rule as private.normalize_phone: digits only, drop a leading 88, must be a BD mobile. */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("8801")) digits = digits.slice(2);
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

/** IPv4 as typed; IPv6 in its short lower-case form (what Postgres host() prints). */
export function normalizeIp(input: string): string | null {
  const ip = input.trim();
  const version = isIP(ip);
  if (version === 4) return ip;
  if (version === 6) return new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  return null;
}

export const blockSchema = z
  .object({
    kind: z.enum(["phone", "ip"]),
    value: z.string().trim().min(1, "Enter a phone number or IP").max(60),
    reason: z.string().trim().min(3, "Give a reason").max(200),
  })
  .transform((b, ctx) => {
    const value = b.kind === "phone" ? normalizePhone(b.value) : normalizeIp(b.value);
    if (!value) {
      ctx.addIssue({ code: "custom", path: ["value"], message: b.kind === "phone" ? "Enter a Bangladesh mobile number" : "Enter a valid IP address" });
      return z.NEVER;
    }
    return { ...b, value };
  });

export const unblockSchema = z.object({ id: z.coerce.number().int().positive() });
