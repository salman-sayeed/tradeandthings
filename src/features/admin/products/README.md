# admin/products
Implements: docs/ADMIN.md 4.2, docs/SKU.md 8, docs/SPEC.md 12 (temporary stopgap until the ERP: keep it minimal)
Routes: /admin/products (list: ?q= name or SKU, ?category=, ?status=active|removed, ?page=), /admin/products/new, /admin/products/[id]
Components: ProductForm (client) the one form; IdentityFields (client) category, style, colour, size set (new products only); SizeStockField, ConsignmentField, SpecsField, ImageField, SizeChartField (client) its parts; SkuPreview, ProductList, ProductFilters, RemoveButton (server)
Server: queries.ts -> listProducts, getFormOptions, getProduct (session client, admin RLS)
Server: actions.ts -> saveProduct (one call to admin_save_product), removeProduct/restoreProduct (soft delete), createImageUpload (signed upload URLs; also size charts and home content kinds)
Other: image-url.ts -> only URLs in our own bucket are accepted (Zod; admin_save_product checks again, unit-tested); sku.ts -> SKU preview, mirrors the database triggers (unit-tested); image.ts -> browser resize to 4:5 WebP 400/800/1200 + blur, prepareContentImage for hero, card and logo; upload.ts -> upload to the signed URLs
Cache tags: saves and remove/restore expire `products`
Gotchas: the database builds SKUs, slug (the name; the product code is added only if taken) and style number on save; the preview's style number can move up if another admin saves a new style first.
Gotchas: category, style, colour and size set are locked after creation (database trigger). Existing stock changes on the stock screen, not here.
Gotchas: seed products use placehold.co images, which the form refuses; re-upload their images to edit them.
Gotchas: images go to Storage before the product is saved; files of an abandoned form stay in the bucket (no cleanup job yet).
