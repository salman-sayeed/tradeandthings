# CLAUDE.md: Trade & Things

E-commerce site for a lifestyle brand in Bangladesh. **Launch: November 5, 2026.** One developer plus AI assistants.

## Read order (do this at the start of every session)
Read **only** what the task needs. Do not read whole folders or every doc "for context": it wastes usage and mixes up rules.

1. This file (loaded automatically).
2. The row for your task below: its layout doc and the listed `docs/SPEC.md` sections. Open SPEC by its numbered `##` headings; do not read the whole file. Section 18 lists open questions: **ask, never assume.**
3. In code, read the feature's `README.md` before opening its files. Open only the files the change touches.

| Task | Read | SPEC sections |
| --- | --- | --- |
| Database, migrations, RLS | `supabase/README.md` first (map of every table and function), then `docs/SKU.md` or the layout doc for the tables you touch | 4, 5, 7, 10, 11 |
| Navbar, footer, floating elements | `docs/layouts/NAVBAR.md` or `FOOTER.md`, `DESIGN-TOKENS.md` | 4 |
| Home page and its sections | `docs/layouts/LANDING.md`, `PRODUCT-CARD.md` | 4, 12 |
| Product card, size popup | `docs/layouts/PRODUCT-CARD.md` | 7, 12 |
| Category listing, search | `docs/layouts/CATEGORY-LISTING.md` | 4, 7 |
| Product page | `docs/layouts/PRODUCT-PAGE.md`, `docs/SKU.md` section 6 | 7, 12 |
| Cart drawer | `docs/layouts/CART.md` | 8 |
| Checkout, place order | `docs/layouts/CHECKOUT.md` | 8, 9, 10 |
| Order page, tracking | `docs/layouts/TRACK-ORDER.md` | 10 |
| Content pages, Contact, sitemap and SEO | `docs/layouts/CONTENT.md`, `src/features/content/README.md` | 13, 15 |
| Anything under `/admin` | `docs/ADMIN.md` (what screens do), `docs/layouts/ADMIN-UI.md` (shell, shared patterns, screen layouts) (+ the layout doc it points to) | 5, 6 |
| Images and upload | `docs/DESIGN-TOKENS.md` section 5 | 12 |
| Visual styling pass | `docs/DESIGN-TOKENS.md`, the component's layout doc | 14 |
| Deployment, env vars, domains | `docs/DEPLOY.md`, `src/lib/app-mode.ts` | 2, 4 |
| Customer accounts (login, register, password reset, account menu) | `docs/layouts/AUTH.md`, `docs/layouts/NAVBAR.md` (account menu), `src/features/auth/README.md` | 5, 6, 17 |
| Account pages (`/account`, orders, profile, saved addresses, logged-in checkout picker; accounts part C) | `docs/layouts/ACCOUNT.md`, `docs/layouts/AUTH.md` (look, rules), `docs/layouts/CHECKOUT.md` section 4 | 6, 8, 10, 17 |

`docs/CHANGELOG.md` is history only; never read it to build.

If a request conflicts with the docs, say so before writing code.

## Hard rules
1. **Budget:** only Vercel Pro and Supabase Pro are paid. Never add a paid service, a plan upgrade or a usage-billed feature (image optimization, image transformations, SMS, Redis, monitoring) without raising the cost first.
2. **Layouts are the source of truth for UI.** Do not build a page or section whose layout file does not exist yet.
3. **Stay in launch scope** (`docs/SPEC.md` section 17). The store plus the staff admin area, with **customer accounts in three parts** (owner, Nov 12): **A** register, login, logout, forgot and reset password (built); **B** Google login, `/complete-profile`, the release-phone tool (built); **C** `/account`, saved addresses, logged-in checkout. Build a part only when its task says so. **Guest checkout stays**: an account is never required to order, and guest orders are never shown in an account. Never build anything else marked **Phase 2** in the docs. Out-of-scope items need a new decision.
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

14. **SKUs follow `docs/SKU.md`.** Never invent a SKU format or code. Until the ERP exists, the admin panel is the full product and stock manager (`docs/ADMIN.md`); later the ERP takes over through the same database functions. Build only what `ADMIN.md` lists for launch; items marked (after launch) wait.

## Git and secrets
- Work on one branch per task (`feat/navbar`, `feat/product-card`). Make a small commit after every working step. Merge into `main` only when it works and has been tested.
- **Never run `git push --force`.** Pushes are approved by the developer.
- **Never commit secrets.** `.env*` is in `.gitignore`. The Supabase `service_role` key lives only in Vercel environment variables (and a local `.env.local` that is ignored). Do not read it, print it or paste it into any file.
- Vercel builds production from `main` only: the Ignored Build Step skips previews (one database, and previews must never use it) and rebuilds only the project whose code changed (`docs/DEPLOY.md`). Test branches locally.
- The GitHub repo is private. The Claude GitHub app is installed only so Claude can read the repo and open pull requests. **Do not add GitHub Actions workflows** or `@claude` Action setups: they run on API billing (a new cost). Use Claude Code in VS Code or the desktop app with local git.
- Tag the launch build `v1.0-launch` so it can be rolled back to.

## Code layout
```
src/
  app/                    routes only, thin. page.tsx lists sections, nothing else
    (shop)/               storefront pages with navbar and footer: /, categories, product, search, checkout, order, track-order, content pages
    (auth)/               customer login, register, forgot and reset password (accounts part A)
    admin/                staff area with its own layout, including /admin/login
    api/                  route handlers
  features/<name>/        layout, home, catalog, cart, checkout, orders, content, admin, auth (account in part C)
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
- Each feature folder has a short README. `supabase/README.md` is the database map. `ARCHITECTURE.md` is written once the app code exists, not before.
- **One component per file**, named like the file. A file over about 200 lines is a sign to split it.

### Adding, removing or changing a page section
1. Component in `features/<name>/components/` (server by default, typed props, no data fetching inside presentational parts).
2. Its data function in `features/<name>/server/`.
3. One line in the route's `page.tsx`, wrapped in `SectionBoundary`. Removing a section is deleting that line (and its files if unused).
4. Update the feature `README.md` and the layout doc in the same commit.

### Feature README (keep it under 15 lines)
```
# <feature>
Implements: docs/layouts/<FILE>.md
Routes: /...
Components: Name (server|client), one line each
Server: file -> what it does, one line each
Cache tags: ...
Gotchas: anything a newcomer would get wrong
```
An agent should be able to change the feature after reading only this README and the files it names.

## How to work (saves usage)
- One task per session. Start from this file plus the row for the task in the read-order table.
- Search with `grep` or `rg` for a symbol before opening files; never list or read the whole `src/` tree.
- When a decision changes, update the doc where it lives and add a dated line to `docs/CHANGELOG.md` in the same commit (`docs/SPEC.md` section 19).
- Write a short plan before large tasks. Ask for small diffs, not rewrites.
- Do backend and logic first; the bare UI is styled later by another pass.
- Verify limits and prices against the provider's current docs, not memory.
- Before calling a page done: check the targets in `docs/SPEC.md` section 3 on a phone profile.

## Commands
Defined in `package.json`; do not invent others. Setup for a new machine is in `README.md`.
| Command | What it does |
| --- | --- |
| `npm run dev` | App on http://localhost:3000 (local Supabase must be running) |
| `npm run dev:admin` | Local only: (re)create the System Admin from `LOCAL_ADMIN_EMAIL` / `LOCAL_ADMIN_PASSWORD` in `.env.local` (new password, 2FA removed, lockout cleared) |
| `npm run build` | Production build; run before calling a task done |
| `npm run typecheck` | TypeScript check without building |
| `npm test` | Unit tests (`src/**/*.test.ts`, Node's test runner), including the check that every admin page and action calls `requireStaff()` |
| `npm run check:admin-auth` | Local only, with `npm run dev` running: real sessions against /admin (no session, password-only, non-staff, 2FA) |
| `npm run db:start` / `db:stop` | Start or stop local Supabase |
| `npm run db:reset` | Rebuild the local database from migrations and seed |
| `npm run db:test` | Database tests (pgTAP) |
| `npm run db:types` | Regenerate `src/lib/database.types.ts`; run after every migration and commit the result |
