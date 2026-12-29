// Sends the daily calorie and protein targets (Misty's, or Drew's in his own Workout pages) to the family meal planner (the McKinney Finances dashboard).
// Only the targets go: calories (with the dinner and lunch numbers), usual calories, protein, the date and who. Weight and goal stay on this phone.
// The planner's web address comes from a setup link Drew sends (or is typed on the Food page). It is never part of the app's code.
(function () {
  'use strict';
  var S = window.Store, busy = false, compute = null, again = false;
  function cfg() { var s = S.get().settings; return { url: (s.fitUrl || '').trim(), key: s.fitKey || '' }; }
  function okUrl(u) { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u); }
  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  }
  function setStatus(t) { S.get().food.linkStatus = t; var el = document.getElementById('fitStat'); if (el) el.textContent = t; }
  function same(a, b) { return a && b && a.t === b.t && a.m === b.m && a.p === b.p && a.d === b.d; }
  // force: send even if the same numbers went today
  function send(force) {
    var c = cfg(), f = S.get().food;
    var who = S.who();
    if (who !== 'misty' && who !== 'drew') return Promise.resolve(false); // the planner keeps one daily number for each of them
    if (!c.url || !okUrl(c.url)) return Promise.resolve(false);
    var p = compute && compute(); if (!p) return Promise.resolve(false);
    if (!force && same(p, f.sent)) return Promise.resolve(true);
    if (busy) { f.sendPending = again = true; return Promise.resolve(false); }
    busy = true; f.sendPending = true;
    return post(c.url, { kind: 'fit', key: c.key || '', who: who, t: p.t, m: p.m, p: p.p, d: p.d, dn: p.dn, ln: p.ln })
      .then(function (j) { if (!j || !j.ok) throw new Error(j && j.error || 'failed'); f.sent = p; f.sendPending = false; setStatus('Meal planner updated ' + new Date().toLocaleString() + ': ' + p.t.toLocaleString() + ' calories a day.'); return true; })
      .catch(function (e) { setStatus('Meal planner not updated yet (' + (navigator.onLine ? e.message : 'no signal') + '). It will try again.'); return false; })
      .then(function (ok) { busy = false; S.persist(); if (again) { again = false; if (ok) send(false); } return ok; }); // numbers changed while this one was on its way
  }
  function test(url, key) { return post(url, { kind: 'fit', action: 'ping', key: key || '' }); }
  window.addEventListener('online', function () { if (S.get().food.sendPending) send(true); });
  setTimeout(function () { if (S.get().food.sendPending) send(true); }, 4000);
  window.FitLink = { send: send, test: test, okUrl: okUrl, setStatus: setStatus, setCompute: function (fn) { compute = fn; } };
})();
