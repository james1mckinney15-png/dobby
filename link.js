// Dobby link: talks to the Lenovo listener through ntfy.sh with sealed messages (wire.js). Same file in dobby/ and workouts/.
// The key comes from the install link (#/key/<key>) and stays on this phone (localStorage). No secrets in this file.
(function () {
  'use strict';
  // Replies come from ntfy.sh (subscribing works from a web page). Sending goes to the Dobby relay (Apps Script web app),
  // because ntfy.sh refuses posts from other websites. RELAY is the relay's /exec address (not a secret).
  var RELAY = 'https://script.google.com/macros/s/AKfycbzFafMYpkfeOdRrn2qVI7JB-MuIhx5HUsZ4pAWP3w1j4PA0BQB4un7rxCTuNAW78WCm/exec';
  var NTFY = 'https://ntfy.sh', KEY = 'dobby-key', SINCE = 'dobby-since', SEEN = 'dobby-seen';
  var w = null, es = null, handlers = [], seen = {};
  try { (JSON.parse(localStorage.getItem(SEEN) || '[]')).forEach(function (s) { seen[s] = 1; }); } catch (e) {}
  function remember(sig) { seen[sig] = 1; var a = Object.keys(seen); if (a.length > 300) { a = a.slice(-200); seen = {}; a.forEach(function (s) { seen[s] = 1; }); } try { localStorage.setItem(SEEN, JSON.stringify(a)); } catch (e) {} }
  function rid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var Link = {
    key: function () { return localStorage.getItem(KEY) || ''; },
    setKey: function (k) { localStorage.setItem(KEY, k); localStorage.removeItem(SINCE); },
    on: function (f) { handlers.push(f); },
    ready: function () { return !!w; },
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
        handlers.forEach(function (f) { try { f(m); } catch (x) {} });
      };
      es.onerror = function () { handlers.forEach(function (f) { try { f({ t: '_down' }); } catch (x) {} }); };
      es.onopen = function () { handlers.forEach(function (f) { try { f({ t: '_up' }); } catch (x) {} }); };
      return true;
    },
    send: async function (obj) {
      if (!w) throw new Error('not linked');
      obj.id = obj.id || rid();
      if (!RELAY) throw new Error('no relay');
      var r = await fetch(RELAY, { method: 'POST', body: JSON.stringify({ key: w.relayKey, topic: w.inTopic, body: await DobbyWire.seal(w, obj) }) });
      var j = await r.json().catch(function () { return {}; });
      if (!j.ok) throw new Error('send failed ' + (j.error || r.status));
      return obj.id;
    }
  };
  window.DobbyLink = Link;
})();
