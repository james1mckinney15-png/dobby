// Keeps the app shell on the phone. Bump VERSION on every release. ntfy and relay traffic always goes to the network.
const VERSION = 'dobby-19';
const OWN = /^dobby-/;   // this app's caches; other apps on this github.io origin (Misty's Health, VibeCad) keep theirs
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'link.js', 'wire.js', 'ver.js', 'elf-lab.js', 'castle.js', 'scrolls.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-48.png', 'icon-180.png', 'icon-192-maskable.png', 'icon-512-maskable.png', 'og-image.png'];
const WAIT = 2000;       // a page open waits this long for the network, then starts from the saved copy
let fastUntil = 0;       // while set, app files for this open also come from the saved copy, so files never mix versions
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// A phone coming from a copy older than POPUP_FROM has no update popup yet, so it is moved to this version once, at once.
// From POPUP_FROM on, ver.js asks Yes / No before a clean reinstall.
const POPUP_FROM = 8;
const num = k => +(/(\d+)$/.exec(k) || [0, 0])[1];
// The reload runs after activation ends: page loads wait for an activating worker, so waiting on them here would deadlock.
self.addEventListener('activate', e => {
  const p = caches.keys().then(ks => { const old = ks.filter(k => OWN.test(k) && k !== VERSION); return Promise.all(old.map(k => caches.delete(k))).then(() => self.clients.claim()).then(() => old.some(k => num(k) < POPUP_FROM)); });
  e.waitUntil(p);
  p.then(move => move && self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.navigate(c.url).catch(() => {})))).catch(() => {});
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION); }); // page's version label and Update ready notice (ver.js)
function save(req, r) { if (r && r.ok) { const c = r.clone(); caches.open(VERSION).then(k => k.put(req, c)); } return r; }
function saved(req) { return caches.match(req, { ignoreSearch: true }); }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.searchParams.has('live')) return;   // ver.js reads the live sw.js; never from or into the saved copy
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
