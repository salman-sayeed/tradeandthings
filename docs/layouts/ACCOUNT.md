# Account pages layout and rules

Last updated: 2026-11-12. Read `CLAUDE.md`, `docs/SPEC.md` (sections 5, 6, 8, 10, 17), `docs/layouts/AUTH.md`, `docs/layouts/CHECKOUT.md`, `docs/layouts/TRACK-ORDER.md` and `docs/DESIGN-TOKENS.md` first. Proposed by the AI from the part C task; the owner answered the first open questions on Nov 12 (merged below). Items still open are in section 11.

> **Customer accounts part C** (`SPEC.md` section 17): `/account` with the order list, profile and saved addresses, account deletion, plus logged-in checkout with the saved-address buttons and the guest login prompt. Parts A (built) and B (Google, `/complete-profile`, release phone) are in `AUTH.md`. **Guest checkout stays**: an account is never required, and guest orders are **never** shown in an account, even with the same phone or email (`SPEC.md` section 8).

## 1. Decisions in one place

| Topic | Decision |
| --- | --- |
| Routes | `/account` (overview), `/account/orders`, `/account/profile`, `/account/addresses`. In `app/(shop)/account/`, with the shop navbar and footer |
| Rendering | Every route **dynamic, `noindex`, never cached**. The session is read in each **page**, never in `account/layout.tsx` (rule 6) |
| Logged out | Any `/account/*` page redirects to `/login?next=<that path>` |
| After login or register | `/account` when there is no `next` (replaces "until part C: `/`" in `AUTH.md` sections 4 and 5) |
| Which orders | Only orders with `orders.user_id` = the logged-in user. Never matched by phone or email |
| Opening an order | The existing order page `/order/TT-…` (section 4). The link stays unguessable; the owner skips the phone prompt |
| Profile picture | **None** (owner). Everyone gets the same default avatar icon |
| Name | Editable |
| Email | **Cannot be changed** (owner). Shown read-only |
| Phone change | **A request, verified by staff** (owner): an Admin or System Admin calls the new number and approves it. No OTP (section 5) |
| Saved addresses | At most **2**, each with a name the customer chooses ("Home", "Office"). New table `customer_addresses` (section 6) |
| Checkout logged in | Saved addresses appear as buttons; one click fills the form. The server still recalculates everything (section 7) |
| Checkout guests | The login prompt is shown (owner: try it, remove later if not liked). Nothing else changes |
| Delete account | **Self-service** (owner). The login ends, but the data is **kept with a deleted flag** for fraud and police requests (section 8). Mentioned in the Privacy Policy |
| Staff | Never use these pages. A login with no active `profiles` row is treated as logged out |
| Not in part C | Google login (part B), wishlist, reviews (section 10) |

## 2. Code structure

```
src/features/account/
  components/
    AccountNav.tsx          client: side menu / tab row, active item from usePathname
    AccountAvatar.tsx       the default avatar (lucide CircleUserRound in a circle)
    AccountOverview.tsx     greeting, profile summary, recent orders, section links
    OrderList.tsx  OrderRow.tsx  StatusBadge.tsx  PaymentStateBadge.tsx
    ProfileForm.tsx         client: name (email read-only)
    PhoneChangeCard.tsx     client: current phone, request form or pending state
    PasswordForm.tsx        client: current + new + confirm
    DeleteAccountCard.tsx   client: danger card + confirm dialog
    AddressList.tsx  AddressCard.tsx  AddressForm.tsx (client)
    EmptyState.tsx
  server/
    session.ts              requireCustomer(): active profile or redirect to /login?next=
    orders.ts               account_orders / account_order
    profile.ts              updateName, changePassword (actions)
    phoneChange.ts          request / cancel a phone change (actions)
    deleteAccount.ts        the delete action (section 8)
    addresses.ts            list, save, delete, setDefault (actions)
  schemas.ts                Zod: name, phone request, password change, address (reuses checkout's shipping rules)
  README.md
src/app/(shop)/account/layout.tsx          static: heading + AccountNav + children. No session
src/app/(shop)/account/page.tsx            and orders/, profile/, addresses/ pages
src/app/api/account/order/route.ts         GET ?number=, no-store (section 4)
src/features/checkout/components/SavedAddressPicker.tsx, LoginPrompt.tsx   (section 7)
```

Components get plain typed props; every Supabase call lives in `server/`. The district and area dropdowns are the checkout ones (`features/checkout/server/deliveryZones.ts`), not a copy.

## 3. Layout and navigation

**Desktop (from 1024 px):** side menu about 240 px on the left, content on the right.

```
Home > My account
My account
┌──────────────────┬───────────────────────────────────────────────┐
│  (◯) Salman      │ Hello, Salman                                 │
│ ▸ Overview       │ ┌───────────────────────────────────────────┐ │
│   My orders      │ │ (◯) Salman Sayeed                         │ │
│   Addresses      │ │     01*****995 · s@mail.com [Edit profile]│ │
│   Profile        │ └───────────────────────────────────────────┘ │
│ ───────────      │ Recent orders                     [See all ›] │
│   Log out        │  [img] TT-482916037524  12 Nov  ৳2,300 [Placed]│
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
│ (◯) Salman Sayeed           │
│     01*****995 · s@mail.com │
│     [Edit profile]          │
└─────────────────────────────┘
Recent orders          See all ›
[img] TT-4829…  12 Nov
      ৳2,300  [Placed] [Send TrxID]
[ Addresses › ] [ Profile › ]
[ Log out ]
```

- **Avatar (`AccountAvatar`):** lucide `CircleUserRound` in a `--color-bg-subtle` circle, same for everyone; no upload anywhere. The navbar profile card already uses a fixed icon (`NAVBAR.md`).
- Menu icons (lucide): `LayoutDashboard`, `Package`, `MapPin`, `UserRound`, `LogOut`. Active item: `--color-neutral-subtle` background and bold text.
- **Overview:** greeting with the first word of `full_name`; profile summary (avatar, name, masked phone, email) with **Edit profile**; a "Phone change waiting for verification" line when a request is pending; the **3** newest orders (rows as section 4) or the empty state; link tiles to the other sections.
- **Navbar (built in part A, changed in C):** `AccountMenu` adds **My account** (`/account`) above Log out; tapping `DrawerProfileCard` goes to `/account`.

## 4. My orders (`/account/orders`)

Newest first (`placed_at desc`), **10 per page**, `?page=N` with Previous / Next and "Page 2 of 5". Each row links to `/order/<number>`.

```
┌──────────────────────────────────────────────────────────────┐
│ [img] TT-482916037524              12 Nov 2026, 4:10 pm      │
│       3 items · ৳2,300       [Order placed]                  │
│       bKash: Send TrxID by 13 Nov, 4:10 pm            ›      │
└──────────────────────────────────────────────────────────────┘
```

- **Thumbnail:** the first line's `image_url` (4:5, 56 px wide); a neutral box when there is none. **Item count** = sum of quantities. **Total:** `orders.total` with `formatPrice`. **Date:** Bangladesh time.
- **Status badge:** customer wording from `features/orders/timeline.ts`. Tints with the `-subtle` badge tokens (`DESIGN-TOKENS.md` section 2) and `--color-text`: neutral (placed, confirmed, packed), success (shipped, delivered), danger (cancelled), warning (returned). The word is always shown.
- **Payment line:** COD "Cash on delivery" (muted); bKash or bank Unpaid "Send TrxID by <deadline>" in `--color-warning`; Awaiting verification "Verifying payment"; Paid "Paid"; Refunded "Refunded"; no line on a cancelled order.
- **Empty state:** lucide `Package`, "You have no orders yet", **Start shopping** (primary, `/`). A muted line: "Orders placed without logging in are not shown here. Track them with your order number and phone." linking `/track-order`.

**Opening an order.** The order page stays the one page for every order and its link stays unguessable. When the browser has no recent-order entry for that number and the `tt-account` marker cookie exists, `OrderPage` first calls `GET /api/account/order?number=…` (no-store). The route calls `account_order(number)`, which returns the same shape as `get_customer_order` **only when `user_id` = `auth.uid()`**. On a match the page opens without the phone prompt; otherwise it shows the phone form as today. Number + phone keeps working for everyone.

## 5. Profile (`/account/profile`)

Cards in the AUTH look (`AuthField`, `SubmitButton`, `FormAlert`), in this order:

**Your details:** avatar, **Full name** (editable, 2 to 80), **Email** (read-only, muted, with "Email cannot be changed. Contact us if you need help." linking WhatsApp from `config/site.ts`), **Save changes**.

**Phone number** (`PhoneChangeCard`): shows the current phone. **Change phone** opens one field, **New phone number** (normalised, `01[3-9]\d{8}`), and **Send request**.
- The request is checked at once: same number, invalid, or already used by another active account gives the Register message ("This phone number is already used. If it is yours, contact us on WhatsApp.").
- Then the card shows "Waiting for verification: 018…. Our team will call this number to confirm it." with **Cancel request**. **One open request** per account. The current phone stays in use (login, checkout prefill) until approved.
- **Staff** (Admin or System Admin) see open requests in `/admin/customers` (`ADMIN.md` section 4.4), call the new number, then **Approve** or **Reject** with a note. Approve checks uniqueness again and sets the phone; the old number is free at once. Rejected: the card shows "We could not verify 018…" and the note, and the customer may send a new request. Both are audit-logged.
- Past orders never change: each order keeps its own phone copy, and `customers` (staff record by phone) is unchanged. The release-phone tool (`AUTH.md` section 9) still covers squatting at Register; since part B it sits on the same staff screen as these requests ("Phone numbers"), and a release cancels the account's open request.
- An account without a phone (new Google user, or released) never reaches this card: every `/account` page sends it to `/complete-profile` first (`request_phone_change` also refuses with `phone_required`).

**Change password:** Current password, New password, Confirm (all `PasswordInput`), **Update password**. New: 8 to 32, never trimmed, must differ. The server verifies the current one by signing in with it (rate limited, bucket `password_change`, 5 failures per 10 minutes per user and per IP), updates it and signs out **other** sessions. Wrong: "Current password is incorrect." A Google-only account (part B, built) sees "You signed in with Google. To set a password, use Forgot password with <email>." above this form and above Delete account (both need the current password).

**Delete account** (danger card, `--color-danger` outline button) — section 8.

## 6. Saved addresses (`/account/addresses`)

Cards, default first. Up to **2** (owner); at 2 the **Add address** button is replaced by "You can save up to 2 addresses. Delete or edit one."

```
┌───────────────────────────────┐ ┌───────────────────────────────┐
│ Home               [Default]  │ │ Office                        │
│ Salman Sayeed · 01712345995   │ │ Salman Sayeed · 01812345678   │
│ E Block, Road 3, Lalmatia     │ │ (no street address)           │
│ Mohammadpur, Dhaka            │ │ Motijheel, Dhaka              │
│ [Edit] [Delete]               │ │ [Set default] [Edit] [Delete] │
└───────────────────────────────┘ └───────────────────────────────┘
```

Two columns from 768 px, one on phones. The form opens as a modal on desktop and a bottom sheet on phones (`components/ui`).

| Field | Rule |
| --- | --- |
| Address name | **Required**, any text the customer chooses, 1 to 30 characters, placeholder "Home, Office…". Unique per account (case-insensitive) |
| Full name, Phone, District, Area / Thana | Required, exactly as checkout (`CHECKOUT.md` section 4). The phone may differ from the profile phone and needs no verification (it is per delivery) |
| Address | **Optional** (since Oct 24), at most 1000 characters, empty stored as `null` |
| Set as default | Checkbox. The first address is default automatically |

- **Delete** asks "Delete this address?". Deleting the default makes the other one the default. Past orders are unaffected (they hold copies).

## 7. Checkout

**Logged in, with saved addresses:** a row of address buttons above the shipping form, one per address (its name, and district under it), plus **+ New address**:

```
Shipping address
[ Home ✓    ] [ Office    ] [ + New address ]
  Mohammadpur   Motijheel
Full name *   Phone *   Email
District *    Area/Thana *
Address
[ ] Save this address as [ Home… ]       (only with "New address" and fewer than 2 saved)
Order note
```

- One click fills name, phone, district, area and address; the email comes from the profile (part A). The **default is selected** on load. Fields stay editable; edits change this order only.
- **+ New address** clears the address fields (name and phone go back to the profile) and shows **Save this address** with the name field. With no saved address there are no buttons, the part A prefill applies, and **Save this address** shows.
- **The server trusts nothing new:** the browser sends the plain fields, never an address id or a charge. `quote_order` recalculates delivery on every pick; `place_order` validates as for a guest.
- **Saving** happens after `place_order` succeeds, with the customer client (RLS). A failure (limit reached in another tab) never fails the order.

**Guests:** `LoginPrompt` above the two columns: "Have an account? Log in or register to use your saved addresses." with **Login** and **Register** (links with `next=/checkout`, keeping Buy Now's query). The cart is in the browser, so it survives login. It is one line in the checkout page, so removing it later is a one-line change (owner: trial). Nothing else changes for guests.

## 8. Delete account (kept, not erased)

**Why kept (owner):** fraud happens, and the shop must be able to give police or other officials the details behind an order. So deleting an account **ends the login and hides the history from the customer, but erases nothing.** The data is kept **forever**; the Privacy Policy says so, for legal compliance in Bangladesh. **A deleted account is never restored**, not even on request: the customer registers again and starts fresh.

**Flow:** Profile > **Delete my account** opens a confirm dialog: "Your account will be closed and you will be logged out. We keep your orders and details as described in our Privacy Policy, for legal and fraud-prevention reasons. If you register again, your old orders will not appear." (link `/privacy`). Fields: **Current password** and a checkbox "I understand". Button **Delete my account** (danger). A Google-only account (part B) types `DELETE` instead of a password.

**What the server does** (`deleteAccount.ts`, then the server-only function `close_customer_account`):
1. Sets `profiles.deleted_at = now()` and copies the login email into `profiles.deleted_email`. Name, phone, addresses and orders (`orders.user_id`) stay as they are. Open phone requests are cancelled.
2. Through the admin API: changes the auth email to `deleted-<user_id>@deleted.invalid`, bans the user, and signs out every session. **The auth user is never deleted**, because `profiles` cascades on delete.
3. Writes the audit log (who, when) and goes to `/account-deleted` (a static page: "Your account has been deleted", Continue shopping).

**Registering again** with the same phone or email works: a new user and profile, **no old history**. The phone unique index applies only to active profiles (`where deleted_at is null`); `create_customer_profile`, `customer_phone_taken` and `customer_login_email` ignore deleted profiles. **Staff** see a **Deleted account** tag on those orders and in `/admin/customers` (`ADMIN.md` section 4.4), with the kept name, phone and email.

## 9. Migration, caching and security

**Migration `..._account_pages.sql`:**
- `profiles`: add `deleted_at`, `deleted_email`; the own-row update policy narrows to `full_name` only (phone changes go through `review_phone_change`, email is fixed); replace the phone unique constraint with a partial unique index on active profiles; update the three lookup functions above. Staff read access to profiles (Admin with 2FA) for the customers screen.
- `customer_addresses`: `id`, `user_id` (references `profiles`, on delete cascade), `label` (1 to 30), `full_name`, `phone`, `district_id`, `area_id`, `address` (null, ≤ 1000), `is_default`, timestamps. Unique `(user_id, lower(label))`; one default per user (partial unique index); trigger: at most 2 rows (`address_limit`), area in district (`invalid_area`), phone normalised. **RLS:** own rows only for select, insert, update, delete; no anon, no staff policy.
- `phone_change_requests`: `id`, `user_id`, `new_phone`, `status` (pending, approved, rejected, cancelled), `note`, `reviewed_by`, timestamps; one pending per user (partial unique index). Customers read their own and cancel through functions; `request_phone_change` (authenticated), `review_phone_change(id, approve, note)` (Admin, aal2, audited).
- Functions: `set_default_address`, `account_orders(p_page)`, `account_order(p_order_number)` (authenticated, security definer, `user_id = auth.uid()`, customer-safe fields only, phone masked; **no select policy on `orders`**), `close_customer_account` (server only).
- Rate limit bucket `password_change`. Tests `tests/database/15_account.test.sql`; README map row; `npm run db:types`.

**Caching and sessions:** `src/proxy.ts` matcher gains `"/account"`, `"/account/:path*"`, `"/api/account/:path*"`; `CUSTOMER_PATHS` gains `"/account"`, `"/api/account"`. `account/layout.tsx` reads nothing; each page calls `requireCustomer()`. `noindex`, out of the sitemap, disallowed in `robots.txt`.

**Security:** customers see only their own profile, addresses, phone requests and orders (tests try another user's address id and order number, and a guest order with the same phone). Staff sessions use another cookie and have no profile, so they are sent to `/login`; the admin project answers 404 for `/account`. Zod on client and server; the user id always comes from the session.

## 10. Acceptance checks

- [ ] Logged out, `/account/orders` redirects to login and back; login without `next` lands on `/account`.
- [ ] A guest order with the account's phone and email never appears in the account.
- [ ] Orders newest first, 10 per page; unpaid bKash shows "Send TrxID by …"; own order opens without the phone prompt, another user's asks for it.
- [ ] Email cannot be changed by the form or by calling the API directly.
- [ ] A phone request does not change the phone until staff approve; a taken number is refused at request and again at approval.
- [ ] A 3rd address is refused by the database; labels are unique per account; deleting the default promotes the other.
- [ ] Checkout: clicking an address fills the form and the server's delivery charge; guests see the login prompt and nothing else new.
- [ ] Delete account: login refused afterwards, data and orders still visible to staff with the Deleted tag; registering again with the same phone and email works and shows no old orders.
- [ ] Every `/account` page `noindex` and uncached; phone profile one column, no horizontal scroll.

**Out of part C:** Google login, `/complete-profile`, release phone (part B); wishlist (dropped); reviews (Phase 2); linking guest orders, online cancel, reorder, account cart, profile pictures.

## 11. Open questions for the owner

None open. Answered Nov 12 (owner): a deleted account's data is kept **forever**, stated in the Privacy Policy as required for legal compliance in Bangladesh; a deleted account is **never restored**, the customer registers again and starts fresh (section 8).
- Assumption: overview shows the 3 newest orders; the default saved address is selected at checkout.
- Assumption: new phone requests send no push alert to staff; they appear as a count on `/admin/customers`.
