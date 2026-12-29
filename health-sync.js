// Health record copy to the budget sheet. The phone stays the main copy (store.js saves every change at once);
// within seconds each changed piece (profile, weekly plan, one day's log, weigh-ins) is copied to the sheet,
// through the meal planner's web address. No signal: it goes when the phone is back online or the app opens.
// Rows Dobby adds under journal/<date> (entries read from her handwritten journal) are brought into the log once.
(function () {
  'use strict';
  var S = window.Store, busy = false, timer = null;
  function who() { var w = S.who(); return w === 'misty' || w === 'drew' ? w : ''; }
  function cfg() { var s = S.get().settings; return { url: (s.fitUrl || '').trim(), key: s.fitKey || '' }; }
  function okUrl(u) { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u); }
  function read(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function sentKey() { return 'hs-sent-' + who(); }
  function takenKey() { return 'hs-journal-' + who(); }

  // The record, cut into pieces. An empty piece is left out, so a fresh phone never blanks the sheet's copy.
  function pieces() {
    var st = S.get(), out = {}, days = {};
    function day(d) { return days[d] || (days[d] = { logs: [], added: [], skips: [] }); }
    ['logs', 'added', 'skips'].forEach(function (n) { (st[n] || []).forEach(function (x) { if (/^\d{4}-\d\d-\d\d$/.test(x.date)) day(x.date)[n].push(x); }); });
    // one date's plan changes ride with that day (only on days that have any, so other days are not sent again)
    (st.edits || []).forEach(function (x) { var o = day(x.date); (o.edits || (o.edits = [])).push(x); });
    Object.keys(days).forEach(function (d) { out['day/' + d] = days[d]; });
    var p = st.profile, f = st.food;
    if (p.weight || p.height || p.age || p.birth || p.sex || f.goal) out.profile = { profile: p, units: st.settings.units, goal: f.goal, activity: f.activity, weeks: f.weeks, goalKg: f.goalKg, bf: f.bf };
    if (st.plan.workouts.some(function (w) { return w.items.length; }) || st.plan.saved.length) out.plan = st.plan;
    if (st.weighins.length) out.weighins = st.weighins;
    if ((st.waist || []).length) out.waist = st.waist;
    return out;
  }
  // What differs from what the sheet already has. A piece that was sent and is now gone is sent as empty.
  function changes() {
    var now = pieces(), sent = read(sentKey()), list = [], t = Date.now();
    Object.keys(now).forEach(function (k) { var j = JSON.stringify(now[k]); if (sent[k] !== j) list.push({ k: k, v: now[k], c: t, j: j }); });
    Object.keys(sent).forEach(function (k) {
      if (now[k] || sent[k] === 'null') return;
      list.push({ k: k, v: null, c: t, j: 'null' });
    });
    return list;
  }
  function post(body) {
    var c = cfg(); body.kind = 'health'; body.key = c.key; body.who = who();
    return fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error(j && j.error || 'failed'); return j; });
  }
  function ready() { return who() && okUrl(cfg().url) && navigator.onLine !== false; }
  function send() {
    if (busy || !ready()) return Promise.resolve(false);
    var list = changes().slice(0, 300);
    if (!list.length) return Promise.resolve(true);
    busy = true;
    var key = sentKey();
    return post({ action: 'save', rows: list.map(function (x) { return { k: x.k, v: x.v, c: x.c }; }) })
      .then(function () { var sent = read(key); list.forEach(function (x) { sent[x.k] = x.j; }); write(key, sent); return true; })
      .catch(function () { return false; })
      .then(function (ok) { busy = false; if (ok && changes().length) push(); return ok; });
  }
  function push() { clearTimeout(timer); timer = setTimeout(send, 3000); }
  // Journal entries Dobby typed in from photos. Each is taken once, so one she deletes stays deleted.
  function merge(data) {
    var st = S.get(), taken = read(takenKey()), have = {}, n = 0;
    st.logs.forEach(function (l) { have[l.id] = 1; });
    (data || []).forEach(function (row) {
      if (String(row.k).indexOf('journal/') !== 0 || !row.v || !Array.isArray(row.v.logs)) return;
      row.v.logs.forEach(function (l) {
        if (!l || typeof l.id !== 'string' || typeof l.ex !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(l.date) || !Array.isArray(l.sets)) return;
        if (taken[l.id] || have[l.id]) return;
        st.logs.push(l); taken[l.id] = 1; n++;
      });
    });
    if (n) { write(takenKey(), taken); S.save(); }
    return n;
  }
  // Fetches the sheet's copy: journal entries, and the scale and food records the companion app sent.
  function load() {
    if (!ready()) return Promise.resolve(null);
    return post({ action: 'load' }).then(function (j) {
      write('hs-records-' + who(), j.records || []);
      if (merge(j.data) && window.App && App.route) App.route();
      if (window.Measure) Measure.arrived();
      return j;
    }).catch(function () { return null; });
  }
  function records() { var r = read('hs-records-' + who()); return Array.isArray(r) ? r : []; }
  function open() { load().then(send); }

  S.onChange(push);
  window.addEventListener('online', open);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') open(); else send(); });
  setTimeout(open, 3000);
  window.HealthSync = { send: send, load: load, pieces: pieces, changes: changes, records: records, merge: merge };
})();
