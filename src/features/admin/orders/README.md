# admin/orders
Implements: docs/ADMIN.md 4.3 (orders list and detail), 4.11 (courier check links only)
Routes: /admin/orders (?q= number or phone, ?status= default pending_confirmation | all, ?payment=, ?method=, ?channel=, ?date=yyyy-mm-dd|today, ?page=), /admin/orders/[TT-number]
Components: OrderSummary (also the confirmation email outcome), NoAddressBadge (list and detail: the address is optional), CustomerBox (40% risk badge), CourierLinks, PaymentList, StatusHistory (server); StatusActions, OrderActionBar (phone sticky next move, opens it in StatusActions by a window event), ReviewPaymentForm, RecordPaymentForm (client); the list is DataList + Toolbar + status Tabs + BulkBar in page.tsx
Server: queries.ts -> countOrdersByStatus (tab counts, head counts in parallel), listOrders, getOrder (items, payments, history, order_risk, customer_stats), getOrderOptions, getCustomerFigures, dhakaDayRange
Server: actions.ts -> changeOrderStatus (set_order_status), bulkOrderStatus (Confirm / Mark packed / Cancel with one reason for up to 25 orders, set_order_status each, skipped ones named), reviewOrderPayment (review_payment), recordOrderPayment (record_payment), saveOrderNote
Other: status.ts -> labels, badge tones, RISK_RATE, allowed moves, mirrors set_order_status (unit-tested); couriers.ts -> panel links (no confirmed per-phone URL yet)
Cache tags: cancel and return expire `products` (stock comes back); every write revalidates /admin
Gotchas: the database decides; the buttons are only a hint. A stale page gets "The order changed in the meantime".
Gotchas: Pending confirmation is listed oldest first, every other view newest first. Dates are Dhaka days.
Gotchas: block and unblock come from ../blocklist; the admin note is audited by a trigger.
