# Trade & Things: Project Spec and Decisions

Last updated: 2026-10-21. This file replaces the Google Doc "Trade & Things: Project Spec and Decisions" (Oct 8). Where the two differ, this file wins. The history of changed decisions is in `docs/CHANGELOG.md` (not needed for building).

**Read order for any AI or developer:** `CLAUDE.md`, then this file, then the layout file for the thing you are building (`docs/ADMIN.md` for anything under `/admin`).

**Two phases (decided Oct 14).** **Phase 1** (launch, Nov 5) is a guest-only store plus the staff admin area. **Customer accounts moved into launch scope on Nov 12** (owner; full launch mid-December), built in parts A, B and C, with guest checkout unchanged. Anything else marked **Phase 2** in these docs must not be built yet. Scope lists are in section 17.

**How to read this file:** everything here is decided unless it appears in section 18 (Open questions) or is marked *proposed*. Do not assume an answer to an open question. Ask the owner.

## 1. Project overview

Trade & Things is a medium-large e-commerce website for a lifestyle brand in Bangladesh. It must launch on **November 5, 2026** (moved from Oct 25 on Oct 22, section 17). One developer builds it with Claude Code Pro and other AI assistants.

- **Users:** most customers are on phones, the rest on tablet, laptop and desktop. Mobile is designed first.
- **Traffic:** unknown. The company plans aggressive marketing and Meta ad boosting.
- **Language:** English only. Prices in taka (৳).
- **Catalog at scale:** 30+ categories and 1000+ products. The number live at launch is unknown (see section 18).
- **Stack (decided Oct 10):** Next.js (App Router), React and TypeScript on Vercel; Tailwind CSS; Supabase (Postgres, Auth, Storage). **No separate backend server** (NestJS and similar need paid hosting). Backend logic is Next.js server actions and route handlers plus Postgres functions (RPC).
- **Icons:** `lucide-react` for interface icons, `react-icons/fa6` for the 5 social icons (`docs/DESIGN-TOKENS.md`).
- **Tooling:** VS Code with Claude Code, private GitHub repo, Vercel Git integration (production builds from `main` only; previews are skipped, section 4). Rules in `CLAUDE.md`.
- **Later:** a separate ERP app will use the same database (one Supabase project) for products, stock, prices and internal records (section 11).
- **UI source of truth:** the layout files in `docs/layouts/`. If a layout does not exist yet, do not build that UI.

## 2. Budget and platform constraints

**Hard rule: no spending beyond Vercel Pro, Supabase Pro and the Name.com domain.** Claude Code Pro is already paid for. Anything that needs a new paid service must be raised before it is built.

- **Not allowed:** SMS OTP or SMS sending, paid monitoring, Redis, a second Supabase project, a Supabase compute upgrade, paid image transformations, payment gateway fees, a separate backend host, and API-billed tools such as the Claude GitHub Action or `@claude` GitHub app (check Anthropic's docs before enabling anything like it).
- **Image costs:** do not use Vercel image optimization or Supabase image transformations; both bill by usage beyond what is included (section 12).
- **Hard limits (decided Oct 14): the monthly bill must never exceed the plan prices.** A traffic spike may slow or pause the site; it may never create a bill.
  - **Supabase:** keep the **Spend Cap on**. It stops usage (egress, storage, database size, auth users) at the plan quota instead of billing. It does **not** cover compute or add-ons, so: **one project only**, on the smallest compute size (paid for by the plan's monthly compute credit), and **never enable** a compute upgrade, a second project, branching, read replicas, point-in-time recovery, a custom domain, an IPv4 address, log drains or phone MFA.
  - **Vercel:** turn on **Spend Management** with the On-Demand Budget at **$0** (no usage beyond the Pro monthly credit) and **Pause Production Deployments** on. Visitors then see a 503 page instead of a bill. The check runs every few minutes, so a few minutes of overage are possible. Seats and add-ons are billed separately: keep **one seat** and add no add-ons.
  - Before ads start: confirm current quotas against the catalog size and expected traffic, and watch usage weekly (section 17).
- **Free tools allowed:** Sentry free tier, Brevo free plan (HTTP API and SMTP), Cloudflare Turnstile, Google Analytics, Meta Pixel, k6, Supabase CLI and Docker for local development.
- **Provided by Vercel, not built by us:** auto scaling, load balancing, CDN caching.
- **Check before relying on any limit:** quotas change. Verify current Vercel and Supabase limits (bandwidth, storage, egress, function usage, ISR reads and writes) against the catalog size.

## 3. Performance targets and devices

"Fast and smooth" means these numbers, measured on a mid-range Android phone on 4G.

| Metric | Target |
| --- | --- |
| Largest Contentful Paint | under 2.5 s |
| Cumulative Layout Shift | under 0.1 |
| Interaction to Next Paint | under 200 ms |
| Lighthouse mobile score | 90 or higher on home, category and product pages |

- **Devices:** fully responsive on mobile, tablet, laptop and desktop (breakpoints in `docs/DESIGN-TOKENS.md`).
- **Real-world test:** also check pages inside the Facebook and Instagram in-app browser, where much of the ad traffic will land. Turnstile is off at checkout (section 6), so it cannot block those visitors; if it is ever switched on, test checkout there first.
- **No layout jumps:** reserve space for every image (width and height or aspect ratio) and for every client-loaded element (cart badge).
- **Third-party scripts:** load Meta Pixel and Google Analytics with `next/script` after the page is interactive.
- **Load test:** run k6 against the real site before launch and before the first ad campaign.

## 4. Architecture and rendering

**Deployment (decided Oct 21): one GitHub repo, two Vercel projects, two addresses.**

| Vercel project | Address | `APP_MODE` | Serves |
| --- | --- | --- | --- |
| shop | `tradeandthings.com` (and `www`) | `shop` | Everything except `/admin` (which returns 404) |
| admin | `sysadmin.tradeandthings.com`, set in `ADMIN_HOST` | `admin` | Only `/admin/...` and the routes it needs (login and the email link step, the push service worker, the cron, `/api/health`); `/` and every other path redirect to `/admin` |

- Same code, same database, same migrations. `src/proxy.ts` reads `APP_MODE` and `ADMIN_HOST` (rules in `src/lib/app-mode.ts`): the shop answers 404 for admin paths; the admin serves them only on `ADMIN_HOST` (the cron is exempt, it checks `CRON_SECRET`). The proxy runs only on admin paths, so shop pages stay cached and cost no function call; on the admin project, `next.config.ts` redirects every other path to `/admin` at build time. In development `APP_MODE` is unset and both halves run on `localhost:3000`.
- **Cache across projects:** each Vercel project has its own cache, so an admin edit expires the shop's tags through the shop's `POST /api/revalidate` (`Authorization: Bearer REVALIDATE_SECRET`, the same secret in both projects; `src/lib/shop-cache.ts`). The ERP can use the same endpoint later.
- **Links to the admin:** staff invite and reset emails (`redirectTo`, `supabase/templates`) and new-order push alerts use `https://ADMIN_HOST` (`adminUrl()`), because orders are placed on the shop.
- **Cron:** `vercel.json` (shared) schedules `/api/cron/expire-unpaid` hourly. It runs on the admin project; on the shop project, cron jobs are disabled in the dashboard (the route would 404 there anyway).
- **No previews (decided Oct 21):** there is one database and previews must never use it, so the Ignored Build Step (`scripts/ignore-build.sh`) skips every non-production build. Test branches locally.
- Setup steps for both projects, Supabase, DNS and keys: `docs/DEPLOY.md`.
- Why: the admin login cookies live on their own subdomain, so a script on a shop page can never read them; admin and shop deploy separately, so a bad change to one cannot take down the other; each project has its own firewall rules and environment variables; the admin code is not in the shop's pages.
- Cost: projects are free on Vercel Pro; both share the one seat and the monthly credit. Set **Ignored Build Step** on each project (`bash scripts/ignore-build.sh shop` or `admin`) so a push only rebuilds the project whose code changed (`src/app/admin`, `src/features/admin`, the cron for admin; `src/app/(shop)`, the other features and API routes for shop; shared code such as `src/lib` and the order alerts rebuilds both; docs and `supabase/` rebuild nothing). `src/lib/build-scope.test.ts` fails if the two halves start importing each other. No add-ons (Password Protection is $20 per project; not needed).
- Cookies are set without a parent `domain`, so the shop and admin sessions never share cookies. Supabase Auth's allowed redirect URLs list the admin address; staff invite and reset emails link to it.
- DNS at Name.com: the apex and `www` point to the shop project, one CNAME for the admin subdomain points to Vercel (the exact records are shown in each Vercel project's Domains page).
- If time is short at launch, run one project with both domains and `APP_MODE` unset plus the host check; splitting into two projects later is only Vercel settings, no code change.

**Region setup comes first.** Vercel functions default to a US region and Bangladesh has no nearby edge. Put the Supabase project in Singapore (or Mumbai) and set the Vercel function region to match. Otherwise every database call crosses an ocean.

| Page | Strategy | Notes |
| --- | --- | --- |
| Home | ISR | Sections are separate components. Revalidate on demand when an admin edits |
| Category / subcategory | ISR | Filters and sort use URL params, updated client-side. Canonical tags stop filter combinations from creating duplicate pages |
| Product | ISR | Pre-build the top products, build the rest on first request, revalidate by tag on edit |
| Search | Server-rendered or client | Postgres full-text search with pg_trgm. No external search service |
| Cart, checkout, account | Dynamic / client | Never cached |
| Admin panel | Dynamic / client | Behind role checks |
| Content pages (About, Terms...) | ISR | Text lives in the `content_pages` table (Markdown), edited at `/admin/content`; tag `content` (decided Oct 22) |

- **Caching:** Vercel's CDN plus ISR with tag-based on-demand revalidation. No Redis.
- **Revalidate baseline: 120 to 300 seconds** as a safety net, plus instant on-demand revalidation when an admin edits through the website. The ERP's direct database writes show up within that window (later: a secured revalidate endpoint the ERP calls).
- **Cached pages can be out of date, so money and stock are never read from them.** The size popup fetches live stock when it opens, and checkout re-checks price and stock on the server.
- **Rule: never read cookies, headers or the session in layouts or ISR pages.** It makes the page dynamic. Cart count, account menu and live stock are client components that load after the page.
- **Database:** indexes for every filter and sort, offset pagination (fine at a few hundred products per category; switch to cursor only if it proves slow), select only needed columns, connect through the Supabase pooler (serverless functions).
- **Components:** every page is a list of section components that can be added, removed or reordered by editing one file. Server Components by default; Client Components only where interaction needs them. Errors in one section must not blank the page (section-level error boundary).
- **The database is the shared contract:** the ERP writes to the same tables, so keep the schema clean and documented, and every change a migration file.
- **Database tooling (decided Oct 14): plain SQL migrations with the Supabase CLI. No ORM** (no TypeORM, Prisma or Drizzle). An ORM needs its own server connection, works around RLS and adds a layer agents must learn. All SQL lives in the repo: `supabase/migrations/` (timestamped, applied in order, never edited after merge), `supabase/seed.sql` (development data only). `supabase db reset` rebuilds a local database from nothing; the same files deploy to production. TypeScript types are generated from the schema (`supabase gen types`) into `src/lib/database.types.ts`, never written by hand. Schema changes are never made in the Supabase dashboard.

## 5. Roles and permissions

Three roles at launch. Staff logins are shared by the website and the future ERP, and **one person can hold several roles** (`staff_roles`), so ERP roles such as Mod are new rows, not a rewrite. Permissions are enforced on the server and with RLS, never only by hiding buttons. Decided Oct 14: Admins run the whole shop (including hero banners, brand logos and home cards); System Admins add staff, roles, payment details, limits and the audit log.

| Role | Who | Can do |
| --- | --- | --- |
| System Admin | Developers (2 to 3). **One account per developer, never shared**, so the audit log shows who changed what | Everything an Admin can, plus: add or remove admins, change roles, view and edit customer information, system settings. Seeded at setup, cannot be removed or demoted (enforced in the database) |
| Admin | Management and staff. ERP users will map to this role | Products, variants, stock, orders, hero banners, brand logos, category settings. Analytics dashboard in phase 2 |
| Customer | Shoppers | Browse, cart, guest checkout, track an order by number + phone, with no account. **Optional account** (launch scope since Nov 12, section 17): register, log in, reset password (part A); later view own orders, edit the name, request a phone change (verified by staff), save up to 2 addresses and delete the account (part C, `docs/layouts/ACCOUNT.md`; a deleted account's data is kept, not erased). Customers are never staff: a customer profile and a staff row cannot exist for the same login |

- **No credentials in code.** The first System Admin is created by a seed step.
- **Password resets:** a System Admin triggers a reset link for an Admin. Nobody sets or sees another person's password.
- **2FA:** require TOTP two-factor for System Admin and Admin (Supabase supports it).
- **Audit log:** record who changed prices, order status, stock and deletions, with time and old and new values.
- **Soft delete:** products are marked removed, never erased.
- **Pricing:** Admins set prices for now. When the ERP arrives, prices have one owner (section 11).
- **Admin screens are plain and functional** (no layouts needed from the owner): dashboard with new-order alerts, orders, customers, products, stock, categories, home content, delivery, coupons, payments, settings, staff (decided Oct 16: the full management panel until the ERP exists, section 11). Every screen, its permissions and the staff login at `/admin/login` are listed in **`docs/ADMIN.md`**.

## 6. Authentication and security

**Use Supabase Auth. Do not build auth by hand.** It covers signup, login, forgot password and Google login at no extra cost and without Firebase. Custom SMTP plugs into it for the emails.

- **Staff:** System Admin and Admin accounts sign in only at `/admin/login` with mandatory two-factor (`docs/ADMIN.md` section 2).
- **Customers (launch scope since Nov 12, built in parts A, B, C; `docs/layouts/AUTH.md`):** register, login, logout, forgot and reset password at `/login`, `/register`, `/forgot-password`, `/reset-password` (part A). The register action creates the account on the server (service role, email marked confirmed) after Zod, Turnstile, the rate limit and the phone check. Supabase's signup switch is **on since part B** only so that a first Google sign-in works; a Before User Created hook refuses every public signup that is not Google, so nobody can create an email account with the public key and skip those checks (`AUTH.md` sections 1 and 7). Staff accounts are refused at `/login`, and a staff row and a customer profile can never share a login (enforced in the database).
- **Separate sessions:** the customer session uses its own cookie name (`sb-tt-customer`), so it never mixes with the staff session (in development both run on localhost) and never opens `/admin`. The shop refreshes it in `src/proxy.ts` only on the account routes and `/checkout`, never on cached pages.
- **Guest checkout stays (owner, Nov 12).** An account is never required to order. A logged-in order stores `orders.user_id`; guest orders are never shown in an account, even with the same phone or email.

- **Validation:** Zod schemas shared by client and server for login, signup, forgot password, reset password and checkout.
- **Phone number is required and unique** for registered accounts. Normalize input so `01XXXXXXXXX`, `8801XXXXXXXXX` and `+8801XXXXXXXXX` are the same number. Store the 11-digit local form. Valid pattern: `01[3-9]` followed by 8 digits. Guest orders may repeat a phone number. Details are decided in the auth layout.
- **Google signup does not give a phone number.** After Google signup the user must add a phone number on a one-field step (`/complete-profile`) before continuing, and checkout checks again (`docs/layouts/AUTH.md` section 6).
- **Unverified phones can be squatted.** Without SMS verification, someone could register with another person's number and block them. Handled by a System Admin "release phone" tool at launch (`AUTH.md` section 9). Guests can still order with any phone.
- **No email or phone verification gate (decided).** Register logs the user in at once. Google sign-in never merges into an existing password account (`AUTH.md` section 7). Guests verify nothing.
- **SQL injection:** cannot be promised away, but is covered by design: Supabase client or parameterized queries and RPC functions only, never SQL built from strings.
- **RLS on every table.** The `service_role` key never reaches the browser.
- **Sanitize** anything users write that gets displayed.
- **Uploads:** validate type and size, set storage policies.
- **Headers and abuse:** security headers (CSP, HSTS), rate limiting (check what Vercel's firewall covers on Pro). **Cloudflare Turnstile (decided Oct 21, extended Nov 12): on the admin login, and on customer Register, Forgot password and Login after 3 failed attempts (`AUTH.md`).** At checkout it is off by default (setting `checkout.turnstile_enabled`, staff can switch it on from Settings if bots appear); with it off, the checkout loads no Turnstile script and orders are not flagged. The shop project builds without Turnstile keys, but customer Register, Forgot password and repeated logins refuse to work without them.
- **Dependencies:** `npm audit` or Dependabot.
- **Backups:** test a restore before launch.
- **Testing:** test every role against every table and action, including a logged-out user. AI-written RLS policies look right more often than they are right, so this is required.

## 7. Catalog: categories, products, variants

### Category tree

A product belongs to **exactly one category**. Two levels only. Order below is the navbar order.

| Category | Subcategories (for now) |
| --- | --- |
| Men | Formal Shirt, Casual Shirt, Polo Tshirt, Regular Tshirt, Formal Pants, Casual Pants, Joggers & Trousers, Punjabi, Suits, Waist Coats |
| Women | Kurti, Saree, Shirt, Pant, Suits, Joggers & Trousers |
| Jewellery | none |
| Cosmetics | none |
| Footwear | Men Formal Shoes, Men Running Shoes, Men Casual Shoes, Men Sandals, Women Formal Shoes, Women Running Shoes, Women Casual Shoes, Women Sandals |
| Bags | none |
| Gadgets | none |

- Spelling is **Jewellery** in the UI and `jewellery` in URLs.
- The tree lives in the database. The navbar, footer, home category cards and category pages all read it. Adding a category is a data change, not code.
- Footwear subcategories are shown in two groups (Men, Women). A category row has an optional `group_label` for this.
- **Filters are data, not categories.** Sub-sub categories such as Classic Polo or Striped Polo, and Indian or Pakistani for Kurti and Saree, are **filter options** inside a filter group (for example "Style", "Origin") that belongs to one subcategory. The tree stays at two levels. Admins define groups and options per category and tag products when adding them. Details in `docs/layouts/CATEGORY-LISTING.md`.
- Each category has an optional two-line **intro text** under its title (SEO), editable by Admin and System Admin.
- Category slugs must not collide with fixed routes (`cart`, `checkout`, `login`, `account`, `search`, `admin`, `product`, `order`, `track-order`...). Keep a reserved list.

### Products and variants

- **Every product has at least one variant.** A product with no sizes has one default variant. One code path for stock, cart and orders.
- **Color is a separate product.** A polo in green, red and black is three products. Each has its own images, URL, stock and name ("Polo T-Shirt - Green"). Reasons: simpler, and Meta catalog ads work best with one listing per color.
- The **style code** (the first 3 segments of the SKU) groups the colours of one design. There is no colour switcher on the product page at launch.
- **Size sets** (`LETTER`, `WAIST`, `SHOE` in EU sizing, `FREE`) are data. A product uses one set and lists the sizes it has, with stock per size. There are **no pack-size options** (ml, kg).
- **Size chart:** one image per subcategory, with an optional override on a single product.
- **Price** lives on the product. Each variant has an optional price override, empty for now. Mostly one price per product, but sizes may differ in future.
- **Old price (compare-at)** is optional. The discount percentage is always calculated, never typed.
- **Upcoming (decided Nov 4):** a product can be marked `upcoming`. The shop shows it with an "Upcoming" badge and a full-brightness photo, but it can never be ordered: no cart or Buy now buttons, live stock reads zero, and `quote_order` treats it as unavailable, so `place_order` refuses it even with stock or from an old cart. The price is still required (the expected price); with `show_price` off the shop shows "Price coming soon" instead. Hiding is display only: the price column stays publicly readable like every price. Unticking Upcoming makes it a normal product.
- **SKU:** every variant has a unique SKU in the format defined in `docs/SKU.md` (category, subcategory, style number, colour, size). The database enforces the format and uniqueness. The ERP creates items; the website only reads them.
- **Order items copy** product name, SKU and price at the time of purchase.
- **Options popup:** clicking Buy Now or Add to Cart on a product with more than one variant opens the size selector. A product with one variant goes straight through. See `docs/layouts/PRODUCT-CARD.md`.

## 8. Cart and guest checkout

Customers can add to cart and check out without an account. The only identity a guest gives on checkout is a **phone number** (email optional, never verified). **Every order can be a guest order; an account is never required (owner, Nov 12).** A logged-in order also stores the account (`orders.user_id`), and only those orders appear in the account (part C).

- **Cart is a right-side drawer, not a page** (`docs/layouts/CART.md`). There is no `/cart` route.
- **Cart storage:** browser localStorage only, holding `{variantId, qty}`. Same for guests and registered users: no account cart, no merge on login. Name, image, price and stock are fetched fresh (uncached) when the drawer opens. No stock reservation until the order is placed.
- **Buy Now** skips the cart and goes to checkout with only that item. The cart is untouched.
- **Server-side pricing:** the server recalculates every price and total at checkout.
- **Fake orders and fake data will happen. Defend against them** (details in `docs/layouts/CHECKOUT.md` section 9):
  - Validate Bangladeshi phone format; strict Zod rules; server recalculates everything.
  - A honeypot field and a minimum fill time. Invisible Cloudflare Turnstile only if staff switch it on (off by default, section 6).
  - Limit orders per phone and per IP per day; a blocklist of phones and IPs that admins can add to.
  - Every order starts as Pending Confirmation, so an Admin confirms it by call, SMS or WhatsApp.
  - Flag phone numbers with repeated cancellations or returns. No device fingerprinting or device-ID cookie (decided).
  - Meta `Purchase` fires only after the server created the order; Conversions API in phase 2 sends it on Confirmed.
- **No automatic account linking:** do not attach guest orders to an account because the phone matches. The guest phone is unverified, so anyone could claim someone else's orders.
- **Wishlist is dropped.** Do not build it.

## 9. Payments

All payments are **manual for now, with no payment API**. Methods at launch: cash on delivery (COD), bKash, bank transfer. **Nagad is later** (the method list is data, so it is one row to add). **No card or gateway.** No advance payment plans at launch. The customer flow is in `docs/layouts/CHECKOUT.md` and `docs/layouts/TRACK-ORDER.md`.

- Store a payment method and a payment status on every order, behind a small payment interface, so a gateway can be added later without rewriting checkout.
- Admins check bKash and bank payments (and Nagad later) by hand and set the payment status.
- Gateway fees and aggregator accounts are out of scope (they break the no-extra-cost rule).

## 10. Orders, tracking and couriers

Admins manage orders. Status flow:

1. Pending Confirmation
2. Confirmed
3. Packed
4. Shipped (courier name and tracking number added when known)
5. Delivered

An order can also end as **Cancelled** (before delivery) or **Returned** (after handover).

- **Tracking page (phase 1):** customer enters order number plus phone number. The order page `/order/TT-<12 random digits>` is also the confirmation page. Numbers are random, unique (database constraint with retry) and not guessable. Status changes only through the `set_order_status` database function, used by admins now and by the ERP later (`docs/layouts/TRACK-ORDER.md` section 7).
- **Cancel restores stock automatically** (the goods never left the shop).
- **Return does not restore stock automatically.** Returned goods are often damaged or opened. When an Admin marks an order Returned, they mark **each returned line** as **Restock** (back to sellable stock) or **Damaged** (written off as a `damaged` stock movement). Damaged is the default. COD returns are common.
- **Unpaid bKash and bank orders expire.** An order paid by bKash or bank that is still **Unpaid** (no TrxID sent) after **24 hours** (a setting) is cancelled automatically by a scheduled job, which restores its stock and gives back its coupon use. Orders in **Awaiting verification** are never auto-cancelled. The order page tells the customer the deadline (`docs/layouts/TRACK-ORDER.md` section 5). The job is a Vercel cron calling a secured route (`docs/ADMIN.md` section 6); confirm cron is included in Vercel Pro before relying on it.
- **Couriers:** Pathao, Redx, Steadfast. API access is generally free for merchants with an account; delivery and COD charges still apply. Verify each courier's current terms.
- **Courier integration is phase 2.** Start with one courier (Steadfast or Pathao) behind an adapter interface. Create the parcel from the admin panel, store the consignment ID, update status from webhooks or a Vercel cron poll.
- **Order emails** only for customers who gave an email (confirmation email, section 16). Guests are reached by phone.

## 11. Inventory, pricing and the ERP handover

Until the ERP is built, **inventory is managed on the website**. Later the ERP writes products and stock to the database, and a System Admin can enable or disable on-site inventory editing.

- **Until the ERP exists, the website admin manages products and stock** (decided Oct 16; `docs/ADMIN.md` sections 4.6 and 4.7). When the ERP arrives it uses the same tables and functions, and one system at a time edits products, stock and prices (below). SKUs follow `docs/SKU.md`.
- **WhatsApp and phone orders are manual until the ERP.** They do not reduce website stock by themselves. Staff correct stock with the admin stock adjustment screen.
- **Stock is a movement log:** a stock table keyed by variant recording stock in, sale, adjustment, cancel (restored), return (restocked) and damaged. Not one editable number on the product.
- **One owner at a time:** pick a cutover date after which only one system (website or ERP) edits stock and prices.
- **Atomic decrement:** reduce stock inside one Postgres transaction or RPC, never read-then-write in app code.
- **ERP database access:** the ERP uses a limited database role and calls the same stock function the website uses. It does not use the `service_role` key.

### One database for the website and the ERP (decided Oct 14)
- **One Supabase project, one database.** The website and the future ERP are two apps on the same database. They never sync with each other: they read and write the same tables through the same database functions (`place_order`, `set_order_status`, the stock function). A second project would cost extra compute (not covered by the spend cap) and would force stock to be copied between databases, which oversells.
- **Schemas keep it tidy:** `public` holds the shop (catalog, stock, orders, delivery, coupons, settings). `erp` (added with the ERP) holds internal data: landing costs, price tiers, clients, accounts, expenses, employees, payroll, attendance. `erp` is never exposed to the website's public key.
- **ERP-ready rules for the Phase 1 schema:**
  - **Every order has a `channel`** (`website`, `facebook`, `instagram`, `tiktok`, `whatsapp`, `phone`, `wholesale`). Phase 1 creates only `website` orders; the ERP adds the others through `place_order`, so all channels share one stock.
  - **Payments are rows, not columns:** `order_payments` holds one row per payment (method, amount, TrxID or reference, status, verified by). The website uses one row; wholesale clients paying in parts get several. The order keeps `paid_amount` and `due_amount` as totals.
  - **Customers are created from orders:** `place_order` finds or creates a staff-only `customers` row by normalised phone and links the order. Shoppers never see it; staff see repeat buyers and past cancellations. It is not an account and grants no access (section 8).
  - **Stock arrives in consignments:** a `consignments` table (number, date, origin, note). A "stock in" movement records its consignment. The SKU does not change per consignment (`docs/SKU.md` section 4).
  - **Cost and price tiers are never on public rows.** RLS limits rows, not columns, and shoppers can read product rows. Landing cost per consignment and the distributor, wholesale and affiliate price tiers wait for the ERP in the `erp` schema. Phase 1 stores retail price only.
  - **Roles grow by data:** the ERP's Mod role is a new value, not a rewrite (section 5).
  - **Lookup lists are tables:** payment methods, origins and order channels are rows, so the ERP adds values without code changes.
- **Price history:** log every price change with who, when, old and new price.
- **Soft delete:** removed products stay in the database.

## 12. Images

Source images are PNG. **Serve WebP, never the PNG.** Keep the original PNGs offline as masters.

- **Storage:** Supabase Storage in the same region as the project. The database holds only the image URL. Images are never stored inside the database.
- **Designers may deliver WebP directly.** The upload screen still converts, creates sizes and enforces limits, because with 1000+ products and several uploaders someone will eventually upload a 3 MB file.
- **Upload flow:** the admin page resizes in the browser, converts to WebP, creates 400, 800 and 1200 px wide versions (4:5, so 400x500, 800x1000 and 1200x1500), and uploads straight to Supabase Storage with a signed upload URL (also avoids Vercel's request size limit). It rejects files over the limit.
- **File names** are unique (hash or timestamp), so replacing an image changes its URL and files can be cached for a year.
- **Display:** `srcset` with a correct `sizes` attribute so a phone never downloads the desktop size. Use `next/image` with `unoptimized` or a small custom loader, never Vercel's paid optimization.
- **Loading:** `priority` only on the first hero slide, the first product image on a product page, and the first 3 cards on a listing page. Everything else lazy-loads. Always set width and height or an aspect ratio.
- **Placeholders:** generate a tiny blur placeholder at upload and store it with the image row.
- **Bandwidth:** with ads, egress grows fast. The size limits are what keeps it low.
- Sizes, ratios and limits per image type are in `docs/DESIGN-TOKENS.md` section 5. Product images are **4:5 portrait, 1200 x 1500 px, about 180 KB max.** 4:5 is used for **every** product (not per category), because human-model photos need it and one ratio keeps grids even. Non-model products (jewellery, gadgets, cosmetics, bags) are delivered on a 4:5 canvas with the product centered and about 10% margin.
- **Gallery:** 1 to 5 images per product. Image 1 is the main image; image 2 is shown on hover on listing cards. The **size chart is not part of the gallery.** It is a separate image per subcategory with an optional per-product override (section 7).
- **Hover image:** listing cards load image 2 (the 800 px size) only on the first hover, never up front, to save bandwidth.
- Meta catalog ads: 1:1 is Meta's recommended catalog ratio; verify Meta's current specs. Keep the subject centered so any crop still works.

## 13. Pages and layout priority

Category pages are **one template** fed by the category tree. Content pages are **one template** fed by Markdown text from the database (`CONTENT.md`).

| # | Page | Route | Layout status | Needed by |
| --- | --- | --- | --- | --- |
| 1 | Home | `/` | **Done** (`LANDING.md`) | |
| 1a | Navbar, footer, floating elements | all pages | **Done** (`NAVBAR.md`, `FOOTER.md`) | |
| 1b | Product card and size popup (components) | none | **Done** (`PRODUCT-CARD.md`) | |
| 2 | Category and subcategory listing (filters, sort, load more) | `/men`, `/men/polo-tshirt`, `/footwear/men-formal-shoes` | **Done** (`CATEGORY-LISTING.md`) | |
| 3 | Product detail (gallery, price, options, description, related) | `/product/[slug]` | **Done** (`PRODUCT-PAGE.md`) | |
| 4 | Cart drawer (no page) | none (opens over any page) | **Done** (`CART.md`) | |
| 5 | Checkout (fields, delivery charge, coupons, manual payment) | `/checkout` | **Done** (`CHECKOUT.md`) | |
| 6 | Order page: confirmation and tracking in one | `/order/[number]` | **Done** (`TRACK-ORDER.md`) | |
| 7 | Sign in, Register, Forgot password, Reset password (one shared look) | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/complete-profile` | **Done** (`AUTH.md`). Part A built; `/complete-profile` is part B | Mid-December |
| 8 | Track order lookup (number + phone) | `/track-order` | **Done** (`TRACK-ORDER.md`) | |
| 9 | My account (details, order list) | `/account` | **Accounts part C.** Layout needed before part C starts | Mid-December |
| 9a | Staff login and two-factor | `/admin/login`, `/admin/login/verify` | **Done** (`ADMIN.md`). Plain functional UI | |
| 10 | Content template: About, Terms, Privacy, Return & Refund, Payment & Shipping, FAQ | `/about`, `/terms`, `/privacy`, `/return-refund`, `/payment-shipping`, `/faq` | **Done** (`CONTENT.md`) | |
| 11 | Contact Us: phone, WhatsApp, address, email. **No contact form** (needs email sending, attracts spam) | `/contact` | **Done** (`CONTENT.md`) | |
| 12 | Search results (reuses the listing) | `/search?q=` | None | |
| 13 | 404 and error pages | none | None | |
| 14 | Admin screens | `/admin/...` | None, plain functional UI. Screen list in `ADMIN.md` | |

**Dropped:** Career, Support Center (merged into Contact and FAQ), Wishlist, and a separate page per category.

## 14. Design

Colors, font, spacing and image sizes are in `docs/DESIGN-TOKENS.md`. In short:

- Light theme. Brand greens `#82cb27` and `#52b209`, dark gray `#2b2c2e`, light gray `#6c6d71`, price red `#d92d20`. Colors are tokens and are never hard-coded.
- **Text on green is dark gray, never white** (white fails contrast). Green text on white uses a darker token.
- Font: Inter with Hind Siliguri as the fallback for the ৳ sign.
- Backend and logic come first; the UI is built as a bare structure. A later styling pass changes presentational components and tokens only, and must keep image dimensions and aspect ratios and re-run Lighthouse.

## 15. SEO, analytics and monitoring

- **SEO basics:** server-rendered or ISR output for every indexable page, unique title and description per page, one H1 per page, clean slugs, sitemap and robots, Open Graph images.
- **Structured data:** Product and Breadcrumb JSON-LD on product and category pages; Organization and WebSite on home.
- **Canonicals:** filter and sort URLs point to the main category page.
- **Analytics:** Google Analytics 4 and Meta Pixel on the shop only, loaded after the page is interactive (built Oct 22: `src/features/analytics`; events in `CHECKOUT.md` section 9 and `PRODUCT-PAGE.md` section 11). No customer data and no advanced matching in any event. Content-Security-Policy in `src/lib/csp.ts`. Meta Conversions API in phase 2.
- **Error monitoring:** Sentry free tier (check current event limits), plus Vercel logs and Speed Insights.

## 16. Email and out of scope

- **Brevo free plan** (300 emails a day, shared by staff and order emails) is the sending service. A shop-only Gmail with an app password is only a temporary backup. Upgrading Brevo later is optional.
- Brevo's SMTP is plugged into Supabase Auth for staff invite and password reset emails.
- **Brevo comes about a week after launch (decided Oct 21).** Until then no email is sent: staff accounts are created in the Supabase dashboard (create user with a password, then `private.make_staff`), and the admin's invite and reset buttons are not used. Steps: `docs/DEPLOY.md`, "When Brevo is ready".
- **Order confirmation emails are live (decided Nov 11).** Only for orders where the customer gave an email. They use the **Brevo HTTP API** (`src/lib/email/brevo.ts`, a plain `fetch`, no npm package), not Nodemailer or SMTP: shared hosts such as Hostinger often block outgoing SMTP, and HTTPS always works. Sent after `place_order` with `after()`, so the order never waits or fails because of email; built on the server from the saved order. From `"Trade & Things" <noreply@tradeandthings.com>`, reply-to the shop email. The key is `BREVO_API_KEY` (shop project only; unset means nothing is sent). Staff see the outcome on the order (sent, failed, skipped, no email) and can switch the email off in Settings (`email.order_confirmation_enabled`). No resend button yet.

**Out of scope for launch:** SMS OTP or notifications, payment gateway APIs, courier APIs, analytics dashboard, reviews, wishlist, search suggestions while typing, counts next to filter options, pack-size options (ml, kg), an "Other colours" row on the product page, an admin "Create order" screen (WhatsApp and phone orders are manual until the ERP), a separate staging database, a Mod role. Anything here needs a new decision before it is added.

## 17. Phases and timeline

Rewritten Oct 14 (the first plan assumed the backend was built Oct 11 to 14; no code existed on Oct 14). Every Phase 1 layout is final, so **database design starts now** and does not wait for a layout freeze. The product data and hero banners are owned by the owner and designers and are due by **Oct 20** (section 18).

| Dates | Step | Output |
| --- | --- | --- |
| Oct 14 | **Setup** | Docs fixed and committed. Next.js app, Tailwind, tokens. Supabase project in Singapore, Vercel function region to match, local Supabase (CLI + Docker), Vercel spend management on |
| Oct 14 to 15 | **Database** | One migration set: categories and filter groups, products, variants, SKU checks, consignments, stock movements and the stock function, images, customers, orders (with channel), order items, order payments, status history, `place_order`, `set_order_status`, delivery zones, coupons, payment methods, settings, blocklist, audit log, roles. RLS on every table. Development seed data |
| Oct 15 to 16 | **Admin core** | `/admin/login` with 2FA and hardening (`ADMIN.md`), roles, temporary product form with image upload, categories and filter options, stock adjustment |
| Oct 16 to 18 | **Storefront, bare UI** | Navbar, footer, home sections, listing and search, product page, size popup, cart drawer |
| Oct 18 to 19 | **Ordering** | Checkout, `place_order`, anti-fraud, order page and tracking, payment panel. Admin orders, zones, coupons, banners, unpaid-order expiry job |
| Oct 19 (end of day) | **Feature freeze** | Everything works with plain styling |
| Oct 19 to 22 | **Content pages, SEO, analytics** | Content and contact pages, SEO, Meta Pixel, GA, security and RLS tests |
| Oct 22 to 24 | **Storefront fixes, admin UX design** | Navbar, hero and cursor fixes. Admin screens redesigned on paper first |
| Oct 25 to 30 | **Admin redesign build** | The admin screens rebuilt to the new design. **In parallel:** content, logos and styling of the bare storefront UI (another AI or the designers); owner enters products |
| Nov 1 to 4 | **QA** | Real phone tests, Lighthouse, k6 load test, bug fixes, backup restore test |
| Nov 5 | **Launch** | Soft launch with low volume. Ads start a few days later |

Launch moved from Oct 25 to **Nov 5** on Oct 22 (owner decision) to fit the admin redesign and real-phone QA. This plan has no slack. Check progress against it every evening and cut early (list below) rather than late.

**Phase 1 (by Nov 5):** storefront, categories, variants and size popup, search, filters, guest checkout, COD and manual payments, order page and tracking, admin area with staff login and 2FA, order management, temporary admin product entry, on-site inventory, roles (System Admin, Admin), basic security, Meta Pixel, Google Analytics, SEO basics, content and contact pages.

**Customer accounts (moved into launch scope, owner Nov 12; full launch mid-December).** Built in three parts, each its own task and branch. Guest checkout stays exactly as it is: an account is never required, and guest orders are never shown in an account.
- **Part A:** register, login (email or phone), logout, forgot and reset password, the navbar account menu, checkout prefill from the profile and `orders.user_id` (`AUTH.md` sections 1 to 5, 10, 11).
- **Part B (built Nov 15):** Google login, `/complete-profile`, the System Admin "release phone" tool (`AUTH.md` sections 6, 7, 9).
- **Part C:** `/account` with the order list and saved addresses, logged-in checkout with the saved-address picker (needs the account layout, section 18).

**Phase 2 (after launch):** analytics dashboard, courier API, Meta Conversions API, reviews.

**If time runs short, cut in this order:** (1) per-product size chart overrides, (2) admin screen for brand logos (use a config file), (3) admin screen for home category cards (seed them), (4) coupon admin screen (create coupons with a seed or SQL migration), (5) filter groups (Style, Origin) on subcategory pages.

- Do not start paid ads on launch day. Run a few days of low-volume real orders and fix what breaks.
- Ad peaks: 11.11 (Nov 11), Black Friday (Nov 27), winter and year-end sales, Eid-ul-Fitr 2027 (around March), Pohela Boishakh (Apr 14). The actual ad start date is unknown.
- Before the first campaign: k6 load test, spend alerts, spend-cap decision made.

## 18. Open questions

Not decided. Ask the owner or wait for the layout.

**Layouts still needed:** none for launch. The account pages (`/account`, part C) are in `docs/layouts/ACCOUNT.md` (proposed by the AI, Nov 12; its section 11 questions need the owner before part C is built). Content template and Contact page: `CONTENT.md` (proposed by the AI, Oct 22).

- [ ] **If checkout Turnstile is ever switched on** and fails in the Facebook or Instagram in-app browser: recommended fallback is to accept the order without the token, mark it "Unverified" for the confirmation call, and keep every other check. Not needed while it is off (section 6, decided Oct 21)

- [ ] **Delivery charges:** placeholders Inside Dhaka city ৳100, Outside Dhaka city ৳180; confirm real values and which thanas are "city" (`CHECKOUT.md` section 5)
- [ ] **bKash number and bank account details:** placeholders in `CHECKOUT.md` section 6; replace before launch
- [ ] **Coupon rules** to confirm: applies to subtotal after sale prices, one per order
- [ ] **SKU details to confirm:** shoe size standard (EU), allowed size sets per subcategory, the colour list (`docs/SKU.md` section 9)
- [ ] **Product data and photos** for launch: who enters them and how many are ready (due Oct 20; entered by Admins)
- [ ] **Hero banners** from designers (sizes in `docs/DESIGN-TOKENS.md` section 5)
- [x] **Real contact details:** address, phone, email, WhatsApp number, social links (set in `src/config/site.ts`, Oct 22)
- [x] **Logo files** (navbar, footer, favicon, Open Graph image): in `public/brand` and `src/app` (icon, apple-icon, favicon), Oct 24
- [ ] **Paid ad start date**
- [ ] **Brevo setup** (about a week after launch, section 16): verify `tradeandthings.com` (DNS at Name.com) and get SMTP activated (`AUTH.md` section 10), then the API key for order emails (`docs/DEPLOY.md` G1)
- [ ] **Courier to integrate first** in phase 2
- [ ] **Text for content pages** (About, Terms, Privacy, Return & Refund, Payment & Shipping, FAQ)
- [ ] **Privacy page must mention Meta Pixel and Google Analytics cookies** (what they collect, how to opt out). The owner writes it in `/admin/content` before ads start
- [ ] **Privacy page must say deleted accounts are kept** (closed and hidden from the customer, data kept **forever** for fraud and legal requests, as required for legal compliance in Bangladesh; never restored, `ACCOUNT.md` section 8)
- [ ] Smaller assumptions are listed at the end of each layout file

## 19. Working rules for the AI or developer building this

1. Read `CLAUDE.md` and this file before writing code. Where they and a request disagree, say so and ask.
2. Layouts are the source of truth for UI. Do not implement a page or section before its layout file exists.
3. Stay inside phase 1 scope.
4. Never add a paid service, plan upgrade or usage-billed feature without raising the cost first.
5. Enforce permissions on the server and in RLS. Never ship the `service_role` key to the browser.
6. Keep every schema change as a migration file. Develop against local Supabase.
7. Build in small steps. Keep components modular.
8. Test each role against each table and action, including a logged-out user, before calling auth done.
9. Check the performance targets in section 3 on a phone profile before calling a page done.
10. Verify limits and prices against the provider's current docs, not memory.
11. Keep documentation current. Update the relevant doc in the same change that alters behavior.
12. Follow the git and secrets rules in `CLAUDE.md`: one branch per task, small commits, no force-push, no secrets in the repo.
