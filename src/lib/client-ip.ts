import "server-only";
import { isIP } from "node:net";
import { headers } from "next/headers";

/** Client IP for server actions and route handlers. On Vercel x-forwarded-for is set by the
 *  platform (not the browser). Never call it from a layout or a cached page (CLAUDE.md rule 6). */
export async function clientIp(): Promise<string | null> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "").split(",")[0]?.trim() ?? "";
  return isIP(ip) ? ip : null;
}
