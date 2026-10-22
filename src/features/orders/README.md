# orders
Implements: docs/layouts/TRACK-ORDER.md (customer side; admin order screens are in features/admin/orders)
Routes: /order/[number] (dynamic, noindex, no order data on the server render), /track-order, POST /api/orders/lookup (never cached)
Components: OrderPage (client: recent orders or phone prompt, Refresh, one render per section ordered by width), OrderTimeline, OrderItems, OrderSummary, ShippingDetails, PaymentInstructions + PaymentForm (bKash/bank TrxID), PlacedBanner, TrackLookupForm, TrackOrderPage
Server: lookupOrder.ts -> get_customer_order after the per-IP check (only failed tries count); submitPayment.ts (action) -> submit_payment, rate limited
Logic: timeline.ts (steps, labels, payment panel rule), schemas.ts (order number cleaning, lookup, TrxID), recent-orders.ts (`tt-recent-orders`, 10 entries, 90 days; "just placed" banner flag in sessionStorage), fetch-order.ts (browser POST); tested in orders.test.ts
Gotchas: the phone is masked by the database; the full phone only lives in this browser's recent list. Every lookup failure gives the same message. Status changes are admin-only (set_order_status); no customer cancel at launch. Purchase (Meta + GA) fires only when the order was just placed in this browser, once per order number (features/analytics).
