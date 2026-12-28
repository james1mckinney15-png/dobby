// Daily calorie and protein targets, worked out on the phone with fixed, published formulas. No AI, no paid service.
// Sources (checked Dec 2026):
// - Energy needs: NASEM 2023 Dietary Reference Intakes for Energy, adults 19+ (estimated energy requirement by sex and
//   activity level; men's and women's coefficients checked against Health Canada's copy of the 2023 equations).
// - Men: no lower than 1,500 kcal/day (AHA/ACC/TOS 2013 obesity guideline: 1,500-1,800 kcal/day for men when losing).
// - Breastfeeding: NASEM 2023 adds about 400 kcal/day for 0-6 months and 380 kcal/day for 7-12 months (CDC: 330-400).
//   Eat at least 1,800 kcal/day and lose at most about 1 lb a week (Academy of Nutrition and Dietetics, La Leche League).
//   Wait until the baby is 2 months old before trying to lose weight, so milk supply settles (La Leche League, KellyMom).
// - Not breastfeeding: no lower than 1,200 kcal/day for women (AHA/ACC/TOS 2013 obesity guideline).
// - Pace: at most 1% of body weight a week and no more than a 500 kcal/day shortfall. Slower loss kept more strength
//   and muscle in lifters (Garthe 2011: 0.7% a week did better than 1.4%).
// - Protein: about 1.6 g per kg of body weight a day helps strength training (Morton 2018 review).
// - "Notice a difference": people notice a face change at about 1.33 BMI units (Re & Rule 2016). Strength usually
//   goes up in 2-4 weeks of training; muscle size changes show after about 4-12 weeks.
// These are general guidelines. A doctor's advice comes first.
(function (root) {
  'use strict';
  var DAY = 86400000, KCAL_PER_KG = 7700;
  var TIERS = {
    inactive: { name: 'Mostly sitting', a: 584.90, h: 5.72, w: 11.71 },
    low: { name: 'Lightly active', a: 575.77, h: 6.60, w: 12.14 },
    active: { name: 'Active', a: 710.25, h: 6.54, w: 12.34 },
    very: { name: 'Very active', a: 511.83, h: 9.07, w: 12.56 }
  };
  // Men 19+, NASEM 2023: EER = a - 10.83*age + h*cm + w*kg (same activity tiers)
  var MTIERS = {
    inactive: { a: 753.07, h: 6.50, w: 14.10 },
    low: { a: 581.47, h: 8.30, w: 14.94 },
    active: { a: 1004.82, h: 6.52, w: 15.91 },
    very: { a: -517.88, h: 15.61, w: 19.11 }
  };
  // Women 19+, NASEM 2023: EER = a - 7.01*age + h*cm + w*kg
  function eer(age, cm, kg, tier, male) {
    if (male) { var m = MTIERS[tier] || MTIERS.low; return m.a - 10.83 * age + m.h * cm + m.w * kg; }
    var t = TIERS[tier] || TIERS.low; return t.a - 7.01 * age + t.h * cm + t.w * kg;
  }
  var BF = {
    no: { name: 'No', add: 0, floor: 1200, maxKgWk: Infinity, hold: false },
    u2: { name: 'Yes, baby under 2 months', add: 400, floor: 1800, maxKgWk: 0, hold: true },
    m2to6: { name: 'Yes, baby 2 to 6 months', add: 400, floor: 1800, maxKgWk: 0.45, hold: false },
    m6to12: { name: 'Yes, baby 6 to 12 months', add: 380, floor: 1800, maxKgWk: 0.45, hold: false },
    over12: { name: 'Yes, baby over 1 year', add: 380, floor: 1800, maxKgWk: 0.45, hold: false }
  };
  var MAN = { name: 'Man', add: 0, floor: 1500, maxKgWk: Infinity, hold: false };
  var GOALS = {
    lose: 'Lose weight',
    both: 'Lose some weight and get stronger',
    strength: 'Get stronger (keep my weight)',
    keep: 'Keep my weight'
  };
  function toDay(iso) { var p = String(iso).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); }
  function isoDay(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function days(a, b) { return Math.round((toDay(b) - toDay(a)) / DAY); }
  function r5(x) { return Math.round(x / 5) * 5; }
  function r50(x) { return Math.round(x / 50) * 50; }

  // Reads what she typed: 5'4", 5' 4, 5 ft 4 in, 64 in, 163 cm, 163. Returns cm or null.
  function parseHeight(s) {
    s = String(s || '').trim().toLowerCase().replace(/[’‘`´]/g, "'").replace(/[”“]/g, '"').replace(/''/g, '"');
    if (!s) return null;
    var m = s.match(/^(\d)\s*(?:'|ft|feet|foot)\s*(\d{1,2}(?:\.\d+)?)?\s*(?:"|in|inch|inches)?$/);
    if (m) { var inch = +m[1] * 12 + (m[2] ? +m[2] : 0); return inch >= 48 && inch <= 84 ? inch * 2.54 : null; }
    m = s.match(/^(\d{2,3}(?:\.\d+)?)\s*(cm|in|inch|inches|")?$/);
    if (!m) return null;
    var n = +m[1], u = m[2] || '';
    if (u === 'cm' || (!u && n >= 120)) return n >= 120 && n <= 220 ? n : null;
    return n >= 48 && n <= 84 ? n * 2.54 : null; // a bare 48-84 is inches
  }
  function toKg(v, units) { var n = parseFloat(v); if (!(n > 0)) return null; return units === 'kg' ? n : n * 0.45359237; }
  function fromKg(kg, units) { return units === 'kg' ? kg : kg / 0.45359237; }

  // Weigh-ins: [{date, kg}]. Recent weight = average of the last 7 days of weigh-ins (smooths water swings).
  function recentKg(wi, today) {
    var a = (wi || []).filter(function (x) { return x.date <= today && days(x.date, today) <= 7; });
    if (!a.length) { var all = (wi || []).filter(function (x) { return x.date <= today; }); return all.length ? all[all.length - 1].kg : null; }
    return a.reduce(function (s, x) { return s + x.kg; }, 0) / a.length;
  }
  // Weight trend in kg per week: straight-line fit over the last 21 days. Needs 4+ weigh-ins over 10+ days.
  function trend(wi, today) {
    var a = (wi || []).filter(function (x) { var d = days(x.date, today); return d >= 0 && d <= 21; });
    if (a.length < 4) return null;
    var xs = a.map(function (x) { return -days(x.date, today); }), span = Math.max.apply(null, xs) - Math.min.apply(null, xs);
    if (span < 10) return null;
    var n = a.length, mx = xs.reduce(function (s, x) { return s + x; }, 0) / n, my = a.reduce(function (s, x) { return s + x.kg; }, 0) / n;
    var num = 0, den = 0;
    for (var i = 0; i < n; i++) { num += (xs[i] - mx) * (a[i].kg - my); den += (xs[i] - mx) * (xs[i] - mx); }
    return den ? num / den * 7 : null;
  }
  // Strength trend: for each weighted move logged in both the last 21 days and the 21 before, best strength now / before.
  // Days marked "felt off" are left out. Returns the middle value, or null if fewer than 2 moves can be compared.
  function strength(logs, today, e1, isWeighted) {
    var now = {}, before = {};
    (logs || []).forEach(function (l) {
      if (l.off || !isWeighted(l.ex)) return;
      var d = days(l.date, today), v = e1(l); if (!(v > 0) || d < 0) return;
      var box = d <= 21 ? now : d <= 42 ? before : null; if (!box) return;
      box[l.ex] = Math.max(box[l.ex] || 0, v);
    });
    var r = Object.keys(now).filter(function (k) { return before[k]; }).map(function (k) { return now[k] / before[k]; }).sort(function (a, b) { return a - b; });
    if (r.length < 2) return null;
    var m = r.length >> 1;
    return { ratio: r.length % 2 ? r[m] : (r[m - 1] + r[m]) / 2, moves: r.length };
  }

  // The plan for today. f = her settings, p = profile, wi = weigh-ins, today = 'YYYY-MM-DD'.
  function plan(f, p, wi, today, opt) {
    opt = opt || {};
    var out = { ok: false, msgs: [], warn: [] };
    var cm = parseHeight(p.height), age = parseFloat(p.age), kg = recentKg(wi, today) || toKg(p.weight, opt.units || 'lb');
    if (!cm) out.warn.push('Add your height in Settings, like 5\'4" or 163 cm.');
    if (!(age >= 19 && age <= 80)) out.warn.push('Add your age in Settings (these formulas are for adults 19 and over).');
    if (!kg) out.warn.push('Add a weigh-in below.');
    if (out.warn.length) return out;
    var male = opt.sex === 'm';
    var bf = male ? MAN : (BF[f.bf] || BF.no), goal = GOALS[f.goal] ? f.goal : 'keep';
    var maint = eer(age, cm, kg, f.activity, male) + bf.add;
    var bmiKg = cm / 100 * cm / 100; // kg per BMI unit
    var noticeKg = 1.33 * bmiKg;
    var goalKg = parseFloat(f.goalKg) > 0 ? +f.goalKg : null;
    var capKgWk = Math.min(0.01 * kg, 500 * 7 / KCAL_PER_KG, bf.maxKgWk);
    var pace = 0, wantPace = 0; // kg a week to lose (positive)
    if (goal === 'lose' || goal === 'both') {
      var toLose = goalKg && goalKg < kg ? Math.min(noticeKg, kg - goalKg) : noticeKg;
      if (goalKg && goalKg >= kg) { out.msgs.push('You are at or below your goal weight, so the plan holds your weight.'); }
      else {
        var wk = parseFloat(f.weeks);
        wantPace = wk > 0 ? toLose / wk : (goal === 'both' ? 0.005 * kg : capKgWk);
        if (goal === 'both') wantPace = Math.min(wantPace, 0.005 * kg);
        pace = Math.min(wantPace, capKgWk);
        if (bf.hold) { pace = 0; out.msgs.push('While your baby is under 2 months, the plan holds your weight so your milk supply can settle. It starts a slow loss after that.'); }
        out.noticeKg = toLose;
        out.weeksToNotice = pace > 0 ? Math.ceil(toLose / pace) : null;
        out.realistic = !(wk > 0) || pace >= wantPace - 1e-9;
      }
    }
    var base = maint - pace * KCAL_PER_KG / 7;
    var adj = +f.adj || 0;
    var st = opt.strength || null, guard = 0;
    if (pace > 0 && st && st.ratio <= 0.95) { guard = 100; out.msgs.push('Your lifts dropped about ' + Math.round((1 - st.ratio) * 100) + '% over 3 weeks, so the plan adds 100 calories a day to protect your strength.'); }
    var raw = base + adj + guard;
    var target = Math.max(bf.floor, r50(raw));
    if (raw < bf.floor - 25) out.msgs.push('The plan is at its lowest safe level (' + bf.floor + ' calories a day). It will not go lower. If your weight still isn\'t moving, ask your doctor.');
    var own = parseFloat(opt.own);
    if (own > 0) {
      target = Math.max(bf.floor, r50(own)); out.own = true;
      // the pace and the time to notice a difference follow his own number
      pace = Math.max(0, (maint - target) * 7 / KCAL_PER_KG);
      if (out.noticeKg) out.weeksToNotice = pace > 0 ? Math.ceil(out.noticeKg / pace) : null;
      out.realistic = true; guard = 0;
      out.msgs = out.msgs.filter(function (m) { return !/protect your strength|It will not go lower/.test(m); }); // those were about the plan's own number
      out.msgs.push(own < bf.floor - 25 ? 'Your own target is under the lowest safe level, so the plan uses ' + bf.floor.toLocaleString() + ' calories a day.' : 'Using your own daily target. The weekly check does not change it.');
    }
    if (goal === 'strength') out.msgs.push('Strength usually goes up within 2 to 4 weeks of steady training. Muscle size changes show after about 4 to 12 weeks.');
    out.ok = true; out.goal = goal; out.kg = kg; out.cm = cm;
    out.maint = Math.round(maint); out.target = target; out.pace = pace; out.wantPace = wantPace; out.capKgWk = capKgWk;
    out.protein = r5(1.6 * kg); out.floor = bf.floor; out.adj = adj; out.guard = guard;
    return out;
  }

  // Weekly check: compares the weight trend with the plan's pace and nudges calories by up to 150 a day,
  // no more than 400 in total either way. Runs at most once every 7 days, and only after the plan has run 2 weeks.
  // tr should come from weigh-ins since the goal was set (f.since). Returns {adj, adjOn, note} or null.
  function weekly(f, pl, tr, today) {
    if (!pl || !pl.ok || tr == null) return null;
    if (f.since && days(f.since, today) < 14) return null;
    if (f.adjOn && days(f.adjOn, today) < 7) return null;
    var want = -pl.pace; // kg/week, negative = losing
    var err = tr - want; // positive = losing slower than planned (or gaining)
    if (Math.abs(err) <= 0.11) return { adj: +f.adj || 0, adjOn: today, note: 'On pace. No change this week.' };
    var step = -err * KCAL_PER_KG / 7;
    step = Math.max(-150, Math.min(150, r50(step)));
    if (!step) return { adj: +f.adj || 0, adjOn: today, note: 'Close to pace. No change this week.' };
    var adj = Math.max(-400, Math.min(400, (+f.adj || 0) + step));
    if (adj === (+f.adj || 0)) return { adj: adj, adjOn: today, note: 'The weekly change is already at its limit.' };
    return { adj: adj, adjOn: today, note: (step < 0 ? 'Weight is coming off slower than planned, so the plan takes ' + (-step) : 'Weight is coming off faster than planned, so the plan adds ' + step) + ' calories a day.' };
  }

  // What the meal planner gets: calories, maintenance and protein only. No weight, no goal.
  function forPlanner(pl, today) { return pl && pl.ok ? { v: 1, t: pl.target, m: pl.maint, p: pl.protein, d: today } : null; }

  var api = { TIERS: TIERS, MTIERS: MTIERS, MAN: MAN, BF: BF, GOALS: GOALS, eer: eer, parseHeight: parseHeight, toKg: toKg, fromKg: fromKg, recentKg: recentKg, trend: trend, strength: strength, plan: plan, weekly: weekly, forPlanner: forPlanner, isoDay: isoDay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Food = api;
})(typeof window !== 'undefined' ? window : globalThis);
