// Dobby link: talks to the Lenovo listener through ntfy.sh with sealed messages (wire.js). Same file in dobby/ and workouts/.
// The key comes from the install link (#/key/<key>) and stays on this phone (localStorage). No secrets in this file.
(function () {
  'use strict';
  // Replies come from ntfy.sh (subscribing works from a web page). Sending goes to the Dobby relay (Apps Script web app),
  // because ntfy.sh refuses posts from other websites. RELAY is the relay's /exec address (not a secret).
  var RELAY = 'https://script.google.com/macros/s/AKfycbzFafMYpkfeOdRrn2qVI7JB-MuIhx5HUsZ4pAWP3w1j4PA0BQB4un7rxCTuNAW78WCm/exec';
  var NTFY = 'https://ntfy.sh', KEY = ME.K.key, SINCE = ME.K.since, SEEN = ME.K.seen;   // names from me.js: both Dobby apps share this origin, each has its own
  // wk-mh-9 renamed dobby-* to mh-dobby-* with no carry-over, so phones linked before it came up "not linked".
  // Carry the old key over once, only where her old app left its own marks (dobby-tasks / dobby-greet-recent; Drew's app never writes those).
  // mh-dobby-moved=1 until the listener answers as Misty (dobby.js then copies her old chat); a wrongkey answer drops the key.
  try {
    if (ME.carry && !localStorage.getItem(KEY) && localStorage.getItem('dobby-key') && localStorage.getItem('mh-dobby-nocarry') !== localStorage.getItem('dobby-key') && (localStorage.getItem('dobby-tasks') !== null || localStorage.getItem('dobby-greet-recent') !== null)) {
      localStorage.setItem(KEY, localStorage.getItem('dobby-key')); localStorage.setItem('mh-dobby-moved', '1');
    }
  } catch (e) {}
  var w = null, es = null, handlers = [], seen = {}, mine = {};
  try { (JSON.parse(localStorage.getItem(SEEN) || '[]')).forEach(function (s) { seen[s] = 1; }); } catch (e) {}
  function remember(sig) { seen[sig] = 1; var a = Object.keys(seen); if (a.length > 300) { a = a.slice(-200); seen = {}; a.forEach(function (s) { seen[s] = 1; }); } try { localStorage.setItem(SEEN, JSON.stringify(a)); } catch (e) {} }
  // ntfy keeps a message as text only up to 4,096 bytes (bigger becomes a file the page can't read), so the listener splits a big
  // reply into sealed parts {t:'_part', g, i, n, d}; each part is checked on its own, the whole is put back together here.
  var parts = {};
  function joinPart(p) {
    var g = parts[p.g] = parts[p.g] || { n: p.n, d: [], at: Date.now() }; g.d[p.i] = p.d;
    Object.keys(parts).forEach(function (k) { if (Date.now() - parts[k].at > 600000) delete parts[k]; });
    for (var i = 0; i < g.n; i++) if (typeof g.d[i] !== 'string') return null;
    delete parts[p.g]; try { return JSON.parse(g.d.join('')); } catch (e) { return null; }
  }
  function rid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var Link = {
    key: function () { return localStorage.getItem(KEY) || ''; },
    setKey: function (k) { localStorage.setItem(KEY, k); localStorage.removeItem(SINCE); },
    on: function (f) { handlers.push(f); },
    ready: function () { return !!w; },
    // ids this page load sent: a fresh install replays 12 h of old replies, so "wrongkey" counts only as an answer to one of these
    mine: function (id) { return !!(id && mine[id]); },
    start: async function () {
      var k = Link.key(); if (!k) return false;
      w = await DobbyWire.open(k);
      var since = localStorage.getItem(SINCE) || '12h';
      if (es) es.close();
      es = new EventSource(NTFY + '/' + w.outTopic + '/sse?since=' + encodeURIComponent(since));
      es.onmessage = async function (e) {
        var ev; try { ev = JSON.parse(e.data); } catch (x) { return; }
        if (ev.event !== 'message' || !ev.message) return;
        localStorage.setItem(SINCE, ev.id);
        var m = await DobbyWire.unseal(w, ev.message, 13 * 36e5);
        if (!m || seen[m._sig]) return;
        remember(m._sig);
        if (m.t === '_part') m = joinPart(m); if (!m) return;
        m._at = ev.time || 0;   // ntfy send time (s): unseal is async, so replayed messages can finish out of order
        handlers.forEach(function (f) { try { f(m); } catch (x) {} });
      };
      es.onerror = function () { handlers.forEach(function (f) { try { f({ t: '_down' }); } catch (x) {} }); };
      es.onopen = function () { handlers.forEach(function (f) { try { f({ t: '_up' }); } catch (x) {} }); };
      return true;
    },
    send: async function (obj) {
      if (!w) throw new Error('not linked');
      obj.id = obj.id || rid(); mine[obj.id] = 1;
      if (!RELAY) throw new Error('no relay');
      var r = await fetch(RELAY, { method: 'POST', body: JSON.stringify({ key: w.relayKey, topic: w.inTopic, body: await DobbyWire.seal(w, obj) }) });
      var j = await r.json().catch(function () { return {}; });
      if (!j.ok) throw new Error('send failed ' + (j.error || r.status));
      return obj.id;
    }
  };
  window.DobbyLink = Link;
})();
