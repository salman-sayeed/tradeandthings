# admin/alerts
Implements: docs/ADMIN.md 4.2 (new-order alerts)
Components: OrderAlertsProvider (client, wraps the panel) one 30-second unconfirmed count: "(N)" in the tab title, chime when it rises; OrderBadge (client) the count on the Orders link and the phone menu button; NewOrdersBar (client) "N new orders · Show" above the orders list and dashboard, refreshes on tap (ADMIN-UI.md 3.8); AlertSwitch (client) "Turn on order alerts" per device, test alert, turn off
Server: push.ts -> notifyNewOrder(orderNumber) for checkout (call inside next/server after()), sendTestAlert; actions.ts -> getUnconfirmedCount, savePushSubscription, removePushSubscription, isPushSubscriptionSaved, sendTestPush
Other: payload.ts (pure, unit-tested) notification text and dead-device rule; sound.ts Web Audio chime; public/admin-sw.js service worker; public/admin.webmanifest (iPhone Home Screen)
Env: NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (optional; without them the switch says "not set up")
Gotchas: push.ts runs on the shop (checkout) too, so it is shared code (scripts/ignore-build.sh); the tap URL is made absolute with adminUrl() (ADMIN_HOST).
Gotchas: the push shows no phone or address. 404/410 devices are deleted. Inactive staff, and devices saved before a forced logout, get nothing.
Gotchas: browsers play sound only after a tap on the page; iPhone needs the site on the Home Screen (iOS 16.4+).
