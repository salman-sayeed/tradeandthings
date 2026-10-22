# cart
Implements: docs/layouts/CART.md (drawer, toast, store). There is no /cart page.
Routes: POST /api/cart (app/api/cart/route.ts, never cached)
Components: CartDrawerHost (client, in the shop layout: loads CartDrawer with next/dynamic on first open), CartDrawer (client: Dialog, live data, Undo, Back closes on mobile), CartLine, CartEmpty, CartFooter, CartLineSkeleton, UndoBar, LineNotice + QtyStepper (also used by checkout), useCartLines (fetch on open and when a variant is added or removed), CartSync (reads localStorage after load, syncs tabs), CartToastHost + AddedToast
Store: store.ts -> useCart ({ variantId, qty, addedAt }[] in localStorage `tt-cart`; add, setQty, remove/restore for Undo, removeMany after an order) and useCartUi (drawerOpen, toast)
Logic: cart-lines.ts -> add/clean/count, lineStatus (problem, max = min(stock, 10), "Only N left", cap), validSubtotal (tested)
Server: server/getCartLines.ts -> quote_order (checkout/server/quote.ts) with qty 1 per variant: name, slug, image, size, price, stock; missing = unavailable
Constants: constants.ts (MAX_QTY_PER_LINE 10, LOW_STOCK_THRESHOLD 5, 30-day expiry)
Gotchas: never store names, prices or stock in the browser. Lines carry the variant SKU for analytics; AddToCart is fired by the buttons, not by the store. The drawer's subtotal is display only; checkout recalculates on the server. Flagged lines disable Checkout.
