# admin/orders
Implements: docs/ADMIN.md 4.3 (orders list and detail), 4.11 (courier check links only)
Routes: /admin/orders (?q= number or phone, ?status= default pending_confirmation | all, ?payment=, ?method=, ?channel=, ?date=yyyy-mm-dd|today, ?page=), /admin/orders/[TT-number]
Components: OrderFilters, OrderList, OrderSummary, CustomerBox, CourierLinks, PaymentList, StatusHistory (server); StatusActions, ReviewPaymentForm, RecordPaymentForm (client)
Server: queries.ts -> listOrders, getOrder (items, payments, history, order_risk, customer_stats), getOrderOptions, getCustomerFigures, dhakaDayRange
Server: actions.ts -> changeOrderStatus (set_order_status), reviewOrderPayment (review_payment), recordOrderPayment (record_payment), saveOrderNote
Other: status.ts -> labels and allowed moves, mirrors set_order_status (unit-tested); couriers.ts -> panel links (no confirmed per-phone URL yet)
Cache tags: cancel and return expire `products` (stock comes back); every write revalidates /admin
Gotchas: the database decides; the buttons are only a hint. A stale page gets "The order changed in the meantime".
Gotchas: Pending confirmation is listed oldest first, every other view newest first. Dates are Dhaka days.
Gotchas: block and unblock come from ../blocklist; the admin note is audited by a trigger.
