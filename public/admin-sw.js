// Service worker for /admin order alerts (docs/ADMIN.md 4.2). Shows the push and opens the
// order when tapped. It caches nothing: the admin area is never cached.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "New order", {
      body: data.body || "",
      tag: data.tag,
      renotify: !!data.tag,
      data: { url: data.url || "/admin/orders" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/admin/orders", self.location.origin);
  if (url.origin !== self.location.origin || !url.pathname.startsWith("/admin")) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const w of windows) {
        if (new URL(w.url).pathname.startsWith("/admin") && "navigate" in w) {
          return w.navigate(url.href).then((c) => c && c.focus());
        }
      }
      return self.clients.openWindow(url.href);
    }),
  );
});
