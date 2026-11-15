# admin/customers
Implements: docs/ADMIN.md 4.4
Routes: /admin/customers (?q= phone or name, ?blocked=yes|no, ?sort=spent|orders, ?page=), /admin/customers/[id], /admin/customers/phone-requests ("Phone numbers": change requests for Admins; ?q= account search and Release phone for System Admins)
Components: the list is DataList + Toolbar in page.tsx (risk badge at RISK_RATE); the detail page has StatCards and reuses NoteForm, BlockForm, UnblockButton, CourierLinks
Server: queries.ts -> listCustomers, getCustomer (view customer_stats + last 50 orders), listPhoneRequests (admin_phone_requests), findAccounts (admin_find_accounts, System Admin); actions.ts -> saveCustomerNote, reviewPhoneRequest (review_phone_change, audited), releasePhone (requireStaff("system_admin"), release_phone, audited). schemas.ts -> releasePhoneSchema (reason 5 to 500). Components: PhoneRequestCard, AccountCard, ReleasePhoneButton (client: ConfirmDialog with a required reason)
Gotchas: customers come from orders (one per phone), not accounts. Total spent counts delivered orders only. The note is audited by a trigger.
