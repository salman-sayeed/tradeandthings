// Checks that run before place_order (CHECKOUT.md section 9). Pure, so they are unit-tested.
// The blocklist and the per-phone and per-IP limits run inside place_order itself.

export const MIN_FILL_MS = 3000;

export type BotCheckInput = {
  /** honeypot: hidden field people never fill */
  website: string;
  fillMs: number;
};

/** "honeypot" and "too_fast" are rejected; null means the submission looks human. */
export function botSignal({ website, fillMs }: BotCheckInput): "honeypot" | "too_fast" | null {
  if (website.trim() !== "") return "honeypot";
  if (fillMs < MIN_FILL_MS) return "too_fast";
  return null;
}

/**
 * Turnstile decision. With the bot check switched on, a failed check stops the order. Off is
 * the normal state (decided Oct 21): the order goes through and is not flagged. `unverified`
 * stays for the in-app browser fallback in SPEC section 18, if that is ever decided.
 */
export async function turnstileDecision(
  enabled: boolean,
  verify: () => Promise<boolean>,
): Promise<{ allowed: boolean; unverified: boolean }> {
  if (!enabled) return { allowed: true, unverified: false };
  return (await verify()) ? { allowed: true, unverified: false } : { allowed: false, unverified: false };
}
