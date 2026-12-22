// Rekenritme: altijd eerst de nieuwste versie van internet, zonder internet de bewaarde versie.
const CACHE = "rekenritme-v1";
const BASIS = ["./", "manifest.webmanifest", "icoon-192.png", "icoon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASIS.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("rekenritme-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  const pagina = r.mode === "navigate";
  e.respondWith((async () => {
    const c = await caches.open(CACHE), sleutel = pagina ? "./" : r;
    const bewaard = await c.match(sleutel);
    const net = fetch(pagina ? new Request(r.url, { cache: "no-store" }) : r)
      .then(async x => { if (x.ok) await c.put(sleutel, x.clone()); return x; });
    if (!bewaard) return net;
    net.catch(() => {});
    // traag schoolnetwerk: na 4 seconden de bewaarde versie, de nieuwe staat dan klaar voor de volgende keer
    const wacht = new Promise(ok => setTimeout(() => ok(bewaard.clone()), 4000));
    return Promise.race([net.then(x => x.ok ? x : bewaard).catch(() => bewaard), wacht]);
  })());
});
