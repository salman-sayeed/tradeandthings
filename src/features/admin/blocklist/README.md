# admin/blocklist
Implements: docs/ADMIN.md 4.5 (and the Block buttons of 4.3 and 4.4)
Routes: /admin/blocklist (?tab=phone|ip, ?q=, ?page=, ?new=1 opens the Block panel)
Components: BlockForm (client; free entry in the side panel, or a preset phone/IP on orders and customers), UnblockButton (server, ConfirmDialog); the list is the shared DataList in page.tsx
Server: queries.ts -> listBlocks (optional kind), findBlock; actions.ts -> blockContact, unblockContact
Other: schemas.ts -> normalizePhone / normalizeIp store values exactly as place_order compares them (unit-tested). Server only (node:net).
Gotchas: blocked_contacts has an audit trigger; place_order refuses blocked phones and IPs.
