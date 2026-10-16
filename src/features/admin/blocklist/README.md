# admin/blocklist
Implements: docs/ADMIN.md 4.5 (and the Block buttons of 4.3 and 4.4)
Routes: /admin/blocklist (?q=, ?page=)
Components: BlockForm (client; free entry or a preset phone/IP), UnblockButton (client), BlockList (server)
Server: queries.ts -> listBlocks, findBlock; actions.ts -> blockContact, unblockContact
Other: schemas.ts -> normalizePhone / normalizeIp store values exactly as place_order compares them (unit-tested). Server only (node:net).
Gotchas: blocked_contacts has an audit trigger; place_order refuses blocked phones and IPs.
