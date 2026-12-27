// Service worker do menu no tablet (/tablet/). Só controla /tablet/: não mexe no site público nem no admin.
// Rede primeiro (menu e código sempre atuais); sem rede, ou se ela demorar, usa a última cópia guardada.
const CACHE = "rio-tablet-v1";
const FONTS = "https://fonts.googleapis.com/css2?family=Comfortaa:wght@700&family=Montserrat:wght@400;500;600;700&display=swap";
const SHELL = ["/tablet/", "/tablet/app.js", "/tablet/app.css", "/rio-logo.png", "/favicon.png", "/apple-touch-icon.png", "/menu.json"];
const TIMEOUT = 4000;

const keyOf = req => {
  const url = new URL(req.url);
  if (req.mode === "navigate") return "/tablet/";
  return url.origin === location.origin ? url.pathname : req.url;   // ignora ?t=...
};
const cached = key => caches.match(key, { cacheName: CACHE, ignoreVary: true });
const store = async (key, res) => { await (await caches.open(CACHE)).put(key, res); };

// O que falhar aqui não impede a instalação, exceto a própria página
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })));
  await Promise.allSettled([
    c.add("/api/menu"),
    (async () => {
      const css = await fetch(FONTS);
      if (!css.ok) return;
      const files = [...new Set([...(await css.clone().text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]))];
      await c.put(FONTS, css);
      await Promise.allSettled(files.map(f => c.add(f)));
    })(),
  ]);
  await self.skipWaiting();
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("rio-tablet-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

async function networkFirst(e, key) {
  const net = fetch(e.request).then(async res => {
    if (res.ok) await store(key, res.clone());
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  const old = await cached(key);
  if (!old) return net;
  const slow = new Promise(r => setTimeout(r, TIMEOUT, null));
  const res = await Promise.race([net.catch(() => null), slow]);
  return res && res.status < 500 ? res : old;
}

async function cacheFirst(e, key) {
  const old = await cached(key);
  if (old) return old;
  const res = await fetch(e.request);
  if (res.ok || res.type === "opaque") e.waitUntil(store(key, res.clone()));
  return res;
}

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (/^https:\/\/fonts\.(googleapis|gstatic)\.com$/.test(url.origin)) return e.respondWith(cacheFirst(e, keyOf(e.request)));
  if (url.origin !== location.origin || url.pathname.endsWith(".pdf")) return;
  e.respondWith(networkFirst(e, keyOf(e.request)));
});
