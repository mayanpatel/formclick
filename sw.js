const cacheName = "formclick-v58";
// Addresses must match index.html exactly, including ?v=, or the first offline load fails.
// tests/static.test.js checks this.
const appFiles = [
  "./",
  "./index.html",
  "./styles.css?v=3.13",
  "./library.css?v=3.22",
  "./player.css?v=3.22",
  "./trade.css?v=3.21",
  "./tour.css?v=3.13",
  "./bass-samples.js?v=3.16",
  "./piano-samples.js?v=3.13",
  "./drum-samples.js?v=3.13",
  "./sax-samples.js?v=3.16",
  "./brush-samples.js?v=3.13",
  "./walking.js?v=3.13",
  "./comping.js?v=3.13",
  "./drumming.js?v=3.13",
  "./soloing.js?v=3.14",
  "./library.js?v=3.13",
  "./core.js?v=3.13",
  "./keys.js?v=3.22",
  "./listening.js?v=3.13.1",
  "./replying.js?v=3.14",
  "./players.js?v=3.13",
  "./last-turn.js?v=3.14",
  "./hearing.js?v=3.13",
  "./note-check.js?v=3.13",
  "./runs.js?v=3.21",
  "./trading.js?v=3.21",
  "./kit.js?v=3.14",
  "./kit-view.js?v=3.15",
  "./my-kit.js?v=3.17",
  "./app.js?v=3.22",
  "./library-ui.js?v=3.22",
  "./player.js?v=3.22",
  "./chart-menus.js?v=3.22",
  "./run-ui.js?v=3.21",
  "./trade-ui.js?v=3.22",
  "./trainer.css?v=3.17",
  "./trainer-timing.js?v=3.17",
  "./trainer.js?v=3.22",
  "./tour.js?v=3.23",
  "./inter.woff2",
  "./manifest.webmanifest",
  "./icon.svg",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(
    appFiles.map((file) => new Request(file, { cache: "reload" }))
  )));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== cacheName).map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    fetch(event.request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(cacheName).then((cache) => cache.put(event.request, copy)));
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(event.request);
      if (cached) {
        return cached;
      }
      // Only a page load can fall back to the app page; a script or data file must fail plainly.
      return event.request.mode === "navigate" ? caches.match("./index.html") : Response.error();
    })
  );
});
