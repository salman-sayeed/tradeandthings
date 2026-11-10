# Landing Page (Home)

Last updated: 2026-10-10. Route `/`. Read `CLAUDE.md`, `docs/SPEC.md` and `docs/DESIGN-TOKENS.md` first. Source: the owner's landing page notes plus decisions from discussion. The navbar and footer are in `NAVBAR.md` and `FOOTER.md`. The product card and size popup are in `PRODUCT-CARD.md`.

## 1. Page structure

`app/(shop)/page.tsx` contains **only the ordered list of sections**. Adding, removing or reordering a section is a one-line change.

| # | Section | Component | Data |
| --- | --- | --- | --- |
| 1 | Hero | `HeroSection` | Hero slides and hero settings |
| 2 | Shop by Category | `CategoryStrip` | Categories flagged for home |
| 3 | New Arrival | `NewArrivals` | Latest products |
| 4 | Brand scroll | `BrandScroll` | Brand logos |
| 5 | Men | `CategoryProductSection slug="men"` | Products in Men and its subcategories |
| 6 | Women | `CategoryProductSection slug="women"` | Products in Women and its subcategories |

```
features/home/
  components/
    HeroSection.tsx            server. Fetches slides, renders HeroCarousel
    HeroCarousel.tsx           client. Scrolling, drag, autoplay
    CategoryStrip.tsx          server. Renders cards, CategoryStripScroller
    CategoryStripScroller.tsx  client. Left/right buttons
    NewArrivals.tsx            server
    BrandScroll.tsx            server (CSS animation, no JS)
    CategoryProductSection.tsx server. Reused for Men and Women (props: slug, title)
    SectionBoundary.tsx        error boundary: a failing section renders nothing and logs the error (no paid error monitoring at launch)
    SectionHeader.tsx          title + optional "See all" link
  server/
    getHeroSlides.ts, getHomeCategories.ts, getNewArrivals.ts, getBrands.ts, getCategoryProducts.ts
  constants.ts                 NEW_ARRIVAL_COUNT, CATEGORY_SECTION_COUNT, HERO defaults
  README.md
```
Each section fetches its **own** data and is wrapped in `SectionBoundary`. The product grid and card come from `features/catalog` (`ProductGrid`, `ProductCard`) and are not duplicated here.

### Rules for every section
- **No data means the section renders nothing.** No placeholder text, no fake brands, no empty frames in production. Seed data for development only.
- Home is ISR with a 300 s baseline plus on-demand revalidation by tag (`hero`, `categories`, `products`, `brands`) when an admin edits.
- One `<h1>` for the page. It is visually hidden: "Trade & Things: lifestyle shopping in Bangladesh".
- Structured data: Organization and WebSite JSON-LD on this page.
- **Only the first hero slide loads with priority.** Everything below the fold lazy-loads. The page has about 36 product images; none of them may block the first paint.
- Spacing between sections: 40 px on mobile, 64 px on desktop (tokens).

## 2. Hero

A full-width image carousel at the top. The images run edge to edge with **no white space on the left or right**, and the hero sits **under the transparent navbar** (see `NAVBAR.md`, section 4).

### Behavior
- 3 to 4 slides, set by admins (1 to 6 allowed).
- Scroll left or right with **arrow buttons** (desktop) and by **dragging or swiping**. Mouse drag is needed on desktop; touch uses native scrolling.
- Dots show the current slide and can be clicked.
- Implementation: native CSS scroll-snap plus a small pointer-drag handler. No heavy carousel library. (If mouse drag proves fiddly, a small free library such as Embla is acceptable; tell the owner.)
- **Autoplay is a client requirement and must be configurable.** Admin settings: autoplay on or off, seconds per slide (default 5, range 3 to 10). With autoplay off the hero is a fixed carousel the visitor moves by hand.
  - Pauses on hover, on touch and on keyboard focus.
  - Pauses when the browser tab is hidden.
  - **Does not autoplay when the device has reduced motion turned on.**
  - Include a small pause and play button (accessibility: moving content over 5 seconds needs a way to stop it).
  - Preloads the next slide's image so there is never a blank frame.
  - Loops from the last slide to the first.
- **One slide only:** no arrows, no dots, no autoplay.
- Arrows are hidden on touch devices. Dots stay.

### Size and images
Full screen, like a fashion lookbook (owner, Oct 24; reference bioxin.com): the image fills the screen edge to edge under the transparent navbar. Full-body photos are **never cropped at upload**; the admin sets a focal point per image and the shop keeps it in view.

| Image | Recommended source | Refused below | Files made at upload (WebP, ratio kept, never upscaled) | Shown |
| --- | --- | --- | --- | --- |
| Desktop | 1920 x 1080 px (16:9), landscape required | 1600 px wide | 1920 wide (about 250 KB) and 1280 wide | 768 px and wider |
| Mobile | 1080 x 1920 px (9:16), portrait required | 900 px wide | 1080 wide (about 150 KB) and 720 wide | below 768 px |

- Between the minimum and the recommended width the image saves with a visible warning. Every message shows the detected size ("Got 1500 x 844 px; desktop needs at least 1600 px wide"); the wrong orientation says which slot to use. Sizes are read after EXIF orientation.
- **Height:** below 768 px the slide is `100svh` (full screen on every phone; a 9:16 image on a taller phone is cropped at the sides around the focal point). From 768 px the slide is full width with `aspect-ratio: 16/9` and `max-height: 100svh`: on screens taller than 16:9 (laptops at 16:10, tablets at 4:3) the hero is exactly a 16:9 image and nothing is cropped; on wider screens (21:9) it fills the screen height and the focal point decides what is cropped top and bottom. No layout shift: the box size never depends on the image.
- `object-fit: cover`, `object-position` from the focal point (X and Y in percent, 50/50 = centre), set separately for the desktop and mobile image. No gradient or overlay.
- `<picture>`: a mobile `<source>` (`max-width: 767px`) and a desktop `<source>`, each with a `srcset` of its two widths and `sizes="100vw"`. Slides uploaded before Oct 24 have one file per image and use it alone.
- Plain `<img>`: no `next/image` optimization or Vercel image transformation (CLAUDE.md rule 1).
- First slide: `loading="eager"`, `fetchpriority="high"`, and a preload per media query with the same `srcset` and `sizes`. Other slides are lazy; the next slide is switched to eager after the page `load` event so autoplay never shows a blank frame.
- Designer rules: keep the subject and any text away from the top strip (navbar) and from the edges that crop on other screen shapes; the admin preview shows the crop on a 16:10 laptop, 21:9 wide screen, 4:3 tablet and 9:19.5 phone.

### Data (per slide)
`desktop image URL` (+ the 1280 wide URL), `mobile image URL` (+ the 720 wide URL), desktop and mobile `focal point` (X, Y: 0 to 100, default 50), `alt text`, `link URL` (optional, the whole slide is a link when set), `sort order`, `active` flag. Optional stretch (only if time allows): `start date` and `end date` so a sale banner switches itself on and off.
Settings (one row each): `autoplay`, `interval seconds`, `navbar text` (dark or light, default dark: the colour of the transparent navbar over the hero, `NAVBAR.md` section 4).

### Empty state
No active slides: render nothing, and the page starts with the first section under the navbar. (Add top padding equal to the navbar height in that case, because the navbar is not over an image.)

## 3. Shop by Category

- Section title: **Shop by Category**.
- Cards are small to medium: an image, and the **category name below the image**.
- **Tablet and desktop:** 4 cards visible from 768 px, 5 from 1024 px, 6 from 1280 px (owner, Nov 10: slightly smaller on PC), with left and right buttons; the rest scroll in. Buttons are disabled at the ends. Fewer cards than a row stay left-aligned at the same size.
- **Mobile:** about 2.5 cards visible (so the user sees there is more), swipe, no buttons.
- Native scroll-snap. The cards are links.

### Data
Admin chooses which categories appear here and in what order. Each card has: `label`, `image URL`, `target category` (any category or subcategory), `sort order`, `show on home`.
Because cards map to **real subcategories only**:
- Starting set to seed: Men Formal Shirt, Men Casual Shirt, Men Polo Tshirt, Men Tshirt (Regular Tshirt), Men Suit (Suits), Saree, Kurti, Footwear (label "Men Footwear" and "Women Footwear" may both point to `/footwear`), Jewellery, Cosmetics. More can be added later.
- "Indian" and "Pakistani" versions of Saree and Kurti are **not** separate cards. They are a filter inside the category page (defined in the category listing layout).
- Image: 1:1, 600 x 600 px, about 40 KB.

## 4. New Arrival

- Section title: **New Arrival**.
- **Desktop:** 4 cards per row, 2 rows, 8 cards total. **Mobile:** 2 per row, 8 cards total (4 rows).
- The count is one constant, `NEW_ARRIVAL_COUNT = 8`. To show more rows later, change the constant.
- Data: the latest active products by creation date. Out-of-stock products may appear (the card shows their state).
- Uses `ProductGrid` and `ProductCard`.

## 5. Brand scroll

- A section with a heading (text such as "Our Brands", final wording from the owner) and a row of brand logos.
- **Auto-scrolls continuously** (CSS animation, no JavaScript), pauses on hover. On touch devices the row can also be swiped natively. No left or right buttons.
- Logos are for display only (**no links**).
- Logos keep the colors they are delivered in (no grayscale effect, assumption 3).
- Data: `brands` with `name`, `logo URL`, `sort order`, `active`. Logo: transparent background, about 300 x 120 px, about 10 KB, shown at a fixed height.
- **Fewer than about 5 logos:** do not animate (a short row looks broken); show them centered and static.
- Reduced motion: no animation, row is swipeable.
- No data: render nothing. Placeholders exist in development seed data only.

## 6. Men and Women sections

Two instances of the same component: `<CategoryProductSection slug="men" title="Men" />` and the same for Women.

- **Desktop:** 4 cards per row, 3 rows = **12 cards**. **Mobile: first 6 cards** (3 rows of 2) to limit scrolling. Render 12 and hide items 7 to 12 below 768 px with CSS (hidden lazy images do not download).
- Below the grid, a **See All** button linking to the category page (`/men`, `/women`).
- The count is one constant, `CATEGORY_SECTION_COUNT = 12`. Rows can be increased later.
- Data: the latest active products in that category **including its subcategories**. (A Footwear product does not appear under Men, because a product has one category.)
- Section header: the category name only. The See All button below the grid is the link, so no second "See all" in the header.
- Empty: render nothing.

## 7. Performance and loading

- Hero first image is the Largest Contentful Paint element: about 150 KB on a phone (1080 wide), about 250 KB at 1920 wide (the 1280 file on smaller laptops).
- Below-the-fold sections lazy-load images with correct `sizes` and a blur placeholder.
- Client JavaScript on this page is limited to: hero carousel, category strip buttons, product card actions, and the navbar's client parts.
- Loading states: sections are server-rendered and cached, so there are no skeletons. Product card actions load after the page and must not shift layout.
- Target: Lighthouse mobile 90 or higher, LCP under 2.5 s on a mid-range Android phone on 4G.

## 8. Accessibility

- Hero: `aria-roledescription="carousel"`, each slide labeled "1 of 4", arrows and dots have labels, pause button works with keyboard.
- Category strip and brand row are lists of links with visible focus.
- Section titles are headings in order (`h2`).

## 9. Acceptance checks

- [ ] Hero fills the screen width with no side gaps at 360, 768, 1280 and 1920 px; full height on phones; a 16:9 box on 16:10 and 4:3 screens; full height on 21:9.
- [ ] Hero shows the mobile image on a phone and the desktop image on a laptop (check the network tab).
- [ ] Autoplay on, off, paused on hover, stopped on hidden tab, stopped with reduced motion.
- [ ] One slide: no arrows or dots. Zero slides: nothing renders and the page is not broken.
- [ ] Category strip: 4 visible on desktop with buttons, about 2.5 on mobile with swipe.
- [ ] New Arrival shows 8 cards on desktop and mobile; changing the constant changes the count.
- [ ] Men and Women show 12 cards on desktop and 6 on mobile, and "See All" goes to the right page.
- [ ] Empty brand table: the section is gone, nothing else changes.
- [ ] An admin edit to a banner appears on the live site without a redeploy (on-demand revalidation).
- [ ] Throwing an error inside one section does not remove the others.
- [ ] Lighthouse mobile 90 or higher; no layout shift when images load.

## 10. Assumptions to confirm

1. Section order is as in section 1. Other category sections (Footwear, Jewellery, Cosmetics, Bags, Gadgets) are not on the home page at launch. One line in `page.tsx` adds one.
2. Men and Women sections show the newest products. A "featured first" rule can be added later.
3. Brand logos stay in their delivered colors (no grayscale effect).
4. The hero pause button is acceptable on the design (small, bottom corner).
5. "Men Footwear" and "Women Footwear" category cards both point to `/footwear`.
6. Admin edits of hero, home categories and brands are done by Admin or System Admin (decided Oct 14).
7. Product cards on the home page use the 4:5 product image (not square), so the New Arrival, Men and Women sections are taller than they would be with square images. The home category cards stay 1:1.
8. Home cards use the compact variant: one image and a slight zoom on hover. The second-image hover is for listing pages only.
