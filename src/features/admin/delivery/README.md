# admin/delivery
Implements: docs/ADMIN.md 4.10 (Delivery), CHECKOUT.md 5
Routes: /admin/delivery
Components: ZoneForm (charge, free-over), CityThanasForm (Dhaka areas as checkboxes) (server)
Server: queries.ts -> getDeliverySettings; actions.ts -> saveZone, saveCityThanas (adds or removes area-level zone_mappings to the non-default zone)
Cache tags: none (checkout prices live through quote_order)
Gotchas: the city zone is the active non-default zone; everything not ticked falls to the default zone. Districts and areas are production data (migration `..._districts_areas`: 64 districts, Dhaka's 50 city thanas); nothing is ticked until an Admin does it (seed.sql ticks a few locally).
