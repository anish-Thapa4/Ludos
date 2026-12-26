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

// The static build injects a content version and the subpath-relative shell.
const build = null;
if (build) {
  const scope = self.registration.scope;
  const prefix = "ludos:" + scope + ":";
  const version = prefix + build.version;
  self.addEventListener("install", (event) => {
    event.waitUntil(
      caches
        .open(version)
        .then((cache) =>
          cache.addAll(
            build.shell.map(
              (path) => new Request(new URL(path, scope), { cache: "reload" }),
            ),
          ),
        ),
    );
  });
  self.addEventListener("message", (event) => {
    if (event.data === "activate") event.waitUntil(self.skipWaiting());
  });
  self.addEventListener("activate", (event) => {
    event.waitUntil(
      (async () => {
        for (const name of await caches.keys())
          if (name.startsWith(prefix) && name !== version)
            await caches.delete(name);
        await self.clients.claim();
      })(),
    );
  });

  self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET" || !request.url.startsWith(scope)) return;
    const url = new URL(request.url);
    const path = url.pathname.slice(new URL(scope).pathname.length);
    const data = /^(current|archive|players|managers|matches)\/.+\.json$/.test(path);
    const page =
      request.mode === "navigate" &&
      (path === "" || path.endsWith("/") || path.endsWith("index.html"));
    if (!page && !data && !build.shell.includes(path)) return;
    // Avoid keeping tracking query strings in Cache Storage.
    const key = new URL(path, scope).href;
    const cache = caches.open(version);
    const cached = cache.then((store) => store.match(key));
    const update = async () => {
      const response = await fetch(key, { cache: "no-cache" });
      if (response.ok && !response.redirected)
        await (await cache).put(key, response.clone()).catch(() => {});
      return response;
    };
    if (data) {
      const fresh = update();
      event.waitUntil(fresh.catch(() => {}));
      event.respondWith(cached.then((hit) => hit || fresh));
      return;
    }
    event.respondWith(
      (async () => {
        const hit = await cached;
        if (hit) return hit;
        try {
          return await update();
        } catch (error) {
          if (!page) throw error;
          // SPA navigation may have visited this route without fetching its HTML.
          const home = await (await cache).match(scope);
          const html = (await home.text()).replace(
            '<base href="./"',
            '<base href="' + scope + '"',
          );
          return new Response(html, {
            headers: { "Content-Type": "text/html;charset=utf-8" },
          });
        }
      })(),
    );
  });
}
