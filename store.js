// Saves everything on the phone (localStorage). Optional copy to her own Google Sheet (see sync.js).
(function () {
  'use strict';
  // Misty's Health is Misty's own app. She keeps the original storage key, so everything she entered is still hers.
  // (An old second profile's data under 'workout-app-v1-drew' is left untouched on the phone; the app no longer opens it.)
  var PEOPLE = {
    misty: { name: 'Misty', key: 'workout-app-v1', draft: 'wk-draft-' },
    // Drew's own workout pages (opened inside his Dobby as ?owner=drew). A new, empty key: nothing of the old profiles is read.
    drew: { name: 'Drew', key: 'wk-drew-v1', draft: 'wk-drew-draft-' }
  };
  function box(store, k, v) {
    try {
      var b = window[store];
      if (v === undefined) return b.getItem(k);
      if (v === null) b.removeItem(k); else b.setItem(k, v);
    } catch (e) { return null; }
    return null;
  }
  // Who is using the app right now: picked when the app opens (kept until it is closed),
  // or remembered on this phone if they ticked "Always open as ...".
  var who = /[?&]owner=drew(?:&|#|$)/.test(location.search) || (window.ME && ME.who === 'drew') ? 'drew' : 'misty';
  var KEY = who ? PEOPLE[who].key : null;
  var FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  // The plan is one routine per weekday: workouts[d] has id 'd'+d and days [d] (0 = Sunday).
  // Older plans (named workouts with several days) are copied onto each of their days.
  // Moves that were on no day go to plan.saved so nothing is lost.
  function normPlan(p) {
    p = p && typeof p === 'object' ? p : {};
    var ws = Array.isArray(p.workouts) ? p.workouts : [];
    var saved = Array.isArray(p.saved) ? p.saved.filter(function (it) { return it && typeof it.ex === 'string'; }) : [];
    var ok = ws.length === 7 && ws.every(function (w, i) { return w && w.id === 'd' + i; });
    if (ok) {
      ws.forEach(function (w, i) { w.name = FULL[i]; w.days = [i]; w.items = Array.isArray(w.items) ? w.items.filter(function (it) { return it && typeof it.ex === 'string'; }) : []; w.label = typeof w.label === 'string' ? w.label : ''; });
      p.saved = saved; p.start = p.start || ''; return p;
    }
    var days = FULL.map(function (n, i) { return { id: 'd' + i, name: n, label: '', days: [i], items: [] }; });
    function has(list, ex) { return list.some(function (x) { return x.ex === ex; }); }
    ws.forEach(function (w) {
      if (!w || !Array.isArray(w.items)) return;
      var ds = Array.isArray(w.days) ? w.days.filter(function (d) { return d >= 0 && d <= 6; }) : [];
      w.items.forEach(function (it) {
        if (!it || typeof it.ex !== 'string') return;
        var item = { ex: it.ex, sets: +it.sets > 0 ? +it.sets : 3 };
        if (!ds.length) { if (!has(saved, it.ex)) saved.push(item); return; }
        ds.forEach(function (d) {
          var r = days[d];
          if (!has(r.items, it.ex)) r.items.push({ ex: item.ex, sets: item.sets });
          if (!r.label && w.name && !/^Workout \d+$/.test(w.name)) r.label = String(w.name);
        });
      });
    });
    return { start: p.start || '', workouts: days, saved: saved };
  }
  function blank() {
    return {
      v: 1,
      profile: { name: '', weight: '', height: '', age: '', experience: 'some' },
      settings: { units: 'lb', listWidth: 20, welcomed: false, syncUrl: '', syncKey: '', fitUrl: '', fitKey: '' },
      eq: { dumbbells: [], barbell: null, machine: null, cable: null, plates: [], bands: [] },
      plan: normPlan({}),                  // workouts: 7 day routines [{id:'d0'..'d6', name, label, days:[d], items:[{ex, sets}]}], saved: [{ex, sets}]
      logs: [],                            // [{id, ex, date, sets:[{w, r}], test, note, t, lateFor:'YYYY-MM-DD' when a missed day was made up}]
      skips: [],                           // [{date:'YYYY-MM-DD', day:0..6}] days she chose to skip
      weighins: [],                        // [{date:'YYYY-MM-DD', kg}] one a day (see food.js)
      food: { goal: '', weeks: '', goalKg: '', activity: 'low', bf: '', adj: 0, adjOn: '', note: '' }, // calorie goal setup
      updated: 0
    };
  }
  function cleanWeighins(a) { var by = {}; (Array.isArray(a) ? a : []).forEach(function (x) { if (x && /^\d{4}-\d\d-\d\d$/.test(x.date) && +x.kg > 20 && +x.kg < 300) by[x.date] = { date: x.date, kg: +x.kg }; }); return Object.keys(by).sort().map(function (k) { return by[k]; }); }
  function cleanSkips(a) { return Array.isArray(a) ? a.filter(function (x) { return x && /^\d{4}-\d\d-\d\d$/.test(x.date) && x.day >= 0 && x.day <= 6; }) : []; }
  function load() {
    if (!KEY) return blank();
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s || typeof s !== 'object') return blank();
      var b = blank();
      ['profile', 'settings', 'eq', 'plan'].forEach(function (k) { b[k] = Object.assign(b[k], s[k] || {}); });
      b.plan = normPlan(b.plan);
      b.logs = Array.isArray(s.logs) ? s.logs : [];
      b.skips = cleanSkips(s.skips);
      b.weighins = cleanWeighins(s.weighins);
      b.food = Object.assign(b.food, s.food && typeof s.food === 'object' ? s.food : {});
      b.updated = s.updated || 0;
      return b;
    } catch (e) { return blank(); }
  }
  var state = load();
  var listeners = [];
  function save() {
    if (!KEY) return; // nobody picked yet: never write anything
    state.updated = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { alertOnce('Could not save on this phone. Storage may be full.'); }
    listeners.forEach(function (f) { try { f(state); } catch (e) {} });
  }
  var warned = false;
  function alertOnce(m) { if (!warned) { warned = true; window.alert(m); } }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  // Check an imported backup before it replaces anything.
  function validate(o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.logs) || !o.plan || !o.settings) return false;
    return o.logs.every(function (l) { return l && typeof l.ex === 'string' && typeof l.date === 'string' && Array.isArray(l.sets); });
  }
  function replace(o) {
    if (!validate(o)) return false;
    var b = blank();
    ['profile', 'settings', 'eq', 'plan'].forEach(function (k) { b[k] = Object.assign(b[k], o[k] || {}); });
    b.plan = normPlan(b.plan);
    b.logs = o.logs;
    b.skips = cleanSkips(o.skips);
    b.weighins = cleanWeighins(o.weighins);
    b.food = Object.assign(b.food, o.food && typeof o.food === 'object' ? o.food : {});
    state = b; save(); return true;
  }
  // Writes the current state without touching the "updated" time (used by the Sheet copy and the meal planner link).
  function persist() { if (!KEY) return; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function pick(id, always) {
    if (!PEOPLE[id]) return false;
    box('sessionStorage', 'wk-who', id);
    if (always) box('localStorage', 'wk-who-always', id);
    else box('localStorage', 'wk-who-always', null);
    return true;
  }
  window.Store = {
    get: function () { return state; },
    who: function () { return who; },
    name: function () { return who ? PEOPLE[who].name : ''; },
    people: PEOPLE, pick: pick, persist: persist,
    always: function () { return box('localStorage', 'wk-who-always'); },
    draftPrefix: function () { return who ? PEOPLE[who].draft : 'wk-draft-none-'; },
    DAYS_FULL: FULL, normPlan: normPlan,
    save: save, uid: uid, replace: replace, validate: validate, blank: blank,
    onChange: function (f) { listeners.push(f); },
    reset: function () { state = blank(); save(); }
  };
})();
