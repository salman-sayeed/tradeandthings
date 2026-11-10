# Content pages and Contact

Last updated: 2026-10-22. Read `CLAUDE.md`, `docs/SPEC.md` sections 4 and 13 and `docs/DESIGN-TOKENS.md` first. Proposed by the AI (SPEC section 13, pages 10 and 11).

## 1. Content template

One template for About (`/about`), Terms (`/terms`), Privacy (`/privacy`), Return & Refund (`/return-refund`), Payment & Shipping (`/payment-shipping`) and FAQ (`/faq`).

```
features/content/components/
  ContentPage.tsx      server: title, last updated, body
  MarkdownBody.tsx     server: renders the Markdown subset (section 3) as React elements
```

```
+------------------------------------------+
| About Us                       (H1)      |
| Last updated 22 Oct 2026   (muted, sm)   |
|                                          |
| ## Heading                               |
| Paragraph text ...                       |
| - list item                              |
+------------------------------------------+
```

- One column, centered, max width about 720 px (readable line length), `--gutter` on the sides, `--section-gap` above and below.
- H1: `--text-2xl` (from 1024 px `--text-3xl`), weight 700. One H1 per page; Markdown `#` is shown as H2.
- Body: `--text-base`, `--color-text`. H2 `--text-xl` 600, H3 `--text-lg` 600, space between blocks about 16 px. Links `--color-accent-text`, underlined.
- **FAQ** uses the same template: each question is a `###` heading with the answer below. No accordion (no client JavaScript).

## 2. Data and behavior

- Text lives in `content_pages` (slug, title, body as Markdown, published). Admins edit it at `/admin/content`; no deploy needed.
- ISR with the `content` cache tag; a save expires it. **No row or unpublished: 404** (CLAUDE.md rule 10). Development text comes from `supabase/seed.sql` only.
- The page reads no cookies or headers.

## 3. Markdown subset (safe by construction)

`#`, `##`, `###` headings, paragraphs, `-` and `1.` lists, `**bold**`, `*italic*`, `[text](link)`. Links must start with `/`, `https://`, `mailto:` or `tel:`; anything else is shown as plain text. **Raw HTML is never rendered**: everything is React text, so `<script>` shows as text.

## 4. Contact (`/contact`)

```
features/content/components/ContactPage.tsx   server, fully static
```

```
+------------------------------------------+
| Contact Us                     (H1)      |
| Short line: how to reach us              |
|                                          |
| (phone)    Call     01XXXXXXXXX          |
| (message)  WhatsApp Chat with us         |
| (mail)     Email    hello@...            |
| (pin)      Address  ...                  |
|                                          |
| Follow us  (o)(o)(o)(o)(o)               |
+------------------------------------------+
```

- Same 720 px column as the content template. Each contact line is a link row at least 44 px tall: `tel:`, `https://wa.me/...` (new tab), `mailto:`, and the address links to the Google Maps pin (`contact.mapUrl`, new tab). Icons from `lucide-react`.
- Social icons reuse the footer's `SocialIcons`; a network with no URL is not shown.
- **Reads only `src/config/site.ts`.** No contact form (SPEC section 13).

## 5. Acceptance checks

- [ ] Each of the six routes shows its published page; unpublished or missing returns 404.
- [ ] Saving in `/admin/content` shows the change on the shop right away.
- [ ] `<b>hi</b>` and `[x](javascript:alert(1))` in the body show as plain text.
- [ ] Changing the phone in `config/site.ts` changes the Contact page.
- [ ] One H1 per page; unique title and description in the page head.
