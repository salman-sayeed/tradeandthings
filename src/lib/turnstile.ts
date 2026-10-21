import "server-only";
import { serverEnv } from "@/lib/env.server";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Server-side Turnstile check. Any error (network, timeout, bad token) counts as a failure. */
export async function verifyTurnstile(token: string, ip: string | null): Promise<boolean> {
  if (!token || !serverEnv.TURNSTILE_SECRET_KEY) return false;
  const body = new URLSearchParams({ secret: serverEnv.TURNSTILE_SECRET_KEY, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch(VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
