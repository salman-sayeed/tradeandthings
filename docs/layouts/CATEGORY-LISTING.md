# Category and Subcategory Listing

Last updated: 2026-10-21. Routes: `/men`, `/men/polo-tshirt`, `/footwear`, `/footwear/men-formal-shoes`, `/jewellery` and so on. One template serves every category and subcategory. Read `CLAUDE.md`, `docs/SPEC.md` and `docs/DESIGN-TOKENS.md` first. The card and size popup are in `PRODUCT-CARD.md`. Source: the owner's layout notes plus decisions from discussion.

The search results page (`/search?q=`) reuses this layout (section 12).

## 1. Component tree

```
features/catalog/
  components/listing/
    CategoryPage.tsx           server. Header + layout + first results (cached)
    Breadcrumbs.tsx            shared. Home > Men > Polo Tshirt, with JSON-LD
    CategoryHeader.tsx         breadcrumb, H1 title, optional intro text
    ListingLayout.tsx          sidebar + content columns, mobile bar
    filters/
      FilterSidebar.tsx        client. Holds filter state, writes URL params
      FilterGroup.tsx          collapsible group with its own Clear link
      StockFilter.tsx          two checkboxes
      PriceFilter.tsx          dual slider + min/max inputs
      OptionFilter.tsx         generic checkbox list. Used for Categories, Style/Origin groups and Size
      ActiveFilters.tsx        chips + Clear all
      MobileFilterBar.tsx      sticky Filters | Sort | Search row
      FilterSheet.tsx          bottom sheet with the same groups + Apply
    ListingToolbar.tsx         result count, sort select, section search
    SortSelect.tsx
    SectionSearch.tsx
    ProductResults.tsx         client. Grid, skeletons, Load more, empty and error states
    ListingFromUrl.tsx         client. Reads the URL inside a Suspense boundary (fallback = cached first page)
    useListing.ts              URL <-> state, fetches, Load more, results kept per tab for Back
    SearchHeader.tsx           search page breadcrumb and H1 (follows ?q= in the browser)
  server/
    getListing.ts              category, filter definitions, price bounds, first 12 products (cached)
    searchProducts.ts          one function used by the route handler and the pages
    resolveScope.ts            category path -> which categories, subcategories and options may be searched
    productsApi.ts             GET /api/products logic
  listing-params.ts            parse/serialize the URL params (unit-tested); listing-chips.ts: chip labels
  schemas.ts                   Zod schema for the listing URL params (shared client and server)
app/api/products/route.ts      GET, returns a page of products for a set of params (cacheable)
```
The sidebar groups are rendered from data (section 4). `OptionFilter` is one component reused for every checkbox group, so no group has its own markup.

## 2. Page header

Top to bottom, left aligned, inside the 1400 px container:

1. **Breadcrumb:** `Home > Men > Polo Tshirt`. Every item except the current page is a link. A main category shows `Home > Men`. Footwear subcategory: `Home > Footwear > Men Formal Shoes`.
2. **Title (H1):** the category name ("Men", "Polo Tshirt"). One H1 per page. Because "Suits" and "Joggers & Trousers" exist under both Men and Women, the breadcrumb above the title shows the parent, and the browser tab title adds it ("Suits for Women | Trade & Things").
3. **Intro text (optional):** about two lines under the title, shown only if the category has one. Admin-editable per category. Target 120 to 160 characters, hard limit 240. This text gives Google something to read on the page.

## 3. Desktop layout (from 1024 px)

Two columns: a **filter sidebar on the left (260 px)** and the **products on the right**, with a 32 px gap.

```
Home > Men
Men
Intro text, two lines at most.
+---------------------+  87 products              [Sort by v]  [ Search in Men... ]
| Filters   Clear all |  [Size: M x] [Price: 500-1,500 x]  Clear all
|                     |  +-----------+ +-----------+ +-----------+
| Stock          Clear|  |  card     | |  card     | |  card     |
| [ ] In stock        |  |  (4:5)    | |           | |           |
| [ ] Out of stock    |  +-----------+ +-----------+ +-----------+
|                     |  +-----------+ +-----------+ +-----------+
| Price range    Clear|  |           | |           | |           |
| ----o======o-----   |  +-----------+ +-----------+ +-----------+
| [ 500 ] - [ 2500 ]  |
|                     |       Showing 12 of 87      [ Load more ]
| Categories     Clear|
| [ ] Formal Shirt    |
| [ ] Casual Shirt    |
| ...                 |
|                     |
| Size           Clear|
| [ ] S [ ] M [ ] L   |
+---------------------+
```

- The sidebar is **sticky** under the navbar (top offset = navbar height + 16 px). If it is taller than the screen it scrolls inside itself.
- Product grid: **3 cards per row.** Tablets from 768 px also use 3 columns but the sidebar is replaced by the mobile filter bar until 1024 px.
- The card on listing pages is the listing variant (`PRODUCT-CARD.md`, section 3a): larger, with a second image on hover.

### Toolbar (above the grid, right column)
- Left: **result count** ("87 products").
- Right, in this order left to right: **Sort by** dropdown, then **Search in <category>** box.
- Below the toolbar: the **active filter chips** (section 7).

## 4. Filters

Filter groups appear in this order: **Stock, Price range, then Categories (or the category's own groups), then Size.**

Every group is collapsible (open by default), has its own **Clear** link that shows only when something in that group is selected, and a **Clear all** link sits at the top of the sidebar when any filter is active.

### How filters combine
- Within one group: **OR** (Polo or Casual Shirt).
- Between groups: **AND** (In stock and Size M and price 500 to 1,500).
- A group with no options is not shown. An option with no products in the current category is not shown. No counts next to options at launch (assumption 6).

### 4.1 Stock
Two checkboxes: **In stock**, **Out of stock**. None checked or both checked means all products. "In stock" means at least one variant has stock above zero and the product is not upcoming. Upcoming products show on listings with their badge; there is no separate "Upcoming" filter option.

### 4.2 Price range
- A two-handle slider **and** two number inputs (min, max). The inputs are the main control, because two-handle sliders are fiddly on phones.
- Slider bounds are the lowest and highest price in the current category. Step 50 taka.
- Applies when the handle is released or when an input loses focus or Enter is pressed, never on every drag.
- Invalid values (min above max, non-numbers) are corrected on the client and rejected on the server.
- Compares against the product price. A variant price override is ignored for filtering for now (assumption 7).

### 4.3 Categories group (main category pages only)
- Title: **Categories.** Lists the subcategories of the current main category with checkboxes (Men: Formal Shirt, Casual Shirt, Polo Tshirt, and so on).
- Ticking several filters **in place** (OR). No navigation happens. The dedicated subcategory pages stay as the SEO landing pages reached from the navbar and links.
- **Footwear** shows two sub-headings, **Men** and **Women**, with 4 options each (from `group_label`).
- Categories without subcategories (Jewellery, Cosmetics, Bags, Gadgets) do not show this group.

### 4.4 Category's own filter groups (subcategory pages only) = "filters are data"
Sub-sub categories such as **Classic Polo, Striped Polo** are **filter options**, not a third category level. The tree stays at two levels: no extra pages, no extra breadcrumbs, no navbar entries.

- A **filter group** (for example "Style", "Origin") belongs to one subcategory. Each group has a name, an order, and a list of options. Examples:
  - Polo Tshirt: group "Style" with Classic Polo, Striped Polo...
  - Kurti and Saree: group "Origin" with Indian, Pakistani.
- These groups appear **only on that subcategory's page**, in the "Categories" position of the sidebar, under the group's own name. They do not appear on the main category page.
- Products are tagged with options when an admin adds or edits them. A product may have no option in a group. It then simply never matches a ticked option of that group.
- Admins manage groups and options in a plain admin screen (section 11).
- Home category cards can still link to a subcategory; "Indian Saree" is the Saree page with the Origin filter, not a separate page.

### 4.5 Size (built in, from variants)
- Options are the sizes that exist **in stock** among the products in the current category and the other active filters. A shopper picking M never lands on a product whose M sold out.
- A product matches if **any selected size has stock above zero** on one of its variants.
- Sizes are grouped by size type (the size set, `docs/SKU.md` section 5.4) with a small sub-heading **only when more than one type is present.** Men's main page shows two small groups, for example "Clothing sizes" (S to XXL) and "Waist sizes" (28 to 40). A subcategory usually has one type and no sub-heading.
- Products with no sizes (jewellery, gadgets) are not affected. Categories where nothing has sizes do not show the group. Once a size is ticked, only products that have that size in stock match, so one-size products drop out of the results.

## 5. Sorting and search

### Sort by (native select)
| Option | Rule |
| --- | --- |
| **Newest** (default) | Newest products first |
| Price: low to high | Ascending price |
| Price: high to low | Descending price |
| Name: A to Z | Case-insensitive |
| Name: Z to A | Case-insensitive |
| Most popular | By units sold, ties broken by newest. With no orders yet it behaves like Newest |

- **Out-of-stock products always come last**, whatever the sort, so shoppers from ads land on products they can buy.
- "Units sold" is a counter on the product, increased when an order is **Confirmed** (not when it is only placed, because of fake COD orders). It is decreased on cancel or return **only if that order had reached Confirmed**, so cancelling an unconfirmed order never lowers it. The order keeps a `counted_in_sales` flag so the counter is changed at most once each way (`TRACK-ORDER.md` section 7).
- The `<select>` is native on every device (fast, accessible). Styling is tokens only.

### Search in this category
- Searches product **name** and **SKU** inside the current category and its subcategories only. (The navbar search is the global one.)
- Submitted on **Enter or the search button**, no results while typing. Minimum 2 characters. A small X clears it.
- Stored as `q` in the URL and shown as a chip.

## 6. Results, Load more, and loading

- **Page size 12** (divides by 2 and 3). The first 12 are in the cached page HTML.
- Under the grid: text **"Showing 24 of 87 products"** and a **Load more** button. It appends the next 12. At the end the button disappears. **No infinite scroll** (it hides the footer and breaks Back).
- The number of loaded pages is kept in the URL as `page=N` (meaning the first N x 12 products), so Back and a shared link return to the same list. Cap at 10 pages per request.
- While fetching: Load more shows a spinner and stays the same size; a first load with filters shows **12 skeleton cards** (same size as real cards, 4:5 image). New products appear below; focus moves to the first new product link and a screen-reader message says "12 more products loaded".
- **Out-of-stock cards** appear at the end of the list with their normal out-of-stock state.
- Pagination type: offset (limit and offset) is fine at this size.

### Empty and error states
| State | Content |
| --- | --- |
| Filters match nothing | "No products match your filters." and a **Clear all filters** button |
| Category has no products at all | "No products in this category yet." and a link to Home |
| Request failed | "Could not load products." and a **Try again** button; already loaded products stay |
| Unknown category slug | 404 page |

## 7. Active filter chips

A row under the toolbar. One chip per selected value: "Stock: In stock", "Price: ৳500 – ৳1,500", "Size: M", "Style: Striped Polo", "Search: polo", each with an x. A **Clear all** link at the end. Hidden when nothing is active. Chips are links-with-buttons for keyboard use (Backspace or Enter on the x removes them).

## 8. Mobile layout (below 1024 px)

- No sidebar. The page order is: breadcrumb, title, intro, then a **sticky bar** just under the navbar (top = navbar height): **[Filters (2)]  [Sort by v]  [search icon]**. The number is the count of active filters.
- **Filters** opens a **bottom sheet** (up to 90% of screen height, `--radius-lg` top corners, close button, backdrop, focus trap). It contains the same groups as the sidebar. The footer of the sheet is sticky: **Clear all** and **Apply**. Changes inside the sheet apply only when **Apply** is pressed (one fetch, not one per tap).
- **Sort** is the native select.
- The **search icon** opens a full-width input under the bar (Enter submits, x closes).
- Chips are shown under the sticky bar, as a horizontally scrolling row.
- Grid: **2 columns** below 768 px, **3 columns** from 768 to 1023 px.
- The mobile filter sheet reuses the same components as the desktop sidebar (only the container differs).

## 9. URL and caching

### URL parameters
Defaults are omitted from the URL.

| Parameter | Meaning | Example |
| --- | --- | --- |
| `stock` | `in`, `out` or both | `stock=in` |
| `min`, `max` | Price range, whole taka | `min=500&max=1500` |
| `sub` | Subcategory slugs (main pages only) | `sub=polo-tshirt,formal-shirt` |
| `f_<group slug>` | Option slugs of a category filter group | `f_style=striped-polo` |
| `size` | Size codes | `size=m,l` |
| `sort` | `newest`, `price_asc`, `price_desc`, `name_asc`, `name_desc`, `popular` | `sort=price_asc` |
| `q` | Search in this category | `q=polo` |
| `page` | Number of pages loaded | `page=2` |

`/api/products` takes the same parameters plus `scope` (`men`, `men/polo-tshirt`, none for the whole shop), `start` (first page, 0-based) and `pages` (1 to 10). It returns `{ products, total }`, plus `sizeGroup` (the Size options for the other filters) when a filter other than size or sort is active.

One Zod schema parses and validates these on both the client and the server. Unknown parameters are ignored. Invalid values fall back to defaults.

### How rendering works
- The category page itself is **ISR**: it renders the header, the filter definitions, the price bounds and the **first 12 products with default settings**. It does **not** read `searchParams` on the server (that would make it dynamic).
- When the URL has parameters, the client reads them, shows skeletons, and fetches results from `GET /api/products`. Results are public data, so the response is cached by Vercel's CDN: `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`. Repeated queries during an ad burst do not hit the database.
- A shared filtered link therefore shows a short skeleton before the filtered products. This is the price of keeping the base page fast.
- Filter definitions and price bounds change rarely and are revalidated by tag `categories` and `products`.

### SEO
- Only the base URL (no parameters) is indexed. Any URL with parameters has a canonical link to the base path and `robots: noindex, follow`. The canonical is in the cached HTML; `noindex` is an `X-Robots-Tag` header for the fixed parameter names (`next.config.ts`) and a robots meta tag added in the browser (which also covers `f_<group>`).
- BreadcrumbList JSON-LD on every listing. ItemList JSON-LD for the first 12 products is optional.
- Page `<title>`: main category "Men | Trade & Things"; subcategory under Men or Women "Polo Tshirt for Men | Trade & Things"; other categories "<Name> | Trade & Things". A per-category override field is allowed.

## 10. Images and performance

- The first **3 cards** use `priority` (the LCP candidates). All others lazy-load.
- Card image `sizes` and the hover image rules are in `PRODUCT-CARD.md`. The second image is fetched on first hover only.
- Reserve the 4:5 box before images load (no layout shift). Skeleton cards use the same box.
- Target: Lighthouse mobile 90 or higher and LCP under 2.5 s on a category page with 12 cards.

## 11. Data and admin needs (for database design)

No layout is needed for admin screens (plain functional UI), but the data must exist:

- **Category:** name, slug, parent, sort order, `group_label` (Footwear), **intro text**, optional SEO title, size chart image, show-on-home settings.
- **Filter group** (per subcategory): name, slug, sort order. **Filter option:** group, label, slug, sort order. **Product to option** links (many to many).
- **Admin screens:** manage groups and options under each category; on the product form, show the groups of the product's subcategory as multi-selects.
- **Product:** price, old price, created date, **units sold**, an **in-stock flag** kept up to date by the stock function (so sorting and filtering do not scan variants), 1 to 5 images with an order, the variant SKU and size set (`docs/SKU.md`).
- **Image 1** is the card image; **image 2** is the hover image.

## 12. Search results page (`/search?q=`)

Same layout. Differences: title "Search results for "polo"", breadcrumb `Home > Search`, the **Categories** group lists the **top-level categories** (all 7), no category filter groups, and the in-section search box is hidden (the navbar search is the control). No results: "No products found for "polo"" with a link to browse the categories. Not indexed.

## 13. Accessibility

- Filters are real checkboxes and inputs with labels. Groups use `<fieldset>` and `<legend>`.
- The slider handles are focusable and arrow-key operable; the number inputs are the accessible alternative.
- Sort select has a visible label ("Sort by").
- Results region has `aria-live="polite"`: announces the count after filtering.
- Bottom sheet: focus trap, Esc, returns focus to the Filters button.
- Targets 44 x 44 px on touch.

## 14. Acceptance checks

- [ ] Main category page shows the Categories group with subcategories; subcategory page shows its own groups (Style, Origin) and not the Categories group.
- [ ] Footwear shows Men and Women sub-headings.
- [ ] Ticking two subcategories on `/men` shows products from both; URL has `sub=...`; the base page canonical is `/men`.
- [ ] Size filter matches only products whose chosen size has stock; sold-out sizes never produce a match.
- [ ] Filters AND across groups and OR within a group.
- [ ] Price range applies on release, not on every drag; invalid input is corrected.
- [ ] Out-of-stock products are last under every sort. Default sort is Newest.
- [ ] Load more adds 12 products; "Showing X of Y" is right; the button disappears at the end.
- [ ] Opening a product and pressing Back returns to the same list position (test on a phone).
- [ ] Opening a filtered link directly shows skeletons, then the filtered results.
- [ ] Any URL with parameters has noindex and a canonical to the base path.
- [ ] Mobile: Filters opens a bottom sheet, Apply applies once, Clear all clears; the filter count shows on the button.
- [ ] Empty, error and 404 states look right.
- [ ] No cookies or session read on the server for the page (it stays cached).
- [ ] Lighthouse mobile 90 or higher.

## 15. Assumptions to confirm

1. A Clear link on each group plus a Clear all link.
2. Stock filter is two checkboxes; none or both means all.
3. Page size 12 with a Load more button.
4. Sort is a native select; Newest is added as the default option.
5. Sidebar is 260 px wide and sticky.
6. No counts next to filter options at launch.
7. The price filter uses the product price and ignores variant price overrides.
8. Desktop filters apply immediately (price on release); mobile filters apply on Apply.
9. The parent category is shown by the breadcrumb, not as an extra label above the title.
10. Search in this category matches product name and SKU.
11. Intro text is editable by Admin and System Admin.
