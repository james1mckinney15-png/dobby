// measure.js: the Measurements page (#/measure): body numbers from the scale and Samsung Health, hand weigh-in, waist, About you.
// Also window.Measure.latestKg() / latestBodyFat() / ageOn(date) for the math that uses them.
(function () {
  'use strict';
  var S = window.Store, E = window.Engine, FD = window.Food;
  var LB = 0.45359237, toastH = null;
  // Health Connect types as the sheet keeps them (Health.js HC_TYPES_). nutrition is food, shown only as today's calories.
  var TYPES = [['weight', 'Weight'], ['body_fat', 'Body fat'], ['height', 'Height'], ['lean_body_mass', 'Lean mass'], ['body_water_mass', 'Body water'], ['bone_mass', 'Bone mass'], ['basal_metabolic_rate', 'BMR']];

  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function st() { return S.get(); }
  function today() { return E.isoDay(Date.now()); }
  function drew() { return S.who() === 'drew'; }
  function day(d) { return new Date(E.toDay(d)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); }
  function lb(kg) { return (kg / LB).toFixed(1); }
  function ftIn(inches) { var n = Math.round(inches); return Math.floor(n / 12) + "'" + (n % 12) + '"'; }
  function records() { return window.HealthSync ? HealthSync.records().filter(function (r) { return r && /^\d{4}-\d\d-\d\d$/.test(r.day) && isFinite(r.value); }) : []; }
  function when(r) { return Date.parse(r.time) || 0; }
  function newer(a, b) { return !b || a.date > b.date || (a.date === b.date && a.t >= b.t); }
  function latestRecord(type) {
    var best = null;
    records().forEach(function (r) { if (r.type === type) { var c = { date: r.day, t: when(r), value: +r.value }; if (newer(c, best)) best = c; } });
    return best;
  }
  // newest of the scale's records and the weigh-ins kept on the phone: {date, t, kg}
  function latestWeight() {
    var best = null;
    st().weighins.forEach(function (w) { var c = { date: w.date, t: w.t || 0, kg: w.kg }; if (newer(c, best)) best = c; });
    var r = latestRecord('weight');
    if (r) { var c = { date: r.date, t: r.t, kg: r.value }; if (newer(c, best)) best = c; }
    return best;
  }
  function latestKg() { var w = latestWeight(); return w ? w.kg : null; }
  function latestBodyFat() { var r = latestRecord('body_fat'); return r ? r.value : null; }
  function ageOn(iso) { return S.ageOn(st().profile.birth, iso); }

  function changed() {
    if (window.Sync) Sync.push();
    if (window.FitLink) FitLink.send(false);
  }
  function putWeighin(date, kg, t) {
    var s = st();
    s.weighins = s.weighins.filter(function (x) { return x.date !== date; }).concat([{ date: date, kg: Math.round(kg * 100) / 100, t: t }]).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }
  // New scale weights join st.weighins (one a day), once each, so a weigh-in deleted by hand stays deleted.
  function take() {
    var key = 'hs-weighed-' + S.who(), had, n = 0, dirty = false;
    try { had = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { had = {}; }
    records().forEach(function (r) {
      if (r.type !== 'weight' || !(r.value > 20 && r.value < 300)) return;
      var id = r.id + '|' + r.value; if (had[id]) return;
      had[id] = 1; dirty = true;
      var t = when(r), cur = st().weighins.filter(function (x) { return x.date === r.day; })[0];
      if (cur && (cur.t || 0) >= t) return;
      putWeighin(r.day, +r.value, t); n++;
    });
    if (dirty) { try { localStorage.setItem(key, JSON.stringify(had)); } catch (e) {} }
    if (n) { S.save(); changed(); }
    return n;
  }

  // ---------- parts that change when records arrive ----------
  function heightCm() {
    var cm = FD.parseHeight(st().profile.height); if (cm) return cm;
    var r = latestRecord('height'); return r ? r.value * 100 : null;
  }
  function show(type, v) {
    if (type === 'weight') return lb(v) + ' lb';
    if (type === 'body_fat') return v.toFixed(1) + '%';
    if (type === 'height') return ftIn(v / 0.0254);
    if (/_mass$/.test(type)) return lb(v) + ' lb';
    if (type === 'basal_metabolic_rate') return Math.round(v).toLocaleString() + ' kcal';
    return String(Math.round(v * 10) / 10);
  }
  function tile(label, value, date, cls) {
    return '<div class="ms-tile' + (cls ? ' ' + cls : '') + '"><span>' + esc(label) + '</span><b>' + esc(value) + '</b><small>' + esc(date) + '</small></div>';
  }
  function readout() {
    var list = TYPES.slice(), known = { nutrition: 1 };
    TYPES.forEach(function (x) { known[x[0]] = 1; });
    var recs = records();
    recs.forEach(function (r) { if (!known[r.type]) { known[r.type] = 1; list.push([r.type, String(r.type).replace(/_/g, ' ')]); } });
    var tiles = list.map(function (x) {
      var w = x[0] === 'weight' ? latestWeight() : null, r = w ? { date: w.date, value: w.kg } : latestRecord(x[0]);
      return tile(x[1], r ? show(x[0], r.value) : '-', r ? day(r.date) : '-', x[0] === 'weight' ? 'big' : '');
    }).join('');
    var td = today(), food = recs.filter(function (r) { return r.type === 'nutrition' && r.day === td; });
    tiles += tile('Food today', food.length ? Math.round(food.reduce(function (a, r) { return a + r.value; }, 0)).toLocaleString() + ' cal' : '-', food.length ? day(td) : '-');
    var cm = heightCm(), kg = latestKg(), bmi = cm && kg ? kg / Math.pow(cm / 100, 2) : null;
    var wl = st().waist[st().waist.length - 1], half = cm ? cm / 2.54 / 2 : null;
    var b = bmi ? bmi.toFixed(1) : '';
    tiles += tile('BMI', b || '-', 'Healthy 18.5-24.9', b ? (+b >= 18.5 && +b <= 24.9 ? 'ok' : 'off') : '');
    tiles += tile('Waist', wl ? wl['in'] + ' in' : '-', half ? 'Healthy under ' + half.toFixed(1) : 'Healthy under half', wl && half ? (wl['in'] < half ? 'ok' : 'off') : '');
    return tiles;
  }
  function graph(a) {
    if (a.length < 2) return '';
    var xs = a.map(function (x) { return E.toDay(x.date); }), ys = a.map(function (x) { return x['in']; });
    var x0 = xs[0], x1 = xs[xs.length - 1], y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var sx = function (x) { return 40 + (x - x0) / (x1 - x0 || 1) * 308; }, sy = function (y) { return y1 === y0 ? 56 : 14 + (y1 - y) / (y1 - y0) * 82; };
    var txt = function (x, y, s, end) { return '<text x="' + x + '" y="' + y + '"' + (end ? ' text-anchor="end"' : '') + '>' + esc(s) + '</text>'; };
    return '<svg class="ms-graph" viewBox="0 0 360 130" role="img" aria-label="Waist graph">' +
      '<polyline points="' + a.map(function (p, i) { return sx(xs[i]).toFixed(1) + ',' + sy(ys[i]).toFixed(1); }).join(' ') + '"/>' +
      a.map(function (p, i) { return '<circle cx="' + sx(xs[i]).toFixed(1) + '" cy="' + sy(ys[i]).toFixed(1) + '" r="4"/>'; }).join('') +
      txt(2, sy(y1) + 4, y1) + (y1 === y0 ? '' : txt(2, sy(y0) + 4, y0)) + txt(40, 124, day(a[0].date)) + txt(348, 124, day(a[a.length - 1].date), true) + '</svg>';
  }
  function due() { var a = st().waist; return !a.length || E.daysBetween(a[a.length - 1].date, today()) >= 30; }
  function parts() {
    if (!$('#msRead')) return;
    var p = st().profile, age = ageOn(today());
    if (age != null && p.age !== String(age)) { p.age = String(age); S.save(); }
    $('#msRead').innerHTML = readout();
    var a = st().waist, d = due();
    $('#msWaist').classList.toggle('due', d);
    $('#msWaistT').textContent = d ? 'Measure waist' : 'Waist';
    $('#msHow').hidden = !d;
    $('#msGraph').innerHTML = graph(a) + a.slice().reverse().map(function (x) {
      return '<div class="ms-row"><span>' + esc(day(x.date)) + '</span><b>' + x['in'] + ' in</b><button type="button" data-wx="' + x.date + '" aria-label="Delete ' + esc(day(x.date)) + '"><span>✕</span></button></div>';
    }).join('');
  }

  function toast(msg, undo) {
    var t = $('#toast');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button" class="hl-undo">Undo</button>' : '');
    t.hidden = false; clearTimeout(toastH);
    toastH = setTimeout(function () { t.hidden = true; }, undo ? 6000 : 2200);
    if (undo) t.querySelector('.hl-undo').onclick = function () { clearTimeout(toastH); t.hidden = true; undo(); S.save(); changed(); parts(); };
  }

  // ---------- page ----------
  function opts(list, cur) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function form() {
    var p = st().profile, f = st().food, cm = FD.parseHeight(p.height), inches = cm ? Math.round(cm / 2.54) : 0;
    var goals = [['', '-'], ['lose', 'Lose'], ['strength', 'Gain strength'], ['keep', 'Keep']];
    if (f.goal === 'both') goals.push(['both', 'Lose + strength']);
    return '<h2>About you</h2><div class="ms-card ms-form">' +
      '<label>Birth date<input id="msBirth" type="date" max="' + today() + '" value="' + esc(p.birth) + '"></label>' +
      '<div class="ms-ht"><span>Height</span><label><input id="msFt" inputmode="numeric" maxlength="1" aria-label="Height feet" value="' + (inches ? Math.floor(inches / 12) : '') + '">ft</label><label><input id="msIn" inputmode="numeric" maxlength="2" aria-label="Height inches" value="' + (inches ? inches % 12 : '') + '">in</label></div>' +
      '<label>Sex<select id="msSex">' + opts([['f', 'Female'], ['m', 'Male']], p.sex || (drew() ? 'm' : 'f')) + '</select></label>' +
      '<label>Goal<select id="msGoal">' + opts(goals, f.goal) + '</select></label>' +
      (drew() ? '' : '<label>Breastfeeding<select id="msBf">' + opts([['', '-'], ['no', 'No'], ['yes', 'Yes']], !f.bf ? '' : f.bf === 'no' ? 'no' : 'yes') + '</select></label>') +
      '<label>Activity<select id="msAct">' + opts(Object.keys(FD.TIERS).map(function (k) { return [k, FD.TIERS[k].name]; }), f.activity || 'low') + '</select></label></div>';
  }
  // Saves the one box that changed. A half typed date or height is left alone until it makes sense.
  function saveField(id, v) {
    var p = st().profile, f = st().food, reset = false;
    if (id === 'msBirth') {
      if (v && S.ageOn(v, today()) == null) return;
      p.birth = v; p.age = v ? String(S.ageOn(v, today())) : '';
    } else if (id === 'msFt' || id === 'msIn') {
      var ft = $('#msFt').value.trim(), inch = $('#msIn').value.trim();
      if (!ft && !inch) p.height = '';
      else {
        var h = ft + "'" + (inch || '0') + '"';
        if (!(+(inch || 0) < 12) || !FD.parseHeight(h)) return;
        p.height = h;
      }
    } else if (id === 'msSex') p.sex = v;
    else if (id === 'msGoal') { reset = f.goal !== v; f.goal = v; }
    else if (id === 'msAct') { reset = f.activity !== v; f.activity = v; }
    else if (id === 'msBf') {
      // the form only asks yes or no: a baby age picked before is kept, a new "yes" counts as 2 to 6 months
      var bf = v === 'yes' ? (f.bf && f.bf !== 'no' ? f.bf : 'm2to6') : v;
      reset = f.bf !== bf; f.bf = bf;
    } else return;
    if (!p.sex) p.sex = $('#msSex').value;
    if (reset) { f.adj = 0; f.adjOn = ''; f.note = ''; f.since = today(); }
    S.save(); changed(); parts();
  }
  function weigh() {
    var v = parseFloat($('#msW').value.replace(',', '.')), kg = v * LB, td = today(), d = $('#msD').value || td;
    if (!(kg >= 25 && kg <= 250)) { toast('Type pounds'); return; }
    if (d > td) d = td;
    putWeighin(d, kg, Date.now()); S.save(); changed(); $('#msW').value = ''; toast('Saved'); parts();
  }
  function waist() {
    var v = Math.round(parseFloat($('#msWa').value.replace(',', '.')) * 10) / 10, td = today();
    if (!(v >= 15 && v <= 90)) { toast('Type inches'); return; }
    st().waist = st().waist.filter(function (x) { return x.date !== td; }).concat([{ date: td, 'in': v }]).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    S.save(); changed(); $('#msWa').value = ''; toast('Saved'); parts();
  }
  function render() {
    var main = $('#main');
    main.innerHTML = '<div class="hl ms"><h1>Measurements</h1>' +
      '<section class="ms-dobby"><h2>' + ((window.ME && ME.icon) || '🧝') + ' Body</h2><div id="msRead" class="ms-grid"></div></section>' +
      '<section id="msWaist" class="ms-waist"><h2 id="msWaistT">Waist</h2><div class="ms-card"><p id="msHow">Midway between bottom rib and hip bone, after breathing out</p>' +
      '<div class="ms-add"><label>Inches<input id="msWa" inputmode="decimal" maxlength="5" autocomplete="off"></label></div><div id="msGraph"></div></div></section>' +
      '<section><h2>Weigh in</h2><div class="ms-card ms-add"><label>Pounds<input id="msW" inputmode="decimal" maxlength="5" autocomplete="off"></label><label>Date<input id="msD" type="date" value="' + today() + '" max="' + today() + '"></label></div></section>' +
      '<section>' + form() + '</section>' +
      '<a class="ms-set" href="#/settings">Settings</a></div>';
    main.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-wx')) {
        var date = b.getAttribute('data-wx'), before = st().waist;
        st().waist = before.filter(function (x) { return x.date !== date; }); S.save(); changed(); parts();
        toast('Deleted', function () { st().waist = before; });
      }
    };
    main.onchange = function (e) { var id = e.target.id; if (id === 'msW') weigh(); else if (id === 'msWa') waist(); else saveField(id, e.target.value); };
    take(); parts();
    if (window.HealthSync) HealthSync.load();
  }
  // health-sync.js calls this after every fetch (page open, app open, back online, return to the app).
  function arrived() { take(); parts(); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) parts(); });

  window.Measure = { render: render, arrived: arrived, latestKg: latestKg, latestBodyFat: latestBodyFat, heightCm: heightCm, ageOn: ageOn };
})();
