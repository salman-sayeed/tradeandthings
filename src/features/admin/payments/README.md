# admin/payments
Implements: docs/ADMIN.md 4.10 (Payments), CHECKOUT.md 6
Routes: Settings tab /admin/settings?tab=payments (?edit=<code> side panel); /admin/payments redirects
Components: PaymentMethodForm (server, side panel) label, order, instructions, on or off; the list (DataList) shows On/Off and a Placeholder details badge
Server: queries.ts -> listPaymentMethods; actions.ts -> savePaymentMethod (refuses turning the last method off)
Cache tags: none (read live)
Gotchas: the bKash number and bank details live in each method's instructions. The code and needs_payment_proof are fixed: the order flow depends on them.
