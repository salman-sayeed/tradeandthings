# Account pages layout and rules

Last updated: 2026-11-12. Read `CLAUDE.md`, `docs/SPEC.md` (sections 5, 6, 8, 10, 17), `docs/layouts/AUTH.md`, `docs/layouts/CHECKOUT.md`, `docs/layouts/TRACK-ORDER.md` and `docs/DESIGN-TOKENS.md` first. Proposed by the AI from the part C task (Nov 12); items not yet confirmed by the owner are in section 11.

> **Customer accounts part C** (`SPEC.md` section 17): `/account` with the order list, profile and saved addresses, plus logged-in checkout with a saved-address picker. Parts A (built) and B (Google, `/complete-profile`, release phone) are in `AUTH.md`. **Guest checkout stays exactly as it is**, and guest orders are **never** shown in an account, even with the same phone or email (`SPEC.md` section 8: no automatic linking).

## 1. Decisions in one place

| Topic | Decision |
| --- | --- |
| Routes | `/account` (overview), `/account/orders`, `/account/profile`, `/account/addresses`. All in `app/(shop)/account/`, with the shop navbar and footer |
| Rendering | Every route **dynamic, `noindex`, never cached**. The session is read in each **page**, never in `account/layout.tsx` (rule 6) |
| Logged out | Any `/account/*` page redirects to `/login?next=<that path>` |
| After login or register | `/account` when there is no `next` (replaces "until part C: `/`" in `AUTH.md` sections 4 and 5) |
| Which orders | Only orders with `orders.user_id` = the logged-in user. Never matched by phone or email |
| Opening an order | The existing order page `/order/TT-…` (section 4). The link stays unguessable; the owner skips the phone prompt |
| Saved addresses | New table `customer_addresses`, at most **5** per account, one default, same fields as checkout (section 6) |
| Checkout logged in | Picker above the form, default preselected; the server still recalculates everything (section 7) |
| Profile | Name, email, phone editable; password change needs the current password (section 5) |
| Email change | No verification email (same rule as Register, `AUTH.md` section 1). Needs the current password |
| Navigation | Side menu from 1024 px; a scrollable tab row on phones (section 3) |
| Staff | Never use these pages. A login with no `profiles` row is treated as logged out |
| Not in part C | Google login (part B), account deletion, wishlist, reviews (section 10) |

## 2. Code structure

```
src/features/account/
  components/
    AccountNav.tsx          client: side menu / tab row, active item from usePathname
    AccountOverview.tsx     greeting, profile summary, recent orders, section links
    OrderList.tsx           list + pagination
    OrderRow.tsx            one order row
    StatusBadge.tsx         order status in customer wording
    PaymentStateBadge.tsx   payment line (section 4)
    ProfileForm.tsx         client: name, email, phone
    PasswordForm.tsx        client: current + new + confirm
    AddressList.tsx         cards + "Add address"
    AddressCard.tsx
    AddressForm.tsx         client: shared with checkout's district/area dropdowns
    EmptyState.tsx          icon, text, link
  server/
    session.ts              requireCustomer(): profile or redirect to /login?next=
    orders.ts               account_orders / account_order RPC calls
    profile.ts              updateProfile, changePassword (actions)
    addresses.ts            list, save, delete, setDefault (actions)
  schemas.ts                Zod: profile, password change, address (address reuses checkout's shipping rules)
  README.md
src/app/(shop)/account/layout.tsx          static: heading + AccountNav + children. No session
src/app/(shop)/account/page.tsx            and orders/, profile/, addresses/ pages
src/app/api/account/order/route.ts         GET ?number=, no-store (section 4)
src/features/checkout/components/SavedAddressPicker.tsx   (section 7)
```

Components get plain typed props; every Supabase call lives in `server/`. The district and area dropdowns are the checkout ones (`features/checkout/server/deliveryZones.ts`), not a copy.

## 3. Layout and navigation

**Desktop (from 1024 px):** side menu about 240 px on the left, content on the right. Container as the shop.

```
Home > My account
My account
┌──────────────────┬───────────────────────────────────────────────┐
│ ▸ Overview       │ Hello, Salman                                 │
│   My orders      │ ┌───────────────────────────────────────────┐ │
│   Addresses      │ │ Salman Sayeed · 01*****995 · s@mail.com   │ │
│   Profile        │ │                              [Edit profile]│ │
│ ───────────      │ └───────────────────────────────────────────┘ │
│   Log out        │ Recent orders                     [See all ›] │
│                  │  [img] TT-482916037524  12 Nov  ৳2,300 [Placed]│
│                  │  [img] TT-118204957731  02 Nov  ৳1,180 [Delivered]
│                  │ ┌────────────┐ ┌────────────┐ ┌────────────┐  │
│                  │ │ My orders  │ │ Addresses  │ │ Profile    │  │
│                  │ └────────────┘ └────────────┘ └────────────┘  │
└──────────────────┴───────────────────────────────────────────────┘
```

**Phone (below 1024 px):** one column. Under the heading, a horizontally scrollable **tab row** (Overview, My orders, Addresses, Profile), active tab underlined in `--color-accent`. **Log out** sits at the bottom of the overview (and stays in the navbar drawer). No horizontal page scroll.

```
Home > My account
My account
[Overview][My orders][Addresses][Profile] →
Hello, Salman
┌─────────────────────────────┐
│ Salman Sayeed               │
│ 01*****995 · s@mail.com     │
│ [Edit profile]              │
└─────────────────────────────┘
Recent orders          See all ›
[img] TT-4829…  12 Nov
      ৳2,300  [Placed] [Send TrxID]
[ Addresses › ] [ Profile › ]
[ Log out ]
```

- Menu icons (lucide): `LayoutDashboard`, `Package`, `MapPin`, `UserRound`, `LogOut`. Active item: `--color-neutral-subtle` background and bold text.
- **Overview:** greeting with the first word of `full_name`; profile summary (name, masked phone, email) with **Edit profile**; the **3** newest orders (rows as section 4) or the empty state; link tiles to the other sections.
- **Navbar (built in part A, changed in C):** `AccountMenu` adds **My account** (`/account`) above Log out; tapping `DrawerProfileCard` goes to `/account` (`NAVBAR.md`). Log out stays the part A action and goes to `/`.

## 4. My orders (`/account/orders`)

Newest first (`placed_at desc`), **10 per page**, `?page=N` with Previous / Next and "Page 2 of 5". Each row is a link to `/order/<number>`.

```
┌──────────────────────────────────────────────────────────────┐
│ [img] TT-482916037524              12 Nov 2026, 4:10 pm      │
│       3 items · ৳2,300       [Order placed]                  │
│       bKash: Send TrxID by 13 Nov, 4:10 pm            ›      │
└──────────────────────────────────────────────────────────────┘
```

- **Thumbnail:** the first line's `image_url` (4:5, 56 px wide); a neutral box when there is none. **Item count** = sum of quantities ("1 item", "3 items").
- **Total:** `orders.total` with `formatPrice`. **Date:** Bangladesh time.
- **Status badge:** customer wording from `features/orders/timeline.ts` (Order placed, Confirmed, Packed, Shipped, Delivered, Cancelled, Returned). Tints: neutral (placed, confirmed, packed), success (shipped, delivered), danger (cancelled), warning (returned), using the `-subtle` badge tokens (`DESIGN-TOKENS.md` section 2) with `--color-text`. Never colour alone: the word is always shown.
- **Payment line (`PaymentStateBadge`):**

| Order | Shows |
| --- | --- |
| COD | "Cash on delivery" (muted text) |
| bKash or bank, Unpaid, with a deadline | "Send TrxID by <deadline>" in `--color-warning`, so the customer knows to open the order |
| Awaiting verification | "Verifying payment" |
| Paid | "Paid" |
| Refunded | "Refunded" |
| Cancelled order | no payment line |

- **Empty state:** lucide `Package`, "You have no orders yet", **Start shopping** (primary button, `/`). Guest orders placed before registering are not listed; a short muted line says "Orders placed without logging in are not shown here. Track them with your order number and phone." linking `/track-order`.

**Opening an order.** The order page stays the one page for every order; its `TT-` + 12 random digits link stays unguessable. When the browser has no recent-order entry for that number and the `tt-account` marker cookie exists, `OrderPage` first calls `GET /api/account/order?number=…` (no-store). That route reads the customer session and calls `account_order(number)`, which returns the same shape as `get_customer_order` **only when `user_id` = `auth.uid()`**. On a match the page opens without the phone prompt; otherwise it falls back to the phone form exactly as today. The number + phone path keeps working for everyone (guest and account orders alike), so nothing is lost when logged out.

## 5. Profile (`/account/profile`)

Two cards in the AUTH look (`AuthField` inputs with icons, `SubmitButton`, `FormAlert`).

**Your details:** Full name, Email, Phone, **Save changes**.
- Same rules as Register (`AUTH.md` section 5): name 2 to 80, email lower case, phone normalised to `01[3-9]\d{8}`.
- **Phone unique:** the `profiles.phone` unique index decides. Taken: the Register message, "This phone number is already used. If it is yours, contact us on WhatsApp." The System Admin release-phone tool (`AUTH.md` section 9, part B) covers a number squatted this way too.
- Changing the phone **frees the old number at once** (anyone may register it) and never touches past orders: each order keeps its own phone copy, and `customers` (staff record by phone) is unchanged.
- **Email** lives in Supabase Auth, not `profiles`. Changing email or phone needs **Current password** (a field that appears when either changes). The server checks it, then sets the email with the admin API (`email_confirm: true`, no verification mail, as Register). Email taken: "This email is already registered." The new email works for login and password reset at once.
- Success: "Saved" inline. The navbar picks up the new name on the next load.

**Change password:** Current password, New password, Confirm new password (all `PasswordInput`), **Update password**.
- New: 8 to 32 characters, never trimmed, must differ from the current one.
- The server verifies the current password by signing in with it (rate limited, bucket `password_change`, 5 failures per 10 minutes per user and per IP), then updates the password and signs out **other** sessions (scope `others`). This session stays.
- Wrong current password: "Current password is incorrect." A Google-only account (part B) has no password: it sees "Set a password via Forgot password" instead of this card.

## 6. Saved addresses (`/account/addresses`)

Cards, default first, then newest. Up to **5**; at 5 the **Add address** button is replaced by "You can save up to 5 addresses. Delete one to add another."

```
┌───────────────────────────────┐ ┌───────────────────────────────┐
│ Salman Sayeed      [Default]  │ │ Amma                          │
│ 01712345995                   │ │ 01812345678                   │
│ E Block, Road 3, Lalmatia     │ │ (no street address)           │
│ Mohammadpur, Dhaka            │ │ Sadar, Cumilla                │
│ [Edit] [Delete]               │ │ [Set default] [Edit] [Delete] │
└───────────────────────────────┘ └───────────────────────────────┘
[ + Add address ]
```

Two columns from 768 px, one on phones. The form opens as a modal on desktop and a bottom sheet on phones (`components/ui`).

| Field | Rule (exactly as checkout, `CHECKOUT.md` section 4) |
| --- | --- |
| Full name | Required, 2 to 80, same character rule |
| Phone | Required, normalised; may differ from the profile phone (gifts, family) |
| District | Required, the 64 districts |
| Area / Thana | Required, filtered to the district |
| Address | **Optional** (since Oct 24), at most 1000 characters, empty stored as `null` |
| Set as default | Checkbox. The first address is default automatically |

- No email and no order note: the email comes from the profile, the note is per order.
- **Delete** asks "Delete this address?" (confirm). Deleting the default makes the newest remaining one the default. Past orders are unaffected (they hold copies).

**Migration `..._account_addresses.sql`:**
- Table `customer_addresses`: `id uuid pk`, `user_id uuid not null references profiles(user_id) on delete cascade`, `full_name`, `phone` (checks as `orders`), `district_id`, `area_id` (FKs to `districts`, `areas`), `address text null` (≤ 1000), `is_default boolean`, `created_at`, `updated_at`.
- Partial unique index: one `is_default` per `user_id`. Trigger: at most 5 rows per user (`address_limit`); `area_id` must belong to `district_id` (`invalid_area`); phone normalised with `private.normalize_phone`.
- **RLS:** select, insert, update, delete for `authenticated` only where `user_id = auth.uid()` (insert `with check` the same). No anon access, no staff policy.
- `set_default_address(p_id)` (authenticated, own row): clears the old default and sets the new one in one transaction. Delete promotion runs in a trigger.
- `account_orders(p_page int)` and `account_order(p_order_number text)` (authenticated, security definer): filter `user_id = auth.uid()`, return only customer-safe fields (no IP, admin note, risk, email status), phone masked. **No select policy is added on `orders`**: shoppers still never read order tables directly.
- Rate limit bucket `password_change` (10 minutes) and its settings.
- Tests `tests/database/15_account.test.sql`; README map row; `npm run db:types`.

## 7. Checkout when logged in

Guests see **no change**. For a logged-in customer with saved addresses, `SavedAddressPicker` sits at the top of "Shipping address":

```
Shipping address
( • ) Salman Sayeed · Mohammadpur, Dhaka        [Default]
(   ) Amma · Sadar, Cumilla
(   ) Use a new address
──────────────
Full name *   Phone *   Email
District *    Area/Thana *
Address
[ ] Save this address to my account        (only with "Use a new address")
Order note
```

- The **default is preselected** and fills name, phone, district, area and address; the email still comes from the profile (part A). Fields stay editable; editing a picked address changes this order only.
- **Use a new address** clears the address fields (name and phone go back to the profile values) and shows **Save this address**. Hidden at 5 saved addresses, with the "up to 5" line.
- No saved addresses: no picker; the part A prefill applies and **Save this address** shows (checked by default, assumption in section 11).
- **Server unchanged in what it trusts:** the browser still sends the plain fields, never an address id or a charge. `quote_order` recalculates delivery from district and area on every pick, and `place_order` validates as for a guest. Changing the pick refreshes the quote like changing the area.
- **Saving:** after `place_order` succeeds, `placeOrder` inserts the address with the customer client (RLS). A failure there (limit reached in another tab) never fails the order; it is ignored.
- Data: the checkout page (dynamic, may read the session) loads the user's addresses with the profile.

## 8. Caching, sessions and security

- `src/proxy.ts` matcher gains `"/account"`, `"/account/:path*"` and `"/api/account/:path*"`; `CUSTOMER_PATHS` in `src/lib/app-mode.ts` gains `"/account"` and `"/api/account"` (they must stay in step). Only these paths refresh the customer cookie `sb-tt-customer`; cached pages never do.
- `account/layout.tsx` is static and reads nothing; each page calls `requireCustomer()`. `metadata.robots = noindex`; `/account` is left out of the sitemap and disallowed in `robots.txt`.
- **RLS:** a customer reads and updates only their own `profiles` row, only their own `customer_addresses`, and orders only through the two `account_*` functions keyed on `auth.uid()`. Tests try another user's address id, another user's order number, and a guest order with the same phone: all must return nothing.
- **Staff never use these pages:** the staff session is a different cookie, and a login without a `profiles` row (staff, or a half-made account) is redirected to `/login`. The admin project answers 404 for `/account`.
- Every action: Zod on client and server, the session user id from the server (never from the form), generic errors.

## 9. Acceptance checks

- [ ] Logged out, `/account/orders` redirects to `/login?next=/account/orders`, and lands back there after login. Login without `next` lands on `/account`.
- [ ] A guest order with the account's phone and email never appears in the account.
- [ ] Orders list is newest first, 10 per page; unpaid bKash shows "Send TrxID by …"; empty state links to shopping.
- [ ] An own order opens from the list without the phone prompt in a fresh browser; another user's order number asks for the phone.
- [ ] A taken phone or email gives the Register message; the old phone can be registered by someone else after a change.
- [ ] Wrong current password is refused and rate limited; a password change keeps this session and ends the others.
- [ ] A 6th address is refused by the database, not only by the button; deleting the default promotes another.
- [ ] Checkout: default address preselected; switching addresses updates the delivery charge from the server; tampering with the charge changes nothing; guests see the old checkout.
- [ ] "Save this address" saves once, only after the order is placed.
- [ ] Every `/account` page is `noindex`, not cached, and its HTML differs per user only because it is dynamic (no shared cache entry).
- [ ] Phone profile (`SPEC.md` section 3): one column, tab row scrolls, no horizontal page scroll.

## 10. Out of scope for part C

- **Google login, `/complete-profile`, release phone:** part B (`AUTH.md` sections 6, 7, 9).
- **Deleting the account:** not built. The Privacy page should still tell customers how to ask for deletion (contact the shop) and that order records are kept for accounting (`orders.user_id` becomes null, `on delete set null`). Whether a self-service button is needed is an owner question (section 11).
- **Wishlist** (dropped, `SPEC.md` section 8) and **reviews** (Phase 2).
- Linking guest orders to an account, cancelling an order online, reordering, an account cart, invoices.

## 11. Open questions for the owner

- [ ] **Account deletion:** is "ask us on WhatsApp or email, a System Admin deletes it" enough for launch, or do you want a self-service "Delete my account" button? Who writes the Privacy page line?
- [ ] **Phone changes:** limit how often a customer can change their phone (for example 3 times in 30 days) to slow down number squatting, or no limit?
- [ ] **Email changes:** send a notice to the old address when the email changes (uses the Brevo 300/day quota), or nothing, like Register?
- [ ] **Checkout login prompt for guests** ("Have an account? Login or Register", `CHECKOUT.md` section 2): part of C, or keep guest checkout unchanged as this doc assumes?
- [ ] **Address label** ("Home", "Office"): wanted, or the name line is enough?
- Assumption: overview shows the 3 newest orders.
- Assumption: "Save this address" is ticked by default when the account has no saved address, unticked otherwise.
- Assumption: deleting the default makes the newest remaining address the default.
- Assumption: no "Order again" button at launch.
