# admin/coupons
Implements: docs/ADMIN.md 4.10 (Coupons), CHECKOUT.md 7
Routes: /admin/coupons (?q=, ?page=; list and new), /admin/coupons/[id]
Components: CouponList (uses so far, enable or disable), CouponForm (server)
Server: queries.ts -> listCoupons, getCoupon (uses = coupon_uses not released); actions.ts -> saveCoupon, setCouponActive
Other: schemas.ts -> codes upper case, percent 1 to 100, dates typed and shown in Dhaka time (unit-tested)
Cache tags: none (checkout checks coupons live)
Gotchas: coupons are disabled, never deleted (orders keep their uses). The cap only applies to percent coupons.
