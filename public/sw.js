self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data?.text() || "New Shalter Cloud notification" }; }
  const title = data.title || "Shalter Cloud";
  const options = {
    body: data.body || "You have a new notification.",
    icon: data.icon || "/icon.png",
    badge: data.badge || "/apple-icon.png",
    data: { url: typeof data.url === "string" ? data.url : "/notifications" },
    tag: data.tag || "shalter-notification",
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/notifications", self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    const existing = clients.find((client) => "focus" in client);
    if (existing) return existing.focus().then(() => existing.navigate(target));
    return self.clients.openWindow(target);
  }));
});
