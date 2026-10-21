# Cart drawer layout

Last updated: 2026-10-14. Read `CLAUDE.md`, `docs/SPEC.md` (section 8) and `docs/DESIGN-TOKENS.md` first. The owner's layout notes are the source; decisions made in discussion are merged in.

Scope: the cart drawer, the add-to-cart confirmation toast, and the cart store. **There is no `/cart` page.** The cart is a right-side drawer only.

## 1. Code structure

```
src/features/cart/
  components/
    CartDrawerHost.tsx     client, in the shop layout: loads CartDrawer on first open
    CartDrawer.tsx         client, lazy-loaded on first open
    LineNotice.tsx, QtyStepper.tsx   also used by checkout
    CartLine.tsx           presentational: one line
    CartEmpty.tsx          presentational
    CartFooter.tsx         presentational: subtotal + checkout button
    AddedToast.tsx         presentational
  server/
    getCartLines.ts        no-cache endpoint logic (current name, image, price, stock) via quote_order, the checkout calculation
  store.ts                 Zustand + localStorage: { variantId, qty, addedAt }[]
  schemas.ts               Zod: cart item, endpoint response
  README.md
src/app/api/cart/route.ts  POST { items: [{variantId, qty}] } -> current lines. Never cached
```

- The store holds **only** `variantId`, `qty` and `addedAt`. Names, images, prices and stock are never stored in the browser.
- `CartDrawer` is loaded with `next/dynamic` when the cart is first opened, so it adds nothing to the initial page load. The store itself is tiny and loads with the navbar.
- Components receive plain typed props. Fetching and validation live in `server/`.

## 2. Opening and closing

Opened by: navbar cart icon, mobile header cart icon, floating cart, and the **View cart** button in the toast. Closed by: the arrow in the header, a click on the backdrop (desktop), or Esc.

| | Desktop (from 768 px) | Mobile |
| --- | --- | --- |
| Size | 420 px wide, full height, slides in from the right over a dim backdrop | Full screen |
| Page behind | Dimmed, scroll locked | Scroll locked (cannot scroll the page with the cart open) |
| Z-index | Backdrop 60, drawer 61 | same |

- Focus stays inside the drawer while it is open and returns to the button that opened it when it closes. The drawer has `role="dialog"`, `aria-modal="true"` and a label.
- The browser Back button closes the drawer on mobile (it does not leave the page).

## 3. Layout

```
┌─────────────────────────────┐
│ Shopping Cart (2)         → │   header, sticky
├─────────────────────────────┤
│ [img] Product name       ×  │   list, scrolls inside
│       Size: M               │
│       ৳1,200 × 2 = ৳2,400   │
│       [ − ] 2 [ + ]         │
│ ─────────────────────────── │
│ [img] ...                   │
├─────────────────────────────┤
│ Subtotal            ৳3,600  │   footer, sticky
│ Delivery charge is added    │
│ at checkout                 │
│ [ 🔒 Checkout ]             │
└─────────────────────────────┘
```

**Header:** title "Shopping Cart" with the item count, and a close button on the right using the `ArrowRight` icon (it points the way the drawer closes). `aria-label="Close cart"`.

**Line (`CartLine`):**
- Thumbnail, 4:5, 64 px wide, the product's first image (400x500 size). Links to the product page.
- Product name (links to `/product/[slug]`), two lines maximum.
- Size label (`Size: M`). Not shown for one-size items (`OS`).
- `৳unit × qty = ৳line total`, with `formatPrice`. If the item has a previous price, the current price is the unit price; the old price is not shown here.
- Quantity stepper: `−` `qty` `+`. Minimum 1 (use × to remove). Maximum is the lower of live stock and `MAX_QTY_PER_LINE` (10), the same constants as the product page. At the maximum, `+` is disabled.
- Under the stepper, **"Only N left"** shows only when live stock is at or below `LOW_STOCK_THRESHOLD` (5). When `+` stops because of the 10 cap (stock is higher), show **"Maximum 10 per order"** instead. Never show "Only 10 left" when more are in stock.
- Remove button `×` (lucide `X`), `aria-label="Remove <name>"`.

**Footer (`CartFooter`):**
- "Subtotal" and the amount. The word is **Subtotal**, never "Total", because delivery is unknown until checkout.
- Under it, in muted text: "Delivery charge is added at checkout".
- Full-width primary **Checkout** button with an icon (lucide `Lock` or `ArrowRight`; developer's pick, one icon only). Goes to `/checkout`.
- Footer stays pinned. Only the list scrolls.

## 4. Empty state

Centered in the drawer: a large cart icon (lucide `ShoppingBag`), the heading **"Your Cart is Empty!"**, and the text "You must add items to your cart before you can proceed to checkout." Below, a **Continue shopping** button that closes the drawer. **No Checkout button** and no footer.

## 5. Live data and problem lines

On open, the drawer sends the stored `{variantId, qty}` list to `POST /api/cart` and shows a skeleton of lines while waiting (fixed height, no layout jump). The response gives each line's current name, slug, image, size label, unit price and stock.

| Case | Behavior |
| --- | --- |
| Price changed since added | Show the new price. No warning needed |
| Out of stock | Line is dimmed and flagged "Out of stock". Offer Remove |
| Quantity above stock | Flagged "Only N left". Quantity is lowered to N when the customer taps `+`/`−` or "Fix" |
| Variant or product deleted or hidden | Line is flagged "No longer available" and offered for removal |
| Endpoint fails | Show stored count and a "Could not load your cart. Try again" button. Checkout disabled |

**Checkout is disabled while any line is flagged.** The subtotal counts only valid lines. Checkout still re-checks every price and stock on the server (SPEC section 8); the drawer is a convenience, not a guarantee.

## 6. Remove with Undo

Tapping `×` removes the line at once and shows a bar inside the drawer: "Removed · **Undo**" for 5 seconds. Undo restores the line at its old position and quantity. After 5 seconds, or when the drawer closes, it is final.

## 7. Add-to-cart confirmation (toast)

Adding an item **does not open the drawer.** It shows a toast:

- Small thumbnail, "Added to cart", the product name, and a **View cart** button that opens the drawer.
- Auto-dismisses after about 3 seconds. Pauses while hovered or focused.
- Position: desktop top-right just under the navbar; mobile top, just under the header. Z-index 70.
- `aria-live="polite"`. One toast at a time; a new add replaces the old one.
- Alongside it: the cart badge briefly bumps, and the Add to Cart button shows "Added ✓" for about 1.5 seconds.

**Buy Now** never touches the cart and goes straight to checkout (SPEC section 8).

## 8. Cart rules

- Same variant added again: quantity increases (up to the limit in section 3).
- The cart lives **in the browser only** (localStorage). Guests and registered users behave the same. There is no account cart and no merge on login.
- Syncs across tabs through the `storage` event.
- Lines older than 30 days are dropped when the cart loads.
- **No reservation:** adding to the cart does not hold stock. Stock is deducted only when the order is placed.
- Cart lines are keyed by variant id (variant SKU, `docs/SKU.md`).
- No coupon field in the drawer. Coupons are entered on the checkout page (`CHECKOUT.md` section 7).

## 9. Acceptance checks

- [ ] Drawer opens from navbar, mobile header, floating cart and the toast; closes by arrow, backdrop and Esc.
- [ ] Mobile: full screen and the page behind does not scroll.
- [ ] Focus is trapped while open and returns to the opener.
- [ ] Empty state matches section 4; no Checkout button.
- [ ] Price and stock shown are fetched fresh on every open (no cached response).
- [ ] An out-of-stock line blocks Checkout.
- [ ] `+` stops at min(stock, 10). "Only N left" shows only at 5 or fewer in stock; at the 10 cap it shows "Maximum 10 per order".
- [ ] Remove shows Undo for 5 seconds.
- [ ] Toast appears on add, auto-dismisses, "View cart" opens the drawer.
- [ ] Two tabs stay in sync.
- [ ] Drawer code is not in the initial page bundle.

## 10. Assumptions (please confirm or correct)

1. The **floating cart shows the item count only**, not the total. The browser stores no prices, so a total would need a fetch on every page. (The navbar notes originally asked for count and total.)
2. Thumbnail 64 px wide; drawer 420 px wide.
3. Maximum 10 per line, regardless of stock.
4. Out-of-stock lines stay visible and flagged rather than being removed silently.
5. The Checkout button icon is a developer's pick (`Lock` or `ArrowRight`).
