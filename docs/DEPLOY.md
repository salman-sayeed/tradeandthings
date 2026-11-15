# Deploy: Supabase, two Vercel projects, DNS

A checklist for going live. Do the parts in order and tick each box. Why it is built this way: `docs/SPEC.md` section 4 (two projects), section 2 (hard spend limits), section 6 (Turnstile on the admin login only), section 16 (Brevo comes about a week after launch).

**Addresses used below**
- Shop: `https://tradeandthings.com` (`www` redirects to it)
- Admin: `https://sysadmin.tradeandthings.com`
- Supabase project: already created in Singapore. `<ref>` below is its project ref: the part before `.supabase.co` in the Project URL.

**Rules while doing this**
- Never paste a secret key into chat, an issue, a commit or a file in the repo. Secrets go only into the Vercel and Supabase dashboards (and your own `.env.local`).
- Dashboard menus move now and then. If a click below is not where this says, search the provider's docs for the setting's name; the setting itself is what matters.
- Keep a private note (a password manager entry, not a file in the repo) for: the database password, the Supabase secret key, `REVALIDATE_SECRET`, `CRON_SECRET`, the VAPID private key, the Turnstile secret key.

---

## Part A. Supabase production

### A1. Spend cap on
1. [ ] supabase.com/dashboard > choose the **organization** (top left) > **Billing**.
2. [ ] Under **Cost Control**, make sure **Spend Cap** is **on**. If it is off: **Change spend cap** > turn it on > **Confirm**.
3. [ ] On the project's **Settings > Add-ons** page check that nothing is added: compute stays the smallest size, no IPv4, no PITR, no custom domain. Do not enable branching, read replicas, log drains or phone MFA (SPEC section 2).

### A2. Auth settings
In the project: left menu **Authentication**.
1. [ ] **Sign In / Providers** (called **Providers** on older dashboards): "Allow new users to sign up" is **on** since customer accounts part B (a first Google sign-in is a signup, and "off" refuses it). Switch it on **only after A2b step 1** (the hook, which needs the part B migration from A5): the hook refuses every public signup that is not Google, so nobody can create an email account with the public key; staff are created by you and customers by the shop's register action, both with the service role.
2. [ ] Same page, **Email** provider: leave it enabled (staff log in with email + password). Set **Minimum password length** to **12**. **Save**.
3. [ ] **Multi-Factor**: **TOTP** (authenticator app) **enabled**. Phone MFA **off** (it costs money).
4. [ ] **Sessions**: leave "Time-box user sessions" and "Inactivity timeout" **off** (decided Oct 16; System Admins can log staff out from the admin).
5. [ ] **URL Configuration**:
   - **Site URL**: `https://sysadmin.tradeandthings.com`
   - **Redirect URLs** > **Add URL**: `https://sysadmin.tradeandthings.com/admin/login/set-password` > **Save URLs**.

   (Invite and reset links go to this exact URL; if it is missing from the list, the links break.)
   - Also add the shop's customer addresses (accounts parts A and B): `https://tradeandthings.com/reset-password` and `https://tradeandthings.com/auth/callback` > **Save URLs**.

### A2b. Customer Google login (accounts part B, `docs/layouts/AUTH.md` sections 6 and 7)
The migration `20261115000100_accounts_part_b.sql` (A5) must be pushed first: it creates the hook function.
1. [ ] **Authentication > Hooks** (called **Auth Hooks**) > **Add hook** > **Before User Created** > type **Postgres**, schema `public`, function `hook_before_user_created` > **Create**. Check it is **enabled**. (Free on Pro. Without it, anyone could sign up with an email and the public key, skipping the register checks.)
2. [ ] Google Cloud Console (console.cloud.google.com), the shop's project:
   - **APIs & Services > OAuth consent screen** (Google Auth Platform > Branding): app name `Trade & Things`, support email, logo optional, **Authorized domains** `tradeandthings.com` and `supabase.co`, developer contact. Scopes: only `openid`, `email`, `profile` (no sensitive scopes, so no Google review). **Audience**: External, **Publish app** (In production), or only test users can sign in.
   - **Credentials > Create credentials > OAuth client ID** > **Web application**, name `tradeandthings-web`:
     - **Authorized JavaScript origins**: `https://tradeandthings.com` (and `http://localhost:3000` for local).
     - **Authorized redirect URIs**: the **Callback URL** shown in Supabase (step 3), which is `https://<project-ref>.supabase.co/auth/v1/callback`; for local development also `http://127.0.0.1:54321/auth/v1/callback`.
   - Copy the **Client ID** and **Client secret** into your private note (the secret never goes in the repo or chat).
3. [ ] Supabase > **Authentication > Sign In / Providers > Google**: **Enable**, paste the Client ID and Client secret, leave "Skip nonce check" and "Allow users without an email" **off**. Copy the **Callback URL** shown there into Google (step 2). **Save**.
4. [ ] **Manual linking** (Authentication > Sign In / Providers, "Allow manual linking") stays **off**. Supabase links a Google sign-in to an existing account with the same email automatically and this cannot be switched off; the shop's `/auth/callback` removes that link again and refuses the sign-in (AUTH.md section 7).
5. [ ] Nothing to add in Vercel: the shop builds the Google redirect from `NEXT_PUBLIC_SITE_URL` (`/auth/callback`).

Local development: put `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` in **`supabase/.env`** (gitignored; the Supabase CLI reads that file, not the app's `.env.local`), then `npm run db:stop && npm run db:start`.

### A3. Email templates
Not used until Brevo (Part F), but set them now so nothing is forgotten.
1. [ ] **Authentication > Emails** (or **Email Templates**) > **Invite user**:
   - Subject: `Your Trade & Things admin account`
   - Body (Source): paste the whole of `supabase/templates/invite.html` from the repo. **Save**.
2. [ ] **Reset password**:
   - Subject: `Set a new Trade & Things admin password`
   - Body: paste the whole of `supabase/templates/recovery.html`. **Save**.

### A4. Copy the API keys (for Part B)
1. [ ] **Project Settings > API Keys** (older dashboards: **Settings > API**). Copy:
   - the **Publishable key** (`sb_publishable_...`; older projects: "anon public"): not secret.
   - the **Secret key** (`sb_secret_...`; older projects: "service_role"): **secret**. Click reveal, copy, store it in your private note.
2. [ ] **Project URL** `https://<ref>.supabase.co` (top of **Project Settings > Data API**, or the **Connect** button).

### A5. Push the database (on your Mac)
In Terminal, in the project folder, on an up-to-date `main` (`git checkout main && git pull`):
1. [ ] `supabase login` (opens the browser; approve).
2. [ ] `supabase link --project-ref <ref>`: it asks for the **database password** (set when the project was created; if lost: **Project Settings > Database > Reset database password**).
3. [ ] `supabase db push --dry-run`: lists the migrations it would apply. Check it is the files in `supabase/migrations`, nothing else.
4. [ ] `supabase db push`: type `Y`. This creates every table, function, policy and the reference data (categories, zones, payment methods, settings). It does **not** load `seed.sql` (development data only): that is correct.
5. [ ] Do **not** run `supabase config push`: it would copy local settings (such as `127.0.0.1` URLs) into production.

Every later schema change: merge the migration into `main`, then repeat steps 3 and 4.

### A6. The storage URL setting
1. [ ] Left menu **SQL Editor** > **New query**, paste (replace `<ref>`):
   ```sql
   update public.settings
   set value = '"https://<ref>.supabase.co/storage/v1/object/public/product-images/"'
   where key = 'storage.product_images_url';
   ```
   **Run**. It should say 1 row. (Until this is set, saving a product fails with "Image storage is not set up".)
2. [ ] Check the checkout bot check is off (it should be, from the migration):
   ```sql
   select key, value from public.settings where key = 'checkout.turnstile_enabled';
   ```
   The value must be `false`.

### A7. The first System Admin (and every staff account until Brevo)
Until Brevo is set up, no email is sent, so the admin's **Add admin** and **Send reset link** buttons are not used. Create every staff account like this:
1. [ ] **Authentication > Users > Add user > Create new user**. Email, a password of 12+ characters, tick **Auto Confirm User**. **Create user**.
2. [ ] **SQL Editor**, run (your own email and name):
   ```sql
   select private.make_staff('you@example.com', 'Your Name', 'system_admin');
   ```
   For a normal Admin later, the same with `'admin'` instead of `'system_admin'`. One account per person, never shared.
3. [ ] After Part C (domains) works: open `https://sysadmin.tradeandthings.com/admin/login`, log in, scan the QR code with an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password...), enter the code.
4. [ ] For an account you created for **someone else**: give them the password in person or by phone (never by chat or email), and ask them to change it at **/admin/password** right after their first login, so you no longer know it.
5. [ ] Forgotten password before Brevo (the dashboard has no "set password" button, and recovery emails need Brevo): in the **SQL Editor** run
   ```sql
   update auth.users set encrypted_password = extensions.crypt('<new password, 12+ characters>', extensions.gen_salt('bf'))
   where email = 'them@example.com';
   ```
   then delete that query from the editor's history, give them the password in person and ask them to change it at **/admin/password**. Lost phone: in the admin, **Users** > **Reset 2FA**.

---

## Part B. Vercel: two projects

Both projects build from the same GitHub repo. Do B1 to B7 once for **shop** and once for **admin**.

### B1. Create the project
1. [ ] vercel.com > **Add New... > Project** > **Import** the `tradeandthings` repo.
2. [ ] **Project Name**: `tradeandthings-shop` (second time: `tradeandthings-admin`).
3. [ ] Framework Preset: **Next.js**. Root Directory: `./`. Leave build and install commands as they are.
4. [ ] Open **Environment Variables** and add the variables from B2 for this project now (or cancel the first build and add them in **Settings > Environment Variables**). Without them the build fails.
5. [ ] **Deploy**.

### B2. Environment variables
In **Settings > Environment Variables**, for each variable: **Key**, **Value**, environment **Production only** (untick Preview and Development; previews are skipped anyway). For the ones marked **secret**, turn on **Sensitive** (the value can never be read back, only replaced).

| Key | Shop | Admin | Secret? | Value |
| --- | --- | --- | --- | --- |
| `APP_MODE` | `shop` | `admin` | no | as shown |
| `ADMIN_HOST` | yes | yes | no | `sysadmin.tradeandthings.com` (no `https://`) |
| `NEXT_PUBLIC_SITE_URL` | yes | yes | no | `https://tradeandthings.com` (the shop address in **both**) |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | yes | no | `https://<ref>.supabase.co` (A4) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | yes | no | Publishable key (A4) |
| `SUPABASE_SECRET_KEY` | yes | yes | **secret** | Secret key (A4) |
| `REVALIDATE_SECRET` | yes | yes | **secret** | the **same** value in both: run `openssl rand -hex 32` in Terminal |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | yes | yes | no | Part D2, the same pair in both |
| `VAPID_PRIVATE_KEY` | yes | yes | **secret** | Part D2 |
| `VAPID_SUBJECT` | yes | yes | no | `mailto:` + an email you read, e.g. `mailto:you@example.com` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | no | yes | no | Part D1 |
| `TURNSTILE_SECRET_KEY` | no | yes | **secret** | Part D1 |
| `NEXT_PUBLIC_META_PIXEL_ID` | yes | no | no | `1664215891880481` |
| `NEXT_PUBLIC_GA_ID` | yes | no | no | `G-CH4SR49M2P` |
| `CRON_SECRET` | no | yes | **secret** | `openssl rand -hex 32` (a different value from `REVALIDATE_SECRET`) |
| `BREVO_API_KEY` | yes | no | **secret** | Brevo API key (Part F, G1 step 6). Order confirmation emails; without it none are sent |

Notes:
- The shop has **no** Turnstile keys: the checkout bot check is off, and the shop builds without them.
- The shop needs the VAPID keys too: new-order alerts are sent when the order is placed, which happens on the shop.
- Meta Pixel and GA ids: shop only, Production only. Without them nothing loads (local dev and the admin send nothing).
- In Meta **Events Manager** > the pixel > **Settings**: turn **off** "Automatic advanced matching" (it would read form fields at checkout). In GA4 **Admin > Data collection**: leave Google signals off; the site turns it off in code too, and the Content-Security-Policy only allows GA's own hosts.
- `NEXT_PUBLIC_...` values are built into the pages: after changing one, **redeploy** (B8).
- `BREVO_API_KEY`: shop only (orders are placed on the shop). Never print it or paste it in chat.
- Never set `LOCAL_ADMIN_EMAIL` or `LOCAL_ADMIN_PASSWORD` in Vercel; they are for your Mac only.

### B3. Region
1. [ ] `vercel.json` already sets the functions region to **sin1** (Singapore, next to the database). Check: **Settings > Functions > Function Region** shows **Singapore (sin1)**. If it shows another region, pick Singapore there and **Save**.
2. [ ] **Settings > Build and Deployment > Node.js Version**: **22.x**.

### B4. Ignored Build Step
1. [ ] **Settings > Git > Ignored Build Step** > Behavior: **Custom** (or "Run my Bash script").
2. [ ] Command: shop `bash scripts/ignore-build.sh shop`, admin `bash scripts/ignore-build.sh admin`. **Save**.

What it does: only pushes to `main` build (previews are skipped: one database, and previews must never use it), and each project builds only when its own or shared code changed. Docs-only and `supabase/`-only commits build nothing. In the deployment list a skipped build shows as **Ignored** or **Canceled**: that is fine.

### B5. The expire-unpaid cron
`vercel.json` schedules `/api/cron/expire-unpaid` in both projects. It belongs to the admin.

**Testing on Vercel Hobby (decided Oct 21):** Hobby only allows cron jobs **once a day** (a more frequent schedule fails the deploy), so `vercel.json` runs it daily (`0 0 * * *`, any time in that hour). Unpaid bKash and bank orders are then cancelled up to a day late. **When moving to Pro:** change the schedule to hourly, `0 * * * *`, in a small PR.
1. [ ] **Admin** project > **Settings > Cron Jobs**: the job `/api/cron/expire-unpaid` is listed and enabled. `CRON_SECRET` (B2) must be set, or every run is refused.
2. [ ] **Shop** project > **Settings > Cron Jobs** > **Disable Cron Jobs** (on the shop it would only get a 404).

### B6. Things to leave off
1. [ ] No add-ons, no Password Protection ($20 per project), no extra team seats: one seat (SPEC section 2).

### B7. Domain (per project)
1. [ ] Shop project > **Settings > Domains** > **Add Domain**: `tradeandthings.com`. When Vercel offers it, also add `www.tradeandthings.com` **redirecting to** `tradeandthings.com`.
2. [ ] Admin project > **Settings > Domains** > **Add Domain**: `sysadmin.tradeandthings.com`.
3. [ ] Each domain now shows **Invalid Configuration** with the DNS records it wants. Keep the tab open for Part C.

### B8. Spend Management (once for the team, covers both projects)
1. [ ] Team (top left) > **Settings > Billing** > **Spend Management** > turn **on**.
2. [ ] Set the amount to **$0** (no usage beyond what Pro includes). If the form does not accept $0, use the smallest amount it allows and note it in `docs/SPEC.md` section 2.
3. [ ] Turn **on** "**Pause production deployment**" when the amount is reached. Add your email for the alerts. **Save**.

   A traffic spike may then pause the site (visitors see a 503 page) but never creates a bill. The check runs every few minutes.

Redeploy after any variable change: project > **Deployments** > the latest Production deployment > **...** > **Redeploy**.

---

## Part C. DNS at Name.com

1. [ ] name.com > **My Domains** > `tradeandthings.com` > **Manage DNS Records** (DNS Records).
2. [ ] Delete Name.com's default parking records for `@` and `*` (A or ALIAS records pointing at Name.com), if present. Do **not** delete MX or TXT records you added for email.
3. [ ] Add the records exactly as each Vercel Domains page shows them (B7). They usually are:

   | Type | Host | Answer |
   | --- | --- | --- |
   | A | (empty, the apex) | the IP Vercel shows (often `76.76.21.21`) |
   | CNAME | `www` | the value Vercel shows (e.g. `cname.vercel-dns.com`) |
   | CNAME | `sysadmin` | the value Vercel shows on the admin project |

   TTL: the default (300) is fine.
4. [ ] Wait 5 to 30 minutes, then reload the Vercel Domains pages: each domain shows **Valid Configuration** and Vercel issues the HTTPS certificate by itself.

---

## Part D. Keys

### D1. Turnstile (admin login only)
1. [ ] dash.cloudflare.com (a free account; the domain does **not** need to move to Cloudflare) > **Turnstile** > **Add widget**.
2. [ ] Widget name: `T&T admin login`. **Hostname**: `sysadmin.tradeandthings.com`. Widget Mode: **Invisible**. Pre-clearance: **No**. **Create**.
3. [ ] Copy the **Site Key** into the admin project's `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the **Secret Key** into `TURNSTILE_SECRET_KEY` (secret). Not into the shop.
4. [ ] Locally you keep using Cloudflare's test keys from `.env.example`.

If the keys are missing or wrong, the admin login page says it is not set up or every login fails the bot check (it fails closed on purpose).

### D2. VAPID keys (new-order push alerts)
1. [ ] In Terminal in the project folder: `npx web-push generate-vapid-keys`.
2. [ ] **Public Key** goes into `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, **Private Key** into `VAPID_PRIVATE_KEY` (secret), in **both** projects, the same pair.
3. [ ] Use a different pair from the one in your `.env.local`. If you ever change the pair, every device has to turn order alerts on again.

---

## Part E. Final smoke test

On your phone (4G, not Wi-Fi) where it says so. Tick each one.

1. [ ] `https://tradeandthings.com/api/health` shows `{"ok":true,...}`.
2. [ ] `https://www.tradeandthings.com` redirects to `https://tradeandthings.com`.
3. [ ] `https://tradeandthings.com/admin` and `https://tradeandthings.com/admin/login` show **Not found**.
4. [ ] `https://sysadmin.tradeandthings.com/` goes to the staff login; `https://sysadmin.tradeandthings.com/men` (any shop page) goes there too.
5. [ ] Log in at `https://sysadmin.tradeandthings.com/admin/login` with password and 2FA code. A wrong password shows the generic error.
6. [ ] Admin > **Settings**: "Bot check at checkout" is **off**.
7. [ ] Admin > **Products**: create a test product with a photo and stock. Within a few seconds it shows on the shop (this checks `REVALIDATE_SECRET`). Its image loads (this checks the storage URL, A6).
8. [ ] Phone: on the admin, **Turn on order alerts** > **Send a test alert**: it arrives.
9. [ ] Phone (also once inside the Facebook app's browser): on the shop, add the test product to the cart and place a **Cash on Delivery** order. The order page opens. Within a minute the push alert arrives; tapping it opens `https://sysadmin.tradeandthings.com/admin/orders/TT-...`.
10. [ ] Meta Pixel Helper (Chrome extension) on the shop shows PageView; a product page ViewContent; the test order's page one Purchase, and none after a refresh. GA4 **Admin > DebugView** or **Reports > Realtime** shows the same.
11. [ ] On a computer, open the checkout page, right click > **View Page Source**, search for `challenges.cloudflare.com`: **not found** (no Turnstile script at checkout).
12. [ ] `https://tradeandthings.com/track-order`: find the test order by number and phone.
13. [ ] Admin: **cancel** the test order; the product's stock goes back up. Then remove the test product.
14. [ ] Admin project > **Settings > Cron Jobs** > the job > **Run**. Then **Logs** (or the deployment's **Functions** logs) show `/api/cron/expire-unpaid` with status **200**.
15. [ ] Push a commit that changes only a file in `docs/`: both projects show the deployment as **Ignored/Canceled**.
16. [ ] Vercel **Spend Management** is on with pause (B8) and the Supabase **Spend Cap** is on (A1). Take a screenshot of both for your records.
17. [ ] Customer accounts (A2b): on the shop, **Continue with Google** with a new Google account goes to "Add your phone number", then to the account. A Google account whose email already has a password account on the shop is refused with "This email is registered…" and is not logged in. Log out.
18. [ ] Tag the launch build so it can be rolled back to: `git tag v1.0-launch && git push origin v1.0-launch`.

Rolling back a bad deploy: project > **Deployments** > a previous good Production deployment > **...** > **Promote to Production** (instant, per project).

---

## Part F. When Brevo is ready (about a week after launch)

Do not start this before launch. Until it is done, staff accounts are made as in A7.

### G1. Brevo account and domain
1. [ ] brevo.com > sign up (free plan) with a shop email.
2. [ ] **Senders, Domains & Dedicated IPs > Domains > Add a domain**: `tradeandthings.com`. Brevo shows several DNS records (a Brevo code TXT, DKIM, DMARC, and an SPF include).
3. [ ] Add each record at Name.com (Part C, step 1). If an SPF TXT record (`v=spf1 ...`) already exists, add Brevo's include to it instead of creating a second one. Back in Brevo: **Authenticate** until every record is green.
4. [ ] **Senders**: add `noreply@tradeandthings.com`, name `Trade & Things` (staff emails from Supabase and order emails use the same sender).
5. [ ] **SMTP & API > SMTP**: if SMTP is not active yet, ask Brevo support to activate it (can take a day). Then **Generate a new SMTP key**; copy it into your private note (secret). Note the **Login** shown on that page.
6. [ ] **SMTP & API > API keys** > **Generate a new API key**, name `shop-order-email`. Add it to the **shop** project as `BREVO_API_KEY` (B2, secret, Production only), then redeploy the shop. The order email uses this HTTP API, not SMTP (`SPEC.md` section 16).

### G2. SMTP in Supabase
1. [ ] Supabase > **Authentication > Emails > SMTP Settings** > **Enable custom SMTP**:
   - Sender email: `noreply@tradeandthings.com`; Sender name: `Trade & Things`
   - Host: `smtp-relay.brevo.com`; Port: `587`
   - Username: the Brevo SMTP **Login**; Password: the SMTP key. **Save**.
2. [ ] **Authentication > Rate Limits**: set "Rate limit for sending emails" to a small number such as **30 per hour** (Brevo free is 300 a day, shared with order emails later).
3. [ ] Check the templates from A3 are still there.

### G2b. Test an order email
1. [ ] On the live shop, place a COD order with your own email: the email arrives in Gmail (phone and desktop), not in spam; "View your order" opens `/order/TT-…`. Admin > that order shows "Confirmation email: sent".
2. [ ] Admin > Settings > General > **Email**: the switch turns all order emails off (the order then shows "skipped").

### G3. Test an invite and a reset
1. [ ] Admin (as System Admin) > **Users** > **Add admin**: a second email address you can read (not a Gmail alias of your own account if you can avoid it), any name.
2. [ ] The email arrives (check spam too). The link starts with `https://sysadmin.tradeandthings.com/admin/login/set-password`. Open it, press **Continue**, set up 2FA, choose a password.
3. [ ] **Users** > that person > **Send password reset link**: it arrives, opens the same page, and setting a new password works.
4. [ ] Send one test to a Gmail and one to another mailbox (Outlook/Yahoo); both land in the inbox, not spam.
5. [ ] Deactivate the test account.

### G4. Update the docs
1. [ ] Remove the "until Brevo" notes in `docs/SPEC.md` sections 16 and 18, `docs/ADMIN.md` sections 2 and 4.12, `src/features/admin/staff/README.md` and Part A7 above, and add a dated line to `docs/CHANGELOG.md`, in one commit.
