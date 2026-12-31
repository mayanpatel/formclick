const cacheName = "formclick-v43";
// Addresses must match index.html exactly, including ?v=, or the first offline load fails.
// tests/static.test.js checks this.
const appFiles = [
  "./",
  "./index.html",
  "./styles.css?v=3.10",
  "./library.css?v=3.10",
  "./player.css?v=3.10",
  "./trade.css?v=3.10",
  "./tour.css?v=3.10",
  "./bass-samples.js?v=3.10",
  "./piano-samples.js?v=3.10",
  "./drum-samples.js?v=3.10",
  "./sax-samples.js?v=3.10",
  "./brush-samples.js?v=3.10",
  "./walking.js?v=3.10",
  "./comping.js?v=3.10",
  "./drumming.js?v=3.10",
  "./soloing.js?v=3.10",
  "./library.js?v=3.10",
  "./core.js?v=3.10",
  "./listening.js?v=3.10",
  "./replying.js?v=3.10",
  "./players.js?v=3.10",
  "./last-turn.js?v=3.10",
  "./trading.js?v=3.10",
  "./app.js?v=3.10",
  "./library-ui.js?v=3.10",
  "./player.js?v=3.10",
  "./trade-ui.js?v=3.10",
  "./tour.js?v=3.10",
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
