# admin/customers
Implements: docs/ADMIN.md 4.4
Routes: /admin/customers (?q= phone or name, ?blocked=yes|no, ?sort=spent|orders, ?page=), /admin/customers/[id], /admin/customers/phone-requests
Components: the list is DataList + Toolbar in page.tsx (risk badge at RISK_RATE); the detail page has StatCards and reuses NoteForm, BlockForm, UnblockButton, CourierLinks
Server: queries.ts -> listCustomers, getCustomer (view customer_stats + last 50 orders), listPhoneRequests (admin_phone_requests); actions.ts -> saveCustomerNote, reviewPhoneRequest (review_phone_change, audited). Components: PhoneRequestCard
Gotchas: customers come from orders (one per phone), not accounts. Total spent counts delivered orders only. The note is audited by a trigger.
