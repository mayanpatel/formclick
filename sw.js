const cacheName = "formclick-v45.1";
// Addresses must match index.html exactly, including ?v=, or the first offline load fails.
// tests/static.test.js checks this.
const appFiles = [
  "./",
  "./index.html",
  "./styles.css?v=3.12",
  "./library.css?v=3.12",
  "./player.css?v=3.12",
  "./trade.css?v=3.12",
  "./tour.css?v=3.12",
  "./bass-samples.js?v=3.12",
  "./piano-samples.js?v=3.12",
  "./drum-samples.js?v=3.12",
  "./sax-samples.js?v=3.12",
  "./brush-samples.js?v=3.12",
  "./walking.js?v=3.12",
  "./comping.js?v=3.12",
  "./drumming.js?v=3.12",
  "./soloing.js?v=3.12",
  "./library.js?v=3.12",
  "./core.js?v=3.12",
  "./listening.js?v=3.12.1",
  "./replying.js?v=3.12",
  "./players.js?v=3.12",
  "./last-turn.js?v=3.12",
  "./hearing.js?v=3.12",
  "./note-check.js?v=3.12",
  "./trading.js?v=3.12.1",
  "./app.js?v=3.12",
  "./library-ui.js?v=3.12",
  "./player.js?v=3.12",
  "./trade-ui.js?v=3.12",
  "./tour.js?v=3.12",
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
