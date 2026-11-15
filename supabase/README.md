# Database (Supabase Postgres)

Read this before opening any SQL file. Decisions: `docs/SPEC.md` sections 4, 5, 10, 11.

## Rules
- All SQL lives here. `migrations/` run in filename order and are **never edited after merge**: change the schema with a new migration. No ORM; no changes in the Supabase dashboard.
- `seed.sql` is development data only (`supabase db reset`). Data production needs (categories, size sets, zones, payment methods, settings) is in `migrations/..._reference_data.sql`.
- RLS is on for every table. Functions are **not callable** unless a migration grants them (default revoked in `..._foundation.sql`); test `01_access` lists what a shopper can call.
- Table and sequence privileges for `anon`, `authenticated` and `service_role` are granted in migrations (`..._api_role_grants.sql`), not left to Supabase defaults: hosted projects no longer grant them, the local CLI still does. A new migration that narrows a table's grants must also hold after that file's default privileges.
- Stock, `products.in_stock` and `products.units_sold` change **only** through the functions below. Orders change **only** through `place_order` and `set_order_status`. The ERP uses the same functions.
- Every admin permission needs an active `staff` row, a role, a **2FA session** (`aal2`), and a token issued after the person's last forced logout (`staff.sessions_revoked_at`).

## Commands (local, needs Docker Desktop)
| Task | Command |
| --- | --- |
| Start local Supabase | `supabase start` (Studio: http://localhost:54323) |
| Rebuild from scratch (migrations + seed) | `supabase db reset` |
| Run the database tests | `supabase test db` |
| New migration | `supabase migration new short_name` |
| TypeScript types | `supabase gen types typescript --local > src/lib/database.types.ts` |
| Deploy to production | `supabase db push` (after review, never from a preview branch) |

Auth settings (local `config.toml`; set the same in the production dashboard, `docs/DEPLOY.md` A2 and A2b): signup **on** only for Google (a first Google sign-in is a signup); the **Before User Created hook** `public.hook_before_user_created` refuses every other public signup, so email accounts are only created by the shop's register action and staff by a System Admin (service role, which the hook does not see); Google provider on (local id and secret from `supabase/.env`: `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`); manual linking off; minimum password length 8 (customers 8 to 32; staff 12+ is checked by the admin's own form), TOTP MFA on, no session time-box or inactivity limit (decided Oct 16: staff stay signed in; a System Admin can log out one or all, `docs/ADMIN.md` section 4.12).

Auth emails (once per environment; local reads `config.toml`): in the dashboard under Authentication > Emails, set the **Invite user** and **Reset password** templates to the subjects in `config.toml` and the bodies in `templates/invite.html` and `templates/recovery.html`. Their links are `{{ .RedirectTo }}?token_hash=…`: staff land on `/admin/login/set-password`, customers on the shop's `/reset-password` (one recovery template for both, neutral wording). The default templates would not work with them.

Product image URL (once per environment; local is set by `seed.sql`): in the SQL editor,
`update public.settings set value = '"https://<project-ref>.supabase.co/storage/v1/object/public/product-images/"' where key = 'storage.product_images_url';`
Until it is set, `admin_save_product` refuses to save (`storage_url_not_set`).

First System Admin: locally `npm run dev:admin` (from `.env.local`). Production: create the user in Studio > Authentication, then in the SQL editor: `select private.make_staff('email', 'Full Name', 'system_admin');`

## Map: which file holds what
| File | Tables | Functions (who may call) |
| --- | --- | --- |
| `..._foundation` | roles, staff, staff_roles, audit_log, login_attempts | `staff_login_locked`, `record_staff_login` (server); helpers `private.is_admin`, `is_system_admin`, `require_admin`, `write_audit`, `make_staff` |
| `..._catalog` | categories, reserved_slugs, size_sets, size_labels, category_size_sets, colours, brands, products, variants, product_images, style_counters, filter_groups, filter_options, product_filter_options, price_history | `next_style_number` (admin). Triggers build `product_code` and `sku` (`docs/SKU.md`) and lock them |
| `..._stock` | origins, consignments, stock_movements | `adjust_stock` (admin), `get_variant_stock` (anyone: live stock for popup and product page); `private.apply_stock` is the only stock writer |
| `..._content_settings` | hero_slides, home_category_cards, settings | `private.setting`, `private.setting_int` |
| `..._checkout` | districts, areas, delivery_zones, zone_mappings, payment_methods, order_channels, coupons, coupon_uses, blocked_contacts | `quote_order` (server): the one price calculation for preview and order; `private.normalize_phone` |
| `..._orders` | customers, orders, order_items, order_payments, order_status_history | `place_order`, `submit_payment`, `get_customer_order`, `expire_unpaid_orders` (server); `set_order_status`, `review_payment`, `record_payment`, `order_risk` (admin) |
| `..._reference_data` | rows only | |
| `..._admin_scope` | Admins write payment_methods and settings (`system_only` dropped); `staff.sessions_revoked_at` | `log_out_staff`, `log_out_all_staff` (System Admin): delete Supabase sessions, set the time; `private.has_role` refuses tokens with `iat` at or before it |
| `..._order_admin` | push_subscriptions (staff's alert devices; own rows only), view customer_stats (security_invoker), audit triggers on orders.admin_note and customers.note | `save_push_subscription` (admin) |
| `..._product_admin` | Storage bucket `product-images` (public read by URL, WebP only, 256 KB; admin aal2 uploads and deletes under `products/<id>/<400\|800\|1200>.webp` or `size-charts/<id>/full.webp`) | `admin_save_product` (admin): the product form's one save, in one transaction (next_style_number, variants, images, filters, opening stock via adjust_stock). Image URLs must be files in this bucket under the `storage.product_images_url` setting; slug is the name, plus the product code only when taken |
| `..._districts_areas` | rows only: 64 districts, 545 upazilas/thanas (Dhaka: 5 upazilas + 50 city thanas). Source and license in the file. No zone mappings (Admins tick city thanas) | |
| `..._rate_limits` | rate_limit_hits (server only, no policies); settings `checkout.coupon_attempts_per_10min`, `orders.payment_submits_per_10min` | `rate_limit_hit(bucket, key, record = true)` (server): coupon, order_lookup, payment; 10-minute window per IP, limits from settings. `record = false` only checks: coupon and lookup count failed tries only (shared mobile IPs) |
| `..._admin_settings` | Audit triggers on filter_groups, filter_options, category_size_sets; image paths also `content/<id>/<hero-desktop\|hero-mobile\|card\|logo>.webp` | `staff_mfa_status`, `reset_staff_mfa` (clears factors and sessions, not your own), `record_staff_email` (invite or reset sent) (System Admin) |
| `..._optional_address` | `orders.address` nullable | `place_order` redefined: address optional, at most 1000 characters, empty stored as null |
| `..._content_pages` | content_pages (slug fixed to the six routes, Markdown body, published; anon reads published only, Admins with 2FA write; audited) | |
| `..._product_upcoming` | products: `upcoming` (default false), `show_price` (default true) | `admin_save_product` saves both; `quote_order` treats an upcoming product as unavailable (so `place_order` refuses it); `get_variant_stock` reports zero stock for it |
| `..._order_email` | orders: `confirmation_email_status` (null, sent, failed, skipped), `confirmation_email_at` (staff read; not in `get_customer_order`); setting `email.order_confirmation_enabled` (default true, not public, Admins edit, audited) | `record_order_email(order_number, status)` (server): the only write to the two columns |
| `..._customer_accounts` | profiles (customer logins: name, unique normalised phone; own row read, name and phone update; no staff access yet), `orders.user_id` (null for guests); rate_limit_hits buckets `login_id`, `login_ip` (10 min), `register_ip`, `reset_email`, `reset_ip` (1 hour), limits in `auth.*` settings | `create_customer_profile`, `customer_phone_taken`, `customer_login_email` (phone to email for login), `is_staff_login`, `rate_limit_count` (server); `place_order` redefined: optional `user_id` (must have a profile). Triggers: a login is staff or customer, never both |
| `..._accounts_part_b` | profiles: `phone` nullable (new Google user, or released), `phone_required` (released by staff); the normalise trigger accepts an empty phone | `hook_before_user_created` (Auth hook: only Google signs up publicly); `auth_email_taken`, `create_google_profile`, `refuse_google_sign_in` (server: no Google merged into a password account, AUTH.md 7); `complete_profile_phone` (customer, fills an empty phone only); `request_phone_change` refuses `phone_required`; `admin_find_accounts`, `release_phone` (System Admin, aal2, audited) |
| `..._account_pages` | profiles: `deleted_at`, `deleted_email` (deleted accounts kept forever), phone unique among active profiles only, customers update `full_name` only; customer_addresses (at most 2, named, one default, own rows only, no staff policy); phone_change_requests (own read; one pending per account); bucket `password_change` | `request_phone_change`, `cancel_phone_change`, `account_orders(page)`, `account_order(number)` (customer, `orders.user_id` only); `review_phone_change`, `admin_phone_requests`, `admin_accounts(ids)` (admin); `close_customer_account` (server). Lookups ignore deleted profiles |
| `..._hero_fullscreen` | hero_slides: `desktop_focal_x/y`, `mobile_focal_x/y` (0 to 100, default 50), `desktop_image_url_1280`, `mobile_image_url_720` (null on older slides); image paths also `content/<id>/<hero-desktop-1280\|hero-mobile-720>.webp` | |

## Customers, profiles and staff
- `profiles` = customer **logins** (Supabase Auth users who registered). `customers` = the staff-only record of everyone who **ordered**, one row per phone, guest or logged in (`place_order` keeps writing it). They are separate on purpose and never merged: a phone on a profile may or may not have a `customers` row, and a guest who later registers keeps their old orders out of the account.
- The link from an order to an account is `orders.user_id`, set only when the order was placed while logged in. Part C lists an account's orders by `user_id` only; guest orders are never shown there, even with the same phone (owner, Nov 12).
- A login is either staff (`staff`) or customer (`profiles`), never both (triggers `profiles_not_staff`, `staff_not_customer`).

## Error codes the app maps to messages
`place_order`: `idempotency_key_required`, `invalid_phone`, `invalid_name`, `invalid_address`, `blocked`, `rate_limited`, `invalid_payment_method`, `cart_problems` (detail = JSON list), `invalid_area`, `coupon_invalid`, `price_changed` (detail = new total), `out_of_stock`.
`admin_save_product`: `images_required`, `image_url_invalid`, `storage_url_not_set`, `sizes_required`, `style_not_found`, `product_exists`, `filter_option_invalid`, `consignment_required`.
`record_order_email`: `invalid_email_status`, `order_not_found`.
`create_customer_profile`: `invalid_name`, `invalid_phone`, `phone_taken`, `staff_account`. `place_order` also: `invalid_user`.
Part B: `not_google` (`create_google_profile`); `phone_already_set`, `phone_taken`, `invalid_phone` (`complete_profile_phone`); `phone_required` (`request_phone_change`); `reason_required`, `account_not_found`, `no_phone` (`release_phone`).
Account (part C): `address_limit`, `invalid_area`, `invalid_phone` (addresses); `same_phone`, `phone_taken`, `request_pending`, `request_not_found`, `reason_required` (phone requests).
Admin functions: `not_authorized`, `staff_not_found`, `cannot_reset_self`, `invalid_transition`, `reason_required`, `courier_required`, `payment_not_pending`, `invalid_amount`.

## Tests
`tests/database/01_access.test.sql`: shopper, non-staff login, admin without 2FA, admin (including payment methods and settings, not staff), System Admin against tables and functions. pgTAP files run in a transaction and roll back, so their login_attempts never stay.
`tests/database/03_staff_login.test.sql`: lockout after 5 failures per email or IP, 15-minute window, server-only access.
`tests/database/02_orders.test.sql`: quotes, ordering, idempotency, limits, coupons, status changes, returns, units sold, payments, expiry, customer view.
`tests/database/12_product_upcoming.test.sql`: an upcoming product cannot be quoted or ordered and has no live stock.
`tests/database/04_product_admin.test.sql`: image bucket rules (who uploads and deletes, limits) and `admin_save_product`.
`tests/database/06_order_admin.test.sql`: push devices (own only, moves between staff, 2FA), customer figures, note audit.
`tests/database/07_admin_settings.test.sql`: content image paths, filter edits audited, 2FA status and reset.
`tests/database/08_districts.test.sql`: 64 districts, every district has areas, Dhaka thanas present, shoppers can read them.
`tests/database/09_rate_limits.test.sql`: per bucket and IP, over the limit refused, server only.
`tests/database/10_content_pages.test.sql`: published only for shoppers, 2FA Admins edit, fixed slugs, audit.
`tests/database/13_order_email.test.sql`: email status columns, `record_order_email` server only, the email switch (Admins, audited, hidden from shoppers).
`tests/database/14_customer_accounts.test.sql`: profiles (own row only, phone unique in any form, no staff access), server-only login and register functions, staff and customer never both, reset and login limits, `orders.user_id`.
`tests/database/16_accounts_part_b.test.sql`: the signup hook, register's email check, Google profiles, a linked Google identity removed and its session ended (owner's other sessions kept, audited), the phone step, release phone (System Admin + 2FA only, reason, audit, open request cancelled, number free again).
`tests/database/15_account_pages.test.sql`: addresses (limit, default, labels, own only), phone requests (staff approve, audited), account orders by `user_id` only, deletion keeps data and frees the phone.
`tests/database/05_staff_logout.test.sql`: log out one or all staff, old tokens refused, new logins work.
Concurrency (two buyers, last unit) was checked by hand with two sessions: the second gets `out_of_stock`.
