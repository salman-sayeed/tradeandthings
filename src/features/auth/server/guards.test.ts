import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Part B wiring that would be easy to lose in a refactor (AUTH.md sections 6 and 7). The rules
// themselves are tested in google.test.ts and supabase/tests/database/16_accounts_part_b.test.sql.
const read = (path: string) => readFileSync(path, "utf8");

test("register refuses an email that any login (Google-only included) already uses, before creating the user", () => {
  const source = read("src/features/auth/server/register.ts");
  const check = source.indexOf('rpc("auth_email_taken"');
  const create = source.indexOf("auth.admin.createUser(");
  assert.ok(check > 0, "register calls auth_email_taken");
  assert.ok(check < create, "and does so before createUser");
  assert.match(source.slice(check, create), /if \(emailTaken\) return \{ fields: \{ email: MSG\.emailTaken \} \}/);
});

test("the Google callback removes a linked Google identity and ends the session on every refusal", () => {
  const source = read("src/features/auth/server/google.ts");
  assert.match(source, /rpc\("refuse_google_sign_in"/);
  assert.match(source, /googleSignInDecision\(/);
  // Each early return after the exchange ends the session first.
  const afterExchange = source.slice(source.indexOf("const user = data.user"));
  const refusals = afterExchange.match(/return refused\(/g) ?? [];
  const ends = afterExchange.match(/await endSession\(/g) ?? [];
  assert.equal(ends.length, refusals.length, "every refusal after the exchange calls endSession");
});

test("account pages and checkout send a customer without a phone to /complete-profile", () => {
  assert.match(read("src/features/account/server/session.ts"), /if \(!hasPhone\(customer\)\) redirect\(completeProfileHref\(path\)\)/);
  assert.match(read("src/app/(shop)/checkout/page.tsx"), /if \(customer && !customer\.phone\) redirect\(completeProfileHref\(here\)\)/);
  assert.match(read("src/features/checkout/server/placeOrder.ts"), /if \(customer && !customer\.phone\)/);
});

test("the phone gate never runs in a layout (CLAUDE.md rule 6)", () => {
  for (const layout of ["src/app/(shop)/layout.tsx", "src/app/(shop)/account/layout.tsx", "src/app/(auth)/layout.tsx"]) {
    const source = read(layout).replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
    assert.doesNotMatch(source, /getCustomer\(|requireCustomer\(|completeProfileHref/, `${layout} must not read the session`);
  }
});

test("/complete-profile refreshes the customer session in the proxy", () => {
  assert.match(read("src/proxy.ts"), /"\/complete-profile"/);
  assert.match(read("src/lib/app-mode.ts"), /"\/complete-profile"/);
});
