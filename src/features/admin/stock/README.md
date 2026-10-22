# admin/stock
Implements: docs/ADMIN.md 4.7 (stock screen, consignments, low-stock list)
Routes: /admin/stock (?tab=low|consignments, ?q= SKU or product name, ?page=, ?adjust=<variant> opens the Adjust panel, ?new=1 on Consignments), /admin/stock/[variantId] (full history); old ?view=low and /admin/stock/consignments redirect
Components: MovementList (server, compact in the panel); AdjustForm, ConsignmentForm (client); ConsignmentFields (shared new-consignment inputs); lists are the shared DataList in page.tsx
Server: queries.ts -> searchVariants (all sizes when the search is empty), listLowStock (+ lowStockThreshold), getVariantStock (last 50 movements), getStockOptions, listConsignments
Server: actions.ts -> adjustStock (one rpc to adjust_stock; creates the consignment first if "New"), createConsignment
Other: schemas.ts -> the Adjust kinds (Stock in, Recount, WhatsApp sale, Phone sale, Damaged) and the movement type and sign each writes (unit-tested)
Cache tags: adjustStock expires `products` (in-stock badges)
Gotchas: stock never changes any other way: no direct writes to variants.stock_qty (a trigger refuses them). Order sales, cancels and returns write their own movements.
Gotchas: low stock = active sizes of live products at or below the setting checkout.low_stock_threshold.
Gotchas: a "New" consignment is saved before adjust_stock runs; if the adjust fails, the consignment stays (it is a real shipment).
