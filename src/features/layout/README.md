# layout
Implements: docs/layouts/NAVBAR.md, docs/layouts/FOOTER.md
Routes: every page under app/(shop) (mounted in app/(shop)/layout.tsx)
Components: Navbar (server: renders desktop and mobile, CSS shows one), NavbarShell (client: fixed; on / with slides fully transparent with dark or light text until 10 px scroll; re-measures on route change, next frame and pageshow), desktop/MainBar, ActionButton, MoreMenu (client), CategoryBar, CategoryDropdown (client), mobile/MobileHeader (client: menu + search state), MobileSearchBar, MobileDrawer (client, native dialog), DrawerCategories (details accordion), DrawerQuickLinks, SearchForm (client), CartButton + CartBadge (client, cart store), FloatingCart, ScrollToTop (client), Logo (src/components/ui/Logo, shared with the admin: plain img from public/brand, light file when header[data-navbar-text="light"]), Footer + footer/* (server, no client JS)
Hooks: useHoverMenu: hover intent 120/200 ms, click/tap, Esc, outside click
Server: getNavCategories -> two-level category tree in navbar order (cached, tag `categories`; failure serves the last cached tree, else [])
Static lists: links.ts (footer columns, tel/WhatsApp hrefs from config/site.ts)
Server (home): getHeroSlides -> navbarText and whether slides exist (cached, tag `hero`)
Gotchas: never read cookies here. Panels with a white background inside the header set `text-text` (header text may be light). Page top padding is `--navbar-h` (on main); the home hero pulls itself up by it. Account / Sign in is Phase 2: not built. Meta Pixel and GA4 are mounted beside the layout from features/analytics.
