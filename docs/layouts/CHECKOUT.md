# Checkout layout

Last updated: 2026-10-14. Read `CLAUDE.md`, `docs/SPEC.md` (sections 8, 9, 10), `docs/layouts/CART.md` and `docs/DESIGN-TOKENS.md` first. The owner's layout notes are the source; decisions made in discussion are merged in. Items not yet confirmed are in section 11.

Scope: the `/checkout` page, delivery charge, coupons, manual payment choice, and the Place Order action with its anti-fraud checks. What the customer sees after ordering is in `docs/layouts/TRACK-ORDER.md`.

## 1. Code structure

```
src/features/checkout/
  components/
    CheckoutPage.tsx         client: two columns, holds form state
    LoginPrompt.tsx          Part C. "Have an account? Login or Register" (guests only, trial)
    OrderReview.tsx          lines with qty stepper and remove
    SavedAddressPicker.tsx   Part C. Saved-address buttons, logged-in users only
    ShippingForm.tsx         fields in section 4
    PaymentMethods.tsx       radio list from section 6
    CouponBox.tsx
    OrderSummary.tsx         one summary for every payment method
    TermsCheckbox.tsx
    PlaceOrderButton.tsx
  server/
    quote.ts                 prices, delivery, coupon -> totals (used by preview AND placing)
    placeOrder.ts            validates, runs checks, calls the place_order RPC
    antiFraud.ts             rules in section 9
    deliveryZones.ts         districts; areas of one district (server action)
    coupons.ts               per-IP limit on wrong codes
    getCheckoutQuote.ts      the preview for /api/checkout/quote
    getCheckoutSettings.ts   enabled payment methods, Turnstile switch
    orderErrors.ts           place_order error codes -> messages
  schemas.ts                 Zod: shipping form, place-order input (shared client and server)
  README.md
src/app/(shop)/checkout/page.tsx    thin, dynamic, noindex
src/app/api/checkout/quote/route.ts   POST, never cached
```

- The page is **dynamic and `noindex`**. It may read the session (it is not an ISR page and not in a layout).
- **Guest checkout stays as it is** (owner, Nov 12): an account is never required. **Accounts part A (built):** when logged in, name, phone and email are prefilled from the profile (editable) and the order stores `orders.user_id`. The login prompt and saved-address buttons are **part C** (`docs/layouts/ACCOUNT.md` section 7). The login prompt is a trial (owner, Nov 12): one line in the page, removed if not liked.
- Components get plain typed props. All money maths lives in `server/quote.ts`: **one function** used for the on-screen preview and for placing the order, so the two can never disagree.

## 2. Page layout

```
Home > Checkout
Checkout

[ Have an account? Please login or register.   [Login] [Register] ]   guests only, part C

┌───────────────────────────────┬────────────────────────────┐
│ Order review                  │ Payment method             │
│  [img] Name  Size             │  ( ) Cash on delivery      │
│  ৳unit  [−] 2 [+]      🗑     │  ( ) bKash                 │
│  ...                          │  ( ) Bank transfer         │
│                               │                            │
│ Shipping address              │ Coupon                     │
│  [saved address picker] (P2)  │  [ Enter coupon ] [Apply]  │
│  Full name *                  │                            │
│  Phone *                      │ Summary                    │
│  Email (optional)             │  Subtotal                  │
│  District *   Area/Thana *    │  Delivery charge           │
│  Address *                    │  Coupon discount           │
│  Order note                   │  Total                     │
│                               │  (Pay now / Due on delivery)│
│                               │ [x] I agree to Terms...    │
│                               │ [ Place Order ]            │
└───────────────────────────────┴────────────────────────────┘
```

- Left column about 60 percent, right about 40 percent; the right column is sticky on desktop (from 1024 px).
- **Mobile:** one column in this order: login prompt (guests, part C), order review, shipping address, payment method, coupon, summary, terms, Place Order. A **sticky bottom bar** shows the total and the Place Order button.
- Empty cart: show the cart empty state with a "Continue shopping" link (no form).

## 3. Order review

- Source: the cart store, or **only the Buy Now item** when the customer came from Buy Now (the cart is untouched, SPEC section 8). Buy Now arrives as `/checkout?buy=<variantId>`, quantity 1 (PRODUCT-CARD.md section 4); from the product page it adds `&qty=<n>` (2 to 10) when the stepper is above 1 (PRODUCT-PAGE.md section 6). Checkout validates both on the server.
- Each line: 4:5 thumbnail, name (link to the product), size label, unit price, quantity stepper (same limit as the cart: lower of live stock and 10), line total, trash icon (lucide `Trash2`) to remove.
- Quantity or removal changes the cart store (or the Buy Now item only) and refreshes the quote.
- Lines that are out of stock or have too few units are flagged exactly as in `CART.md` section 5, and **Place Order is disabled** until fixed.
- Removing the last item shows the empty state.

## 4. Shipping address

| Field | Rule |
| --- | --- |
| Full name | Required. 2 to 80 characters, letters, spaces, dots, hyphens, apostrophes (Bangla letters allowed) |
| Phone | Required. Normalised to `01XXXXXXXXX`, pattern `01[3-9]\d{8}`; accepts `+8801…` and `8801…` |
| Email | Optional. Valid format if given. Never verified |
| District | Required. Dropdown of the 64 districts |
| Area / Thana | Required. Dropdown filtered to the chosen district (disabled until a district is chosen) |
| Address | **Optional** (owner, Oct 24: staff call the customer when it is missing). No minimum; at most 1000 characters (abuse protection). Empty is stored as `null`; the admin order list and detail show "No address, call the customer" |
| Order note | Optional. Up to 300 characters |

- **District and Area/Thana come from database tables** (`districts`, `areas`), seeded once by the migration `..._districts_areas.sql` (decided Oct 21): districts and upazilas from the MIT-licensed `bangladesh-geojson` dataset, plus the 50 Dhaka Metropolitan Police thanas under Dhaka (55 Dhaka areas in all). Source, license and corrections are noted in the migration. Dhaka localities that are not thanas (for example Lalmatia) go in the free-text Address.
- District and Area/Thana stay required even without an address: they set the delivery charge.
- The delivery charge depends on this choice (section 5). Until both are chosen the summary shows "Calculated after you choose your area".
- **Logged-in users:** name, phone and email are prefilled from the profile (part A, built; they override the browser's saved details and stay editable). `SavedAddressPicker` shows one button per saved address (at most 2, named by the customer) above the form and fills it in one click (part C, `docs/layouts/ACCOUNT.md` section 7). Saved addresses are managed in `/account/addresses` (`ACCOUNT.md` section 6).
- **Guests:** the last used details are prefilled from the browser (localStorage). A guest gives only a phone number as identity (SPEC section 8).
- All fields validated in the browser and again on the server with the same Zod schema.

## 5. Delivery charge

- The charge **differs per zone and will change**, so it is data, never code.
- Tables: `delivery_zones` (name, charge, optional `free_over` order amount, active) and a mapping from district (and, where needed, area) to a zone. An area-level mapping overrides the district-level one (needed for Dhaka city versus the rest of Dhaka district).
- The **server computes the charge** from the chosen district and area. The browser never sends a charge.
- Admins edit zones and charges in an admin screen (System Admin and Admin).
- **Placeholder values (owner's decision, to be changed later):**

| Zone | Charge | Covers |
| --- | --- | --- |
| Inside Dhaka city | ৳100 | Dhaka district, the city thanas only |
| Outside Dhaka city | ৳180 | Every other area, including the rest of Dhaka district |

  Seed these two zones. Mapping: district Dhaka with a city thana → Inside Dhaka city (area-level rows); every other district and area → Outside Dhaka city (the default zone). The exact list of city thanas is to be confirmed; Admins tick them in `/admin/delivery` (`ADMIN.md` section 4.10). **Match the courier's own "Inside Dhaka" area list** (Steadfast, Pathao), because the courier charges the shop by its list: an area the shop calls "city" but the courier does not would lose money on every order. No free-over amount for now.
- Free delivery shows as "Free" when `free_over` is met.
- Flat per zone at launch. No weight-based charges.

## 6. Payment methods

| Method | Code | Launch | What happens |
| --- | --- | --- | --- |
| Cash on delivery | `cod` | Yes | Customer pays on delivery. No payment step |
| bKash | `bkash` | Yes | Manual: instructions and a TrxID form on the order page (TRACK-ORDER.md section 5) |
| Bank transfer | `bank` | Yes | Manual: same as bKash, with bank details |
| Nagad | `nagad` | **Later** | Not built. The method list is data, so adding it needs no checkout rewrite |
| Card / online gateway | none | **No** | Needs a gateway with fees and an API. Out of scope |

- Methods live in a small `payment_methods` list (code, label, enabled, instructions). Adding Nagad later means one row and its instructions.
- bKash number and bank account details are stored in each method's instructions, edited by Admins in `/admin/payments`, not hard-coded. **Placeholders for now:** bKash `01XXXXXXXXX` (Personal/Merchant, account name `Trade & Things`); bank `Bank Name`, account name `Trade & Things`, account number `0000000000`, branch `Branch Name`. Replace before launch.
- **No advance payment plans (50 percent, 75 percent) at launch.** For bKash and bank the customer pays the full amount; COD pays on delivery. The order stores `paid_amount` and `due_amount`, so partial plans can be added later without changing the order model.

## 7. Coupons

Launch scope: **one coupon per order**, typed into the box and checked with Apply.

| Field | Meaning |
| --- | --- |
| `code` | Case-insensitive, unique |
| `type` | `percent` or `fixed` |
| `value` | Percent (1 to 100) or amount in BDT |
| `max_discount` | Optional cap for percent coupons |
| `min_order` | Optional minimum subtotal |
| `starts_at`, `ends_at` | Optional validity window |
| `usage_limit` | Optional total uses |
| `per_phone_limit` | Optional uses per phone number |
| `active` | On or off |

- The discount applies to the **subtotal only**, never to delivery.
- Validated on the server when Apply is clicked **and again when the order is placed**. The browser only shows the result.
- A use is counted when the order is placed and given back when the order is cancelled.
- Wrong codes are rate limited per IP (10 unknown or expired codes per 10 minutes, a setting), so codes cannot be guessed. A valid code never counts, so changing quantity or area with a coupon applied is never limited.
- Messages: "Coupon applied", "Invalid or expired coupon", "Minimum order ৳X required".
- Admin screen: create, edit, disable coupons (Admin and System Admin). Gift vouchers are dropped.

## 8. Summary, terms, Place Order

One summary for every method: **Subtotal, Delivery charge, Coupon discount (only if applied), Total.** For bKash and bank add "Pay now" (the total); for COD add "Due on delivery" (the total).

- **One** terms checkbox: "I have read and agree to the Terms and Conditions, Privacy Policy and Refund and Return Policy", with links to `/terms`, `/privacy`, `/return-refund` (open in a new tab). Place Order stays disabled until it is ticked.
- **Place Order** locks as soon as it is clicked and shows a spinner. The form generates an **idempotency key** once per checkout attempt, so a double click or a retry can never create two orders.
- On success the server returns the order number and the browser goes to `/order/TT-…` (TRACK-ORDER.md). The cart lines that were ordered are removed from the cart store (not the whole cart when the order came from Buy Now).
- On failure it shows the reason next to the field or at the top (price changed, out of stock, coupon no longer valid) and keeps what the customer typed.

## 9. Placing the order, order number and fraud checks

**`placeOrder` does this in order:**
1. Validate the input with Zod. Reject honeypot or too-fast submissions (below).
2. Only when `checkout.turnstile_enabled` is on (off by default, decided Oct 21): verify the Cloudflare Turnstile token (invisible mode) with Cloudflare, server-side.
3. Call one Postgres function, `place_order(...)` (`supabase/README.md`), which in a **single transaction**: returns the existing order for a repeated idempotency key, checks the blocklist and the per-phone and per-IP limits, recomputes prices, delivery and coupon with `quote_order` (never trusting the browser; a different `expected_total` raises `price_changed`), finds or creates the staff-only customer record, generates the order number, creates the order and its items (copying name, size, SKU and price), takes the stock atomically, records the coupon use and the first status-history row, and returns the order number.
4. The on-screen preview (`server/quote.ts`) calls the same `quote_order` function, so preview and order can never disagree.
5. Map the function's error code to a message (list in `supabase/README.md`).
6. Order confirmation email, only if the customer gave an email: `after(() => sendOrderConfirmation(orderNumber))` from `src/features/orders/server/sendOrderConfirmation.ts` (Brevo HTTP API, `SPEC.md` section 16). It reads the saved order, skips when the Settings switch is off or there is no Brevo key, and records the outcome on the order. A duplicate (idempotent) result sends nothing.
7. Staff alert: `after(() => notifyNewOrder(orderNumber))` from `src/features/admin/alerts/server/push.ts` (`ADMIN.md` section 4.2). `after()` runs once the response is sent, so checkout never waits for the push; a duplicate (idempotent) result sends nothing.

**Order number:** `TT-` plus 12 digits, e.g. `TT-482916037524`.
- Generated inside `place_order` with a cryptographically secure random source (not `Math.random`), never sequential.
- The `order_number` column has a **unique constraint**. If an insert hits it (a collision, or two orders at the same moment), the function generates a new number and retries, up to 5 times. The database, not the application, guarantees no two orders share a number.
- A separate internal sequential id exists for admins and the ERP. It is never shown to customers.

**Fake orders and fake data (free, no lag):**

| Layer | Rule |
| --- | --- |
| Turnstile | **Off by default (decided Oct 21):** Turnstile guards the admin login only. With `checkout.turnstile_enabled` off (migration `20261021000300`), the checkout page loads no Turnstile script, sends no token check and does not flag orders; the honeypot, fill time, limits and blocklist still apply. Staff can switch it on in Settings if bots appear; it then needs `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in the shop project (without both it stays off), and a failed check stops the order. Test it in the Facebook and Instagram in-app browsers before relying on it (`SPEC.md` section 18) |
| Honeypot | Hidden form field that humans never fill. Filled means reject silently |
| Minimum fill time | Submissions faster than 3 seconds after the form loaded are rejected |
| Validation | Strict Zod rules (section 4). Server recalculates everything |
| Rate limits | Per IP and per phone: a small number of orders per day. Values live in settings, start strict and loosen |
| Blocklist | `blocked_contacts` table (phone or IP). Checked first. Admins add from the order screen with one click |
| Pending Confirmation | Every order starts unconfirmed; an Admin phones to confirm before packing |
| Repeat offenders | The admin order screen shows "N other orders from this phone or IP in 24 h" and "N cancelled or returned before" |
| Stock | Cancelling a fake order restores stock automatically (SPEC section 10). Unpaid bKash and bank orders expire after 24 hours (`ADMIN.md` section 6) |

- IP address and phone are stored as indexed columns on the order. The checks are single indexed lookups, **run only when an order is placed**, never on page views, so customers feel no delay.
- **No device fingerprinting and no device-ID cookie** (decided). Do not add fingerprinting libraries.
- Order data (name, phone, address) is only written by `place_order`; there is no public insert policy on the tables.

**Meta Pixel and Google Analytics** (wired Oct 22: `src/features/analytics`, Content-Security-Policy in `src/lib/csp.ts`):
- `InitiateCheckout` fires when `/checkout` opens with items.
- `Purchase` fires **once, on the order page, only after the server created the order** (never on button click). Use the order number as the event id so it is not counted twice, and keep a per-order flag in localStorage so refreshing does not repeat it. Value and currency come from the saved order.
- Never send raw phone or email in custom events.
- A real person can still place a fake order, so the pixel can still count one. The clean fix is phase 2: the Meta Conversions API, sending `Purchase` from the server only when an Admin sets the order to Confirmed.

## 10. Acceptance checks

- [ ] Guests: details prefilled from the browser; from part C also the login prompt. Logged in: profile prefill (part A), saved-address buttons (part C).
- [ ] District filters Area/Thana; delivery charge appears only after both are chosen.
- [ ] The charge shown equals the server's charge; changing zone data changes it without a deploy.
- [ ] Phone formats `01…`, `8801…`, `+8801…` all normalise; invalid numbers are rejected on the client and the server.
- [ ] Coupon rules (min order, expiry, limits) enforced on Apply and again on Place Order.
- [ ] Place Order is disabled until terms are ticked and every line is valid.
- [ ] Double click or retry creates one order only.
- [ ] Two simultaneous orders for the last unit: one succeeds, one gets "out of stock".
- [ ] Forcing a duplicate order number in a test results in a retry with a new number, not an error.
- [ ] Honeypot, fast-submit, blocklist and rate-limit rejections work.
- [ ] `Purchase` pixel fires once per real order and not on refresh.
- [ ] Prices in the browser cannot be altered to change what is charged.
- [ ] Mobile: single column, sticky total bar, no horizontal scroll.

## 11. Open items and assumptions

- [ ] **Delivery zones:** placeholders are Inside Dhaka city ৳100 and Outside Dhaka city ৳180 (section 5). Confirm the real prices, which Dhaka thanas count as "city", and any free-over amount before launch.
- [ ] **bKash and bank details:** placeholders in section 6. Replace with real details before launch.
- Assumption: coupons apply to the subtotal after sale prices, one per order.
- Assumption: no advance payment plans at launch (section 6).
- Assumption: rate limit starts at 3 orders per phone and 5 per IP per day.
- Decided Oct 14: unpaid bKash or bank orders (no TrxID sent) are cancelled automatically after 24 hours, a setting, restoring stock and the coupon use (`SPEC.md` section 10, `ADMIN.md` section 6).
- Assumption: the terms checkbox is one shared box for every method.
