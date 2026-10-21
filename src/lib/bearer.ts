import "server-only";
import { timingSafeEqual } from "node:crypto";

/** `Authorization: Bearer <secret>` check in constant time. No secret configured = refused. */
export function bearerMatches(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
