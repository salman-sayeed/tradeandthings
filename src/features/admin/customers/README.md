# admin/customers
Implements: docs/ADMIN.md 4.4
Routes: /admin/customers (?q= phone or name, ?page=), /admin/customers/[id]
Components: CustomerList (server); the detail page reuses NoteForm, BlockForm, UnblockButton, CourierLinks
Server: queries.ts -> listCustomers, getCustomer (view customer_stats + last 50 orders); actions.ts -> saveCustomerNote
Gotchas: customers come from orders (one per phone), not accounts. Total spent counts delivered orders only. The note is audited by a trigger.
