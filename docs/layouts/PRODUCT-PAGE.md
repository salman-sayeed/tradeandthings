# Product Page

Last updated: 2026-10-21. Route `/product/[slug]`. Read `CLAUDE.md`, `docs/SPEC.md`, `docs/DESIGN-TOKENS.md` and `docs/SKU.md` first. The size selector and size chart are shared with the popup in `PRODUCT-CARD.md`. Source: the owner's layout notes plus decisions from discussion.

## 1. Component tree

```
features/catalog/components/product/
  ProductPage.tsx            server. Assembles the page from the parts below
  ProductGallery.tsx         client. Thumbnails, main image, hover arrows, swipe (mobile)
  GalleryLightbox.tsx        client. Full-size viewer
  ProductInfo.tsx            server. Name, brand, price, shipping note
  BrandBadge.tsx
  ProductPrice.tsx           current price, old price, SaveBadge
  PurchasePanel.tsx          client. Owns the selection state for everything below
    VariantSelector.tsx      shared with the popup (PRODUCT-CARD.md)
    SizeChartButton.tsx      opens SizeChartLightbox (shared with the popup)
    QuantityStepper.tsx
    SkuLine.tsx
    ActionButtons.tsx        Add to cart, Buy now, Order on WhatsApp, Call for order
  MobileStickyBar.tsx        client. Add to cart + Buy now
  ProductDetails.tsx         server. Description, specifications, shipping and returns note
  RelatedProducts.tsx        server. "You may also like"
features/catalog/server/
  getProduct.ts, getRelatedProducts.ts, getVariantStock.ts   (stock lookup is shared with the popup)
  productRoute.ts            static params (50 best sellers), metadata, load or 404
features/catalog/lib/
  buildWhatsAppLink.ts, buildProductJsonLd.ts, parseDescription.ts
app/(shop)/product/[slug]/not-found.tsx   "no longer available" page (ProductUnavailable)
```
`PurchasePanel` is the only client component that needs live data. Everything else is server-rendered and cached.

## 2. Data the page reads (the contract for the ERP)

The ERP writes these into the database later. Until then the admin product form fills them. Required fields are marked.

| Field | Required | Notes |
| --- | --- | --- |
| Name | Yes | Colour is part of the name ("Polo T-Shirt - Green") |
| Slug | Yes | `slugify(name)`; if taken, add the lowercase product code. Never changes after creation |
| Category and subcategory | Yes | Drives the breadcrumb, related products and size chart |
| Product code, style code | Yes | From the SKU (`docs/SKU.md`) |
| Price | Yes | Whole taka |
| Old price | No | Shows the Save badge when above price |
| Images | Yes, 1 to 5 | In order. Image 1 is the main image |
| Brand | No | From the brand list (the same list as the home brand logos) |
| Variants | Yes | Variant SKU, size label, order. One variant `OS` for products with no sizes |
| Description | No | Plain text (section 9) |
| Specifications | No | Rows of label and value, for example Fabric: Cotton |
| Size chart image | No | Comes from the subcategory, with an optional per-product override |
| SEO title and description | No | Generated automatically when empty |

## 3. Desktop layout (from 1024 px)

```
Home > Men > Polo Tshirt > Polo T-Shirt - Green

+------------------------------------------+   +--------------------------------------+
| [t]  +--------------------------------+  |   | Polo T-Shirt - Green                 |
| [t]  |                                |  |   | [ Brand ]                            |
| [t]  |        main image (4:5)        |  |   | ৳1,250   ৳1,800   [ Save 31% ]       |
| [t]  |   <   hover arrows        >    |  |   | Shipping calculated at checkout      |
| [t]  |                                |  |   |                                      |
|      +--------------------------------+  |   | Size: [S] [M] [L] [XL] [XXL]         |
+------------------------------------------+   | [ Size chart ]                       |
                                               | Quantity: [ - ] 1 [ + ]   Only 3 left|
                                               | SKU: MN-PLO-101-GRN                  |
                                               | [ Add to cart ] [ Buy now ]          |
                                               | [ Order on WhatsApp ] [ Call ]       |
                                               +--------------------------------------+
+----------------------------------------------------------------------------------+
| Product details: Description / Specifications / Shipping and returns             |
+----------------------------------------------------------------------------------+
| You may also like     [card] [card] [card] [card]                                |
+----------------------------------------------------------------------------------+
```

- Breadcrumb above the columns: `Home > <Category> > <Subcategory> > <Product name>` (categories without a subcategory skip that level). The current page is not a link. Breadcrumb JSON-LD is added.
- Two columns, gallery about 55% and information about 45%, 40 px gap, inside the 1400 px container.

## 4. Gallery

### Desktop
- **Thumbnails (up to 5) on the far left**, stacked vertically, each 4:5 and about 72 px wide. The active one has a 2 px `--color-primary` outline. **Clicking** a thumbnail changes the main image (hover does not).
- **Main image** to the right of the thumbnails, 4:5.
- **Left and right arrow buttons** appear on the main image when the pointer is over it, and also when a button has keyboard focus. They loop from the last image to the first.
- **Clicking the main image opens the lightbox.**
- One image: no thumbnails and no arrows. No images: a neutral placeholder 4:5 box.

### Lightbox
- Full-screen dark overlay (`--color-overlay` darker), image fitted to the screen, close button.
- Left and right buttons and the **arrow keys** change the image. **Esc** closes. A counter shows "2 / 5".
- Touch: swipe to change, pinch to zoom, tap outside or the close button to close.
- Opens on the image that was showing. Preloads the neighbouring images. Locks page scroll, traps focus, and returns focus to the main image on close.
- Uses the 1200 px images.

### Mobile (below 1024 px)
- No thumbnail rail. The main image is a **horizontal scroll-snap carousel** (swipe), with dots and a "1 / 5" counter. Tapping opens the lightbox.
- Page order: breadcrumb, gallery, information, details, related.

### Images and loading
- Main image: `priority`, `sizes="(min-width: 1024px) 40vw, 100vw"`, 800 and 1200 px in `srcset`. Only the first image has priority; the others lazy-load.
- Thumbnails use the 400 px version.
- The 4:5 box is reserved before load (no layout shift). Blur placeholder from the stored data.

## 5. Information column

Top to bottom:

1. **Name** (the page's single H1).
2. **Brand badge** (if the product has a brand): a small text pill. No link, no logo.
3. **Price row:** current price in `--color-price` (large), the old price in `--color-text-muted`, struck through, and a **Save xx%** badge. The badge has an `--color-accent` background and `--color-on-accent` text (white on green fails contrast). The percent is calculated from the two prices, the same function as the card. Old price and badge are hidden when there is no old price.
4. **"Shipping calculated at checkout"** in muted text, with a small link to `/payment-shipping`.
5. **Size boxes** (only when the product has sizes): label "Size", the selected size shown next to it. Unavailable sizes are crossed out and cannot be selected. Nothing is pre-selected. This is the shared `VariantSelector`.
6. **Size chart button** (only when sizes exist and a size chart exists): opens the chart image full size in a lightbox, the same component the popup uses.
7. **Quantity stepper:** minus, number, plus. Minimum 1. Maximum is the smaller of the live stock for the selected size and `MAX_QTY_PER_LINE` (10, a constant). When stock is at or below `LOW_STOCK_THRESHOLD` (5, a constant) show **"Only N left"** next to it. For products with sizes it is disabled until a size is chosen.
8. **SKU** in muted text. Before a size is chosen it shows the product code (`MN-PLO-101-GRN`). After a size is chosen, or when the product has only one variant, it shows the variant SKU (`MN-PLO-101-GRN-M`).
9. **Four buttons in a 2 x 2 grid** (section 6).

### Selection rules
- If sizes exist and none is selected, pressing Add to cart, Buy now or Order on WhatsApp does **not** proceed. It shows "Please select a size" under the size boxes, moves focus to them and scrolls them into view.
- One variant products (`OS`) need no selection.

## 6. The four buttons

| Row | Left | Right |
| --- | --- | --- |
| 1 | **Add to cart** (bag icon) | **Buy now** (cart icon) |
| 2 | **Order on WhatsApp** (WhatsApp icon) | **Call for order** (phone icon) |

Icons: lucide `ShoppingBag`, `ShoppingCart`, `MessageCircle` (no WhatsApp logo: CLAUDE.md rule 13 allows react-icons only for the five social icons), `Phone`. Styles (tokens): Add to cart is the primary button (green, dark text). Buy now is a dark button (`--color-text` background, `--color-on-dark` text, 13.98:1). WhatsApp and Call are outline buttons. Icons use `currentColor`. Do not put white text on green or on WhatsApp's own green (fails contrast).

- **Add to cart:** adds the selected variant with the chosen quantity, updates the navbar badge, shows the toast "Added to cart" with a **View cart** button that opens the cart drawer (`docs/layouts/CART.md`). Stays on the page.
- **Buy now:** goes to `/checkout?buy=<variantId>&qty=<n>` (`qty` left out when 1) with only this item and quantity. The existing cart is untouched.
- **Order on WhatsApp:** opens `https://wa.me/<number>?text=<message>` in a new tab with `rel="noopener noreferrer"`. This is a free click-to-chat link; the customer reads the message and presses Send. The number comes from `config/site.ts` (digits only with country code, `8801XXXXXXXXX`). The message is built by `buildWhatsAppLink.ts`:

```
Hello Trade & Things, I'm interested in:
Product: Polo T-Shirt - Green
Size: M
Quantity: 2
Price: ৳1,250
SKU: MN-PLO-101-GRN-M
Link: https://<domain>/product/polo-t-shirt-green
```
  Rules: use real line breaks (no blank padding), URL-encode with `encodeURIComponent`, leave out the Size line for products with no sizes, and send the variant SKU (or the product code when no size applies).
- **Call for order:** a `tel:` link with the number from config. On screens from 1024 px, also show the number as text next to the label (laptops cannot place calls).
- **WhatsApp and phone orders are not orders in the system.** They do not reduce stock until staff adjust it by hand (the admin stock adjustment screen). The ERP handles this later.

### Out of stock
- A clear "Out of stock" notice replaces the quantity stepper. Add to cart and Buy now are **disabled**. WhatsApp and Call **stay enabled** so people can ask about restocks. The WhatsApp message then starts "Hello Trade & Things, is this item available again?" followed by the product, SKU and link.

### Upcoming
- No live stock call. The price shows as usual, or "Price coming soon" when hidden. Sizes are listed as plain text (no size boxes), then a green "Upcoming" label with "Not available to order yet. Ask us on WhatsApp to hear when it arrives." in place of the quantity stepper. Add to cart and Buy now are **disabled** (also in the sticky bar); WhatsApp and Call stay enabled. The WhatsApp message starts "Hello Trade & Things, when will this upcoming item be available?" followed by the product, SKU and link.

## 7. Live stock, price and loading

The page is cached (ISR) and can be minutes old. When it loads, the client fetches the **live** variant stock and current price from `getVariantStock` (never cached) and updates the page.

- The size boxes show a skeleton (same size) until it returns. No layout shift.
- If the live price differs from the cached price, the page shows the live price. Checkout always re-checks price and stock on the server.
- If the call fails, show the cached data and let checkout do the final check.
- This single call also serves the quantity limit and the "Only N left" text.

## 8. Mobile sticky bar

On screens below 1024 px, once the 2 x 2 button block has scrolled out of view (IntersectionObserver), a bar with **Add to cart** and **Buy now** sticks to the bottom (respecting the device's safe area). It uses the same selection state and the same "Please select a size" rule: if no size is chosen it scrolls to the size boxes. It hides while the lightbox or any popup is open, and it must not cover the footer's last line.

## 9. Product details (below the product section)

Stacked sections, **not tabs** (tabs hide content from Google and are awkward on phones). Each section is hidden when it has no content.

- **Description:** plain text. A blank line starts a new paragraph. Lines starting with `- ` become bullet points. No HTML is allowed and everything is escaped. No rich-text editor.
- **Specifications:** a two-column table of label and value rows (Fabric, Fit, Care, Origin and so on).
- **Shipping and returns:** a short fixed note from `config/site.ts` with links to `/payment-shipping` and `/return-refund`.

Reviews are out of scope for the first launch.

## 10. You may also like

- Heading "You may also like", **one row**.
- **Which products:** the same subcategory, excluding this product, in stock only, ordered by units sold then newest. If fewer than 4 are found, fill from the same top-level category. If fewer than 3 products result in total, hide the section.
- **Layout:** 4 cards from 1024 px, 3 cards from 768 to 1023 px, and a horizontal swipe row on mobile (about 2.3 cards visible). Fetch 4 products.
- Uses the **compact** card variant (single image, slight zoom on hover).

## 11. SEO, structured data and analytics

- **H1:** the product name. **Title:** `<name> | Trade & Things`. **Meta description:** the SEO field if set, otherwise the first 155 characters of the description, otherwise a sentence built from name, category and brand.
- **Product JSON-LD:** name, up to 5 image URLs (1200 px), description (plain text, up to 500 characters), `sku` (the product code), `brand` if present, and one `Offer` with price, `priceCurrency: "BDT"`, `availability` (InStock or OutOfStock; an upcoming product is OutOfStock, since it cannot be ordered), `itemCondition: NewCondition` and the canonical URL. An upcoming product with its price hidden has no `Offer`. **BreadcrumbList JSON-LD** too.
- Canonical URL is `/product/<slug>`. Open Graph image is image 1.
- **Removed products** (soft-deleted) render the route's `not-found.tsx`: "This product is no longer available" with links to the home page and the top-level categories. The status is 404. (Shoppers' database access hides removed products, so the former category cannot be looked up without a new database function.)
- **Meta Pixel and GA events**, loaded after the page is interactive:
  - `ViewContent` (GA: `view_item`) on page load, with the product code, `content_type: "product_group"`, value and currency BDT.
  - `AddToCart` (`add_to_cart`) when a variant is added, with the variant SKU and `content_type: "product"`.
  - A custom `Contact` event when WhatsApp or Call is pressed.
  - Check the exact fields against Meta's current documentation when the catalog is set up.
  - Built Oct 22 (`src/features/analytics/README.md`). `Contact` is Meta's standard event; GA gets a `contact` event with `method` (whatsapp or call). Never the shopper's number.

## 12. States

| State | Behavior |
| --- | --- |
| Loading live stock | Size boxes show skeletons, buttons are enabled |
| No brand | Brand badge hidden |
| No old price | Old price and Save badge hidden |
| No sizes (one `OS` variant) | No size boxes, no size chart button, quantity enabled, full variant SKU shown |
| No size chart | Size chart button hidden |
| One image | No thumbnails, no arrows, no dots |
| Out of stock | See section 6 |
| Upcoming | See section 6 |
| Low stock | "Only N left" |
| Removed product | Not found page (section 11) |
| Live stock call failed | Cached data, checkout decides |

## 13. Accessibility

- Gallery: thumbnails are buttons with labels ("Show image 2 of 5"), arrow buttons are labelled, the lightbox is a dialog with a focus trap.
- Size boxes are a radio group (`role="radiogroup"`, each `role="radio"` with `aria-checked`, `aria-disabled` when sold out). "Please select a size" is announced with `aria-live`.
- Quantity buttons have labels ("Increase quantity") and the count is an input with a label.
- Every icon-only control has an `aria-label`. Hit targets are at least 44 x 44 px.

## 14. Performance

- The main image is the Largest Contentful Paint element. Only that image has priority.
- Client JavaScript is limited to the gallery, lightbox, purchase panel, sticky bar and the navbar's client parts.
- Target: Lighthouse mobile 90 or higher, LCP under 2.5 s on a mid-range Android phone on 4G.

## 15. Acceptance checks

- [ ] Breadcrumb shows the full path; the last item is not a link.
- [ ] Thumbnails switch the main image by click; hover arrows show on desktop and by keyboard focus; clicking opens the lightbox.
- [ ] Lightbox: arrow keys and buttons change images, Esc closes, counter is right, swipe and pinch work on a phone, focus returns to the main image.
- [ ] Mobile: swipe carousel with dots; no thumbnail rail.
- [ ] Save badge shows the correct percent and hides with no old price; text on it is readable.
- [ ] No size selected: Add to cart, Buy now and WhatsApp show "Please select a size" and move focus to the size boxes.
- [ ] Quantity cannot exceed live stock or 10. "Only N left" shows at 5 or fewer.
- [ ] SKU shows the product code, then the variant SKU after a size is chosen.
- [ ] Buy now leaves the cart unchanged. Add to cart updates the navbar badge.
- [ ] WhatsApp opens a message with the right product, size, quantity, price, SKU and link, with no blank padding lines. The Call button works on a phone and shows the number on desktop.
- [ ] Out of stock: Add and Buy disabled, WhatsApp and Call still work.
- [ ] Live stock call is not cached; a changed price shows the new price.
- [ ] Sticky bar appears on mobile once the buttons scroll away and hides behind the lightbox.
- [ ] Related products: right products, hidden with fewer than 3.
- [ ] A removed product shows the not-found page, not an error.
- [ ] JSON-LD validates in Google's Rich Results Test.
- [ ] Lighthouse mobile 90 or higher; no layout shift.

## 16. Assumptions to confirm

1. Slug is the product name, with the product code added only when the name is already taken.
2. `MAX_QTY_PER_LINE` is 10 and `LOW_STOCK_THRESHOLD` is 5.
3. The WhatsApp message wording above, and the Pixel `Contact` event.
4. "Shipping calculated at checkout" links to the Payment & Shipping page.
5. Out of stock keeps WhatsApp and Call enabled.
6. The mobile sticky bar is wanted.
7. The brand badge is a text pill from the same brand list as the home logos, with no link.
8. Details are stacked sections, with the description as plain text and bullet lines.
9. Related products rule as in section 10.
10. The SKU line shows the product code until a size is picked.
