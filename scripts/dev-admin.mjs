// Recreate the local System Admin from .env.local (LOCAL_ADMIN_EMAIL, LOCAL_ADMIN_PASSWORD,
// optional LOCAL_ADMIN_NAME). LOCAL ONLY: refuses any Supabase URL that is not this machine.
//   npm run dev:admin
// Use after `npm run db:reset`, a lost authenticator or a local lockout. The account keeps its
// id (a System Admin staff row can never be deleted), but gets the password from .env.local,
// no 2FA factor (you enrol again at the next login), active System Admin role, no forced-logout
// time and no failed login attempts. Never prints keys or passwords.
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY;
const email = process.env.LOCAL_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.LOCAL_ADMIN_PASSWORD;
const fullName = process.env.LOCAL_ADMIN_NAME?.trim() || "Local Admin";

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(String(SUPABASE_URL).replace(/\/$/, ""))) {
  fail(`Refusing to run against ${SUPABASE_URL}: local Supabase only.`);
}
if (!SECRET_KEY) fail("SUPABASE_SECRET_KEY is missing in .env.local.");
if (!email || !/^[^@\s]+@[^@\s]+$/.test(email)) fail("Set LOCAL_ADMIN_EMAIL in .env.local.");
if (!password || password.length < 12) fail("Set LOCAL_ADMIN_PASSWORD in .env.local (at least 12 characters).");

const service = createClient(SUPABASE_URL, SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const must = (result, step) => {
  if (result.error) fail(`${step} failed: ${result.error.message}`);
  return result.data;
};

// Find the user by email (local projects are small: one page is enough).
const { users } = must(await service.auth.admin.listUsers({ perPage: 1000 }), "Listing users");
let user = users.find((u) => u.email?.toLowerCase() === email);

if (user) {
  must(await service.auth.admin.updateUserById(user.id, { password, email_confirm: true, ban_duration: "none" }), "Setting the password");
  const { factors } = must(await service.auth.admin.mfa.listFactors({ userId: user.id }), "Listing 2FA factors");
  for (const factor of factors) {
    must(await service.auth.admin.mfa.deleteFactor({ userId: user.id, id: factor.id }), "Removing a 2FA factor");
  }
} else {
  user = must(await service.auth.admin.createUser({ email, password, email_confirm: true }), "Creating the user").user;
}

must(
  await service.from("staff").upsert({ user_id: user.id, email, full_name: fullName, active: true, sessions_revoked_at: null }),
  "Saving the staff row",
);
must(
  await service.from("staff_roles").upsert({ user_id: user.id, role_code: "system_admin" }, { ignoreDuplicates: true }),
  "Granting System Admin",
);
must(await service.from("login_attempts").delete().eq("email", email), "Clearing failed logins");
// Locally every attempt comes from this machine, so its IP lock blocks every email: clear it too.
must(await service.from("login_attempts").delete().in("ip", ["::1", "127.0.0.1"]), "Clearing this machine's IP lock");

console.log(`Local System Admin ready: ${email}. Log in at /admin/login and enrol 2FA.`);
