// Keeps the app shell on the phone. Bump VERSION on every release. ntfy and relay traffic always goes to the network.
const VERSION = 'dobby-7';
const OWN = /^dobby-/;   // this app's caches; other apps on this github.io origin (Misty's Health, VibeCad) keep theirs
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'link.js', 'wire.js', 'ver.js', 'elf-lab.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const WAIT = 2000;       // a page open waits this long for the network, then starts from the saved copy
let fastUntil = 0;       // while set, app files for this open also come from the saved copy, so files never mix versions
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => OWN.test(k) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data && e.data.type === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION); }); // page's version label and Update ready notice (ver.js)
function save(req, r) { if (r && r.ok) { const c = r.clone(); caches.open(VERSION).then(k => k.put(req, c)); } return r; }
function saved(req) { return caches.match(req, { ignoreSearch: true }); }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    const net = fetch(e.request).then(r => save(e.request, r));
    e.waitUntil(net.catch(() => {}));
    e.respondWith(new Promise(done => {
      let over = false;
      const fromCache = () => saved(e.request).then(r => r || saved('./')).then(r => { if (r && !over) { over = true; fastUntil = Date.now() + 15000; done(r); } return r; });
      const t = setTimeout(fromCache, WAIT);
      net.then(r => { if (!over) { over = true; clearTimeout(t); fastUntil = 0; done(r); } })
        .catch(() => { clearTimeout(t); fromCache().then(r => { if (!r && !over) { over = true; done(new Response('<!doctype html><meta name=viewport content="width=device-width"><body style="font:16px system-ui;padding:24px;background:#12161f;color:#e7eaf0">No signal, sir. Open Dobby again when there is one.', { headers: { 'Content-Type': 'text/html' } })); } }); });
    }));
    return;
  }
  if (Date.now() < fastUntil) {
    e.respondWith(saved(e.request).then(r => r || fetch(e.request).then(x => save(e.request, x))));
    e.waitUntil(fetch(e.request).then(x => save(e.request, x)).catch(() => {}));
    return;
  }
  e.respondWith(fetch(e.request).then(r => save(e.request, r)).catch(() => saved(e.request)));
});
