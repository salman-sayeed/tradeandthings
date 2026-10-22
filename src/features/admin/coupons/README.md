# admin/coupons
Implements: docs/ADMIN.md 4.10 (Coupons), CHECKOUT.md 7
Routes: Settings tab /admin/settings?tab=coupons (?q=, ?state=scheduled|expired|disabled|all, default active; ?edit=<id> / ?new=1 side panel); /admin/coupons and /admin/coupons/[id] redirect
Components: CouponForm (server, side panel); the list is DataList + Toolbar + BulkBar in the Settings page
Server: queries.ts -> listCoupons, getCoupon (uses = coupon_uses not released); actions.ts -> saveCoupon (redirects back to the tab with ?saved=1), setCouponActive, setCouponsActive (bulk)
Other: schemas.ts -> couponState (Active, Scheduled, Expired, Disabled; listCoupons filters by the same rules), codes upper case, percent 1 to 100, dates typed and shown in Dhaka time (unit-tested)
Cache tags: none (checkout checks coupons live)
Gotchas: coupons are disabled, never deleted (orders keep their uses). The cap only applies to percent coupons.
