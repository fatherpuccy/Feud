/*
 * Self-destroying service worker (kill switch).
 *
 * A previous version of this site briefly shipped a Monetag ad service worker
 * at /sw.js. Service workers persist in every visitor's browser until they are
 * explicitly REPLACED — deleting the file does not remove them. Worse: with the
 * SPA rule `/* /index.html 200` (public/_redirects), a missing /sw.js resolves
 * to index.html, so the browser's update check received HTML, failed to parse
 * it as JavaScript, and kept the old Monetag worker installed and running
 * (that's why the pop-up ads "came back" days later).
 *
 * This valid worker replaces that one and then removes itself: it unregisters,
 * clears any caches the old worker created, and reloads open tabs so no ad
 * worker remains. Once this has rolled out to visitors, the file can be
 * deleted again in a much later release.
 */
self.addEventListener("install", () => {
  // Activate immediately instead of waiting for existing tabs to close.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      } catch (err) {
        // Ignore — clearing caches is best effort.
      }
      try {
        await self.registration.unregister();
      } catch (err) {
        // Ignore — nothing more we can do if this fails.
      }
      // Reload every open tab so it runs with no controlling worker.
      const clients = await self.clients.matchAll({ type: "window" });
      clients.forEach((client) => {
        try {
          client.navigate(client.url);
        } catch (err) {
          // Ignore — some clients may not be navigable.
        }
      });
    })()
  );
});
