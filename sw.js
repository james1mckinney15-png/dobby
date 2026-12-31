// Bump VERSION on every release. Keeps a copy of the app on the phone for use with no signal.
const VERSION = 'dobby-34';
const OWN = /^dobby-/;   // this app's caches; other apps on this github.io origin (Misty's Health, VibeCad) keep theirs
const EXTRA = ['plan.js', 'plan-data.js'];   // this app's own files (none now)
const FILES = ["LICENSES.txt", "app.css", "app.js", "body3d.js", "castle.js", "data-body.js", "data-exercises.js", "data-extra.js", "data-map.js", "dobby.js", "drew.css", "drew.js", "elf-lab.js", "engine.js", "figure.js", "fitlink.js", "health-sync.js", "hlog.css", "hlog.js", "hmath.js", "food.js", "frame.html", "icon-180.png", "icon-192-maskable.png", "icon-192.png", "icon-48.png", "icon-512-maskable.png", "icon-512.png", "index.html", "jobs-page.js", "jobs.js", "library.js", "link.js", "look.js", "manifest.webmanifest", "me.js", "measure.css", "measure.js", "og-image.png", "pics-0.bin", "pics-1.bin", "pics-2.bin", "pics-3.bin", "pics-4.bin", "pics-5.bin", "pics-6.bin", "photos.js", "pics.js", "store.js", "sync.js", "ver.js", "wire.js"];
const WAIT = 2500;    // a page open waits this long for the network, then starts from the saved copy
let fastUntil = 0;    // while set, app code for this open also comes from the saved copy, so files never mix versions
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(['./'].concat(FILES, EXTRA).map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// A phone coming from a copy older than POPUP_FROM has no update popup yet (and maybe the old "not linked" bug), so it is
// moved to this version once, at once. From POPUP_FROM on, ver.js asks Yes / No before a clean reinstall.
const POPUP_FROM = 8;
const num = k => +(/(\d+)$/.exec(k) || [0, 0])[1];
self.addEventListener('activate', e => {
  // The reload runs after activation ends: page loads wait for an activating worker, so waiting on them here would deadlock.
  const p = caches.keys().then(ks => {
    const old = ks.filter(k => OWN.test(k) && k !== VERSION);
    return Promise.all(old.map(k => caches.delete(k))).then(() => self.clients.claim()).then(() => old.some(k => num(k) < POPUP_FROM));
  });
  e.waitUntil(p);
  p.then(move => move && self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.navigate(c.url).catch(() => {})))).catch(() => {});
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION); }); // page's version label and Update ready notice (ver.js)
function save(req, r) { if (r && r.ok) { const c = r.clone(); caches.open(VERSION).then(ch => ch.put(req, c)); } return r; }
function saved(req) { return caches.match(req, { ignoreSearch: true }); }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // the Google Sheet copy always goes to the network
  if (u.searchParams.has('live')) return;   // ver.js reads the live sw.js; never from or into the saved copy
  // App code (page, scripts, styles) comes from the network first so a phone never runs an old copy
  // (an old copy once dropped the install link's key); the saved copy is used with no signal or a slow one. Pictures stay cache-first.
  if (e.request.mode === 'navigate') {
    const net = fetch(e.request).then(r => save(e.request, r));
    e.waitUntil(net.catch(() => {}));
    e.respondWith(new Promise(done => {
      let over = false;
      const fromCache = () => saved(e.request).then(r => r || saved('./')).then(r => { if (r && !over) { over = true; fastUntil = Date.now() + 15000; done(r); } return r; });
      const t = setTimeout(fromCache, WAIT);
      net.then(r => { if (!over) { over = true; clearTimeout(t); fastUntil = 0; done(r); } })
        .catch(() => { clearTimeout(t); fromCache().then(r => { if (!r && !over) { over = true; done(new Response('<!doctype html><meta name=viewport content="width=device-width"><body style="font:16px system-ui;padding:24px;background:#f6f7f9">No signal. Open the app again when you have one.', { headers: { 'Content-Type': 'text/html' } })); } }); });
    }));
    return;
  }
  if (/\.(js|css|html|webmanifest)$/.test(u.pathname) || u.pathname.endsWith('/')) {
    if (Date.now() < fastUntil) {
      e.respondWith(saved(e.request).then(r => r || fetch(e.request).then(x => save(e.request, x))));
      e.waitUntil(fetch(e.request).then(x => save(e.request, x)).catch(() => {}));
      return;
    }
    e.respondWith(fetch(e.request).then(r => save(e.request, r)).catch(() => saved(e.request).then(r => r || saved('./'))));
    return;
  }
  e.respondWith(saved(e.request).then(r => r || fetch(e.request)));
});
