# CLAUDE.md: Trade & Things

E-commerce site for a lifestyle brand in Bangladesh. **Launch: October 25, 2026.** One developer plus AI assistants.

## Read order (do this at the start of every session)
1. This file.
2. `docs/SPEC.md`, the source of truth for decisions. Section 18 lists open questions: **ask, never assume.**
3. Only the file for the thing you are building: `docs/layouts/NAVBAR.md`, `FOOTER.md`, `LANDING.md`, `CATEGORY-LISTING.md`, `PRODUCT-CARD.md`, `PRODUCT-PAGE.md`, `CART.md`, `CHECKOUT.md`, `TRACK-ORDER.md`, `AUTH.md` (Phase 2); `docs/ADMIN.md` for anything under `/admin`; `docs/DESIGN-TOKENS.md` for any visual work; `docs/SKU.md` for anything touching products, variants, stock or orders.

If a request conflicts with the docs, say so before writing code.

## Hard rules
1. **Budget:** only Vercel Pro and Supabase Pro are paid. Never add a paid service, a plan upgrade or a usage-billed feature (image optimization, image transformations, SMS, Redis, monitoring) without raising the cost first.
2. **Layouts are the source of truth for UI.** Do not build a page or section whose layout file does not exist yet.
3. **Stay in Phase 1 scope** (`docs/SPEC.md` section 17). Phase 1 is a guest-only store plus the staff admin area: **no customer accounts**. Never build anything marked **Phase 2** in the docs (customer login, register, Google login, `/account`, saved addresses, logged-in checkout). Out-of-scope items need a new decision.
4. **Logic and looks stay separate.** Data fetching, validation and server actions live in `server/` files. Components receive plain typed props. The prop types are the contract a styling AI works against.
5. **No hard-coded colors, fonts or spacing.** Use tokens (`docs/DESIGN-TOKENS.md`).
6. **Never read cookies, headers or the session in layouts or in ISR pages.** It turns every page dynamic and removes the caching the site depends on. Anything that depends on the user (cart count, account menu, live stock) is a small client component that loads after the page.
7. **Never trust the browser for money or stock.** The server recalculates prices, totals and stock at checkout.
8. **Security:** RLS on every table, `service_role` key only on the server, Zod validation on client and server, no SQL built from strings.
9. **Every schema change is a migration file** in `supabase/migrations`. Develop against local Supabase (CLI + Docker). Never point preview deployments at the production database.
10. **A section with no data renders nothing.** No placeholder content in production. Seed data for development only.
11. **Stack is fixed:** Next.js (App Router), React, TypeScript, Tailwind CSS, Supabase. **No separate backend server** (no NestJS, no Express): it would need paid hosting. Backend logic is Next.js server actions and route handlers plus Postgres functions (RPC).
12. **Keep client JavaScript small.** No heavy libraries (moment, big UI kits, animation libraries) without asking. Cart state uses a tiny store (Zustand with localStorage).
13. **Icons:** `lucide-react` for interface icons. The five social icons (Facebook, Instagram, YouTube, X, TikTok) come from `react-icons/fa6`, imported by name from that path, or from inline SVG. No icon fonts, no other icon libraries.

14. **SKUs follow `docs/SKU.md`.** Never invent a SKU format or code. The ERP creates products later and the website only reads them, so the admin product form is a temporary, minimal stopgap: do not over-build it.

## Git and secrets
- Work on one branch per task (`feat/navbar`, `feat/product-card`). Make a small commit after every working step. Merge into `main` only when it works and has been tested.
- **Never run `git push --force`.** Pushes are approved by the developer.
- **Never commit secrets.** `.env*` is in `.gitignore`. The Supabase `service_role` key lives only in Vercel environment variables (and a local `.env.local` that is ignored). Do not read it, print it or paste it into any file.
- Vercel builds a preview for every branch. Previews use local or test data, never the production database.
- The GitHub repo is private. Do not use GitHub Actions or the `@claude` GitHub app that run on API billing (a new cost); use VS Code with Claude Code and local git.
- Tag the launch build `v1.0-launch` so it can be rolled back to.

## Code layout
```
src/
  app/                    routes only, thin. page.tsx lists sections, nothing else
    (shop)/               storefront pages with navbar and footer: /, categories, product, search, checkout, order, track-order, content pages
    (auth)/               customer login and register pages (Phase 2)
    admin/                staff area with its own layout, including /admin/login
    api/                  route handlers
  features/<name>/        home, catalog, cart, checkout, orders, auth, account, admin
    components/           presentational components, typed props
    server/               queries, actions, validation (no JSX)
    schemas.ts            Zod schemas shared by client and server
    README.md             what this feature does, in 10 lines
  components/ui/          shared presentational pieces (Button, Modal, BottomSheet)
  config/site.ts          name, address, phone, email, WhatsApp, social links (single source)
  lib/                    Supabase clients, formatPrice, utilities
  styles/tokens.css       design tokens
supabase/migrations/
docs/
```
- Group by feature, not by file type. Adding, removing or reordering a page section is a one-line change in `page.tsx`.
- Extract shared code only when it appears a third time.
- Each feature folder has a short README. `ARCHITECTURE.md` and `DATABASE.md` are written once real code exists, not before.

## How to work (saves usage)
- One task per session. Start from this file plus the one relevant layout doc.
- Write a short plan before large tasks. Ask for small diffs, not rewrites.
- Do backend and logic first; the bare UI is styled later by another pass.
- Verify limits and prices against the provider's current docs, not memory.
- Before calling a page done: check the targets in `docs/SPEC.md` section 3 on a phone profile.

## Commands
Defined in `package.json` once the repo exists. Do not invent commands; read the scripts first.
