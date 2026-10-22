# analytics
Implements: docs/layouts/CHECKOUT.md section 9, PRODUCT-PAGE.md section 11, SPEC sections 3 and 15 (Meta Pixel + GA4)
Routes: every page under app/(shop) (mounted in app/(shop)/layout.tsx); never /admin
Components: AnalyticsScripts (client: installs the fbq/gtag queue stubs during render, loads fbevents.js and gtag.js with next/script afterInteractive, Meta PageView on each pathname)
Logic: track.ts -> initAnalytics, pageView, viewContent, addToCart, contact, initiateCheckout, purchase (BDT, both fbq and gtag; tested in track.test.ts)
Hooked in: PurchasePanel (ViewContent with the product code, AddToCart / Buy now with the variant SKU, Contact), CardActions (card and size popup add, Buy now), CheckoutPage (InitiateCheckout once per visit, first server quote), OrderPage (Purchase only when the order was just placed here)
Config: NEXT_PUBLIC_META_PIXEL_ID, NEXT_PUBLIC_GA_ID via lib/env.ts, shop project Production only (docs/DEPLOY.md B2). Unset = nothing loads, every call is a no-op
CSP: lib/csp.ts (next.config.ts); a new third-party host must be added there
Gotchas: never send name, phone, address or email; no advanced matching (autoConfig off in code, Automatic Advanced Matching off in Events Manager). GA counts client-side route changes itself (enhanced measurement): never send page_view. Purchase uses the order number as Meta eventID and GA transaction_id, and `tt-purchases-sent` in localStorage stops repeats. Add events where the add happens, not in the cart store. Zod's `Function("")` probe shows one harmless CSP eval report per page.
