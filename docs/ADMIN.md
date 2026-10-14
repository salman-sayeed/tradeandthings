# Admin area: screens, permissions and staff login

Last updated: 2026-10-14. Read `CLAUDE.md`, `docs/SPEC.md` (sections 5, 6, 10 and 11) and `docs/SKU.md` first. This file collects every admin rule that was spread across the layout files; where a layout file is the detailed source, this file points to it.

Scope: everything under `/admin`. **Phase 1.** No visual layout is needed: admin screens are plain and functional, built with the same tokens and shared UI pieces as the shop, and are not part of the styling pass.

## 1. Rules for every admin screen

- **Dynamic, uncached and `noindex`.** Never ISR. The `/admin` layout may read the session (it is not a shop layout).
- **Every check runs on the server, three times:** in `src/proxy.ts` (Next.js 16's name for middleware; redirects to `/admin/login`), again in every admin page and server action with `requireStaff()` (role **and** two-factor level), and in the database (RLS and the `SECURITY DEFINER` functions check the role and the `aal2` claim). The proxy alone is never enough; it can be bypassed. `npm test` fails if an admin page or action skips `requireStaff()`.
- **Every write** goes through a server action with Zod validation, writes the audit log (who, what, old and new values, time), and revalidates the affected cache tags (`products`, `categories`, `hero`, `brands`) so the shop updates without a deploy.
- **Usable on a phone.** Staff confirm orders from their phones. Tables become stacked rows below 768 px. Plain HTML forms and native inputs; no admin UI kit.
- **Lists are paginated on the server** (25 rows, offset) with search and simple filters in the URL.
- Code lives in `src/features/admin/` (one `server/` folder per area), routes in `src/app/admin/`.

## 2. Staff login (`/admin/login`) and its protection

Staff (System Admin and Admin) log in at **`/admin/login`**, separate from the customer `/login` that arrives in Phase 2. Supabase Auth, email and password, then a mandatory authenticator-app code.

### Why the login page is hard to attack
A login page is always reachable, so it is protected by layers. No single layer is trusted on its own.

| Layer | Rule |
| --- | --- |
| No public accounts | Supabase **public signup is off** in Phase 1. Staff accounts are created only by a System Admin (section 4.10). In Phase 2 signup is on for customers, but new accounts always get the Customer role and **a Customer can never pass the admin checks** |
| Two-factor, always | After the password, the TOTP code (authenticator app). Admin access needs a session at **assurance level 2 (`aal2`)**. A stolen password alone opens nothing |
| Bot check | Invisible Cloudflare Turnstile on every login attempt, verified on the server. A failed bot check is refused but **not** counted toward the lockout (otherwise anyone knowing a staff email could lock it with 5 junk requests); wrong passwords and wrong codes are counted |
| Rate limit and lockout | Per IP and per email: 5 failed attempts in 15 minutes locks that email or IP for 15 minutes. Stored in a small Postgres table (no Redis). Also check what the Vercel Firewall on Pro offers for a rate-limit rule on `/admin/login` and use it if it is included |
| Same answer for every failure | "Incorrect login details". Never say whether the email exists or which step failed |
| Strong passwords | Staff passwords at least 12 characters. Turn on Supabase leaked-password protection if the current plan includes it |
| Short sessions | An admin session ends after 8 hours, or 2 hours without activity. **Decided Oct 14:** Supabase's own session limits (Pro: Authentication > Sessions, time-box 8 h, inactivity 2 h; locally `[auth.sessions]` in `supabase/config.toml`). Supabase checks them only when the session refreshes, so the app also rejects any session whose sign-in time (`amr` claim) is over 8 hours old. Idle time is measured by Supabase from the last refresh, so it can end a little before 2 hours, never after |
| Not advertised | `/admin/login` is not linked from the shop and sends `noindex`. Do **not** list it in `robots.txt` (that file is public and would point attackers to it). This only cuts noise from scanners; it is not a security layer |
| Headers | CSP, HSTS and `frame-ancestors 'none'` (no framing, stops clickjacking) on every admin page |
| Everything logged | Each successful and failed admin login is written to the audit log with time, email and IP. A System Admin can see repeated failures (section 4.11) |
| Optional IP allowlist | If the shop gets a fixed office IP, a Vercel Firewall rule can limit `/admin` to it. Not used at launch, because staff work on mobile data |

The `service_role` key is never used to sign anyone in or by any code reachable from the browser. The login server action uses it only to call `staff_login_locked` and `record_staff_login`, which are granted to the server alone.

### Flow
1. `/admin/login`: email, password (eye button), Turnstile, **Log in**. Accounts without an admin role get the same generic failure message and are signed out.
2. **First login only:** enrol two-factor. A QR code to scan with Google Authenticator, Microsoft Authenticator or Authy, then enter the first 6-digit code. Nothing else opens until enrolment is done.
3. **Every later login:** `/admin/login/verify` asks for the current 6-digit code. 5 wrong codes sign the user out (each wrong code counts as a failed login, so it also feeds the 15-minute lockout).
4. After the code, go to the `next` path if present (same-site `/admin...` paths only), otherwise `/admin/orders`.
5. **Forgot password:** staff do not reset their own password from the login page. A System Admin sends them a reset link (section 4.10). The reset email goes through Brevo (`AUTH.md` section 10).
6. **Lost phone:** another System Admin resets that person's two-factor. Each developer has their own System Admin account, so there is always a second one. If every System Admin is locked out, recovery is through the Supabase dashboard.

Confirmed Oct 14: TOTP and the `aal2` claim are included in the plan (only phone MFA is a paid add-on: keep it off). Tested with `npm run check:admin-auth`, including a run with the proxy removed to prove each page rejects a password-only session by itself.

## 3. Who can do what

| Area | Admin | System Admin |
| --- | --- | --- |
| Orders, payment status, blocklist | Yes | Yes |
| Products (temporary form), images, stock adjustment | Yes | Yes |
| Categories, filter groups and options, size charts | Yes | Yes |
| Hero slides, home category cards, brand logos | Yes | Yes |
| Delivery zones, coupons | Yes | Yes |
| Payment details (bKash number, bank account), payment methods | No | Yes |
| Settings (order limits, rate limits, unpaid-order expiry hours) | No | Yes |
| Staff users, roles, 2FA resets, password reset links | No | Yes |
| Audit log | No | Yes (read only) |
| Customer data beyond orders (Phase 2) | No | Yes |

System Admin accounts are seeded at setup and cannot be removed or demoted (enforced in the database).

## 4. Screens (Phase 1)

### 4.1 Orders (`/admin/orders`): the main screen
- **List:** order number, time, customer name, phone, total, payment method, order status, payment status. Filters: status, payment status, payment method, date. Search by order number or phone. Default: Pending Confirmation, oldest first.
- **Detail:** items (name, SKU, size, qty, price as saved), totals, shipping details, order note, IP.
- **Risk box** (`CHECKOUT.md` section 9): "N other orders from this phone or IP in 24 h", "N cancelled or returned before", and an "Unverified" flag if the order was placed without a Turnstile token.
- **Status buttons:** only the moves allowed from the current status (`TRACK-ORDER.md` section 7), all through `set_order_status`. **Shipped** asks for courier name and tracking number. **Cancelled** asks for a reason.
- **Returned:** asks, for each returned line, **Restock** or **Damaged** (default Damaged), plus a note. Restock adds a `return` stock movement; Damaged adds a `damaged` movement that does not increase sellable stock (`SPEC.md` section 10).
- **Payment:** shows the TrxID or bank reference the customer sent. Buttons **Mark paid** and **Reject** (with a note the customer sees). Sets `paid_amount` and `due_amount`.
- **Block:** one click adds the order's phone or IP to the blocklist, with a reason.
- **Admin note** (internal, never shown to the customer).

### 4.2 Products (`/admin/products`): temporary stopgap
Minimal, one form, as in `SKU.md` section 8 and `SPEC.md` sections 7, 11 and 12. No wizards, no bulk tools. List with search by name or SKU, category filter, active or removed.
- Fields: category, subcategory, style (new or existing), colour, name, price, old price, brand, description, specifications, size set, sizes with opening stock, filter options of the subcategory, 1 to 5 images, optional size chart override, SEO title and description.
- Shows the SKUs it will create before saving.
- Images: resized and converted to WebP in the browser, three sizes, blur placeholder, uploaded with a signed URL (`SPEC.md` section 12). Drag to reorder (image 1 is the main image, image 2 the hover image) or the arrow buttons on a phone. Sources are centre-cropped to 4:5 and must be at least 1200 x 1500 px. Bucket `product-images`: public read, WebP only, 256 KB per file; only an Admin with 2FA uploads or deletes. A product only accepts image and size chart URLs from this bucket (checked in the form schema and in the database), never another host.
- Saving is one database call (`admin_save_product`), so a product, its variants, images, filters and opening stock are written together or not at all. Opening stock is a `stock_in` through `adjust_stock` with a consignment (picked, or created in the form). On an existing product, category, style, colour and size set are locked; sizes can be added or switched off, and stock changes on the stock screen.
- **Remove** is a soft delete. Price changes are written to the price history.
- When the ERP takes over, a System Admin switches this form off (`SPEC.md` section 11).

### 4.3 Stock adjustment (`/admin/stock`)
Search a variant by SKU or product name. Shows current stock and recent movements. **Adjust:** + or − quantity with a required reason (WhatsApp sale, phone sale, recount, damaged, stock in). Writes a stock movement through the stock function, never edits a number directly.

### 4.4 Categories (`/admin/categories`)
Name, slug (checked against the reserved list, `SPEC.md` section 7), parent, sort order, `group_label`, intro text (max 240 characters), SEO title, size chart image. Under each subcategory: **filter groups and options** (`CATEGORY-LISTING.md` section 11). Category and subcategory codes for SKUs are shown read-only once used.

### 4.5 Home (`/admin/home`)
- **Hero slides:** desktop image, mobile image, alt text, link, sort order, active; settings for autoplay and seconds per slide (`LANDING.md` section 2).
- **Home category cards:** label, image, target category, sort order, show on home (`LANDING.md` section 3).
- **Brand logos:** name, logo, sort order, active (`LANDING.md` section 5).

### 4.6 Delivery zones (`/admin/delivery`)
Zones (name, charge, optional free-over amount, active) and the district and area mapping (`CHECKOUT.md` section 5).

### 4.7 Coupons (`/admin/coupons`)
Create, edit, disable (`CHECKOUT.md` section 7). Shows uses so far.

### 4.8 Payments (`/admin/payments`), System Admin
Payment methods (enabled, label, instructions) and the bKash and bank details shown to customers (`CHECKOUT.md` section 6).

### 4.9 Settings (`/admin/settings`), System Admin
Orders per phone and per IP per day, lookup rate limits, unpaid-order expiry (hours, default 24), Turnstile on or off for checkout (emergency switch, see `SPEC.md` section 18).

### 4.10 Users (`/admin/users`), System Admin
Staff list with role and 2FA status. **Invite staff** (email, name, role: Admin or System Admin) sends an invite link. Change role, **reset 2FA**, **send password reset link**, deactivate. Phase 2 adds customers and the "release phone" tool (`AUTH.md` section 9).

### 4.11 Audit log (`/admin/audit`), System Admin
Read only. Filter by person, action type and date. Includes logins and failed logins.

### 4.12 Blocklist (`/admin/blocklist`)
Blocked phones and IPs with reason, who added them and when. Remove an entry.

## 5. Database functions the admin uses

All are Postgres functions that check the caller's role and `aal2` themselves, so the ERP and the website share them: `set_order_status` (`TRACK-ORDER.md` section 7), the stock function (`SPEC.md` section 11), the SKU check (`SKU.md` section 7), `release_phone` (Phase 2). Admin screens never write order or stock tables directly.

## 6. Scheduled job: expire unpaid orders

- A Vercel cron (hourly) calls `POST /api/cron/expire-unpaid`. The route accepts only requests carrying the `CRON_SECRET` header that Vercel sends.
- It cancels bKash and bank orders still **Unpaid** after the expiry setting (default 24 hours) through `set_order_status` with the note "Cancelled automatically: payment not received", which restores stock and gives back the coupon use. **Awaiting verification** orders are never touched.
- Confirm that cron jobs are included in Vercel Pro (no extra cost) before relying on this. If not, an Admin runs the same action from a button on the orders screen.

## 7. Acceptance checks

- [ ] `/admin` and every admin server action reject: no session, a Customer session, and a password-only (`aal1`) admin session sent directly.
- [ ] Public signup is off: creating a user with the public key fails.
- [ ] 5 failed logins lock that email and IP for 15 minutes; the message never reveals which part was wrong.
- [ ] Turnstile is verified on every login; the page is `noindex` and not in `robots.txt`.
- [ ] An admin session expires after 8 hours, or 2 hours idle.
- [ ] First login forces 2FA enrolment; a System Admin can reset another person's 2FA.
- [ ] Every admin write appears in the audit log with old and new values.
- [ ] Marking an order Returned asks Restock or Damaged per line; only Restock adds sellable stock.
- [ ] An unpaid bKash order older than the expiry is cancelled by the job and its stock restored; an Awaiting verification order is not.
- [ ] An Admin cannot open Payments, Settings, Users or Audit.
- [ ] A hero or product edit shows on the live site without a redeploy.
- [ ] The orders screen is usable on a 360 px phone.
