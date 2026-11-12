# Design Tokens

Last updated: 2026-10-22 (admin badge tints and layout variables). Part of the Trade & Things docs. Read `CLAUDE.md` and `docs/SPEC.md` first.

**Rule: no hard-coded colors, fonts, sizes or spacing in components.** Every visual value comes from a token. Restyling the site means editing the tokens file, not hunting through components. The brand colors may change later, so nothing may depend on their exact hex values.

## 1. How tokens are implemented

- One file: `src/styles/tokens.css`. Its `@theme` block **is** the Tailwind theme (Tailwind v4): every token becomes a utility and a CSS variable. `--color-accent` gives `bg-accent`, `text-accent`, `border-accent`; `--color-text-muted` gives `text-text-muted`; `--text-sm` gives `text-sm` (14/20); `--radius-md` gives `rounded-md`; `--shadow-popover` gives `shadow-popover`.
- **Tailwind's default colours and type sizes are switched off** (`--color-*: initial`, `--text-*: initial`), so `bg-red-500` or `text-gray-600` do not exist and cannot slip in. Spacing keeps Tailwind's 4 px scale, which matches section 4.
- Values that are not Tailwind keys or change by screen size (container width, gutter, grid gap, section gap, z-index, durations) are plain variables on `:root` in the same file, used as `var(--gutter)`.
- Keep this document and `tokens.css` in sync: change both in the same commit.
- Light theme only for now. Names are semantic (`--color-text`, not `--color-dark-gray`), so a dark theme can be added later by overriding the same names under `[data-theme="dark"]`.

## 2. Colors

**One exception to "no hard-coded colours" (decided Nov 11):** email clients ignore CSS variables and `<style>` blocks, so the order confirmation email (`src/features/orders/email/orderEmailHtml.ts`) uses inline styles with hex copies of these tokens in one `EMAIL_COLORS` object. When a token below changes, change it there too.

Brand colors supplied by the owner:

| Token | Hex | Role |
| --- | --- | --- |
| `--color-accent` | `#82cb27` | Light green. Primary button background, highlights, hover states, social icon hover, active indicators |
| `--color-primary` | `#52b209` | Green. Button hover/pressed, icons, borders, focus accents |
| `--color-text` | `#2b2c2e` | Dark gray. Body text, headings, text on green buttons |
| `--color-text-muted` | `#6c6d71` | Light gray. Secondary text, old prices, captions |

Added by us (confirmed by the owner: red and dark text on green; the rest are proposals):

| Token | Hex | Role |
| --- | --- | --- |
| `--color-price` | `#d92d20` | Price, discount badge background, error text |
| `--color-bg` | `#ffffff` | Page background, cards, navbar |
| `--color-bg-subtle` | `#f6f7f4` | Section backgrounds, skeletons. Never put red text on it |
| `--color-border` | `#e4e6e0` | Dividers, card borders, inputs |
| `--color-accent-text` | `#3b7f05` | Green used as **text** or a thin icon on white (links, "See all") |
| `--color-on-accent` | `#2b2c2e` | Text and icons placed on `--color-accent` or `--color-primary` |
| `--color-on-price` | `#ffffff` | Text on the red badge |
| `--color-on-dark` | `#ffffff` | Text and icons on a dark background: the dark Buy now button (`--color-text` background, 13.98:1) and the out-of-stock label (`--color-text-muted` background, 5.17:1), and the transparent home navbar when the admin picks light text over a dark hero |
| `--color-success` | `#3b7f05` | Success messages |
| `--color-warning` | `#b54708` | Low stock, notices |
| `--color-danger` | `#d92d20` | Errors, destructive buttons (same as price red) |
| `--color-overlay` | `rgba(43,44,46,0.5)` | Modal and drawer backdrop |
| `--color-neutral-subtle` | `#eef0eb` | Admin and account pages: neutral badge background, current menu link |
| `--color-success-subtle` | `#e8f5d8` | Admin and account pages: success badge background (dark text on it, 12.3:1) |
| `--color-warning-subtle` | `#fdf0e3` | Admin and account pages: warning badge background (12.5:1) |
| `--color-danger-subtle` | `#fdeceb` | Admin and account pages: danger badge background (12.2:1) |

### Contrast (WCAG, minimum 4.5:1 for normal text)

Measured with the standard WCAG formula.

| Combination | Ratio | Use |
| --- | --- | --- |
| `#2b2c2e` on white | 13.98 | OK, body text |
| `#6c6d71` on white | 5.17 | OK, secondary text |
| `#6c6d71` on `#f6f7f4` | 4.81 | OK |
| `#2b2c2e` on `#82cb27` | 7.00 | OK, button text |
| `#2b2c2e` on `#52b209` | 5.15 | OK, button text on hover |
| `#d92d20` on white | 4.83 | OK, price and badge |
| `#d92d20` on `#f6f7f4` | 4.49 | **Fails by 0.01.** Keep prices on white |
| `#3b7f05` on white | 4.97 | OK, green text |
| white on `#82cb27` | 2.00 | **Fails. Never use** |
| white on `#52b209` | 2.72 | **Fails. Never use** |
| `#52b209` as text on white | 2.72 | **Fails. Use `--color-accent-text`** |

Rules that follow:
1. Text on a green background is always `--color-on-accent` (dark gray), never white.
2. Green text on white is always `--color-accent-text`, never `--color-primary` or `--color-accent`.
3. Product cards sit on `--color-bg` (white) so red prices pass.
4. Never use color alone to carry meaning (out of stock also gets text, not only gray).

### Component color rules

| Element | Normal | Hover / active | Focus |
| --- | --- | --- | --- |
| Primary button | bg `--color-accent`, text `--color-on-accent` | bg `--color-primary` | 2 px outline `--color-text`, 2 px offset |
| Secondary button | transparent, 1 px `--color-text` border | bg `--color-bg-subtle` | same as above |
| Add-to-cart circle | border `--color-border`, icon `--color-text` | bg `--color-accent`, icon `--color-on-accent` | same as above |
| Social icons (footer) | circle `--color-bg` (white, so it shows on the `--color-bg-subtle` footer), icon `--color-text` | circle `--color-accent`, icon `--color-on-accent` | same as above |
| Links in text | `--color-accent-text`, underlined | `--color-primary` | same as above |

## 3. Typography

- **Font: Inter**, variable, loaded with `next/font/google` (self-hosted at build time, no runtime request to Google, free).
- **Fallback for the taka sign ৳: Hind Siliguri** (Bengali subset), listed after Inter in the font stack. Latin fonts usually lack ৳, and without a fallback the browser picks a random system font that looks mismatched.
- **Action on first build:** render `৳1,250` on a real Android phone and an iPhone. If it looks mismatched, load the glyph from Hind Siliguri explicitly with a `unicode-range` rule for U+09F3.
- Weights loaded: 400, 500, 600, 700 only. Do not load more.
- Prices use `font-variant-numeric: tabular-nums` so digits line up in grids.

| Token | Size / line height | Typical use |
| --- | --- | --- |
| `--text-xs` | 12 / 16 px | Badges, captions |
| `--text-sm` | 14 / 20 px | Card name, nav labels, footer links |
| `--text-base` | 16 / 24 px | Body text (never smaller on mobile inputs, which prevents iOS zoom) |
| `--text-lg` | 18 / 28 px | Card price, subheadings |
| `--text-xl` | 20 / 28 px | Section titles on mobile |
| `--text-2xl` | 24 / 32 px | Section titles on desktop |
| `--text-3xl` | 30 / 36 px | Page titles |
| `--text-4xl` | 36 / 40 px | Hero text only |

### Icons

- Interface icons (search, cart, user, menu, phone, mail, map pin, close, arrows, plus): **`lucide-react`**, imported by name. Tree-shakable, so only used icons ship.
- Social brand icons (Facebook, Instagram, YouTube, X, TikTok): **`react-icons/fa6`**, imported by name from that path, or inline SVG. Lucide does not provide brand icons.
- Default size 20 to 24 px, stroke width 1.75 to 2, color inherits `currentColor`. No icon fonts.

## 4. Layout

| Token | Value |
| --- | --- |
| Breakpoint `sm` | 640 px |
| Breakpoint `md` | 768 px (product grids switch from 2 columns to 4 on home, 3 on listing and search) |
| Breakpoint `lg` | 1024 px (desktop navbar and footer layout start here) |
| Breakpoint `xl` | 1280 px |
| `--container-max` | 1400 px, centered |
| `--gutter` | 16 px below `md`, 24 px from `md`, 32 px from `xl` |
| `--grid-gap` | 12 px below `md`, 20 px from `md` |
| `--navbar-h` | 56 px below `lg`, 112 px from `lg`. The fixed header's height: the shop layout pads its top by it; the home hero pulls itself up by it to sit under the transparent navbar |
| `--admin-sidebar-w`, `--admin-topbar-h` | 256 px, 56 px: admin sidebar width and top bar height |
| `--admin-content-max`, `--admin-form-max` | 1200 px for admin lists, 720 px for admin edit forms (`docs/layouts/ADMIN-UI.md`) |

Spacing scale (4 px base): 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80. Section vertical spacing: 40 px on mobile, 64 px on desktop.

| Token | Value |
| --- | --- |
| `--radius-sm` | 6 px (badges, inputs) |
| `--radius-md` | 10 px (cards, buttons) |
| `--radius-lg` | 16 px (modals, bottom sheets, top corners only on mobile) |
| `--radius-full` | 9999 px (circle icon buttons, social icons) |
| `--shadow-card-hover` | `0 6px 20px rgba(43,44,46,0.10)` |
| `--shadow-popover` | `0 12px 32px rgba(43,44,46,0.16)` |
| `--shadow-navbar` | `0 1px 0 var(--color-border)` |

Z-index scale: base 0, sticky navbar 40, floating cart and scroll-to-top 45, dropdown 50, drawer and bottom sheet backdrop 60, drawer and bottom sheet 61, toast 70.

Motion: `--duration-fast` 150 ms (hovers), `--duration-base` 250 ms (drawers, sheets), `--ease-standard` `cubic-bezier(0.2, 0, 0, 1)`. When the device sets reduced motion, durations drop to 0 and autoplay stops.

## 5. Image specifications (give this table to designers)

All images are delivered as **WebP** (logos may be delivered ready-made). Hero images keep the source ratio and are only resized down; everything else is cropped as listed. Admins upload; the upload screen creates the smaller sizes and rejects files over the limit. See `docs/SPEC.md` section 12 for the upload flow.

| Image | Ratio | Design size | Max file size | Notes |
| --- | --- | --- | --- | --- |
| Hero, desktop | 16:9, landscape required (ratio kept, never cropped at upload) | 1920 x 1080 px; refused under 1600 px wide, warning under 1920 | about 250 KB at 1920 (plus a 1280 wide file) | Full-body photos welcome: the admin sets a focal point that stays in view. On 21:9 screens the top and bottom are cropped around it. Keep the top strip clean so the navbar stays readable; the admin picks dark or light navbar text for the hero |
| Hero, mobile | 9:16, portrait required (ratio kept, never cropped at upload) | 1080 x 1920 px; refused under 900 px wide, warning under 1080 | about 150 KB at 1080 (plus a 720 wide file) | Separate photo, not a squeezed desktop image. Shown full screen on phones (taller than 9:16), so the sides are cropped around the focal point |
| Category card | 1:1 | 600 x 600 px | about 40 KB | One image per home category card |
| Product (1 to 5 per product) | 4:5 | 1200 x 1500 px | about 180 KB | The tool creates 400x500, 800x1000 and 1200x1500 versions. Same background style across the catalog. Non-model products: 4:5 canvas, product centered, about 10% margin. Image 1 is the main image, image 2 shows on hover in listings |
| Brand logo | free ratio | about 300 x 120 px | about 10 KB | Transparent background, shown for display only |
| Size chart | free ratio | up to 1200 px wide | about 200 KB | Must stay readable at full size (opened in a lightbox) |

Originals (PNG) are kept offline as masters and are never served.
