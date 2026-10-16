// End-to-end check of the /admin protection with real Supabase sessions (docs/ADMIN.md section 7).
// LOCAL ONLY. Needs local Supabase and `npm run dev` running, then:
//   npm run check:admin-auth                 (proxy on: the normal app)
//   npm run check:admin-auth -- --no-proxy   (after temporarily moving src/proxy.ts away: proves
//                                             each page rejects a password-only session by itself)
// Creates two throwaway users and deletes them at the end, with any login_attempts rows for
// their emails (so a failed check never leaves the local lockout armed). Never prints keys or passwords.
import { createHmac, randomBytes } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY;
const APP = process.env.CHECK_APP_URL ?? "http://localhost:3000";
const noProxy = process.argv.includes("--no-proxy");

for (const url of [SUPABASE_URL, APP]) {
  if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(String(url).replace(/\/$/, ""))) {
    console.error(`Refusing to run against ${url}: local only.`);
    process.exit(1);
  }
}

const service = createClient(SUPABASE_URL, SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
let failures = 0;
const check = (ok, label) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}`);
  if (!ok) failures++;
};

/** A browser-like session: supabase-js writes its cookies into a jar we send to the app. */
function sessionClient() {
  const jar = new Map();
  const client = createServerClient(SUPABASE_URL, PUBLIC_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach(({ name, value }) => (value ? jar.set(name, value) : jar.delete(name))),
    },
  });
  const cookie = () => [...jar].map(([n, v]) => `${n}=${v}`).join("; ");
  return { client, cookie };
}

async function get(path, cookie) {
  const res = await fetch(APP + path, { redirect: "manual", headers: cookie ? { cookie } : {} });
  return { status: res.status, location: res.headers.get("location") ?? "", body: res.status === 200 ? await res.text() : "" };
}

function totp(base32Secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const ch of base32Secret.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac("sha1", key).update(counter).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

async function makeUser(label, staffRole) {
  const email = `check-${label}-${randomBytes(4).toString("hex")}@test.local`;
  const password = randomBytes(18).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  if (staffRole) {
    const staffRow = await service.from("staff").insert({ user_id: data.user.id, full_name: `Check ${label}`, email });
    const roleRow = await service.from("staff_roles").insert({ user_id: data.user.id, role_code: staffRole });
    if (staffRow.error || roleRow.error) throw staffRow.error ?? roleRow.error;
  }
  return { id: data.user.id, email, password, staff: !!staffRole };
}

async function cleanup(users) {
  for (const u of users) {
    if (u.staff) {
      await service.from("staff_roles").delete().eq("user_id", u.id);
      await service.from("staff").delete().eq("user_id", u.id);
    }
    await service.auth.admin.deleteUser(u.id);
    await service.from("login_attempts").delete().eq("email", u.email.toLowerCase());
  }
}

const users = [];
try {
  const admin = await makeUser("admin", "admin");
  const outsider = await makeUser("outsider", null);
  users.push(admin, outsider);

  // 1. No session.
  const anon = await get("/admin/orders");
  check(anon.status === 307 && anon.location.includes("/admin/login"), "no session -> /admin/login");

  // 2. Admin with password only (aal1).
  const s = sessionClient();
  const signIn = await s.client.auth.signInWithPassword({ email: admin.email, password: admin.password });
  check(!signIn.error, "admin signs in with password (aal1)");
  for (const path of ["/admin", "/admin/orders"]) {
    const r = await get(path, s.cookie());
    check(r.status === 307 && r.location.includes("/admin/login/verify"), `aal1 ${path} -> two-factor step (${r.status})`);
    if (noProxy) check(!r.location.includes("next="), `  rejected by the page itself, not the proxy`);
  }
  const rpc = await s.client.rpc("set_order_status", { p_order_id: 1, p_status: "confirmed" });
  check(rpc.error?.message?.includes("not_authorized") || rpc.error?.code === "42501", "aal1 admin database function -> not_authorized");

  // 3. Enrol TOTP and verify: now aal2.
  const enrol = await s.client.auth.mfa.enroll({ factorType: "totp" });
  const verified = await s.client.auth.mfa.challengeAndVerify({ factorId: enrol.data.id, code: totp(enrol.data.totp.secret) });
  check(!verified.error, "TOTP enrolment verifies (aal2)");
  const ok = await get("/admin/orders", s.cookie());
  // The admin menu (aria-label "Admin") is rendered only inside the staff panel.
  check(ok.status === 200 && ok.body.includes('aria-label="Admin"'), `aal2 admin opens /admin/orders (${ok.status})`);
  const home = await get("/admin", s.cookie());
  check(home.status === 200 && home.body.includes("Dashboard"), `aal2 admin lands on the /admin dashboard (${home.status})`);
  check((await get("/admin/login/verify", s.cookie())).status === 307, "aal2 on the verify page goes on to the admin");

  // 4. Forced logout (System Admin action; the service key may call it too): the old token stops working.
  const loggedOut = await service.rpc("log_out_staff", { p_user_id: admin.id });
  check(!loggedOut.error, "log_out_staff ends the admin's sessions");
  const after = await get("/admin/orders", s.cookie());
  check(after.status === 307 && after.location.includes("/admin/login") && !after.location.includes("verify"),
    `token issued before the logout -> signed out to /admin/login (${after.status})`);
  const stale = await s.client.from("stock_movements").select("id").limit(1);
  check(!stale.error && stale.data.length === 0, "token issued before the logout reads nothing in the database");

  // 5. A non-staff account with two-factor still gets nothing.
  const o = sessionClient();
  await o.client.auth.signInWithPassword({ email: outsider.email, password: outsider.password });
  const oe = await o.client.auth.mfa.enroll({ factorType: "totp" });
  await o.client.auth.mfa.challengeAndVerify({ factorId: oe.data.id, code: totp(oe.data.totp.secret) });
  const out = await get("/admin/orders", o.cookie());
  check(out.status === 307 && out.location.includes("/admin/login") && !out.location.includes("verify"),
    "non-staff aal2 session -> signed out to /admin/login");

  // 6. Public signup is off.
  const pub = createClient(SUPABASE_URL, PUBLIC_KEY, { auth: { persistSession: false } });
  const signup = await pub.auth.signUp({ email: `check-signup-${randomBytes(4).toString("hex")}@test.local`, password: randomBytes(18).toString("base64url") });
  check(!!signup.error, "public signup with the publishable key fails");
} finally {
  await cleanup(users);
}

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
