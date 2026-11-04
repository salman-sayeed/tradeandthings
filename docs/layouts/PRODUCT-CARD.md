# Product Card and Size/Options Popup

Last updated: 2026-10-14. Read `CLAUDE.md`, `docs/SPEC.md` and `docs/DESIGN-TOKENS.md` first. Source: the owner's product card notes and the popup layout agreed in discussion.

Used by: home sections, category pages, search results, related products. The product detail page reuses the **selector** (section 6) inline.

## 1. Component tree

```
features/catalog/
  components/
    ProductGrid.tsx            server. Responsive grid (2 columns below 768 px; from 768 px 4 on home, 3 on listing). Prop: `variant`
    CardImage.tsx              client. Main image, and the hover image on listing cards (loaded on first hover)
    ProductCard.tsx            server, presentational. Takes ProductCardData
    ProductCardSkeleton.tsx    loading placeholder, same size as the card
    DiscountBadge.tsx          "30% OFF" label
    Price.tsx                  current price + old price
    CardActions.tsx            client. Buy now button + add-to-cart circle button
    options/
      OptionsPopup.tsx         client. Bottom sheet on mobile, centered modal on desktop
      VariantSelector.tsx      client, presentational. Size buttons. Reused on the product page
      SizeChartThumb.tsx       client. Thumbnail that opens the full-size lightbox
      useVariantSelection.ts   hook: selection state, live stock fetch, validation
  server/
    getVariantStock.ts         live stock for one product (not cached)
  lib/
    formatPrice.ts             one function for every price shown on the site
    discount.ts                calculateDiscountPercent(price, oldPrice)
```
`ProductCard` has no knowledge of the database. A styling AI can change `ProductCard`, `Price`, `DiscountBadge` and CSS freely as long as the props in section 2 stay the same.

## 2. Props contract

```ts
type ProductCardData = {
  id: string;
  slug: string;                 // links to /product/[slug]
  name: string;                 // color is part of the name: "Polo T-Shirt - Green"
  image: {
    src400: string;             // WebP URLs, 4:5 portrait (400x500, 800x1000, 1200x1500)
    src800: string;
    src1200: string;
    blurDataUrl?: string;
    alt: string;
  };
  hoverImage?: {                // gallery image 2. Used by the listing variant only
    src800: string;
    alt: string;
  };
  price: number;                // whole taka
  oldPrice: number | null;      // null when there is no discount
  inStock: boolean;             // false when every variant has zero stock, always false when upcoming
  upcoming: boolean;            // "Upcoming" badge, not orderable (SPEC section 7)
  priceHidden: boolean;         // upcoming only: "Price coming soon" instead of the price
  hasOptions: boolean;          // true when the product has more than one variant
  defaultVariantId: string;     // used when hasOptions is false
  priority?: boolean;           // image priority. Almost always false
};
```
`ProductCard` also takes `variant: "compact" | "listing"` (home sections use `compact`, listing pages and search use `listing`). `discountPercent` is **not** a prop. It is calculated from `price` and `oldPrice`, so the numbers can never disagree.

## 3. Card layout

The card is a white box (`--color-bg`) with `--radius-md` and a 1 px `--color-border`.

```
+---------------------------+
| [30% OFF]                 |   <- image area, 4:5 portrait
|                           |
|         (photo)           |
|                           |
+---------------------------+
| ৳1,250          ৳1,800    |   <- price (red) left, old price (gray, struck through) right
| Polo T-Shirt - Green      |   <- name, max 2 lines
| [ (cart) Buy now ]  ( + ) |   <- Buy now button, circle add-to-cart button
+---------------------------+
```

1. **Image area:** 4:5 portrait (width : height). Top-left **eyebrow label** in a red box (`--color-price` background, `--color-on-price` text): "30% OFF". Shown only when `oldPrice > price`. Percent is rounded to the nearest whole number. Hidden otherwise.
2. **Price row:** on the left the current price in red with the taka sign (`--text-lg`, weight 600); on the right the old price in `--color-text-muted`, struck through (`--text-sm`). Old price hidden when there is none (the current price stays on the left).
3. **Name:** `--text-sm`, up to 2 lines, then ellipsis. Reserve the height of 2 lines so cards in a row stay equal.
4. **Buttons row:**
   - **Buy now:** primary button with a shopping cart icon and the text "Buy now". Takes the remaining width.
   - **Add to cart:** a circle icon button (cart or bag with a plus icon) to the right of Buy now (assumption 1). It has an `aria-label` "Add <name> to cart".
   - On hover both change color (tokens: Buy now to `--color-primary`; circle to `--color-accent`).

### Hover (desktop pointer devices only, `@media (hover: hover)`)
- **The card does not move or scale.**
- It gets a soft shadow (`--shadow-card-hover`).
- The **photo scales a little** (about 1.05) inside its frame, clipped by the image area. Duration `--duration-base`.
- No hover effects on touch devices, and none with reduced motion.

### Links
- The **image and the name** link to `/product/[slug]`. The easiest way is a "stretched link" on the name that covers the card, with the two buttons sitting above it. Never nest a link inside a link or a button inside a link.

### Sizes
- Grid: 2 columns below 768 px; from 768 px, 4 columns on the home page and 3 on listing pages (section 3a). A card is about 170 px wide at 360 px screens, with a 4:5 image about 212 px tall. At that width the Buy now text and the circle button must both fit: test at 360 px. If they do not, drop the cart icon from Buy now and keep the text.
- Image `sizes`: home `(min-width: 768px) 25vw, 50vw`; listing `(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw`. Provide the 400 and 800 versions in the `srcset`.
- `loading="lazy"`. `priority` is `false` on the home page. On listing pages it is `true` for the first 3 cards only.

### States

| State | Look |
| --- | --- |
| Default | As above |
| Discounted | Eyebrow label and old price shown |
| No discount | No label, no old price |
| Out of stock | An "Out of stock" label replaces the discount label (background `--color-text-muted`, `--color-on-dark` text, 5.17:1). Photo slightly faded. Both buttons disabled. The card still links to the product page |
| Upcoming | A green "Upcoming" label in the same top-left spot (background `--color-accent`, `--color-on-accent` text). Photo **not** faded, so shoppers see what is coming. Both buttons disabled. With `priceHidden`, "Price coming soon" (muted) replaces the price line |
| Has options | Same buttons. Clicking either opens the popup (section 4) |
| Loading (client lists) | `ProductCardSkeleton`, same dimensions, `--color-bg-subtle` blocks |
| Image missing | Neutral gray 4:5 box with the brand logo, never a broken image icon |

## 3a. Listing variant (category pages and search)

Used on `CATEGORY-LISTING.md` pages. Same structure, same props, same buttons as section 3, with these differences:

- **Bigger:** the grid has 3 columns (from 768 px) instead of 4, so cards are about 25 to 40% wider. Text sizes follow the tokens and are not changed.
- **Second image on hover:** when `hoverImage` exists and the device supports hover (`@media (hover: hover)`), hovering or focusing the card **crossfades** from image 1 to image 2 (`--duration-base`). There is no zoom on this variant (the crossfade replaces it). The shadow stays.
- **Load the second image only on the first hover or focus.** Never up front: it would double the image weight of every listing page and use up bandwidth. Use the 800 px size. Show image 1 until image 2 has finished loading, then fade. Stack both images in the same 4:5 box (absolute) so nothing shifts.
- No hover image on touch devices. No hover image when the product has only one image or the user has reduced motion on.
- First 3 cards get `priority`; the rest lazy-load.
- The card does not move or scale; the Buy now and add-to-cart buttons behave exactly as in section 4.

## 4. Click behavior

| Product | Click **Buy now** | Click **Add to cart** |
| --- | --- | --- |
| One variant (`hasOptions` false: jewellery, cosmetics, gadgets, bags, free-size items) | Go straight to `/checkout` with only this item | Add 1 to the cart, update the badge, show a short confirmation (toast) |
| More than one variant | Open the popup. After a size is chosen, go to checkout with only this item | Open the popup. After a size is chosen, add to the cart |

- **Buy Now never touches the cart.** It starts checkout with only that item; the existing cart stays as it was. Handoff: `/checkout?buy=<variantId>` (quantity 1); checkout reads the item from the URL and validates it on the server.
- **Add to Cart** stays on the page and shows a toast ("Added to cart" with a **View cart** button that opens the cart drawer). The drawer does not open by itself. See `docs/layouts/CART.md` section 7.
- If the same variant is already in the cart, increase its quantity.
- Quantity is changed in the cart, not in the popup (assumption 3).
- Cart lines are keyed by variant id.

## 5. Size / options popup

Opens only when the product has more than one variant. **Mobile:** a bottom sheet (full width, `--radius-lg` top corners, a drag handle, a close button, a backdrop). **Desktop:** a centered modal, about 480 px wide.

```
+------------------------------------+
|  Select Options                  X |
+------------------------------------+
|  +--------------+  +-------------+ |
|  |  size chart  |  |  product    | |
|  |  image       |  |  image      | |
|  |  (tap to     |  |             | |
|  |   enlarge)   |  |             | |
|  +--------------+  +-------------+ |
|                                    |
|  Size                              |
|  [S] [M] [L] [XL] [XXL]            |
|   (unavailable sizes crossed out)  |
|                                    |
|  [  Buy now  ]   [ Add to cart ]   |
+------------------------------------+
```

Top to bottom:
1. **Title "Select Options"** and a close button.
2. **One row:** the **size chart image on the left**, the **product image on the right** (both about the same height). Tapping the size chart opens it **full size** in a lightbox, because a thumbnail is unreadable.
3. **Size buttons.** One button per variant, label from the product's size set (`docs/SKU.md` section 5.4).
   - **Unavailable (zero stock):** crossed out, disabled, not selectable.
   - Selected: filled with `--color-accent`, text `--color-on-accent`, with a visible non-color cue (a border or check).
   - Nothing is pre-selected.
4. **Buy now** and **Add to cart.** While no size is chosen they are disabled, or they show "Please select a size" under the buttons when pressed (assumption 4).

### Rules
- **No color picker.** Each color is its own product (SPEC section 7). The color shows only in the product name.
- **Size chart source:** the product's own size chart if it has one, otherwise the subcategory's. If neither exists, hide the size chart and let the product image take the full row.
- **Live stock:** when the popup opens, fetch current stock for this product from the server (`getVariantStock`, never cached). Show the size buttons in a loading state (skeleton buttons) until it returns. Cached pages can be minutes old, so this is what prevents selecting a sold-out size.
- If every size sold out while the popup was open, show "Sold out" and disable both buttons.
- If the live stock call fails, show "Could not load sizes. Try again" with a retry button. (The card props carry no size list, so there is no cached list to fall back on.) Checkout always re-checks on the server.
- Price shown in the popup (optional, small, under the title): current price, with a variant price override if one exists.
- Closing: close button, Esc, backdrop tap, swipe down on mobile. Focus is trapped while open and returns to the button that opened it. Page scroll is locked while open.
- Size sets (`docs/SKU.md` section 5.4): `LETTER` (XS to 3XL), `WAIST` (26 to 42), `SHOE` (EU 35 to 47), `FREE` (`OS`). **`FREE` products have one variant and do not open the popup.**

## 6. Reuse on the product page

`VariantSelector` and `useVariantSelection` are the same pieces used inline on the product detail page: sizes, the size chart link, Buy now and Add to cart, plus a quantity control there (decided in the product page layout). The popup is only a container around the same selector. Do not write the logic twice.

## 7. Price formatting

- One function, `formatPrice(amount)`, used everywhere. Format: `৳` followed by the whole number with thousands separators, for example `৳1,250`. No decimals while prices are whole taka.
- Digits use `font-variant-numeric: tabular-nums`.
- The font must render ৳ properly (`DESIGN-TOKENS.md`, section 3). Check on a real phone.

## 8. Accessibility

- Card: one link (the name), with the whole card clickable through the stretched link. Image `alt` is the product name.
- Buttons have clear labels. Disabled buttons use `disabled`, and out-of-stock is also stated in text, not only by color.
- Popup: `role="dialog"`, `aria-modal="true"`, labelled by the title. Size buttons are a radio group (`role="radiogroup"`, each `role="radio"` with `aria-checked`, `aria-disabled` when sold out).
- All hit targets at least 44 x 44 px (the circle button is 44 px).

## 9. Acceptance checks

- [ ] Discount label shows only when old price is above the price, and the percent matches the numbers (for example 1,250 vs 1,800 shows 31% OFF).
- [ ] Hover: the card does not move; shadow appears; photo scales slightly. No hover effect on a touch device.
- [ ] Clicking the image or the name opens the product page; clicking a button does not.
- [ ] 360 px screen: the card, the two buttons and the 2-line name fit without overflow.
- [ ] One-variant product: Buy now goes to checkout with only that item; Add to cart adds directly.
- [ ] Multi-variant product: both buttons open the popup; sold-out sizes are crossed out and cannot be selected.
- [ ] Buy now leaves the existing cart unchanged.
- [ ] Size chart opens full size from the popup.
- [ ] Popup is a bottom sheet on a phone, a centered modal on desktop, and closes with Esc, backdrop, X and swipe.
- [ ] Live stock is fetched on open (check the network call is not cached).
- [ ] Out-of-stock card: label shown, buttons disabled, still links to the product page.
- [ ] No layout shift when the page loads or when the popup opens.
- [ ] Listing card: hovering shows image 2 with a crossfade; the network tab shows image 2 requested only after the first hover; no hover image on a phone or for one-image products.
- [ ] All card images are 4:5, including products that were delivered on a padded canvas.

## 10. Assumptions to confirm

1. The circle add-to-cart button sits to the **right** of Buy now. The owner's note could also be read as left; confirm.
2. The earlier idea of a "Select options" label on the card is replaced by this popup: the buttons keep their normal labels.
3. No quantity control in the popup (quantity is changed in the cart, and inline on the product page).
4. Buy now and Add to cart stay enabled until pressed with no size chosen, then show "Please select a size". (Alternative: disabled until chosen.)
5. Prices are whole taka.
6. Out-of-stock products still show on listings rather than being hidden. On category pages they are always placed last (`CATEGORY-LISTING.md`).
7. Image 2 is chosen by the order in the admin (gallery position 2). Designers should make it the back view, a detail or a second model shot.
