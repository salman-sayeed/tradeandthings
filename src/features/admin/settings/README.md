# admin/settings
Implements: docs/ADMIN.md 4.10 (Settings)
Routes: /admin/settings (tabs General, ?tab=delivery|payments|coupons|content: the page composes the delivery, payments, coupons and content features)
Components: SellingSettingsForm (server) one field per setting in schemas.ts, in Orders / Stock / Protection / Email cards (SETTING_GROUPS), Save bar
Server: queries.ts -> getSellingSettings; actions.ts -> saveSellingSettings (writes only the changed rows)
Other: schemas.ts -> SETTINGS (key, label, range) and the Zod schema built from it (unit-tested)
Cache tags: `products` (low-stock threshold and quantity limit show in the shop)
Gotchas: the rows come from the reference data migration; add a new setting there first, then to SETTINGS. Hero slider settings are on /admin/home.
