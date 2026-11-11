import { siteConfig } from "../../config/site.ts";

// Transactional email through the Brevo HTTP API (SPEC section 16): a plain HTTPS POST, no SMTP
// (hosts often block outgoing SMTP) and no npm package. SERVER ONLY: callers pass the key from
// serverEnv (lib/env.server.ts). Never log the body or the recipient's address.

const ENDPOINT = "https://api.brevo.com/v3/smtp/email";
const SENDER = { name: "Trade & Things", email: "noreply@tradeandthings.com" };
const TIMEOUT_MS = 10_000;

export type EmailMessage = { to: { email: string; name?: string }; subject: string; html: string; text: string };
export type SendResult = "sent" | "failed" | "skipped";
type Options = { apiKey?: string; fetchImpl?: typeof fetch; log?: (line: string) => void; timeoutMs?: number };

/**
 * Sends one email. Without a key (local dev) nothing is sent and the result is "skipped".
 * One retry on a network error, a timeout or a 5xx; a 4xx is final. Never throws.
 */
export async function sendBrevoEmail(message: EmailMessage, opts: Options = {}): Promise<SendResult> {
  const log = opts.log ?? console.log;
  if (!opts.apiKey) {
    log("order email skipped (no key)");
    return "skipped";
  }
  const doFetch = opts.fetchImpl ?? fetch;
  const body = JSON.stringify({
    sender: SENDER,
    to: [message.to],
    replyTo: { email: siteConfig.contact.email, name: siteConfig.name },
    subject: message.subject,
    htmlContent: message.html,
    textContent: message.text,
  });

  for (let attempt = 1; attempt <= 2; attempt++) {
    let reason: string;
    try {
      const res = await doFetch(ENDPOINT, {
        method: "POST",
        headers: { "api-key": opts.apiKey, "content-type": "application/json", accept: "application/json" },
        body,
        signal: AbortSignal.timeout(opts.timeoutMs ?? TIMEOUT_MS),
      });
      if (res.ok) return "sent";
      reason = `HTTP ${res.status}`;
      if (res.status < 500) {
        log(`email failed (${reason})`);
        return "failed";
      }
    } catch (error) {
      reason = error instanceof Error ? error.name : "network error";
    }
    if (attempt === 2) log(`email failed after retry (${reason})`);
  }
  return "failed";
}
