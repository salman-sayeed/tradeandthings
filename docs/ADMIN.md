# Admin area: screens, permissions and staff login

Last updated: 2026-10-22 (layout moved to ADMIN-UI.md). Read `CLAUDE.md`, `docs/SPEC.md` (sections 5, 6, 10 and 11) and `docs/SKU.md` first. This file collects every admin rule that was spread across the layout files; where a layout file is the detailed source, this file points to it.

Scope: everything under `/admin`. **Phase 1.** **How the screens look and are organised (shell, shared list, tab and edit patterns, every screen's layout) is in `docs/layouts/ADMIN-UI.md`**; this file stays the source for what each screen does. Admin screens use the same tokens as the shop and are not part of the shop's styling pass.

**Decided Oct 16:** the admin area is the shop's full management panel until the ERP exists (not a temporary stopgap). Admins can do everything except manage staff. Items marked **(after launch)** are agreed but built after launch (Nov 5).

## 1. Rules for every admin screen

- **Served only on the admin subdomain** (`ADMIN_HOST`, its own Vercel project; `SPEC.md` section 4). The shop address returns 404 for `/admin`. Links inside emails and push notifications use the admin address.
- **Dynamic, uncached and `noindex`.** Never ISR. The `/admin` layout may read the session (it is not a shop layout).
- **Every check runs on the server, three times:** in `src/proxy.ts` (Next.js 16's name for middleware; redirects to `/admin/login`), again in every admin page and server action with `requireStaff()` (role **and** two-factor level), and in the database (RLS and the `SECURITY DEFINER` functions check the role and the `aal2` claim). The proxy alone is never enough; it can be bypassed. `npm test` fails if an admin page or action skips `requireStaff()`.
- **Every write** goes through a server action with Zod validation, writes the audit log (who, what, old and new values, time), and revalidates the affected cache tags (`products`, `categories`, `hero`, `brands`) so the shop updates without a deploy.
- **Usable on a phone.** Staff confirm orders from their phones. Tables become stacked rows below 768 px. Plain HTML forms and native inputs; no admin UI kit.
- **Lists are paginated on the server** (25 rows, offset) with search and simple filters in the URL.
- Code lives in `src/features/admin/` (one `server/` folder per area), routes in `src/app/admin/`.
- **Panel layout** (every screen except the login steps): plain tokens, no UI kit, keyboard accessible, current page highlighted (`aria-current`). The detailed shell (group headings, icons, top bar and staff menu) is `ADMIN-UI.md` section 1; the points below are the rules it keeps.
  - **1024 px and wider:** a fixed left sidebar: the logo, then the links in groups. **Sales:** Dashboard, Orders (with the live unconfirmed badge, 4.2), Customers, Blocklist. **Catalog:** Products, Stock, Categories. **Store:** Home content, Settings (with Delivery, Payments, Coupons and Content pages as tabs, decided Oct 22). **System Admin:** Staff, Audit log. The signed-in person's name, their password page (`/admin/password`) and **Log out** are in the top bar's staff menu (`ADMIN-UI.md` 2.3).
  - **Phone (below 1024 px):** a top bar with the logo and a menu button that carries the order badge. The button opens the same links in a drawer (native `<dialog>`: focus stays inside, Esc closes it); the drawer closes after tapping a link.
  - The System Admin group shows only to System Admins. Hiding it is convenience: those pages still check access themselves (`requireStaff("system_admin")`, then RLS).
  - One 30-second order-count check feeds both badges and the tab title.

## 2. Staff login (`/admin/login`) and its protection

Staff (System Admin and Admin) log in at **`/admin/login`**, separate from the customer `/login` that arrives in Phase 2. Supabase Auth, email and password, then a mandatory authenticator-app code.

### Why the login page is hard to attack
A login page is always reachable, so it is protected by layers. No single layer is trusted on its own.

| Layer | Rule |
| --- | --- |
| No public accounts | Supabase **public signup is off** in Phase 1. Staff accounts are created only by a System Admin (section 4.12). The first System Admin accounts are **seeded at setup** (`private.make_staff`), never written in code. In Phase 2 signup is on for customers, but new accounts always get the Customer role and **a Customer can never pass the admin checks** |
| Two-factor, always | After the password, the TOTP code (authenticator app). Admin access needs a session at **assurance level 2 (`aal2`)**. A stolen password alone opens nothing |
| Bot check | Invisible Cloudflare Turnstile on every login attempt, verified on the server. A failed bot check is refused but **not** counted toward the lockout (otherwise anyone knowing a staff email could lock it with 5 junk requests); wrong passwords and wrong codes are counted |
| Rate limit and lockout | Per IP and per email: 5 failed attempts in 15 minutes locks that email or IP for 15 minutes. Stored in a small Postgres table (no Redis). Also check what the Vercel Firewall on Pro offers for a rate-limit rule on `/admin/login` and use it if it is included |
| Same answer for every failure | "Incorrect login details". Never say whether the email exists or which step failed |
| Strong passwords | Staff passwords at least 12 characters. Turn on Supabase leaked-password protection if the current plan includes it |
| Long sessions, forced logout | **Decided Oct 16: no automatic logout** (the 8 h / 2 h limits are removed), so staff on phones stay signed in and enter the 2FA code only on a new device or after logging out. Control instead: a System Admin can **log out one person or all admins** at once (section 4.12), which takes effect on their next click, and deactivating a person ends their access the same way |
| Not advertised | `/admin/login` is not linked from the shop and sends `noindex`. Do **not** list it in `robots.txt` (that file is public and would point attackers to it). This only cuts noise from scanners; it is not a security layer |
| Headers | CSP, HSTS and `frame-ancestors 'none'` (no framing, stops clickjacking) on every admin page |
| Everything logged | Each successful and failed admin login is written to the audit log with time, email and IP. A System Admin can see repeated failures (section 4.13) |
| Optional IP allowlist | If the shop gets a fixed office IP, a Vercel Firewall rule can limit `/admin` to it. Not used at launch, because staff work on mobile data |

The `service_role` key is never used to sign anyone in or by any code reachable from the browser. The login server action uses it only to call `staff_login_locked` and `record_staff_login`, which are granted to the server alone.

### Flow
1. `/admin/login`: email, password (eye button), Turnstile, **Log in**. Accounts without an admin role get the same generic failure message and are signed out.
2. **First login only:** enrol two-factor. A QR code to scan with Google Authenticator, Microsoft Authenticator or Authy, then enter the first 6-digit code. Nothing else opens until enrolment is done.
3. **Every later login:** `/admin/login/verify` asks for the current 6-digit code. 5 wrong codes sign the user out (each wrong code counts as a failed login, so it also feeds the 15-minute lockout).
4. After the code, go to the `next` path if present (same-site `/admin...` paths only), otherwise the dashboard `/admin`.
5. **Forgot password:** staff do not reset their own password from the login page. A System Admin sends them a reset link (section 4.12). The reset email goes through Brevo (`AUTH.md` section 10). **Until Brevo is set up (about a week after launch, `SPEC.md` section 16)** a System Admin sets a new password in the Supabase dashboard instead (`docs/DEPLOY.md`).
6. **Lost phone:** a System Admin resets that person's two-factor. Each developer has their own System Admin account, so there is always a second one. If every System Admin is locked out, recovery is through the Supabase dashboard.

Confirmed Oct 14: TOTP and the `aal2` claim are included in the plan (only phone MFA is a paid add-on: keep it off). Tested with `npm run check:admin-auth`, including a run with the proxy removed to prove each page rejects a password-only session by itself.

## 3. Who can do what

**Decided Oct 16:** an Admin can do everything that runs the shop. Only staff management and the audit log are System Admin.

| Area | Admin | System Admin |
| --- | --- | --- |
| Dashboard, orders, payments, customers, blocklist | Yes | Yes |
| Products, images, stock, consignments | Yes | Yes |
| Categories, filters, size charts, hero slides, home cards, brands | Yes | Yes |
| Delivery zones, coupons, payment methods and the bKash and bank details | Yes | Yes |
| Settings (order limits, unpaid-order expiry, alerts) | Yes | Yes |
| Staff: create, deactivate, reset password or 2FA, log out one or all | No | Yes |
| Audit log | No | Yes (read only) |

System Admin accounts are **seeded at setup** (one per developer), cannot be removed, demoted or deactivated (enforced in the database), and are the only accounts that create or remove Admins. Every change by anyone is in the audit log.

## 4. Screens (Phase 1)

### 4.1 Dashboard (`/admin`): landing page after login
**Sales today** (orders placed today except cancelled, compared with yesterday) and the last 7 days (decided Oct 22), then counts that link to filtered lists: new orders today, **unconfirmed orders**, awaiting payment verification, products at or below the low-stock threshold. The order alert switch (section 4.2).

### 4.2 New-order alerts
Two free alerts when a website order is placed. No SMS, no paid service.
- **In the panel:** while any admin page is open, it checks the unconfirmed-order count every 30 seconds (one small query). When it goes up: a short sound, the count shown as a badge on the Orders link and in the browser tab title (`(3) Orders`).
- **Browser notifications (Web Push):** each staff member taps **"Turn on order alerts"** once on each device. The browser asks permission; the device is saved. When an order is placed, every saved device gets a notification ("New order TT-482916037524 · ৳2,300 · Dhaka"); tapping it opens that order. Works on Android Chrome and desktop browsers even when the tab is closed. **iPhone:** only after the admin site is added to the Home Screen (iOS 16.4 or later), so the admin area has a small web app manifest.
- How: a service worker for `/admin`, VAPID keys (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`), a `push_subscriptions` table (staff member, device endpoint and keys, created, last success). The website sends the pushes **after** `place_order` returns, without slowing checkout. Dead subscriptions (the push service answers 404 or 410) are deleted. Each person can turn alerts off per device.
- The notification shows **no phone number or address**, only order number, total and district.
- Built in `src/features/admin/alerts/`: checkout calls `after(() => notifyNewOrder(orderNumber))` once `place_order` succeeds. A **Send a test alert** button checks a device.
- Browsers only play sound after the person has tapped something on the page; the "Turn on order alerts" tap covers that.

### 4.3 Orders (`/admin/orders`)
- **List:** order number, time, customer name, phone, total, payment method, order status, payment status, channel. Filters: status, payment status, payment method, channel, date. Search by order number or phone. Default: Pending Confirmation, oldest first.
- **Detail:** items (name, SKU, size, qty, price as saved), totals, shipping details, order note, IP, and "Confirmation email: sent / failed / skipped / no email" with the time (`SPEC.md` section 16; no resend button for now).
- **Customer box:** this phone's past orders, total spent, **cancelled and returned rate**, blocked or not, staff note (data from `customers` and `order_risk`), "N other orders from this phone or IP in 24 h", and "Unverified" if flagged (not used while the checkout bot check is off, `SPEC.md` section 18).
- **Courier history (section 4.11):** the success rate from the courier for this phone, and one-click links to check it on Steadfast, Pathao and RedX.
- **Status buttons:** only the moves allowed from the current status (`TRACK-ORDER.md` section 7), all through `set_order_status`. **Shipped** asks for courier name and tracking number. **Cancelled** asks for a reason.
- **Returned:** for each returned line, **Restock** or **Damaged** (default Damaged), plus a note (`SPEC.md` section 10).
- **Payment:** the TrxID or bank reference the customer sent; **Mark paid** or **Reject** (with a note the customer sees). **Record payment** for cash or part payments (`record_payment`).
- **Block:** one click adds the phone or IP to the blocklist, with a reason.
- **Admin note** (internal, never shown to the customer).
- **Bulk (decided Oct 22, for launch):** select rows on one list page (max 25) and Confirm, Mark packed, or Cancel with one shared reason. Each order still goes through `set_order_status`; orders that changed in the meantime are skipped and named (`ADMIN-UI.md` 3.5).
- **(after launch)** Edit items or address before packing; print invoice or packing slip; create orders for WhatsApp, phone and Facebook sales (`channel`); send the parcel to a courier through its API.

### 4.4 Customers (`/admin/customers`)
Built from orders (`customers` table), not accounts. List and search by phone or name: orders, total spent, cancelled and returned rate, last order, blocked. Detail: their orders, staff note, block or unblock, courier history (section 4.11).
- **Accounts (part C, `docs/layouts/ACCOUNT.md`):** orders placed while logged in show the account; a closed account shows a **Deleted account** tag with its kept name, phone and email (section 8 there).
- **Phone numbers (`/admin/customers/phone-requests`, parts B and C): one place for phone disputes.** Linked from Customers as "Phone numbers (N)".
  - **Change requests** (Admin and System Admin): a count and a list of open requests (account, current phone, new phone, requested at). Staff call the new number, then **Approve** or **Reject** with a note (`review_phone_change`, audited). Approve re-checks that the number is free.
  - **Release a phone number** (System Admin only, part B, `AUTH.md` section 9): for a number someone registered that is not theirs (squatting). Search accounts by phone, email or name; the result shows who holds the number. **Release phone** opens a confirm dialog with a required reason; `release_phone` clears the number, the account must add a phone at its next visit (`/complete-profile`), its open change request is cancelled and the audit log keeps the old number and the reason. Call the number and confirm the real owner first. The real owner can then register or add the number.

### 4.5 Blocklist (`/admin/blocklist`)
Blocked phones and IPs with reason, who added them and when. Add or remove an entry.

### 4.6 Products (`/admin/products`)
The product manager until the ERP exists (`SPEC.md` section 11). List with search by name or SKU, category filter, active or removed, low stock, upcoming. An upcoming product shows an orange **Upcoming** badge in place of its stock badge.
- Fields: category, subcategory, style (new or existing), colour, name, price, old price, **Upcoming** (with **Show the price in the shop**, `SPEC.md` section 7), brand, description, specifications, size set, sizes with opening stock, filter options of the subcategory, 1 to 5 images, optional size chart override, SEO title and description.
- Shows the SKUs it will create before saving.
- Images: resized and converted to WebP in the browser, three sizes, blur placeholder, uploaded with a signed URL (`SPEC.md` section 12). Drag to reorder (image 1 is the main image, image 2 the hover image) or the arrow buttons on a phone. Sources are centre-cropped to 4:5 and must be at least 1200 x 1500 px. Bucket `product-images`: public read, WebP only, 256 KB per file; only an Admin with 2FA uploads or deletes. A product only accepts image and size chart URLs from this bucket, never another host. Upload works in Chrome, Edge and Firefox.
- Saving is one database call (`admin_save_product`): product, variants, images, filters and opening stock together or not at all. Opening stock is a `stock_in` with a consignment. On an existing product, category, style, colour and size set are locked; sizes can be added or switched off, and stock changes on the stock screen.
- **Remove** is a soft delete. Price changes are written to the price history. **Bulk Remove and Restore** from the list (decided Oct 22, for launch).
- **(after launch)** Duplicate as a new colour of the same style; bulk price edit; spreadsheet import and export; cleanup of images uploaded but never saved.

### 4.7 Stock (`/admin/stock`)
Routes: `/admin/stock` (search, `?view=low`), `/admin/stock/[variant]`, `/admin/stock/consignments`. Search a variant by SKU or product name. Current stock and recent movements (type, change, reason, consignment, who, when). **Adjust:** + or − with a required reason (WhatsApp sale, phone sale, recount, damaged, stock in), only through `adjust_stock`. Stock in needs a consignment: pick one or create one (number, date, origin). **Low stock** list: variants at or below the threshold setting.

### 4.8 Categories (`/admin/categories`)
Name, slug (checked against the reserved list, `SPEC.md` section 7), parent (fixed after creation), sort order, `group_label`, intro text (max 240 characters), SEO title, size chart image, shown or hidden. Under each category that holds products (a subcategory, or a top level with none): the **size sets** its products may use, the first being the default (`SKU.md` 5.2), and the **filter groups and options** (`CATEGORY-LISTING.md` section 11). Deleting a filter group or option removes it from every product. Category and subcategory codes for SKUs are shown read-only once used.

### 4.9 Home (`/admin/home`)
- **Hero slides:** desktop image, mobile image, alt text, link, sort order, active; autoplay, seconds per slide, and navbar text over the hero (dark or light) (`LANDING.md` section 2, `NAVBAR.md` section 4).
- **Home category cards:** label, image, target category, sort order, show on home (`LANDING.md` section 3).
- **Brand logos:** name, logo, sort order, active (`LANDING.md` section 5).
- Images go through the product image pipeline (resized to WebP in the browser, signed upload) into `content/<random>/<hero-desktop|hero-mobile|card|logo>.webp` at the sizes in `DESIGN-TOKENS.md` section 5; replaced files are deleted. Saves expire the `hero`, `categories` or `brands` cache tag.
- **Content pages (Settings tab `/admin/settings?tab=content`, edit at `/admin/settings/content/[slug]`; decided Oct 22, for launch):** title, Markdown text and Published for About, Terms, Privacy, Return & Refund, Payment & Shipping and FAQ (`docs/layouts/CONTENT.md`). The first save creates the page; unpublished pages are a 404 on the shop. Saves are audited and expire the `content` tag.

### 4.10 Selling settings
- **Delivery (Settings tab `delivery`):** two zones, **Inside Dhaka city** and **Outside Dhaka city** (`CHECKOUT.md` section 5): charge and optional free-over amount per zone, and the list of Dhaka thanas that count as "city" (ticked from the Dhaka district's areas). Everything else, including the rest of Dhaka district, is Outside.
- **Coupons (Settings tab `coupons`):** create, edit, disable, bulk enable or disable (`CHECKOUT.md` section 7); uses so far.
- **Payments (Settings tab `payments`):** payment methods (enabled, label, sort order, instructions). The bKash number and bank account details customers see are written in each method's instructions; the screen warns while they still hold the placeholder values. At least one method stays enabled. Code and "needs a TrxID" are fixed (`CHECKOUT.md` section 6).
- **General settings (`/admin/settings`, first tab):** orders per phone and per IP per day, lookup rate limits, unpaid-order expiry (hours, default 24), low-stock threshold, Turnstile on or off for checkout (off by default, `SPEC.md` section 6), order confirmation email on or off (on by default, `SPEC.md` section 16).

### 4.11 Courier checks (built when the merchant accounts exist)
- **Courier history:** the delivered and cancelled counts and success rate the courier holds for a phone number, shown in the order and customer screens. Steadfast first, through the merchant account (free), then Pathao and RedX.
- **Now:** each courier's merchant panel link plus a **Copy phone** button (`src/features/admin/orders/couriers.ts`); no courier publishes a per-phone check URL we could confirm. Add `checkUrl` once one is confirmed.
- One adapter file per courier in `src/features/admin/couriers/`, the same interface for all, credentials only in server environment variables. Results are cached per phone for 24 hours (a small table), so opening an order twice does not call the courier twice. A courier error shows "Not available" and never blocks the order screen.
- Before building: confirm with each courier which endpoint and terms apply to the merchant account. Until then the order screen shows **one-click links** that open each courier's own check page for the number.
- **(after launch)** Send to courier: create the parcel from the order screen, save the consignment ID, update status from the courier (`SPEC.md` section 10, phase 2).

### 4.12 Staff (`/admin/users`), System Admin
Staff list with role, active and 2FA status. **Add admin** (email, name) sends an invite link. Deactivate (ends their access on their next click), **send password reset link**, **reset 2FA**, **log out** one person, and **Log out all admins** (every staff member except the System Admin who presses it). A System Admin cannot be deactivated or demoted, and resets of your own 2FA are done by another System Admin.
- **Until Brevo (decided Oct 21):** no email is sent, so **Add admin** and the reset link are not used. Staff accounts are created in the Supabase dashboard (create user with a password, then `private.make_staff`, `docs/DEPLOY.md`).
- **Email links:** invite and reset emails (`supabase/templates`, the same text set in the production dashboard) open `https://ADMIN_HOST/admin/login/set-password` (the `redirectTo` the server passes, `SPEC.md` section 4) with a one-time token. A **Continue** button (not the page load, since mail scanners open links) signs the person in at password level; they set up or enter their 2FA code, then choose a password at `/admin/password` (12+ characters). Any staff member can change their own password there.

### 4.13 Audit log (`/admin/audit`), System Admin
Read only. Filter by person, action type and date. Includes logins and failed logins.

### 4.14 Reports (after launch)
Sales by day and by product, cancellation and return rate, top products, sales by channel.

## 5. Database functions the admin uses

All are Postgres functions that check the caller's role and `aal2` themselves, so the ERP and the website share them: `set_order_status` (`TRACK-ORDER.md` section 7), the stock function (`SPEC.md` section 11), the SKU check (`SKU.md` section 7), `admin_save_product`, `record_payment`, `review_payment`, `order_risk`, the System Admin functions `staff_mfa_status`, `reset_staff_mfa` and `record_staff_email` (who sent which invite or reset link), and a System Admin function to log out one or all staff (ends their Supabase sessions and records the time; `requireStaff()` rejects any token issued before it). `release_phone` and `admin_find_accounts` (System Admin, customer accounts part B). Admin screens never write order or stock tables directly.

## 6. Scheduled job: expire unpaid orders

- A Vercel cron (hourly, `vercel.json`, admin project only) calls `GET /api/cron/expire-unpaid` (Vercel crons send GET). The route accepts only `Authorization: Bearer CRON_SECRET`, which Vercel adds when the project has a `CRON_SECRET` variable; without the variable it refuses every call.
- It cancels bKash and bank orders still **Unpaid** after the expiry setting (default 24 hours) through `set_order_status` with the note "Cancelled automatically: payment not received", which restores stock and gives back the coupon use. **Awaiting verification** orders are never touched.
- Cron jobs are included in Vercel Pro (the run itself is an ordinary function call). Check the admin project's Settings > Cron Jobs after the first deploy.

## 7. Acceptance checks

- [ ] `/admin` and every admin server action reject: no session, a Customer session, and a password-only (`aal1`) admin session sent directly.
- [ ] Public signup is off: creating a user with the public key fails.
- [ ] 5 failed logins lock that email and IP for 15 minutes; the message never reveals which part was wrong.
- [ ] Turnstile is verified on every login; the page is `noindex` and not in `robots.txt`.
- [ ] A session does not expire by itself. **Log out all admins** and deactivating a person end their access on their next click.
- [ ] First login forces 2FA enrolment; a System Admin can reset another person's 2FA.
- [ ] An Admin can open everything except Staff and Audit log; a System Admin cannot be deactivated or demoted.
- [ ] A new website order plays the sound in an open panel within 30 seconds and sends a browser notification to every device that turned alerts on; tapping it opens the order.
- [ ] The order screen shows the customer's cancelled and returned rate and the courier check links.
- [ ] Every admin write appears in the audit log with old and new values.
- [ ] Marking an order Returned asks Restock or Damaged per line; only Restock adds sellable stock.
- [ ] An unpaid bKash order older than the expiry is cancelled by the job and its stock restored; an Awaiting verification order is not.
- [ ] A hero or product edit shows on the live site without a redeploy.
- [ ] Every screen is usable on a 360 px phone.
