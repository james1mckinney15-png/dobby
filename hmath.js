// hmath.js: calories burned, the day's calorie target and the next-workout suggestion. Pure functions (node tests
// require this file); dayTarget() at the end is the only part that reads the app.
(function (root) {
  'use strict';
  var HARD = ['Very hard', 'Hard'];
  var DIFFS = ['Very hard', 'Hard', 'Middle', 'Easy', 'Very easy'];
  var REACHES = ['knee', 'shin', 'ankle', 'toes', 'past toes'];
  var TIMES = { inactive: 1.2, low: 1.3, active: 1.4, very: 1.5 };
  var DAY = 86400000;

  function dayOf(l) { return l.lateFor || l.date; }
  function gap(a, b) { var x = a.split('-'), y = b.split('-'); return Math.round((Date.UTC(+y[0], y[1] - 1, +y[2]) - Date.UTC(+x[0], x[1] - 1, +x[2])) / DAY); }
  // A move the library does not know (an old name-only pick) counts as lifting.
  function typeOf(ex) { return ex && ex.type || 'lifting'; }

  // ---------- burned ----------
  // 2024 Adult Compendium MET for one logged set
  function met(ex, log, set) {
    var t = typeOf(ex);
    if (t === 'stretch') return 2.3;
    if (t === 'cardio') {
      if (ex.id === 'cd-stair') return 9.3;
      var pair = ex.met || [5, 7];
      return +(set && set.lv) >= 7 ? pair[1] : pair[0];
    }
    if (HARD.indexOf(log.diff) >= 0) return 6;
    return /squat|dead ?lift/i.test(ex && ex.name || log.name || log.ex) ? 5 : 3.5;
  }
  function hours(ex, log, set, restSec) {
    var sets = log.sets || [], t = typeOf(ex);
    if (t === 'cardio') return (+set.t || 0) / 60;
    if (t === 'stretch') return (+set.r || 0) / 3600;
    var timed = sets.reduce(function (a, s) { return a + (+s.t || 0); }, 0);
    if (timed) return (+set.t || 0) / 60;
    var done = sets.filter(function (s) { return +s.r > 0; });
    if (!(+set.r > 0)) return 0;
    // her share of 45 s a set plus the rests between the sets
    return (45 + restSec * (done.length - 1) / done.length) / 3600;
  }
  function burned(logs, byId, kg, restSec) {
    var sum = 0;
    logs.forEach(function (l) {
      var ex = byId(l.ex);
      (l.sets || []).forEach(function (s) { sum += (met(ex, l, s) - 1) * kg * hours(ex, l, s, restSec > 0 ? restSec : 60); });
    });
    return sum;
  }

  // ---------- target ----------
  // Mifflin-St Jeor
  function resting(sex, kg, cm, age) { return 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161); }
  function floorFor(who, bf) {
    var f = who === 'drew' ? 1500 : 1200;
    // an unset answer ('') counts as no
    return who !== 'drew' && bf && bf !== 'no' ? Math.max(f, 1800) : f;
  }
  function target(total, goal, who, bf) {
    var t = goal === 'lose' || goal === 'both' ? total - 500 : goal === 'strength' ? total + 200 : total;
    return Math.round(Math.max(floorFor(who, bf), t));
  }
  function split(t) { var dinner = Math.round(t / 3), lunch = Math.round(t / 3 * 0.75); return { dinner: dinner, lunch: lunch, rest: t - dinner - lunch }; }
  // o: {who, sex, kg, cm, age, activity, goal, bf, burned}
  function dayNumbers(o) {
    if (!(o.kg > 0) || !(o.cm > 0) || o.age == null || !(o.age > 0)) return null;
    var total = resting(o.sex, o.kg, o.cm, o.age) * (TIMES[o.activity] || TIMES.low) + (o.burned || 0);
    var t = target(total, o.goal, o.who, o.bf), s = split(t);
    return { total: Math.round(total), burned: Math.round(o.burned || 0), target: t, dinner: s.dinner, lunch: s.lunch, rest: s.rest };
  }

  // ---------- suggestion ----------
  function r5(x) { return Math.round(x / 5) * 5; }
  // the heaviest weight (or the band) of a log
  function topW(sets) { return Math.max.apply(null, [0].concat(sets.map(function (s) { return +s.w || 0; }))); }
  // one log per date, oldest first, only dates before iso
  function history(logs, key, iso) {
    var by = {};
    logs.forEach(function (l) {
      var d = dayOf(l);
      if (l.ex !== key || !(d < iso) || !(l.sets || []).some(function (s) { return +s.r > 0 || s.reach; })) return;
      var h = by[d] || (by[d] = { date: d, sets: [], diff: '' });
      h.sets = h.sets.concat(l.sets); if (l.diff) h.diff = l.diff;
    });
    return Object.keys(by).sort().map(function (d) { return by[d]; });
  }
  // did these sets reach the target? kind: 'weight', 'band', 'reps' or 'hold'
  function completed(sets, tg, kind) {
    if (kind === 'hold') return sets.filter(function (s) { return +s.r >= tg.secs; }).length >= tg.rounds;
    var w = topW(sets);
    return sets.filter(function (s) { return +s.r >= tg.reps && (kind === 'reps' || (+s.w || 0) === w); }).length >= tg.sets;
  }
  function base(w) { return { w: w, sets: 3, reps: 8, misses: 0 }; }
  // about pct lighter (fewer reps when there is no weight)
  function ease(t, pct, kind) {
    if (kind === 'weight') return base(t.w ? Math.max(Math.min(5, t.w), r5(t.w * (1 - pct))) : 0);
    return { w: t.w, sets: t.sets, reps: Math.max(1, Math.round(t.reps * (1 - pct))), misses: 0 };
  }
  function rested(t, days, kind) { return days >= 28 ? ease(t, 0.2, kind) : days >= 14 ? ease(t, 0.1, kind) : t; }
  function step(t, diff, kind) {
    var n = { w: t.w, sets: t.sets, reps: t.reps, misses: 0 };
    if (!diff || HARD.indexOf(diff) >= 0) return n;
    var weighted = kind === 'weight' && t.w > 0, light = weighted && 5 > t.w * 0.1;
    function up() { return base(r5(t.w + 5)); }
    if (diff === 'Very easy' && weighted && !light) return up();
    if (light && t.reps >= 12) return up();
    n.reps++;
    if (diff === 'Easy' || diff === 'Very easy') n.sets = Math.max(t.sets, Math.min(4, t.sets + 1));
    return n;
  }
  // the lifting target for iso, from what she did before it; null with no history
  function lift(h, kind, iso) {
    var t = null, last = '';
    h.forEach(function (x) {
      var w = kind === 'reps' ? 0 : topW(x.sets);
      if (t) t = rested(t, gap(last, x.date), kind);
      if (!t || t.w !== w) t = base(w);
      if (completed(x.sets, t, kind)) t = step(t, x.diff, kind);
      else if (++t.misses >= 2) t = ease(t, 0.1, kind);
      last = x.date;
    });
    return t && rested(t, gap(last, iso), kind);
  }
  // hold target: +5 s per completed session up to 30 s, then a second round
  function hold(h) {
    var t = null, reach = '';
    h.forEach(function (x) {
      var secs = Math.max.apply(null, [0].concat(x.sets.map(function (s) { return +s.r || 0; })));
      x.sets.forEach(function (s) { if (s.reach) reach = s.reach; });
      if (!secs) return;
      if (!t) t = { secs: Math.min(30, secs), rounds: 1 };
      if (!completed(x.sets, t, 'hold')) return;
      if (t.secs >= 30) t = { secs: 30, rounds: 2 };
      else t = { secs: Math.min(30, secs + 5), rounds: 1 };
    });
    var next = reach ? REACHES[Math.min(REACHES.length - 1, REACHES.indexOf(reach) + 1)] : '';
    return t || next ? { secs: t ? t.secs : 0, rounds: t ? t.rounds : 0, reach: next } : null;
  }
  // 'weight', 'band', 'reps', 'hold', or '' for cardio (never a suggestion)
  function kindOf(metrics) {
    if (metrics.indexOf('time') >= 0) return '';
    if (metrics.indexOf('hold') >= 0) return 'hold';
    return metrics.indexOf('weight') >= 0 ? 'weight' : metrics.indexOf('band') >= 0 ? 'band' : 'reps';
  }
  function suggest(logs, key, metrics, iso) {
    var kind = kindOf(metrics); if (!kind) return null;
    var h = history(logs, key, iso); if (!h.length) return null;
    return kind === 'hold' ? hold(h) : lift(h, kind, iso);
  }
  // suggestions start once the first log is 14 days old
  function ready(logs, today) { return logs.some(function (l) { return gap(dayOf(l), today) >= 14; }); }
  // is this date's log complete enough to ask how hard it was?
  function finished(logs, key, metrics, iso, sets) {
    var kind = kindOf(metrics); if (!kind || kind === 'hold') return false;
    var w = kind === 'reps' ? 0 : topW(sets), t = suggest(logs, key, metrics, iso);
    return completed(sets, t && t.w === w ? t : base(w), kind);
  }
  function line(t, kind, units, bands) {
    if (!t) return '';
    if (kind === 'hold') {
      var bits = [];
      if (t.secs) bits.push((t.rounds > 1 ? t.rounds + ' x ' : 'hold ') + t.secs + ' s');
      if (t.reach) bits.push('reach ' + t.reach);
      return 'Next: ' + bits.join(', ');
    }
    return 'Next: ' + t.sets + ' x ' + t.reps + (kind === 'weight' && t.w ? ' at ' + t.w + ' ' + units : kind === 'band' && bands[t.w] ? ', ' + bands[t.w] + ' band' : '');
  }
  // best weight of each of the last 5 days she did the move, up to iso
  function bests(logs, key, iso) {
    return history(logs, key, iso + '~').map(function (x) { return topW(x.sets); }).filter(function (w) { return w > 0; }).slice(-5);
  }

  // ---------- the app ----------
  var map = null;
  function byId(id) {
    if (!map) { map = {}; root.Library.all().forEach(function (e) { map[e.id] = e; }); }
    return map[id];
  }
  function inputs() {
    var S = root.Store, st = S.get(), M = root.Measure;
    return { st: st, who: S.who(), kg: M.latestKg(), rest: +st.profile.rest || +st.settings.rest || 60 };
  }
  // The logs that happened on iso: as in hlog.js, a move skipped or removed for that date is not done, sets or no sets.
  function didLogs(st, iso) {
    return st.logs.filter(function (l) {
      return dayOf(l) === iso && !(st.edits || []).some(function (x) { return x.date === iso && x.ex === l.ex && (x.kind === 'skip' || x.kind === 'remove'); });
    });
  }
  function dayBurned(iso) {
    var i = inputs(); if (!(i.kg > 0)) return null;
    return Math.round(burned(didLogs(i.st, iso), byId, i.kg, i.rest));
  }
  function dayTarget(iso) {
    var i = inputs(), p = i.st.profile, f = i.st.food, M = root.Measure;
    return dayNumbers({ who: i.who, sex: p.sex || (i.who === 'drew' ? 'm' : 'f'), kg: i.kg, cm: M.heightCm(), age: M.ageOn(iso),
      activity: f.activity, goal: f.goal, bf: f.bf,
      burned: i.kg > 0 ? burned(didLogs(i.st, iso), byId, i.kg, i.rest) : 0 });
  }

  var api = { DIFFS: DIFFS, met: met, burned: burned, resting: resting, floorFor: floorFor, target: target, split: split, dayNumbers: dayNumbers,
    completed: completed, suggest: suggest, ready: ready, finished: finished, kindOf: kindOf, line: line, bests: bests, dayBurned: dayBurned, dayTarget: dayTarget };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.HMath = api;
})(typeof window !== 'undefined' ? window : globalThis);
