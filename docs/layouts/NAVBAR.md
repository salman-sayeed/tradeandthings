# Navbar and Floating Elements

Last updated: 2026-11-12. Read `CLAUDE.md`, `docs/SPEC.md` and `docs/DESIGN-TOKENS.md` first. The owner's original layout notes are the source; decisions made in discussion are merged in. Items not yet confirmed by the owner are in section 12.

Scope: desktop navbar, mobile header and menu drawer, floating cart, scroll-to-top.

> **Customer accounts are in launch scope since Nov 12** (`SPEC.md` section 17). Built in part A: the desktop Account / Sign in button (`AccountMenu`) and `DrawerProfileCard`. Until part C there is no `/account`: the menus offer Login and Register, or the name and Log out.

## 1. Component tree

```
features/layout/
  components/
    Navbar.tsx                 server. Picks desktop or mobile parts by CSS (both rendered, one hidden)
    NavbarShell.tsx            client. Scroll state (transparent or solid), home-page detection
    desktop/
      MainBar.tsx              logo, search, action buttons
      ActionButton.tsx         icon on top, label below, optional badge
      MoreMenu.tsx             hover/tap menu
      CategoryBar.tsx          Home + top-level categories
      CategoryDropdown.tsx     subcategory panel
    mobile/
      MobileHeader.tsx         menu button, centered logo, search and cart icons
      MobileSearchBar.tsx      opens under the header
      MobileDrawer.tsx         client. Slide-in menu
      DrawerProfileCard.tsx    client. Guest or logged-in card
      DrawerCategories.tsx     accordion from the category tree
      DrawerQuickLinks.tsx
    CartBadge.tsx              client. Reads the cart store
    desktop/AccountMenu.tsx    client. Account state from /api/account/me after load (built as AccountAction)
    FloatingCart.tsx           client
    ScrollToTop.tsx            client
  server/
    getNavCategories.ts        category tree, ordered, cached
```
`Navbar` and its children never read cookies or the session. Only `CartBadge`, `AccountAction`, `DrawerProfileCard`, `FloatingCart` read user-dependent state, after load. This keeps every page cacheable (SPEC section 4).

## 2. Data needed

| Data | Source | Notes |
| --- | --- | --- |
| Category tree (name, slug, parent, sort order, group label) | Database | Same query feeds navbar, footer, drawer. Cached, revalidated by tag `categories` |
| Contact links (phone, WhatsApp) | `config/site.ts` | Single source, also used by footer and Contact page |
| Cart item count | Client cart store (localStorage) | Not available on the server |
| Session (name, phone) | `/api/account/me` after load, only when the `tt-account` marker cookie exists | Never read on the server in the navbar (rule 6) |

If the category query fails, render the last cached tree. If there is none, render only Home and the main bar. Never throw.

## 3. Desktop layout (from 1024 px)

Two rows, about 112 px total (main bar about 72 px, category bar about 40 px). Container max 1400 px.

```
+--------------------------------------------------------------------------------------+
| [Logo] LogoText   [ Search products...                  ]   Track   Cart   Account  More |
|                                                            Order  (badge)  (Sign in)   |
+--------------------------------------------------------------------------------------+
|  Home   Men   Women   Jewellery   Cosmetics   Footwear   Bags   Gadgets               |
+--------------------------------------------------------------------------------------+
```

### Main bar
- Left: the logo image (`public/brand/logo.png`, about 40 px tall), linking to `/`.
- Center: search box, wide (flex grow, max about 560 px).
- Right: action buttons, each **icon on top and a text label below** (`--text-sm`).

| Button | Label | Target | Notes |
| --- | --- | --- | --- |
| Track Order | Track Order | `/track-order` | |
| Cart | Cart | opens cart drawer | **Only this button has a badge:** a small circle on the icon's corner showing the number of items in the cart. Hidden when 0. Shows `99+` above 99 |
| Account | Account (logged in) or Sign in (guest) | Opens a menu like More: guest **Login**, **Register**; logged in the name and phone, then **Log out** (**My account** comes with part C) | Decided on the client after load. Reserve the label space so nothing jumps |
| More | More | opens menu | See below |

Wishlist is **dropped**. Do not add it.

### More menu
Opens on hover (about 120 ms delay) and also on click or tap, closes on Esc or outside click. Items:

| Item | Target |
| --- | --- |
| About Us | `/about` |
| Policies | `/return-refund` (see assumption 3) |
| Call Us | `tel:` link from site config. **Also show the number as text**, because a laptop cannot place a call |
| WhatsApp | `https://wa.me/<number>` from site config, new tab |

### Category bar
- Items, left to right: **Home, Men, Women, Jewellery, Cosmetics, Footwear, Bags, Gadgets.** Home is fixed; the rest come from the category tree in its sort order.
- Categories **with** subcategories (Men, Women, Footwear) open a dropdown panel on hover and on click or tap. Categories **without** subcategories (Jewellery, Cosmetics, Bags, Gadgets) are plain links with no dropdown.
- The top-level label also links to its category page.
- Links use `--text-base`. At 1024 px all eight must fit on one row; if they stop fitting, reduce the gaps, not the text size.

### Dropdown panel contents

| Category | Panel |
| --- | --- |
| Men | All 10 subcategories in 2 to 3 columns, then a last link **Men's Footwear** pointing to `/footwear` |
| Women | All 6 subcategories, then a last link **Women's Footwear** pointing to `/footwear` (assumption 4) |
| Footwear | Two groups with headings "Men" and "Women", 4 subcategories each (from `group_label`) |

- Panel is full-width of the container, white, `--shadow-popover`, top aligned under the bar.
- Hover intent: open after about 120 ms, close after about 200 ms, so moving the pointer diagonally does not flicker. Tablets and touch screens use tap: first tap opens, tapping the label again goes to the category page. Keyboard: arrow keys move between items, Esc closes, focus returns to the trigger.

### Search
- Pressing Enter or the search button goes to `/search?q=<term>`. Trim whitespace, ignore empty input.
- **No suggestions while typing at launch** (each keystroke would be a database query). Can be added later, debounced.
- Placeholder: "Search products". Input font size at least 16 px.

## 4. Scroll behavior

| Where | At the top of the page | After scrolling more than about 10 px |
| --- | --- | --- |
| **Home page with hero slides** | Navbar is **fully transparent** (no gradient) and sits on top of the hero image. Logo, links and icons use the admin's **"Navbar text over the hero"** setting: dark (`--color-text`, default) or light (`--color-on-dark`) | Solid white at about 95% opacity, dark text, bottom border `--shadow-navbar`. **No backdrop blur** (it is slow on cheap Android phones and looks almost the same) |
| Home page with no slides, all other pages | Solid white from the start, no transition | Same |

- The navbar is fixed to the top. On the home page the hero starts at the top of the page, under the navbar. On other pages, add top padding equal to the navbar height.
- Background change uses `--duration-base`. Reduced motion: no transition.
- Both rows stay visible while scrolling (assumption 5).
- The setting is one public settings row, `hero.navbar_text` (`dark` or `light`), saved with the hero settings in `/admin/home`. The hero section (only when it has slides) renders it as a marker, `data-navbar-over="dark|light"` on its wrapper. The navbar never reads the pathname, cookies or headers for its look.
- The look is CSS only (`.navbar` in `globals.css`): `body:has([data-navbar-over]) .navbar:not([data-scrolled])` is transparent, with light text when the marker says `light`; otherwise the solid bar. The header sets `data-scrolled` after about 10 px; it is never set on the server or at the top, so the prerendered HTML already has the right look and hydration changes nothing.
- Text colour is set once on the header; everything inherits it (`currentColor`), focus outlines included. Panels with their own white background (category dropdown, More menu, search box, mobile search bar, mobile drawer) set dark text themselves.
- The logo follows the navbar text colour: `logo.png` normally, `logo-light.png` under the same condition as the light text (Tailwind variant `navbar-light`). Both are in the HTML and CSS shows one (no client JavaScript).
- The header lives in the layout and survives navigation, so it re-measures the scroll position on every route change (in a layout effect, after the router scrolls and before paint, then again on the next frame), on `pageshow` (back/forward cache) and on scroll. The hero carousel scrolls only its own strip, never the window. At the top of `/` the navbar is transparent from the first paint.
- The same applies to the mobile header (below 1024 px).
- Designers keep the top strip of every hero image clean and choose dark or light navbar text per hero set (see tokens, section 5).

## 5. Mobile layout (below 1024 px)

Header height about 56 px. Fixed, same transparent-then-white behavior on the home page.

```
+--------------------------------------+
| [Menu]        [ Logo ]      [Search][Cart]|
+--------------------------------------+
```

- **Left:** menu button. **Center:** logo image, about 32 px tall. **Right:** search icon, then cart icon with the same badge as desktop.
- Search icon opens a full-width search bar directly under the header with the input focused. Submitting goes to `/search?q=`. Close button and Esc dismiss it.
- Tablets in portrait (768 to 1023 px) use this mobile layout.

### Menu drawer
Slides in from the left, width 85% of the screen up to 360 px, with a dark backdrop (`--color-overlay`). Locks page scroll while open. Closes on backdrop tap, Esc, close button, and on any navigation. Focus is trapped inside while open.

Top to bottom:

1. **Profile card.** A fixed circular profile icon (users cannot upload a picture).
   - **Logged in:** Name, and below it the phone number, with **Log out**. From part C, tapping the card goes to `/account`.
   - **Not logged in:** "Hello There" and below it **Sign in** (`/login`) or **Register** (`/register`).
2. **Categories.** Home, then each top-level category in order. Men, Women and Footwear expand as an accordion to show subcategories (Footwear in its two groups). Others are plain links.
3. **Quick links:** Track Order, About Us, Policies, Call Us (`tel:`), WhatsApp. (Track Order is on this list because COD customers need it and the mobile header has no room for it.)

The drawer header shows the logo (about 32 px, always the dark file: the drawer is white). Category rows use `--text-lg`, subcategory rows and quick links `--text-base`.

## 6. Floating elements (all pages)

### Floating cart
- A floating bag icon with the **item count below it**, fixed on the **right side, vertically centered**. No total amount (see below).
- **Desktop only (from 1024 px).** On mobile the header already has a cart icon, and a floating one would cover content (assumption 6).
- Hidden on `/checkout`. Hidden when the cart is empty.
- Click opens the cart drawer (`docs/layouts/CART.md`). There is no `/cart` page.
- Shows the item count only, not the total: the browser stores no prices (CART.md assumption 1).
- Reads the client cart store, so it appears after load. Z-index 45.

### Scroll to top
- A circular icon button at the **bottom right**. Appears after scrolling about 400 px down. Smooth scroll to the top (instant if reduced motion).
- On mobile keep it clear of any bottom sheet and above the browser bar.

## 7. States

| State | Behavior |
| --- | --- |
| Cart empty | No badge, floating cart hidden |
| Cart not loaded yet | Badge area reserved (fixed size) so nothing shifts |
| Logged out | Account button says "Sign in"; drawer shows "Hello There" |
| Logged in | Account button says "Account"; drawer shows name and phone |
| Category data unavailable | See section 2 |
| Dropdown open | Backdrop is not needed; page below stays interactive |

## 8. Accessibility

- Navbar is a `<nav aria-label="Main">`. Dropdown triggers have `aria-expanded` and `aria-controls`.
- Every icon-only button has an `aria-label` (Menu, Search, Cart with item count, Close).
- Drawer: focus trap, Esc, returns focus to the menu button.
- Visible focus outlines (tokens). Targets at least 44 x 44 px on touch.

## 9. Performance

- The navbar is part of every page, so keep its JavaScript small: server-render everything except the client parts listed in section 1.
- Logo is a plain `<img>` of the PNG in `public/brand` with width and height set (no layout shift, no image optimization: CLAUDE.md rule 1), `fetchpriority="high"` in the navbar.
- No icon font. Use inline SVG icons.

## 10. Acceptance checks

- [ ] Home page: fully transparent over the hero with the admin's dark or light text (logo, links, icons, desktop and mobile), solid white with dark text after scrolling about 10 px; no slides and other pages are solid from the start.
- [ ] Hover menus work with a mouse; the same menus open by tap on a tablet; keyboard works.
- [ ] Moving the pointer diagonally from "Men" into its panel does not close it.
- [ ] Badge shows the right count after adding, removing and reloading, with no layout jump.
- [ ] Search with empty input does nothing; with text goes to `/search?q=`.
- [ ] Mobile drawer closes on navigation. (Phase 2: it shows the correct card for guest and logged-in.)
- [ ] No cookies or session read on the server for the navbar (check that the home page is still statically cached).
- [ ] Floating cart is hidden on mobile, on `/checkout` and when empty.
- [ ] Lighthouse mobile score on home is 90 or higher with the navbar in place.

## 11. Out of scope

Wishlist, search suggestions while typing, announcement bar and trust strip (proposed to the owner, not approved). (The cart **is** a side drawer: `CART.md`.)

## 12. Assumptions to confirm

1. Navbar over the hero uses dark text on a white gradient (no second logo needed). If designers prefer dark banners with white text, a white logo version is needed.
2. "Policies" in the More menu is one link, not a submenu.
3. "Policies" goes to `/return-refund`.
4. The Women dropdown also has a "Women's Footwear" link (mirrors the approved Men link).
5. Both navbar rows stay fixed while scrolling (alternative: hide the category bar on scroll down).
6. The floating cart is desktop only.
7. The Account button label is "Account" or "Sign in" (Phase 2).
