# Changelog of decisions

History only. **Do not read this to build anything**: the current decisions are in `docs/SPEC.md` and the layout files. Add a dated section here whenever a decision changes, in the same commit as the doc change. Newest first is not required; dates are in the headings.

## 2026-11-12: account pages layout (accounts part C)
- New `docs/layouts/ACCOUNT.md` (proposed by the AI): `/account` overview, orders (10 per page, by `orders.user_id` only), profile (name, email, phone, password change), saved addresses (new table `customer_addresses`, at most 5, own rows only), and the logged-in checkout address picker. Was: SPEC section 18 listed the account layout as still needed.
- Own orders open on the existing `/order/TT-…` page without the phone prompt through a new `account_order` function; the number + phone lookup is unchanged. No select policy on `orders`.
- Owner answers (Nov 12): **self-service account deletion** that keeps the data (deleted flag, login closed, history hidden; re-registering with the same phone or email starts fresh; the Privacy Policy says so). **Phone change is a request verified by staff** by phone call (no OTP). **Email cannot be changed.** **Guest login prompt at checkout** as a trial (was: guests see no change). **At most 2 saved addresses**, each named by the customer, shown as one-click buttons at checkout (was: 5, picker). **No profile pictures**, one default avatar. AUTH.md, CHECKOUT.md, ADMIN.md 4.4 and SPEC sections 5 and 18 updated.
- Deleted-account data is kept **forever** (Privacy Policy: legal compliance in Bangladesh), and a deleted account is **never restored**; the customer registers again fresh (owner, Nov 12).
- `/account` joins the proxy matcher and `CUSTOMER_PATHS` when built. CLAUDE.md read-order row added; CHECKOUT.md and TRACK-ORDER.md point to ACCOUNT.md; the `-subtle` badge tokens are also used on account pages. Open questions in ACCOUNT.md section 11.

## 2026-11-12: customer accounts move into launch scope
- Was: customer accounts were Phase 2 (after launch); Phase 1 was guest-only. Now (owner): accounts are in launch scope (full launch mid-December), built in parts: **A** register, login, logout, forgot and reset password; **B** Google login, `/complete-profile`, release phone; **C** `/account`, saved addresses, logged-in checkout. CLAUDE.md rule 3, SPEC sections 1, 5, 6, 8, 13, 17, 18 and the AUTH.md banner updated.
- Guest checkout stays exactly as it is: an account is never required, and guest orders are never shown in an account (owner).
- Turnstile: was admin login only (SPEC 6). Now also customer Register, Forgot password and Login after 3 failures, as AUTH.md asks (owner, Nov 12).
- Public signup stays off: the register action creates accounts on the server. The customer session has its own cookie name. Until part C, login and register go to `/` instead of `/account`. The reset link opens `/reset-password` directly and uses the token on submit; the recovery email template is shared with staff, so its wording becomes neutral.

## 2026-11-11: order confirmation email through the Brevo HTTP API
- Was: "Nodemailer sends order confirmations" over Brevo SMTP, after Brevo is set up. Now (owner): the **Brevo HTTP API** with `fetch` (`src/lib/email/brevo.ts`, no npm package), because shared hosts such as Hostinger often block outgoing SMTP. Supabase Auth staff emails still use Brevo SMTP.
- Sent with `after()` once `place_order` succeeds, only when the customer gave an email, built from the saved order. From `noreply@tradeandthings.com` (the sender Supabase staff emails already use; the docs said `no-reply@`, now corrected), reply-to the shop email. New env var `BREVO_API_KEY` (shop project, secret); without it nothing is sent.
- Migration `..._order_email`: `orders.confirmation_email_status` / `_at`, `record_order_email` (server only), setting `email.order_confirmation_enabled` (Settings > General > Email). The admin order shows the outcome; no resend button yet.
- The email's inline hex colours are the one exception to "no hard-coded colours" (DESIGN-TOKENS.md section 2).

## 2026-11-10: new shop address with map link
- Address changed from "Flat G-2, House- 5/1, Asadullah House, Block-E, Lalmatia, Dhaka 1207" to "House H16 (Floor 4A, 4B), Lalmatia Aarong Rd, Dhaka 1207" (owner). `config/site.ts` gains `contact.mapUrl`; the footer and Contact page address now link to the Google Maps pin in a new tab (was plain text). Staff email templates updated too.

## 2026-11-10: smaller category cards on PC
- "Shop by Category" showed 4 cards from 768 px up; on PC they looked slightly too big (owner). Now 4 on tablet (md), 5 from 1024 px (lg), 6 from 1280 px (xl). Phones unchanged (about 2.5). Upload size stays 600 x 600 (LANDING.md 3).

## 2026-11-04: upcoming products
- An "upcoming" product status was out of scope for launch (SPEC section 16). Now built: `products.upcoming` and `products.show_price` (migration `..._product_upcoming`).
- Admin: Upcoming and Show the price checkboxes on the Details tab; orange Upcoming badge and an Upcoming stock filter in the list.
- Shop: green Upcoming badge top-left (photo not faded), buttons disabled, optional "Price coming soon"; the server refuses to quote or order it. The listing stock filter "In stock" leaves upcoming products out.

## 2026-10-24: navbar first paint over the hero
- The home navbar arrived solid white on the live site: the pathname check in the layout was false at prerender, and hydration kept the solid classes until a scroll. The look no longer depends on the pathname or a prop.
- The hero (with slides) renders `data-navbar-over="dark|light"`; CSS makes the header transparent until it has `data-scrolled`. The logo's light file uses the same condition (`navbar-light` variant), replacing `data-navbar-text`.

## 2026-10-24: full-screen hero for full-body photos

| Topic | Before | Now |
| --- | --- | --- |
| Hero upload | Centre-cropped to 32:15 (1920 x 900) and 4:5 (900 x 1125); "too small" without the detected size | No crop: ratio kept, resized down to 1920 + 1280 (desktop, about 250 KB) and 1080 + 720 (mobile, about 150 KB). Recommended 1920 x 1080 landscape and 1080 x 1920 portrait; refused under 1600 / 900 px wide, warning below the recommended size; every message shows the detected size; wrong orientation names the right slot (LANDING.md 2, DESIGN-TOKENS.md 5) |
| Hero display | Box 4:5 / 32:15, at most 85vh | Full screen (`100svh`) under the transparent navbar; from 768 px a 16:9 cap so taller screens show the whole photo. `object-position` from a focal point per image; `<picture>` with two-width `srcset` (owner, Oct 24; reference bioxin.com) |
| Admin hero form | Two upload fields | Original size, focal point (drag or X/Y fields) and a live crop preview on laptop 16:10, wide 21:9, tablet 4:3 and phone 9:19.5 frames (migration `..._hero_fullscreen`) |

## 2026-10-24: optional address, logo files, navbar text size

| Topic | Before | Now |
| --- | --- | --- |
| Checkout address | Required, 10 to 250 characters | Optional (owner: staff call when it is missing), at most 1000 characters, stored as null when empty; district and area stay required. Admin list and detail show "No address, call the customer" (CHECKOUT.md 4, migration `..._optional_address`) |
| Logo | Text until the files arrive | Image files in `public/brand`: navbar 40 px (32 px mobile and drawer), light file when the navbar text is light; footer with tagline 64 px; admin sidebar and login; Open Graph image uses the light file on a dark background (NAVBAR.md 3, 4, 9; FOOTER.md 3) |
| Navbar text | Category links `--text-sm`, action labels `--text-xs` | One step bigger: `--text-base` and `--text-sm`; drawer rows `--text-lg` / `--text-base` (NAVBAR.md 3, 5) |

## 2026-10-22: admin UI, owner's answers

| Topic | Before | Now |
| --- | --- | --- |
| Sidebar current page | Accent background | Light grey (`--color-neutral-subtle`) with a green bar; headings `--color-accent-text` (ADMIN-UI.md 2.1) |
| Store screens | Delivery, Coupons, Payments, Content pages, Settings as separate links | One Settings page with tabs General, Delivery, Payments, Coupons, Content pages; old routes redirect (ADMIN-UI.md 4, ADMIN.md 1, 4.9, 4.10) |
| Content pages preview | Open question | None |
| Dashboard | Four counts | Sales today vs yesterday and last 7 days added (ADMIN.md 4.1) |
| Customer risk badge | Placeholder 30% | 40% cancelled and returned |
| Status badges | Outline | Tinted, four new `*-subtle` tokens (added with tokens.css in PR 1) |
| Bulk actions | Not planned | At launch: orders Confirm, Pack, Cancel; products Remove, Restore; coupons Enable, Disable (ADMIN.md 4.3, 4.6, 4.10) |
| New orders on an open list | Open question | "N new orders · Show" bar, never an automatic reload |
| Sales today, bulk Cancel | Open questions | All orders placed today except cancelled; bulk Cancel allowed with one shared reason |
| Also added | | Global search in the top bar, loading skeletons, copy buttons, Undo toasts, Ctrl/Cmd+S (ADMIN-UI.md 1, 3.9) |

## 2026-10-22: admin UI design

| Topic | Before | Now |
| --- | --- | --- |
| Admin layout | "No visual layout needed"; long pages with every item's form open, sidebar group names look like links | `docs/layouts/ADMIN-UI.md`: accent group headings and icon links, top bar with staff menu, URL tabs, DataList (cards below 768 px), Toolbar, edit page or side panel with Save bar and unsaved warning, ConfirmDialog, toasts; per-screen layouts; 3-PR build plan; no database change (ADMIN.md, CLAUDE.md read order) |

## 2026-10-22: launch date, navbar over the hero, cursor, hero shape

| Topic | Before | Now |
| --- | --- | --- |
| Launch date | Oct 25 | **Nov 5**. Oct 22 to 24 storefront fixes and admin UX design, Oct 25 to 30 admin redesign build (content, logos, styling in parallel), Nov 1 to 4 QA on real phones, Nov 5 launch; cut list unchanged (SPEC 17, CLAUDE.md) |
| Home navbar at the top | Transparent with a white-to-transparent gradient, dark text | Fully transparent; admin setting `hero.navbar_text` (dark or light, default dark, migration `20261022000300`); solid white with dark text after 10 px; no slides = solid (NAVBAR.md 4, LANDING.md 2) |
| Pointer cursor | Missing on buttons (Tailwind v4 default) | One base rule in `globals.css`: buttons, `[role=button]`, summary, checkbox and radio labels, select; disabled = not-allowed |
| Desktop hero | 12:5, 1920 x 800 px | 32:15, 1920 x 900 px; 85% viewport-height cap, cover crop (LANDING.md 2, DESIGN-TOKENS.md 5) |

## 2026-10-21: deployment, Turnstile and Brevo timing

| Topic | Before | Now |
| --- | --- | --- |
| Admin address | Example `admin.tradeandthings.com` | `sysadmin.tradeandthings.com` in `ADMIN_HOST`; shop 404s admin paths, admin redirects shop paths to `/admin` (SPEC 4) |
| Cache after admin edits | `revalidateTag` in the admin action | Also `POST /api/revalidate` on the shop with `REVALIDATE_SECRET`: the two projects have separate caches (SPEC 4) |
| Links in staff emails and push | Relative or `{{ .SiteURL }}` | The admin address (`adminUrl()`, `{{ .RedirectTo }}`) (SPEC 4, ADMIN.md 4.12) |
| Preview deployments | Built for every branch | Skipped by the Ignored Build Step: one database, previews must never use it (SPEC 4, CLAUDE.md) |
| Expire-unpaid cron | `POST`, Pro inclusion unconfirmed | `GET` (what Vercel crons send), admin project only, `CRON_SECRET` (ADMIN.md 6) |
| Turnstile | Admin login and checkout; checkout off = emergency, orders flagged Unverified | Admin login only. Checkout off by default (migration `20261021000300`), no script loaded, orders not flagged; shop builds without keys (SPEC 6, CHECKOUT.md 9) |
| Brevo | Before launch | About a week after launch. Until then staff are created in the Supabase dashboard + `make_staff`; invite and reset emails unused (SPEC 16, ADMIN.md 2 and 4.12) |
| Deployment steps | Not written | `docs/DEPLOY.md` |

## 2026-10-16: admin panel layout and settings screens

| Topic | Before | Now |
| --- | --- | --- |
| Admin menu | A row of links (`AdminNav`) | Grouped sidebar from 1024 px, top bar and drawer on phones; System Admin group only for System Admins (ADMIN.md 1) |
| bKash and bank details | Settings rows editable by System Admin | Part of each payment method's instructions (as the reference data already stored them), edited by Admins (CHECKOUT.md 6, ADMIN.md 4.10) |
| Home content images | No upload path | `content/<random>/<kind>.webp` in the product image bucket (ADMIN.md 4.9) |
| Category size sets | Not on any screen | Set per category on the categories screen (ADMIN.md 4.8) |
| Staff email links | Not specified | Invite and reset emails open `/admin/login/set-password`; Continue, 2FA, then `/admin/password` (ADMIN.md 4.12) |

## 2026-10-16: storefront shell and home page build

| Topic | Before | Now |
| --- | --- | --- |
| Buy Now handoff | Not specified | `/checkout?buy=<variantId>`, quantity 1; the cart is untouched (PRODUCT-CARD.md 4, CHECKOUT.md) |
| Size popup when live stock fails | Show sizes from cached data | Show "Could not load sizes" with a retry: card props have no size list (PRODUCT-CARD.md 5) |
| Home SectionBoundary | Reports to Sentry | Logs the error; Sentry is not set up (paid monitoring needs a cost decision first) |
| Navbar height | Implicit | `--navbar-h` token (56 px, 112 px from 1024 px): pages pad by it, the home hero pulls up under the navbar (DESIGN-TOKENS.md 4) |

## 2026-10-10: changes since the Oct 8 Google Doc

| Topic | Oct 8 | Now |
| --- | --- | --- |
| Roles | System Admin, Admin, Mod, Customer | **System Admin, Admin, Customer.** Mod dropped for launch; role column stays extensible |
| System Admin accounts | One hard-coded account | One account per developer |
| Revalidate | "short" | 120 to 300 s baseline plus on-demand; popup reads live stock |
| Color variants | Open | Each color is its own product. Style code (first 3 SKU segments) groups colours of one design; no `color_group` column, no colour switcher at launch |
| Variants | Open | Every product has at least one variant; size sets (LETTER, WAIST, SHOE in EU, FREE); size chart per subcategory |
| Wishlist | Possible | Dropped |
| Career, Support Center pages | In footer | Dropped |
| Hero | Not specified | 3 to 4 slides, autoplay required by the client, can be set to fixed |
| Category tree | Not specified | Defined in section 7 |
| Phone number | Guests give a phone number | Same for guests; **also required and unique for registered accounts** |
| Pages and priorities | Not specified | Section 13 |
| Timeline | 17 days | Day-by-day plan in section 17 |
| Docs | One Google Doc | Markdown files in the repo |
| Stack | "Assumed, confirm" | Next.js, React, TypeScript, Tailwind, Supabase confirmed. No separate backend server |
| Icons | Not specified | `lucide-react` plus `react-icons/fa6` for socials |
| Git workflow | Not specified | Private repo, branch per task, Vercel previews, no API-billed GitHub tools |
| Product image ratio | 1:1, 1200 x 1200 px | **4:5, 1200 x 1500 px** for every product (human models need it); up to 5 images per product |
| Size chart | Image, location open | Separate from the gallery: one per subcategory, optional per-product override |
| Sub-sub categories | Third level assumed | Filter options (filters are data); tree stays at two levels |
| "Upcoming" stock status | In the owner's filter notes | Dropped. Stock filter is In stock / Out of stock only |
| Listing pagination | Cursor | Load more button, 12 per click, offset pagination |
| Listing hover image | Not specified | Listing cards show image 2 on hover, loaded on first hover only |
| Who creates products | Admins and mods | **The ERP creates items; the website reads them.** The admin product form is a temporary, minimal stopgap |
| SKU | "Format decided in the product layout" | Defined in `docs/SKU.md` (`CC-SSS-NNN-COL-SIZE`), enforced by the database |
| Pack-size options (40ml, 1kg) | In the product page notes | Dropped |
| "Other colours" row, admin "Create order" screen, Duplicate product button | Suggested | Not used |
| Product page | Not specified | Defined in `docs/layouts/PRODUCT-PAGE.md`: 4 buttons including Order on WhatsApp and Call for order |

## 2026-10-14: audit changes

| Topic | Before | Now |
| --- | --- | --- |
| Phases | Phase 1 included logged-in checkout and accounts | **Phase 1 is guest-only plus the staff admin area.** Customer accounts, `/account`, Google login and saved addresses are Phase 2. Marked in `AUTH.md`, `CHECKOUT.md`, `NAVBAR.md`, `TRACK-ORDER.md` |
| Staff login | Admins used the customer `/login` | Separate `/admin/login` with mandatory 2FA, public signup off, Turnstile, lockout, short sessions (`ADMIN.md` section 2). Staff are refused at `/login` |
| Admin rules | Spread over five files | Collected in the new `docs/ADMIN.md` |
| Timeline | Backend Oct 11 to 14, freeze Oct 18 | Rewritten from Oct 14: database now, feature freeze end of Oct 19 (section 17) |
| Cut list | Started with Google login and account history | Those are Phase 2 now; new cut list in section 17 |
| Returns | Stock restored automatically | Admin marks each returned line Restock or Damaged (default Damaged) |
| Units sold | Decreased on any cancel or return | Decreased only if the order had reached Confirmed |
| Unpaid bKash and bank orders | Held stock until an Admin cancelled | Auto-cancelled after 24 hours if no TrxID was sent; deadline shown to the customer |
| Turnstile | Tested in QA | Tested in the Facebook and Instagram in-app browsers as soon as Place Order works; fallback is an open question |
| Floating cart | Count and total in one line, count only in another | Count only |
| "Only N left" in the cart | Shown at any limit, including the 10 cap | Shown at 5 or fewer in stock; the cap shows "Maximum 10 per order" |
| Footer social icons | Two different resting colours | White circle on the subtle footer background |
| Tokens | No token for text on dark buttons | `--color-on-dark` added |
| Route folders | Mixed | `(shop)`, `(auth)`, `admin`, `api` (`CLAUDE.md`) |

## 2026-10-14: database and cost decisions

| Topic | Before | Now |
| --- | --- | --- |
| Spend caps | Hard or soft: open | **Hard.** Supabase spend cap on, one project, smallest compute, no add-ons; Vercel On-Demand Budget $0 with Pause Production Deployments (SPEC section 2) |
| Database tooling | Migrations, tool unstated | Plain SQL with the Supabase CLI, no ORM, generated TypeScript types (SPEC section 4) |
| ERP | "Same database" in one line | One project; `public` and `erp` schemas; order channel, `order_payments`, staff-only `customers`, `consignments`; costs and price tiers wait for the ERP (SPEC section 11) |

## 2026-10-14: database built

| Topic | Before | Now |
| --- | --- | --- |
| Roles | One role per account | `staff_roles`: a person can hold several roles (ERP-ready). Admins run the whole shop including hero, brands and home cards; System Admins add staff, roles, payment details, limits, audit log |
| Fraud checks | Blocklist and rate limits in app code | Inside `place_order`, so the ERP and the website share them. The app keeps Zod, honeypot, fill time and Turnstile |
| Price preview | `quote.ts` | `quote.ts` calls the database's `quote_order`, the same function `place_order` uses |
| Database | Planned | 7 migrations, dev seed, 64 pgTAP tests (`supabase/README.md`) |

## 2026-10-14: app skeleton

| Topic | Before | Now |
| --- | --- | --- |
| Tokens and Tailwind | Tailwind maps to variables on `:root` | `tokens.css` holds the Tailwind v4 `@theme`; default colours and type sizes switched off (DESIGN-TOKENS.md section 1) |
| Supabase clients | Not defined | Four clients by use: public (ISR), session (admin), service (server functions), browser (`src/lib/README.md`) |
| Vercel | Region to match Supabase | `vercel.json` pins functions to `sin1` (Singapore); image optimization off in `next.config.ts` |

## 2026-10-14: staff login built

| Topic | Before | Now |
| --- | --- | --- |
| Admin session limits | Own check from sign-in time and a last-activity stamp, unless Supabase can do it | Supabase session limits (time-box 8 h, inactivity 2 h, Pro), plus an exact 8 h check in the app from the `amr` claim. No last-activity column |
| `middleware.ts` | Named in ADMIN.md | `src/proxy.ts` (Next.js 16 renamed middleware to proxy) |
| Wrong 2FA codes | 5 sign the user out | Each counts as a failed login, so 5 sign out and lock the email for 15 minutes |
| Login lockout functions | "service_role never used by the login" | The login action uses the server client only for `staff_login_locked` and `record_staff_login`; sign-in uses the visitor's own session |
| Failed Turnstile on login | Recorded as a failed login | Refused but not recorded: it would let anyone lock a staff email with junk requests. Wrong passwords and codes still count |

## 2026-10-14: temporary admin product form

| Topic | Before | Now |
| --- | --- | --- |
| Product save | Not decided | One database function, `admin_save_product`, writes the product, variants, images, filters and opening stock in one transaction |
| Product images bucket | Not decided | `product-images`: public read by URL, WebP only, 256 KB hard cap per file (the screen aims for about 180 KB), upload and delete only by an Admin with 2FA |
| Product image sources | "Rejects files over the limit" | Also refuses sources smaller than 1200 x 1500 px after a centre crop to 4:5 (never upscaled) |
| Product image URLs | Any URL | Only files in our own `product-images` bucket, checked in Zod and in `admin_save_product`; the database reads the bucket URL from the `storage.product_images_url` setting, set once per environment |
| Product slug | Name plus product code (first version of the form) | The name alone; the lowercase product code is added only when that slug is taken (`PRODUCT-PAGE.md` section 2) |

## 2026-10-16: admin scope

| Topic | Before | Now |
| --- | --- | --- |
| Admin role | Shop work; payment details and settings were System Admin | Admins do everything that runs the shop; only staff management and the audit log are System Admin |
| Sessions | 8 h time-box, 2 h inactivity | No automatic logout; a System Admin logs out one person or all admins |
| 2FA | Required | Still required (kept); asked only on a new device or after logout |
| First System Admin | Seed step | Unchanged: seeded at setup, never in code |
| Product form | Temporary, minimal stopgap | The full product and stock manager until the ERP exists |
| New screens | None | Dashboard, new-order alerts (panel sound + browser push), customers with cancel/return rate, low stock, courier checks (Steadfast merchant account first; built when accounts exist) |
| Delivery zones | Two zones | Unchanged; city thanas ticked in the admin and matched to the courier's Inside Dhaka list |

## 2026-10-16: admin scope applied (migration `20261016000100_admin_scope`)
- Payment methods and every setting are Admin-editable; `settings.system_only` is dropped.
- Session limits removed (`config.toml`, `access.ts`). Forced logout: `log_out_staff(user_id)` and `log_out_all_staff()` (System Admin) delete the Supabase sessions and set `staff.sessions_revoked_at`; the database (`private.has_role`) and `requireStaff()` refuse tokens issued at or before it. "Log out all" spares the System Admin who presses it.
- Login lands on the `/admin` dashboard (placeholder until 4.1 is built).
- `npm run dev:admin` resets a local System Admin from `.env.local`; `check:admin-auth` deletes its own `login_attempts`.

## 2026-10-16: admin stock and orders built
- Stock screen (`/admin/stock`): search, low-stock list, per-size movements, Adjust (Stock in, Recount, WhatsApp sale, Phone sale, Damaged) through `adjust_stock`, consignments page.
- Orders area: dashboard counts, orders list and detail with every action through the database functions, customers (view `customer_stats`, total spent = delivered orders), blocklist.
- Order alerts: 30-second panel count with badge, tab title and chime; Web Push with VAPID keys (`push_subscriptions`, `web-push` library, server only, free). Checkout must call `notifyNewOrder` inside `after()`.
- Courier checks: panel links and Copy phone only; no per-phone check URL could be confirmed for Steadfast, Pathao or RedX.

## 2026-10-21: deployment

| Topic | Before | Now |
| --- | --- | --- |
| Deployment | One Vercel project | One repo, two Vercel projects: shop on the main domain, admin on its own subdomain (`APP_MODE`, `ADMIN_HOST`); separate cookies, deploys and firewall; no extra cost (SPEC section 4) |
| Repos | One | Still one (shared database, migrations and code); revisit when the ERP starts or for split access |

## 2026-10-21: category, search and product pages build

| Topic | Before | Now |
| --- | --- | --- |
| Buy Now from the product page | `/checkout?buy=<variantId>`, quantity 1 | Adds `&qty=<n>` when above 1 (PRODUCT-PAGE.md 6, CHECKOUT.md 3) |
| Removed product page | Links to Home and the former category | Links to Home and the top-level categories: the former category is not readable with shopper access (PRODUCT-PAGE.md 11) |
| WhatsApp button icon | WhatsApp icon | lucide `MessageCircle` (CLAUDE.md rule 13) (PRODUCT-PAGE.md 6) |
| Size filter with one-size products | "Not affected" | They do not match a ticked size (CATEGORY-LISTING.md 4.5) |
| Listing API | Not specified | `scope`, `start`, `pages` parameters and an optional `sizeGroup` in the response (CATEGORY-LISTING.md 9) |

## 2026-10-21: districts and areas
- Migration `..._districts_areas`: 64 districts and 545 upazilas/thanas as production data. Districts and upazilas from `bangladesh-geojson` (MIT); Dhaka also gets the 50 Dhaka Metropolitan Police thanas (the dataset's `dhaka-city.json` is localities, not thanas, so it is not used). No zone mappings: Admins tick the Inside Dhaka city thanas in `/admin/delivery`, matching the courier's list.

## 2026-10-21: cart drawer, checkout, order page
- Cart drawer, `/checkout`, `/order/[number]` and `/track-order` built from CART.md, CHECKOUT.md and TRACK-ORDER.md (Phase 1, guest only).
- The cart drawer's live data uses `quote_order`, the same calculation as checkout.
- Migration `..._rate_limits`: per-IP limits without a paid service. Coupon and order lookup count only failed tries (customers share mobile-network IPs); payment submissions count every try. New settings on the admin Settings screen.
- Turnstile widget, `verifyTurnstile` and `clientIp` moved to shared places (`components/ui`, `lib`) for admin login and checkout.
- Not built yet: order confirmation email (waits for Brevo) and the Meta/GA events (wait for the pixel setup).

## 2026-10-22: table grants for hosted Supabase
- First Vercel deploy failed: the hosted project gives `anon`, `authenticated` and `service_role` no table or sequence privileges by default (the local CLI still does), so every query was "permission denied". Migration `..._api_role_grants` grants them explicitly, repeats the earlier revokes, and sets default privileges for later tables. RLS still decides access.

## 2026-10-22: content pages, Contact, SEO basics
- **Decision change:** content page text moves from Markdown files in the repo (SPEC sections 4 and 13) to the `content_pages` table, edited at `/admin/content` for launch (ADMIN.md 4.9 had it "after launch"), so Admins change text without a deploy. Pages are ISR with the `content` tag; no row or unpublished is a 404.
- New layout doc `docs/layouts/CONTENT.md` (content template and Contact). Markdown is a small subset parsed in our own code (no new dependency); raw HTML is never rendered and only `/`, `https://`, `mailto:` and `tel:` links are kept.
- `/contact` reads only `config/site.ts`; no form.
- SEO: Open Graph on home, category, product, content and Contact pages (default image drawn at build by `app/opengraph-image.tsx` from the tokens), `sitemap.xml`, `robots.txt` (disallow `/admin`, `/checkout`, `/order`). Product JSON-LD was already in place.

## 2026-10-22: Meta Pixel, GA4 and the Content-Security-Policy
- Meta Pixel and GA4 on the shop only (`src/features/analytics`), ids in `NEXT_PUBLIC_META_PIXEL_ID` / `NEXT_PUBLIC_GA_ID` (shop project, Production only; unset = nothing loads). No npm packages, `next/script` afterInteractive, pages stay ISR.
- Events: PageView (Meta, per pathname; GA counts route changes itself), ViewContent (product code), AddToCart (variant SKU, also on Buy now), Contact (WhatsApp, Call), InitiateCheckout (once per checkout visit), Purchase (order page, just placed only, order number as eventID / transaction_id, once per order via localStorage). BDT. No customer data, no advanced matching, Google signals off.
- Content-Security-Policy replaces the framing-only header (`src/lib/csp.ts`, one policy for shop and admin): `default-src 'self'`, `'unsafe-inline'` scripts because nonces would make every page dynamic, hosts for Meta, GA4, Turnstile and Supabase only.
- Open question added (SPEC 18): the Privacy page must mention the Pixel and GA cookies.

## 2026-11-15: customer accounts part B (Google login, phone step, release phone)
- **Supabase signup switch is on** (was: off). A first Google sign-in is a signup and "off" refuses it. A Before User Created hook (`hook_before_user_created`) refuses every public signup that is not Google, so the rule "nobody creates an email account with the public key" still holds (the hook does not see service-role `createUser`: register and staff invites work). AUTH.md 1, SPEC 6, DEPLOY A2/A2b, supabase/README.
- **Supabase links Google into a same-email account automatically and this cannot be switched off** (docs checked Nov 15; no admin API removes one identity). `/auth/callback` refuses any login that has a non-Google identity: `refuse_google_sign_in` deletes the Google identity, ends that session and audits it; the person sees "This email is registered. Please log in with your email and password." Register refuses an email any login already uses (`auth_email_taken`). AUTH.md 7.
- `/complete-profile` built; `profiles.phone` may be empty (new Google user or released) and `profiles.phone_required` marks a release. `requireCustomer` (every `/account` page), `/checkout` and `placeOrder` send or refuse an account without a phone; public pages and layouts never check (rule 6).
- **Release phone lives on the "Phone numbers" admin screen** (`/admin/customers/phone-requests`) next to the phone change requests, System Admin only (was: AUTH.md 9 named `/admin/users`, the Staff screen). A release cancels the account's open phone change request. ADMIN.md 4.4 and 5, ADMIN-UI.md Customers, ACCOUNT.md 5.
- Google-only logins see a "set a password via Forgot password" note above Change password and Delete account.
- Local Google credentials go in `supabase/.env` (`SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`); the CLI does not read `.env.local`.
