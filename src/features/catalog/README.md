# catalog
Implements: docs/layouts/PRODUCT-CARD.md, docs/layouts/CATEGORY-LISTING.md (with search, section 12), docs/layouts/PRODUCT-PAGE.md
Routes: /[category], /[category]/[sub], /search (ISR, never read searchParams), /product/[slug] (ISR, 50 best sellers prebuilt), GET /api/products (CDN-cached 60 s)
Components: ProductGrid, ProductCard (server, props in types.ts), CardImage, CardActions, options/* (OptionsPopup, VariantSelector, SizeChartDialog, useVariantSelection: live stock, optional cached fallback)
Components: listing/CategoryPage (server: header + Suspense whose fallback is the cached first page) -> ListingFromUrl (client, useSearchParams) -> ListingLayout (client: sidebar, mobile bar + FilterSheet, toolbar, chips, ProductResults); state in listing/useListing.ts
Components: product/ProductPage (server) with ProductGallery + GalleryLightbox, ProductInfo, PurchasePanel (the only live client part: price, sizes, qty, SKU, 4 buttons, MobileStickyBar), ProductDetails, RelatedProducts, ProductUnavailable (404)
Server: lookups.ts -> cached category tree, size sets, filter groups; resolveScope -> path to searchable ids; searchProducts -> filtered/sorted page + sizeOptions; getListing -> cached page data; productsApi -> /api/products; getProduct, getRelatedProducts; listingRoute/productRoute -> static params, metadata, 404
Pure (unit-tested): listing-params.ts (URL <-> params), listing-chips.ts, category-scope.ts, lib/buildWhatsAppLink, lib/buildProductJsonLd, lib/parseDescription
Cache tags: products, categories (lib/cached-query.ts). Lookups fall back to null, not []: a failed read throws so ISR keeps the last good page instead of caching a 404.
Gotchas: filters update the URL with history.replaceState (no server round trip). Out-of-stock always sorts last. Group filters (f_*) and sub are resolved to ids on the server from the tree, never trusted from the browser. Buy now: /checkout?buy=<id>&qty=<n>.
