# admin/dashboard
Implements: docs/ADMIN.md 4.1
Routes: /admin (landing after login)
Components: StatCard (shared) Sales today + four counts linking to filtered lists; WeekChart (server, CSS bars); the page also shows the oldest unconfirmed orders, NewOrdersBar and alerts/AlertSwitch (#alerts)
Server: queries.ts -> getDashboardCounts (new today in Dhaka time, unconfirmed, awaiting payment check, low-stock sizes), getWeekSales
Other: sales.ts -> salesByDay (orders placed, cancelled left out, per Dhaka day), changeAgainst (unit-tested)
