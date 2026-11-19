# Footer

Last updated: 2026-10-24. Read `CLAUDE.md`, `docs/SPEC.md` and `docs/DESIGN-TOKENS.md` first. Source: the owner's footer notes, updated for the decisions in the spec (Career and Support Center dropped, Cosmetics added to Shop By).

## 1. Component tree

```
features/layout/components/
  Footer.tsx                server, fully static
  footer/
    FooterBrand.tsx         column 1: logo (components/ui/Logo), description, contact lines, socials
    FooterLinkColumn.tsx    columns 2 to 4: heading + list of links (props: title, links)
    SocialIcons.tsx         the 5 network icons from `react-icons/fa6` (FaFacebookF, FaInstagram, FaYoutube, FaXTwitter, FaTiktok; check exact names on install), imported by name so nothing extra ships. Inline SVG is an acceptable alternative. Other footer icons (pin, phone, mail) come from `lucide-react`
    FooterBottom.tsx        divider, copyright, credit
```
The three link columns are the same component with different props, so there is no repeated markup.

## 2. Data needed

| Data | Source |
| --- | --- |
| Company name, description, address, phone, email, WhatsApp, social URLs | `config/site.ts` (single source, shared with the navbar and the Contact page) |
| Shop By links | The category tree (top-level categories in navbar order) |
| Information and Consumer Policy links | A constant list in the footer folder (static routes) |

The footer is a Server Component. It reads no cookies or session.

## 3. Desktop layout (from 1024 px)

Four columns with unequal widths: **CSS grid `2fr 1fr 1fr 1fr`**, so about 40% / 20% / 20% / 20%. Container max 1400 px. Gap about 40 px. Background `--color-bg-subtle` (assumption 1).

```
+-----------------------------+---------------+---------------+------------------+
| [Logo]                      | Information   | Shop By       | Consumer Policy  |
| Trade & Things is an       | About Us      | Men           | Return & Refund  |
| e-commerce platform ...     | Contact Us    | Women         | Payment &        |
| (pin)  Address              | Terms and     | Jewellery     |   Shipping       |
| (call) Phone                |  Conditions   | Cosmetics     | FAQ              |
| (mail) Email                | Privacy       | Footwear      |                  |
| (o)(o)(o)(o)(o)  socials    |  Policy       | Bags          |                  |
|                             |               | Gadgets       |                  |
+-----------------------------+---------------+---------------+------------------+
| ------------------------------------------------------------------------------ |
| (c) 2026 Trade & Things            Handcrafted for Trade & Things by </ SALMAN>|
+--------------------------------------------------------------------------------+
```

### Column 1: brand
Top to bottom:
1. Company logo with tagline, `public/brand/logo-tagline.png`, about 64 px tall (links to `/`). The footer background is light, so the dark file; `logo-tagline-light.png` is for a dark footer.
2. Short description. Starting text: "Trade & Things is an e-commerce platform dedicated to providing quality and reliable lifestyle items to every home." (Final text from the owner goes in `config/site.ts`.)
3. Location icon and address, a link to the Google Maps pin (`contact.mapUrl`, new tab).
4. Call icon and phone number (`tel:` link).
5. Mail icon and email address (`mailto:` link).
6. Circle social icons in this order: **Facebook, Instagram, YouTube, X (Twitter), TikTok.**
   - Resting: `--color-bg` (white) circle with dark icon, so it stands out on the `--color-bg-subtle` footer (same rule in `DESIGN-TOKENS.md`). **Hover and focus: circle turns `--color-accent`**, icon `--color-on-accent`.
   - Open in a new tab with `rel="noopener noreferrer"`. Each has an `aria-label` ("Trade & Things on Facebook").
   - A network with no URL in the config is not rendered.

### Column 2: Information
About Us (`/about`), Contact Us (`/contact`), Terms and Conditions (`/terms`), Privacy Policy (`/privacy`).
**Career is dropped.**

### Column 3: Shop By
Men, Women, Jewellery, Cosmetics, Footwear, Bags, Gadgets, generated from the category tree, each linking to its category page.

### Column 4: Consumer Policy
Return & Refund (`/return-refund`), Payment & Shipping (`/payment-shipping`), FAQ (`/faq`).
**Support Center is dropped** (merged into Contact Us and FAQ).

### Bottom bar
A thin divider line, then two lines (or one row with text left and right on desktop):
- `© 2026 Trade & Things` (the year comes from `config/site.ts`)
- `Handcrafted for Trade & Things by </ SALMAN>`, where `</ SALMAN>` links to https://github.com/salman-sayeed (new tab); text and link live in `src/config/site.ts` (`credit`)

## 4. Mobile layout (below 1024 px)

Single column flow, 16 px gutters:
1. Column 1 (brand) full width.
2. **Information and Shop By side by side** (two columns).
3. **Consumer Policy** below, full width.
4. Divider and bottom bar, centered text, stacked.

At 360 px wide, two link columns are about 160 px each, so long labels ("Terms and Conditions") may wrap to two lines. That is acceptable. Do not shrink the font below `--text-sm`.

## 5. Behavior and styling rules

- Links: `--color-text`, `--text-sm`. Hover: `--color-accent-text` with an underline. Do not use the light green as text on white.
- Link tap targets at least 44 px tall on mobile (padding on the list items, not larger text).
- Column headings: `--text-base`, weight 600.
- The footer sits below all page content. Pages shorter than the screen must not leave the footer floating mid-screen (page wrapper uses a full-height flex column).
- The floating cart and scroll-to-top must not cover the footer's bottom bar text (scroll-to-top sits above it).

## 6. Accessibility

- `<footer>` landmark. Each link column is a `<nav aria-label="Information">` (and so on) with a heading.
- Social icons are links with labels, not icon-only anonymous links.
- Contrast: footer text on `--color-bg-subtle` must stay at or above 4.5:1 (dark gray is 13+, light gray 4.81).

## 7. Acceptance checks

- [ ] Columns are 40/20/20/20 on desktop and stack as described on mobile.
- [ ] Shop By matches the navbar categories and order, including Cosmetics, Footwear and Bags.
- [ ] No Career, Support Center or wishlist link anywhere.
- [ ] Changing the phone number in `config/site.ts` changes the footer, the More menu and the Contact page.
- [ ] Social hover turns the circle to the accent color; keyboard focus does the same.
- [ ] A missing social URL removes that icon without breaking the row.
- [ ] No layout shift; the page loads without any client JavaScript from the footer.

## 8. Assumptions to confirm

1. Footer background is a subtle off-white (`--color-bg-subtle`). Say so if the owner wants white or dark.
2. Real address, phone, email, WhatsApp number and social URLs are still needed (spec section 18). Until then, the config holds clearly fake development values that must be replaced before launch.
3. Copyright year is stored in config as 2026, not computed, so it does not change by itself.
