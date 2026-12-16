// Return to the app when a match notification is opened.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(
        (tabs) =>
          tabs
            .find((tab) => tab.url.startsWith(self.registration.scope))
            ?.focus() || self.clients.openWindow(self.registration.scope),
      ),
  );
});
