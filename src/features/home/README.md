# home
Implements: docs/layouts/LANDING.md
Routes: / (app/(shop)/page.tsx lists the sections and sets the title, canonical and Open Graph; ISR 300 s)
Components: HeroSection (server, preloads slide 1) + HeroCarousel (client: scroll-snap, mouse drag, autoplay rules), CategoryStrip (server) + CategoryStripScroller (client buttons), NewArrivals, CategoryProductSection (slug, title; 12 desktop, 6 mobile), BrandScroll (CSS marquee from 5 logos), SectionHeader, SectionBoundary (client error boundary: a failing section renders nothing), HomeJsonLd
Server: getHeroSlides -> slides + autoplay and navbar text settings (also read by the navbar); getHomeCategories -> admin-chosen cards with their URL; getNewArrivals -> latest products; getCategoryProducts(slug) -> latest in a category and its subcategories; getBrands -> brands with a logo
Constants: constants.ts (NEW_ARRIVAL_COUNT, CATEGORY_SECTION_COUNT, hero defaults)
Cache tags: hero, categories, products, brands (lib/cached-query.ts; admin edits call revalidateTag)
Gotchas: every section returns null with no data. Data functions never throw: on error they serve the last cached value or empty.
