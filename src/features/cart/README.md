# cart
Implements: docs/layouts/CART.md sections 1, 7, 8 (store and toast). The drawer is not built yet.
Components: CartSync (client: reads localStorage after load, syncs tabs), CartToastHost (client: 3 s toast, pauses on hover/focus), AddedToast (presentational)
Store: store.ts -> useCart ({ variantId, qty, addedAt }[] in localStorage `tt-cart`, nothing else) and useCartUi (drawerOpen, toast). cart-lines.ts -> pure add/clean/count logic (tested)
Constants: constants.ts (MAX_QTY_PER_LINE 10, LOW_STOCK_THRESHOLD 5, 30-day expiry)
Gotchas: openCart() only sets drawerOpen until CartDrawer exists. Never store names, prices or stock here.
