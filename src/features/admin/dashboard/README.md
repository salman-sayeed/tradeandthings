# admin/dashboard
Implements: docs/ADMIN.md 4.1
Routes: /admin (landing after login)
Components: DashboardCounts (server) four counts linking to filtered lists; the page also shows alerts/AlertSwitch
Server: queries.ts -> getDashboardCounts (new today in Dhaka time, unconfirmed, awaiting payment check, low-stock sizes)
