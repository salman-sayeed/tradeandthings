# Order page and track order layout

Last updated: 2026-10-14. Read `CLAUDE.md`, `docs/SPEC.md` (sections 8 to 11), `docs/layouts/CHECKOUT.md` and `docs/DESIGN-TOKENS.md` first. The owner's layout notes are the source; decisions made in discussion are merged in. Items not yet confirmed are in section 10.

Scope: the single **order page** `/order/[number]` (it is both the confirmation after checkout and the tracking page) and the **lookup page** `/track-order`. There is no separate confirmation page and no confirmation popup.

## 1. Code structure

```
src/features/orders/
  components/
    TrackLookupForm.tsx      order number + phone fields
    OrderPage.tsx            client: loads the order, lays out the sections
    PlacedBanner.tsx         "Order placed" success banner (just ordered)
    OrderTimeline.tsx        presentational: steps + status banner
    OrderItems.tsx           presentational, locked quantities
    OrderSummary.tsx         presentational: money rows + payment status
    ShippingDetails.tsx      presentational
    PaymentInstructions.tsx  bKash / bank panel + TrxID form (section 5)
  server/
    lookupOrder.ts           number + phone -> order (rate limited)
    submitPayment.ts         customer sends TrxID
  recent-orders.ts           browser helper: localStorage list (built Oct 21: not under server/)
  timeline.ts                steps, customer wording, when the payment panel shows
  schemas.ts
  README.md
src/app/(shop)/track-order/page.tsx
src/app/(shop)/order/[number]/page.tsx     thin, dynamic, noindex
src/app/api/orders/lookup/route.ts  POST, never cached, rate limited
```

Both pages are **dynamic, uncached and `noindex`**. They never read cookies in a layout.

## 2. Finding an order

**Rule: an order is shown only when the order number and the phone number both match.**

- **`/track-order`:** heading "Live order tracking" and "Track your order" with a short line, on the left; on the right a form with **Order number** (`TT-` plus 12 digits, spaces and lowercase accepted and cleaned) and **Phone number** (same normalisation as checkout). Button "Track order". On success it goes to `/order/TT-…`.
- **Right after checkout:** the browser has just received `{number, phone}`, so `/order/[number]` opens straight away with the "Order placed" banner. No phone prompt.
- **Returning to `/order/[number]`:** if the browser's list of recent orders holds that number, it opens directly. Otherwise the page asks for the phone number (same form, number prefilled).
- **Recent orders list:** localStorage, up to 10 entries of `{number, phone, placedAt}`, dropped after 90 days. This is convenience only; the order itself lives in the database. The track page shows "Your recent orders" from it, if any.
- **Logged-in users (Phase 2):** their orders are listed in Account (`/account`) and open without a phone prompt, because the order belongs to their account. Guest orders are **never** shown in or attached to an account by matching the phone (SPEC section 8). In Phase 1 every order is a guest order.
- **Abuse protection:** `/api/orders/lookup` is rate limited per IP: 10 **failed** tries per 10 minutes (setting; successful lookups never count, because many customers share one mobile-network IP) and answers every failure with the same message, "We could not find an order with this number and phone", so nobody can learn which numbers exist.
- Order numbers are `TT-` plus 12 random digits, unique and unguessable (CHECKOUT.md section 9).

## 3. Page layout

```
Home > Track order                          (or Home > Order TT-…)
[ ✓ Order placed. We will call you to confirm.  ]   banner, only right after ordering

Live order tracking            Order TT-482916037524      [Track another]
Track your order

┌─────────────────────────────────┬──────────────────────────────┐
│ Order timeline      [ status ]  │ Order summary                │
│ ┌─────────────────────────────┐ │  Subtotal              ৳2,400│
│ │ ✕ Cancelled                 │ │  Delivery fee           +৳100│
│ │ This order has been cancelled│ │  Coupon discount        −৳200│
│ └─────────────────────────────┘ │  Grand total           ৳2,300│
│ ● 1 Order placed   12 Oct, 4:10 │  Total paid               ৳0 │
│ ○ 2 Confirmed                   │  Amount due            ৳2,300│
│ ○ 3 Packed                      │  Payment status       Unpaid │
│ ○ 4 Shipped                     │                              │
│ ○ 5 Delivered                   │ [ Payment instructions ]     │
│                                 │  (bKash / bank only)         │
│ Products              1 item    │                              │
│  [img] Name  Size M             │ Shipping details             │
│  ৳1,200 × 2          ৳2,400     │  Customer   Salman Sayeed    │
│                                 │  Phone      01*****995       │
│                                 │  Address    E Block, ...     │
│                                 │  District / Area             │
│                                 │  Payment method   COD        │
└─────────────────────────────────┴──────────────────────────────┘
```

Two columns from 1024 px (left about 60 percent). **Mobile:** one column in this order: banner, status/timeline, payment instructions (if any), summary, products, shipping details.

## 4. Timeline

Five steps, the owner's decision. Names and the database status they come from:

| Step | Label | Database status |
| --- | --- | --- |
| 1 | Order placed | `pending_confirmation` |
| 2 | Confirmed | `confirmed` |
| 3 | Packed | `packed` |
| 4 | Shipped | `shipped` |
| 5 | Delivered | `delivered` |

- Done steps are filled with the date and time written under them. The current step is highlighted. Future steps are grayed out.
- An eyebrow badge beside the title shows the current status in words.
- Under **Shipped**, once an Admin enters them, show the courier name and the courier tracking number (and a link to the courier's tracking page when known).
- **Cancelled** and **Returned** are not steps. They replace the progress with a status box (icon, title, short description, date), for example "Cancelled: This order has been cancelled." The steps already reached stay visible but grayed.
- Times come from the order's status history (section 7), shown in Bangladesh time.
- The order summary and timeline show the **customer's** wording; the database codes are never shown.

## 5. Payment panel (bKash and bank only)

Shown on the order page while payment status is Unpaid or Awaiting verification, and only when the method is not COD.

1. **Instructions:** the amount to send (the total), where to send it (bKash number, or bank name, account name, account number, branch), and the **order number to use as the reference**. These details come from settings editable by System Admin. While the status is Unpaid, also show the deadline: "Please send the payment by <date, time>. Unpaid orders are cancelled after 24 hours." (the expiry setting, `ADMIN.md` section 6).
2. **Form:** sender number (bKash) or bank reference, and the **TrxID** or transfer reference. Validated with Zod; one submission per order, editable until verified.
3. Submitting sets the payment status to **Awaiting verification** and tells the customer "We will verify your payment and confirm your order."
4. An Admin checks the money by hand and sets **Paid**. If wrong, the Admin sets it back to Unpaid with a note and the customer sees "We could not verify this payment. Please check and send again."
5. The panel disappears when payment is Paid.

Payment status values: **Unpaid, Awaiting verification, Paid, Refunded.** (Partial payment is reserved for later; the order already stores `paid_amount` and `due_amount`.)

## 6. Other sections

- **Products:** same as the cart lines but locked: thumbnail, name, size, `unit × qty`, line total. Data is the **copy saved on the order** (name, size, SKU, price at the time), so later price or product changes never alter an old order. The thumbnail uses the product's first image when the product still exists.
- **Order summary:** Subtotal, Delivery fee, Coupon discount (only when used), Grand total, Total paid, Amount due, Payment status. All values come from the saved order, never recalculated.
- **Shipping details:** customer name, phone **partly masked** (`01*****995`), address (row left out when the customer gave none), district and area, order note, payment method. The full phone is never sent to the browser.
- **Reorder / help:** a "Need help?" line with the site phone and WhatsApp from `config/site.ts`.

## 7. Who changes the status (admin now, ERP later)

- Statuses are changed only through one database function: **`set_order_status(order, new_status, note, courier_info?, return_lines?)`**. It checks that the move is allowed, writes a row in `order_status_history` (status, time, who, note), restores stock on **Cancelled**, and writes the audit log.
- **Returned:** stock is **not** restored automatically. `return_lines` lists each returned line as `restock` or `damaged` (default `damaged`). Restock adds a `return` stock movement; damaged adds a `damaged` movement that does not increase sellable stock (`SPEC.md` section 10, `ADMIN.md` section 4.1).
- **Units sold** (`CATEGORY-LISTING.md` section 5): increased when an order reaches Confirmed; decreased on Cancelled or Returned **only if that order had reached Confirmed**.
- **Phase 1:** Admins use one-click status buttons on the admin order screen. Nobody edits order tables by hand.
- **When the ERP exists:** it calls the **same function** with its limited database role. It does not write the order tables directly, so the history, stock restoration and audit rules always apply. One owner of order status at a time (SPEC section 11).
- Allowed moves: `pending_confirmation → confirmed → packed → shipped → delivered`; `cancelled` from any status before `delivered`; `returned` only after `shipped`. Anything else is rejected.
- The customer page reads the history, so the timeline updates the next time it loads or is refreshed (no live push at launch; a "Refresh" button is enough).

## 8. Acceptance checks

- [ ] Right number and wrong phone shows the generic "not found" message; no hint which part is wrong.
- [ ] After checkout the order page opens with the banner and no phone prompt.
- [ ] Opening the link in another browser asks for the phone.
- [ ] Timeline steps, dates and the cancelled/returned box match the status history.
- [ ] Old orders keep their original names and prices after the product is edited.
- [ ] The phone is masked in the page and in the API response.
- [ ] Payment form submits once and changes the status to Awaiting verification; Paid hides the panel.
- [ ] An Admin status change adds one history row and a cancel restores stock. A return restocks only the lines marked Restock.
- [ ] An unpaid bKash order shows its payment deadline and is cancelled automatically when it passes.
- [ ] Lookup is rate limited and cannot be used to list orders.
- [ ] The pages are not indexed and not cached.
- [ ] Mobile single column, no horizontal scroll.

## 9. Account page (Phase 2)

`/account/orders` (accounts part C) lists an account's orders and links here; an own order opens without the phone prompt. Layout and rules: `docs/layouts/ACCOUNT.md` section 4.

## 10. Open items and assumptions

- Assumption: no live push updates at launch; the page reflects changes on load or refresh.
- Assumption: customers cannot cancel their own order online at launch; they call or WhatsApp, and an Admin cancels.
- Assumption: no invoice download on this page at launch (the invoice app is a separate tool).
- Order emails go out only when the customer gave an email, through the Brevo HTTP API (`SPEC.md` section 16). The email's "View your order" button opens this page; its payment block repeats section 5 (instructions, TrxID step, deadline).
- [ ] Confirm whether the customer should see the courier tracking number on the page (written in section 4 as yes).
