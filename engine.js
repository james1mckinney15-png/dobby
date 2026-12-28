// Progression math. Pure functions, no page code, so it can be tested on its own.
// Plain rules, no AI: estimate strength from a test set, work in a rep range,
// add reps until the top of the range is reached on every set, then move to the next weight she owns.
(function (root) {
  'use strict';
  const DAY = 86400000;
  const round2 = x => Math.round(x * 100) / 100;

  // ---------- dates ----------
  function toDay(d) { // 'YYYY-MM-DD' -> ms at local midnight
    if (typeof d === 'number') return d;
    const [y, m, dd] = String(d).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, dd).getTime();
  }
  function daysBetween(a, b) { return Math.round((toDay(b) - toDay(a)) / DAY); }
  function isoDay(ms) { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  // ---------- strength estimate ----------
  // Epley formula: one-rep max estimate from a set of r reps at weight w.
  function e1rm(w, r) { if (!(w > 0) || !(r > 0)) return 0; return r === 1 ? w : w * (1 + r / 30); }
  // Reps someone could do at weight w given an estimated one-rep max.
  function repsAt(e1, w) { if (!(w > 0) || !(e1 > 0)) return 0; if (w >= e1) return w === e1 ? 1 : 0; return Math.floor(30 * (e1 / w - 1) + 1e-9); }
  // Weight someone could lift for r reps.
  function weightFor(e1, r) { return e1 / (1 + r / 30); }

  // ---------- equipment ----------
  function stepDefault(units) { return units === 'kg' ? 2.5 : 5; }
  // All weights she can actually set up for this kind of equipment, sorted.
  function options(equip, eq, units) {
    eq = eq || {};
    let list = [];
    if (equip === 'dumbbell') list = (eq.dumbbells || []).slice();
    else if (equip === 'plate') list = (eq.plates || []).slice();
    else if (equip === 'barbell') list = barbellTotals(eq.barbell);
    else if (equip === 'machine' || equip === 'cable') {
      const m = eq[equip];
      if (!m) return [];
      const step = +m.step > 0 ? +m.step : stepDefault(units), min = +m.min > 0 ? +m.min : step, max = +m.max > 0 ? +m.max : 400;
      for (let w = min; w <= max + 1e-9; w = round2(w + step)) list.push(round2(w));
    }
    list = [...new Set(list.map(Number).filter(x => x > 0))].sort((a, b) => a - b);
    return list;
  }
  // Barbell: bar plus matching pairs of plates. bb = {bar, plates:[{w, pairs}]}
  function barbellTotals(bb) {
    if (!bb || !(+bb.bar > 0)) return [];
    const scale = 4; // quarter-unit grid so 1.25 plates work
    let sums = new Set([0]);
    for (const p of (bb.plates || [])) {
      const w = Math.round(+p.w * 2 * scale), n = Math.max(0, Math.floor(+p.pairs || 0));
      if (!(w > 0)) continue;
      const next = new Set(sums);
      for (const s of sums) for (let k = 1; k <= n; k++) { const t = s + k * w; if (t <= 2000 * scale) next.add(t); }
      sums = next;
    }
    return [...sums].map(s => round2(+bb.bar + s / scale)).sort((a, b) => a - b);
  }
  // Fallback when she has not listed equipment for this kind: plain steps, flagged as assumed.
  function optionsOrFallback(equip, eq, units) {
    const list = options(equip, eq, units);
    if (list.length) return { list, assumed: false };
    const step = stepDefault(units), out = [];
    for (let w = step; w <= 600; w = round2(w + step)) out.push(w);
    return { list: out, assumed: true };
  }
  function atOrBelow(list, w) { let best = null; for (const x of list) if (x <= w + 1e-9) best = x; return best; }
  function above(list, w) { for (const x of list) if (x > w + 1e-9) return x; return null; }
  function below(list, w) { let best = null; for (const x of list) if (x < w - 1e-9) best = x; return best; }

  // ---------- starting test weight ----------
  // Very rough, deliberately light share of body weight to START a test with. The test result replaces it.
  const START_RULES = [
    [/deadlift|good morning/i, { barbell: 0.45, dumbbell: 0.12 }],
    [/squat|lunge|split|step ?up/i, { barbell: 0.35, dumbbell: 0.08 }],
    [/leg press|hack/i, { machine: 0.6 }],
    [/bench|chest press|press.*chest|push|fly|flye|pec/i, { barbell: 0.3, dumbbell: 0.06, machine: 0.2, cable: 0.05 }],
    [/lateral|front raise|rear|reverse fly|raise/i, { dumbbell: 0.025, cable: 0.025, machine: 0.08, plate: 0.06 }],
    [/shoulder press|overhead|military|arnold|press/i, { barbell: 0.2, dumbbell: 0.05, machine: 0.15 }],
    [/row|pull ?down|pulldown|pullover|pull/i, { barbell: 0.25, dumbbell: 0.08, machine: 0.25, cable: 0.25 }],
    [/curl/i, { barbell: 0.12, dumbbell: 0.04, machine: 0.08, cable: 0.08 }],
    [/tricep|extension|kickback|pushdown|skull/i, { barbell: 0.1, dumbbell: 0.03, machine: 0.1, cable: 0.08 }],
    [/calf/i, { barbell: 0.3, dumbbell: 0.1, machine: 0.3 }],
    [/shrug/i, { barbell: 0.3, dumbbell: 0.1 }],
    [/hip thrust|bridge/i, { barbell: 0.3, dumbbell: 0.15, machine: 0.3 }],
    [/leg curl|leg extension|abduct|adduct/i, { machine: 0.15, cable: 0.05 }]
  ];
  const START_DEFAULT = { barbell: 0.15, dumbbell: 0.04, machine: 0.12, cable: 0.08, plate: 0.05 };
  function startWeight(ex, profile, eq, units) {
    const opt = optionsOrFallback(ex.equip, eq, units);
    const bw = +(profile && profile.weight) || 0;
    let frac = null;
    for (const [re, m] of START_RULES) if (re.test(ex.name) && m[ex.equip] != null) { frac = m[ex.equip]; break; }
    if (frac == null) frac = START_DEFAULT[ex.equip] != null ? START_DEFAULT[ex.equip] : 0.05;
    let f = 1;
    const age = +(profile && profile.age) || 0;
    if (age >= 65) f *= 0.7; else if (age >= 50) f *= 0.85;
    const xp = profile && profile.experience;
    if (xp === 'new') f *= 0.75; else if (xp === 'regular') f *= 1.25;
    let w = bw > 0 ? bw * frac * f : 0;
    let pick = atOrBelow(opt.list, w);
    if (pick == null) pick = opt.list[0];
    return { weight: pick, assumed: opt.assumed, fromBody: bw > 0 };
  }

  // ---------- reading the log ----------
  // Each log: {ex, date:'YYYY-MM-DD', sets:[{w, r}], test:bool}. For time loads r = seconds; band loads w = band index.
  function sessionWeight(log) { // the weight used on most sets (ties: heavier)
    const c = new Map();
    for (const s of log.sets || []) if (s.r > 0) c.set(+s.w || 0, (c.get(+s.w || 0) || 0) + 1);
    let best = 0, n = -1;
    for (const [w, k] of c) if (k > n || (k === n && w > best)) { best = w; n = k; }
    return best;
  }
  function bestE1(log) { let b = 0; for (const s of log.sets || []) b = Math.max(b, e1rm(+s.w, +s.r)); return b; }
  function repsAtWeight(log, w) { return (log.sets || []).filter(s => Math.abs((+s.w || 0) - w) < 1e-9).map(s => +s.r || 0); }

  // Less than 2 days since she last did this move (for example a missed day made up late):
  // repeat last time's numbers instead of adding, so the muscle gets its recovery.
  function tooSoon(out, last, today, w, r, lo, units, load) {
    const g = daysBetween(last.date, today);
    if (g >= 2 || last.test || !r.length) return null;
    const t = Math.max(1, Math.min(...r));
    return Object.assign(out, { mode: 'rest', weight: w, target: t, gap: g,
      msg: (g === 0 ? 'You already did this today' : 'You did this yesterday') + '. Repeat last time' + (load === 'weight' && w != null ? ': ' + fmt(w, units) + ',' : ',') + ' ' + out.sets + ' sets of ' + t + (load === 'time' ? ' seconds' : ' reps') + '. Don\'t push for more until you have had 2 days of rest.' });
  }

  // She ticked "I felt off today": keep the same numbers next time, never raise them.
  function offHold(out, w, r, lo, hi, units, load) {
    const t = Math.min(hi, Math.max(lo, Math.max(...r)));
    return { mode: 'rest', weight: w, target: t, off: true,
      msg: 'Last time you felt off, so nothing goes up. Repeat ' + (load === 'weight' && w != null ? fmt(w, units) + ' for ' : '') + out.sets + ' sets of ' + t + (load === 'time' ? ' seconds' : ' reps') + ', and the app picks up from there.' };
  }

  // ---------- the main rule ----------
  // ex: exercise; logs: this exercise's logs; ctx: {eq, units, profile, today, sets, range}
  function next(ex, logs, ctx) {
    ctx = ctx || {};
    const today = ctx.today || isoDay(Date.now());
    const range = ctx.range || ex.reps || [8, 12];
    const lo = range[0], hi = range[1];
    const planSets = ctx.sets || 3;
    let sets = planSets;
    const done = (logs || []).filter(l => l && l.sets && l.sets.some(s => s.r > 0)).sort((a, b) => toDay(a.date) - toDay(b.date));
    const last = done[done.length - 1];
    const load = ex.load || 'weight';
    const out = { load, sets, range: [lo, hi] };

    if (load === 'hold') {
      const h = ex.hold || [20, 40];
      return Object.assign(out, { mode: 'hold', target: h, msg: 'Hold ' + h[0] + ' to ' + h[1] + (ex.holdUnit === 'rounds' ? ' slow rounds' : ' seconds') + ', 2 or 3 times' + (ex.sides ? ' on each side' : '') + '. Ease in, no bouncing.' });
    }
    if (load === 'reps' || load === 'time' || load === 'band') {
      const unit = load === 'time' ? ' seconds' : ' reps';
      if (!last) return Object.assign(out, { mode: 'start', target: lo, weight: load === 'band' ? 0 : null,
        msg: 'First time: do ' + sets + ' sets, aiming for ' + lo + ' to ' + hi + unit + (load === 'band' ? ' with the lightest band' : '') + '. Log what you get.' });
      const w = sessionWeight(last), r = repsAtWeight(last, w);
      sets = Math.min(5, Math.max(planSets, r.length)); out.sets = sets;
      out.prev = { weight: load === 'band' ? w : null, sets: r.length, reps: r };
      const soon = tooSoon(out, last, today, load === 'band' ? w : null, r, lo, ctx.units, load); if (soon) return soon;
      if (last.off) return Object.assign(out, offHold(out, load === 'band' ? w : null, r, lo, hi, ctx.units, load));
      const allTop = r.length >= sets && r.every(x => x >= hi);
      if (load === 'band') {
        const bands = (ctx.eq && ctx.eq.bands) || [];
        if (allTop && w + 1 < bands.length) return Object.assign(out, { mode: 'up', weight: w + 1, sets: planSets, target: lo, msg: 'You hit ' + hi + ' reps on every set. Move up to the next band and aim for ' + lo + ' reps.' });
        if (allTop && sets < 5) return Object.assign(out, { mode: 'up', weight: w, sets: sets + 1, target: lo, msg: 'You hit ' + hi + ' reps on every set with your strongest band. Add a set: ' + (sets + 1) + ' sets of ' + lo + ' to ' + hi + ' reps.' });
        if (allTop) return Object.assign(out, { mode: 'hold', weight: w, target: hi, msg: 'You hit the top on 5 sets with your strongest band. Try a harder version or slow each rep down.' });
        return Object.assign(out, { mode: 'reps', weight: w, target: Math.min(hi, Math.max(...r, lo - 1) + 1), msg: 'Same band. Try to add one rep to each set.' });
      }
      if (allTop) {
        if (load === 'time') return Object.assign(out, { mode: 'up', target: hi + 5, range: [lo + 5, hi + 5], msg: 'You held ' + hi + ' seconds on every set. Add 5 seconds next time.' });
        if (sets < 5) return Object.assign(out, { mode: 'up', sets: sets + 1, target: lo, msg: 'You hit ' + hi + ' reps on every set. Add a set: ' + (sets + 1) + ' sets of ' + lo + ' to ' + hi + ' reps (or switch to a harder version of this move).' });
        return Object.assign(out, { mode: 'up', target: hi, msg: 'You are at the top of the range on 5 sets. Switch to a harder version of this move.' });
      }
      const best = Math.max(...r, 0);
      return Object.assign(out, { mode: 'reps', target: Math.min(hi, Math.max(best, lo - 1) + (load === 'time' ? 5 : 1)), msg: load === 'time' ? 'Try to hold each set 5 seconds longer.' : 'Try to add one rep to each set.' });
    }

    // ----- weighted exercises -----
    const opt = optionsOrFallback(ex.equip, ctx.eq, ctx.units);
    out.assumed = opt.assumed;
    if (!last) {
      // No strength test (Misty 2026-12-26): she picks her own weight and logs each set.
      return Object.assign(out, { mode: 'start', weight: null, target: lo, assumed: false,
        msg: 'First time: pick your own weight' + (ex.equip === 'dumbbell' ? ' (each hand)' : '') + ', one you can lift ' + lo + ' to ' + hi + ' times with good form. Type the weight and reps for each set. Add as many sets as you want.' });
    }
    const gap = daysBetween(last.date, today);
    let W, e1, reason = '';
    if (last.test) { e1 = bestE1(last); W = atOrBelow(opt.list, weightFor(e1, lo + 2)); if (W == null) W = opt.list[0]; reason = 'From your test, ' + fmt(W, ctx.units) + ' should let you do about ' + Math.min(repsAt(e1, W), 30) + ' reps.'; }
    else { W = sessionWeight(last); e1 = bestE1(last); }
    Object.assign(out, { e1: round2(e1), from: W });

    if (gap > 60) { const t = atOrBelow(opt.list, W * 0.7) || opt.list[0]; return Object.assign(out, { mode: 'back', weight: t, target: lo, gap, msg: 'It has been ' + gap + ' days. Start light at ' + fmt(t, ctx.units) + ' (or pick your own weight) for ' + lo + ' to ' + hi + ' reps, and build back up.' }); }
    if (gap > 30 || gap > 14) {
      const f = gap > 30 ? 0.8 : 0.9, t = atOrBelow(opt.list, W * f) || opt.list[0];
      return Object.assign(out, { mode: 'back', weight: t, target: lo, gap, msg: 'It has been ' + gap + ' days, so ease back in at ' + fmt(t, ctx.units) + ' for ' + lo + ' to ' + hi + ' reps.' });
    }
    if (last.test) return Object.assign(out, { mode: 'work', weight: W, target: lo, msg: reason + ' Do ' + sets + ' sets of ' + lo + ' to ' + hi + ' reps.' });

    const r = repsAtWeight(last, W);
    // Sets carry over from last time (she may have added one), up to 5.
    sets = Math.min(5, Math.max(planSets, r.length)); out.sets = sets;
    out.prev = { weight: W, sets: r.length, reps: r };
    const soon = tooSoon(out, last, today, W, r, lo, ctx.units, 'weight'); if (soon) return soon;
    if (last.off) return Object.assign(out, offHold(out, W, r, lo, hi, ctx.units, 'weight'));
    const allTop = r.length >= sets && r.every(x => x >= hi);
    const misses = s => { if (s.off) return false; const rr = repsAtWeight(s, sessionWeight(s)); return rr.filter(x => x < lo).length >= Math.max(2, Math.ceil(rr.length / 2)); };
    if (allTop) {
      const up = above(opt.list, W);
      if (up == null && sets < 5) return Object.assign(out, { mode: 'up', weight: W, sets: sets + 1, target: lo, msg: 'You hit ' + hi + ' on every set, and ' + fmt(W, ctx.units) + ' is the heaviest you have listed. Add a set: ' + (sets + 1) + ' sets of ' + lo + ' to ' + hi + ' reps.' });
      if (up == null) return Object.assign(out, { mode: 'reps', weight: W, target: hi, msg: 'You are at the top on 5 sets with the heaviest weight you have listed. Slow each rep down, or add heavier equipment in Settings so I can move you up.' });
      // Working sets usually stop a couple of reps short of failure, so count 2 reps in reserve.
      let e1r = 0; for (const x of last.sets || []) e1r = Math.max(e1r, e1rm(+x.w, (+x.r || 0) + 2));
      const pred = repsAt(e1r, up);
      const cap = hi + 5;
      if (pred >= lo - 2) return Object.assign(out, { mode: 'up', weight: up, sets: planSets, target: Math.max(lo - 2, Math.min(lo, pred)), predicted: pred,
        msg: 'You hit ' + hi + ' on every set. Move up to ' + fmt(up, ctx.units) + ' and aim for ' + lo + ' reps (expect about ' + pred + ')' + (planSets < sets ? ', back to ' + planSets + ' sets' : '') + '.' });
      if (Math.min(...r) < cap) return Object.assign(out, { mode: 'reps', weight: W, target: Math.min(cap, Math.min(...r) + 1), predicted: pred,
        msg: 'The next weight you own, ' + fmt(up, ctx.units) + ', is a big jump (about ' + Math.round((up / W - 1) * 100) + '% heavier, only about ' + pred + ' reps). Stay at ' + fmt(W, ctx.units) + ' and build to ' + cap + ' reps first.' });
      return Object.assign(out, { mode: 'up', weight: up, sets: planSets, target: Math.max(1, pred), predicted: pred,
        msg: 'Move up to ' + fmt(up, ctx.units) + '. Expect about ' + pred + ' reps at first; that is normal after a big jump. Build back up to ' + lo + '.' });
    }
    if (misses(last)) {
      let streak = 0;
      for (let i = done.length - 1; i >= 0; i--) { const l = done[i]; if (l.off) continue; if (l.test || Math.abs(sessionWeight(l) - W) > 1e-9 || !misses(l)) break; streak++; }
      if (streak >= 2) {
        let t = atOrBelow(opt.list, W * 0.9); if (t == null || t >= W) t = below(opt.list, W); if (t == null) t = W;
        return Object.assign(out, { mode: 'down', weight: t, sets: planSets, target: lo, msg: 'Two hard sessions in a row at ' + fmt(W, ctx.units) + '. Drop to ' + fmt(t, ctx.units) + ' and build back up. This is normal.' });
      }
      return Object.assign(out, { mode: 'reps', weight: W, target: lo, msg: 'Tough one. Stay at ' + fmt(W, ctx.units) + ' and aim for ' + lo + ' reps on each set.' });
    }
    const t = Math.min(hi, Math.max(Math.min(...r), lo - 1) + 1);
    return Object.assign(out, { mode: 'reps', weight: W, target: t, msg: 'Stay at ' + fmt(W, ctx.units) + ' and try for ' + t + ' reps on each set (one more than your lowest set last time).' });
  }

  // What changed from last time: list of 'weight' | 'reps' | 'sets' going up or down.
  function changes(r) {
    const p = r && r.prev, out = [];
    if (!p || r.mode === 'test' || r.mode === 'hold' || r.mode === 'start' || r.mode === 'rest') return out;
    if (r.weight != null && p.weight != null && Math.abs(r.weight - p.weight) > 1e-9) out.push({ what: 'weight', dir: r.weight > p.weight ? 'up' : 'down' });
    if (r.sets !== p.sets && p.sets > 0) out.push({ what: 'sets', dir: r.sets > p.sets ? 'up' : 'down' });
    const lowest = p.reps && p.reps.length ? Math.min(...p.reps) : null;
    if (!out.some(c => c.what === 'weight') && lowest != null && r.target != null && typeof r.target === 'number' && r.target > lowest) out.push({ what: 'reps', dir: 'up' });
    return out;
  }
  // ---------- left and right sides ----------
  // One-arm and one-leg moves log each side. Progression follows the weaker side of each set,
  // so the weaker side sets the pace and can catch up (lead with it, match it on the other side).
  function sideScore(load, s) {
    const w = +s.w || 0, r = +s.r || 0;
    if (load === 'weight') return e1rm(w, r);
    if (load === 'band') return w * 1000 + r;   // a lighter band is weaker whatever the reps
    return r;
  }
  function weaker(load, a, b) { return sideScore(load, a) <= sideScore(load, b) ? a : b; }
  // rows: [{s, side:'L'|'R', w, r}] with r > 0. Returns the weaker side of each set that has both sides.
  function pairSides(load, rows) {
    const by = {}, order = [];
    rows.forEach(x => { const k = String(x.s); if (!by[k]) { by[k] = {}; order.push(k); } by[k][x.side] = x; });
    const sets = [], half = [];
    order.forEach(k => { const p = by[k]; if (p.L && p.R) { const w = weaker(load, p.L, p.R); sets.push({ w: +w.w || 0, r: +w.r || 0 }); } else half.push(+k); });
    return { sets, half };
  }
  // How far apart the sides were in one log: {weak:'L'|'R'|null, pct, L, R} (pct of the stronger side).
  function sideGap(log, load) {
    const sd = log && log.sides; if (!sd || !sd.L || !sd.R || !sd.L.length || !sd.R.length) return null;
    const n = Math.min(sd.L.length, sd.R.length);
    let rl = 0, rr = 0, el = 0, er = 0, bandL = -1, bandR = -1, sameW = true;
    for (let i = 0; i < n; i++) {
      const a = sd.L[i], b = sd.R[i];
      rl += +a.r || 0; rr += +b.r || 0;
      el += e1rm(+a.w, +a.r); er += e1rm(+b.w, +b.r);
      if ((+a.w || 0) !== (+b.w || 0)) sameW = false;
      if (load === 'band') { bandL = Math.max(bandL, +a.w || 0); bandR = Math.max(bandR, +b.w || 0); }
    }
    if (load === 'band' && bandL !== bandR) return { weak: bandL < bandR ? 'L' : 'R', pct: null, band: true, L: rl, R: rr, by: 'band' };
    // Same weight (or no weight): compare the reps or seconds. Different weights: compare estimated strength.
    const byReps = load !== 'weight' || sameW;
    const tl = byReps ? rl : el, tr = byReps ? rr : er;
    const hi = Math.max(tl, tr); if (!(hi > 0)) return null;
    const pct = Math.round(Math.abs(tl - tr) / hi * 100);
    return { weak: tl === tr ? null : (tl < tr ? 'L' : 'R'), pct, L: rl, R: rr, by: byReps ? 'reps' : 'strength' };
  }
  // A gap worth pointing out: about 10% or more (a common rule of thumb; research uses 10 to 15%).
  function sideNote(logs, load) {
    const withSides = (logs || []).filter(l => l && l.sides);
    if (!withSides.length) return null;
    const g = sideGap(withSides[withSides.length - 1], load);
    if (!g || !g.weak || !(g.band || g.pct >= 10)) return { even: true, weak: g && g.weak };
    let streak = 0;
    for (let i = withSides.length - 1; i >= 0; i--) { const x = sideGap(withSides[i], load); if (x && x.weak === g.weak && (x.band || x.pct >= 10)) streak++; else break; }
    return { even: false, weak: g.weak, pct: g.pct, band: !!g.band, by: g.by, L: g.L, R: g.R, streak };
  }

  function fmt(w, units) { if (w == null) return ''; const s = (Math.round(w * 100) / 100).toString(); return s + ' ' + (units || 'lb'); }

  // ---------- forecast ----------
  // A rough guide only. Typical gain per session in estimated max, by how long she has been training this lift.
  function ratePerSession(weeksIn) { return weeksIn < 12 ? 0.015 : weeksIn < 26 ? 0.0075 : 0.004; }
  // Returns weekly points: {week, date, e1, weight (achievable working weight for lo reps+2)}
  function forecast(startE1, startDate, perWeek, weeks, ex, ctx) {
    ctx = ctx || {};
    const opt = optionsOrFallback(ex.equip, ctx.eq, ctx.units), lo = (ctx.range || ex.reps || [8, 12])[0];
    const pts = []; let e = startE1;
    for (let wk = 0; wk <= weeks; wk++) {
      if (wk > 0) for (let s = 0; s < perWeek; s++) e *= 1 + ratePerSession(wk - 1);
      const w = atOrBelow(opt.list, weightFor(e, lo + 2));
      pts.push({ week: wk, date: isoDay(toDay(startDate) + wk * 7 * DAY), e1: round2(e), weight: w == null ? opt.list[0] : w });
    }
    return pts;
  }
  // Compare where she is with where the guide expected her to be.
  function onTrack(logs, perWeek, today) {
    const done = (logs || []).filter(l => l.sets && l.sets.some(s => s.r > 0)).sort((a, b) => toDay(a.date) - toDay(b.date));
    if (done.length < 2) return null;
    const first = done[0], last = done[done.length - 1];
    const weeks = daysBetween(first.date, last.date) / 7;
    if (weeks < 2) return null;
    // Expected gain for the sessions she actually did (skipped days are not held against her).
    let e = bestE1(first);
    for (let i = 1; i < done.length; i++) e *= 1 + ratePerSession(Math.floor(daysBetween(first.date, done[i].date) / 7));
    const actual = Math.max(...done.slice(-3).map(bestE1));
    return { expected: round2(e), actual: round2(actual), ratio: round2(actual / e) };
  }

  const api = { weaker, pairSides, sideGap, sideNote, changes, e1rm, repsAt, weightFor, options, barbellTotals, optionsOrFallback, startWeight, next, forecast, onTrack, sessionWeight, bestE1, daysBetween, isoDay, toDay, fmt, atOrBelow, above };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
