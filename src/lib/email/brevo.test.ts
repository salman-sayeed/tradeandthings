import { test } from "node:test";
import assert from "node:assert/strict";
import { sendBrevoEmail, type EmailMessage } from "./brevo.ts";

const message: EmailMessage = {
  to: { email: "buyer@example.com", name: "Buyer" },
  subject: "Order TT-1 received",
  html: "<p>secret body</p>",
  text: "secret body",
};

function fakeFetch(responses: (number | Error)[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return new Response(null, { status: next ?? 500 });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

test("no key: nothing is sent, one log line", async () => {
  const lines: string[] = [];
  const { impl, calls } = fakeFetch([201]);
  const result = await sendBrevoEmail(message, { apiKey: undefined, fetchImpl: impl, log: (l) => lines.push(l) });
  assert.equal(result, "skipped");
  assert.equal(calls.length, 0);
  assert.deepEqual(lines, ["order email skipped (no key)"]);
});

test("sends one POST with sender, reply-to and both versions", async () => {
  const { impl, calls } = fakeFetch([201]);
  assert.equal(await sendBrevoEmail(message, { apiKey: "k", fetchImpl: impl, log: () => {} }), "sent");
  assert.equal(calls.length, 1);
  assert.equal(calls[0]!.url, "https://api.brevo.com/v3/smtp/email");
  assert.equal((calls[0]!.init.headers as Record<string, string>)["api-key"], "k");
  const body = JSON.parse(calls[0]!.init.body as string);
  assert.deepEqual(body.sender, { name: "Trade & Things", email: "noreply@tradeandthings.com" });
  assert.equal(body.replyTo.email, "tradeandthingsbd@gmail.com");
  assert.equal(body.to[0].email, "buyer@example.com");
  assert.equal(body.textContent, "secret body");
});

test("retries once on a 5xx or a network error", async () => {
  const a = fakeFetch([503, 201]);
  assert.equal(await sendBrevoEmail(message, { apiKey: "k", fetchImpl: a.impl, log: () => {} }), "sent");
  assert.equal(a.calls.length, 2);
  const b = fakeFetch([new TypeError("fetch failed"), 201]);
  assert.equal(await sendBrevoEmail(message, { apiKey: "k", fetchImpl: b.impl, log: () => {} }), "sent");
  assert.equal(b.calls.length, 2);
});

test("a 4xx is final; failures never log the body or the address", async () => {
  const lines: string[] = [];
  const a = fakeFetch([400, 201]);
  assert.equal(await sendBrevoEmail(message, { apiKey: "k", fetchImpl: a.impl, log: (l) => lines.push(l) }), "failed");
  assert.equal(a.calls.length, 1);
  const b = fakeFetch([500, 502]);
  assert.equal(await sendBrevoEmail(message, { apiKey: "k", fetchImpl: b.impl, log: (l) => lines.push(l) }), "failed");
  assert.equal(b.calls.length, 2);
  for (const line of lines) assert.doesNotMatch(line, /buyer@example\.com|secret body/);
});
