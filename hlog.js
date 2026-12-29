// hlog.js: the Workout log screens (calendar, day, weekly plan, pick list, exercise page). app.js routes #/hlog/... here.
// Data: plan items may carry from / until (never deleted); st.edits holds one date's changes; one log per date and move.
(function () {
  'use strict';
  var S = window.Store, E = window.Engine;
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thur', 'Fri', 'Sat'];
  var BANDS = ['Light', 'Medium', 'Heavy'];
  var H = window.HMath, api = null, calMonth = '', pickY = 0, pickM = 0, openKey = '', openDay = '', nRows = {}, depth = 0, swipeFn = null, toastH = null;

  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function st() { return S.get(); }
  function today() { return E.isoDay(Date.now()); }
  function isDate(s) { return /^\d{4}-\d\d-\d\d$/.test(s || ''); }
  function dow(iso) { return new Date(E.toDay(iso)).getDay(); }
  function shift(iso, n) { var t = new Date(E.toDay(iso)); t.setDate(t.getDate() + n); return E.isoDay(t.getTime()); }
  function pad(n) { return String(n).padStart(2, '0'); }
  // Is a plan item part of the plan on that date?
  function live(it, iso) { return (!it.from || iso >= it.from) && (!it.until || iso < it.until); }
  function xId(name) { var k = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); return k ? 'x-' + k : ''; }
  var fitT = null;
  // the meal planner hears of an edit once the typing pauses (FitLink skips numbers that did not change)
  function save() { S.save(); if (window.Sync) Sync.push(); clearTimeout(fitT); fitT = setTimeout(function () { if (window.FitLink) FitLink.send(false); }, 1500); }
  function go(h) { location.hash = '#/hlog' + (h ? '/' + h : ''); }

  // ---------- what is on a date ----------
  function logsOn(iso, key) { return st().logs.filter(function (l) { return l.ex === key && (l.lateFor || l.date) === iso; }); }
  function hasEdit(iso, key, kind) { return st().edits.some(function (x) { return x.date === iso && x.ex === key && x.kind === kind; }); }
  function dropEdits(test) { st().edits = st().edits.filter(function (x) { return !test(x); }); }
  function addEdit(iso, key, kind) { if (!hasEdit(iso, key, kind)) st().edits.push({ date: iso, ex: key, kind: kind }); }
  function planned(iso) { return st().plan.workouts[dow(iso)].items.filter(function (it) { return live(it, iso); }); }
  function entries(iso) {
    var out = [], seen = {};
    function add(key, name, sets) {
      if (!key || seen[key]) return;
      var ex = api.BY[key];
      if (!ex && key.indexOf('x-') !== 0) return;
      if (hasEdit(iso, key, 'remove')) return;
      seen[key] = out.length + 1;
      out.push({ key: key, ex: ex || null, name: ex ? ex.name : name || key.slice(2).replace(/-/g, ' '), metrics: ex ? ex.metrics : ['weight', 'sets', 'reps'], skipped: hasEdit(iso, key, 'skip'), plan: null, old: sets || null });
    }
    planned(iso).forEach(function (it) { add(it.ex); if (seen[it.ex]) out[seen[it.ex] - 1].plan = it; });
    st().edits.forEach(function (x) { if (x.date === iso && x.kind === 'add') add(x.ex); });
    (st().added || []).forEach(function (a) { if (a.date === iso) add(xId(a.name), a.name, a.sets); });
    st().logs.forEach(function (l) { if ((l.lateFor || l.date) === iso) add(l.ex, l.name); });
    return out;
  }
  function has(v) { return +v > 0; }
  function tracked(iso, key) {
    return logsOn(iso, key).some(function (l) { return (l.sets || []).some(function (s) { return has(s.r) || has(s.t) || has(s.lv) || !!s.reach; }); });
  }
  function status(iso) {
    var es = entries(iso), act = es.filter(function (e) { return !e.skipped; });
    return { n: es.length, done: act.length > 0 && act.every(function (e) { return tracked(iso, e.key); }) };
  }

  // ---------- changes ----------
  function toast(msg, undo) {
    var t = $('#toast');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button" class="hl-undo">Undo</button>' : '');
    t.hidden = false; clearTimeout(toastH);
    toastH = setTimeout(function () { t.hidden = true; }, undo ? 6000 : 2200);
    if (undo) $('.hl-undo', t).onclick = function () { clearTimeout(toastH); t.hidden = true; undo(); save(); App.route(); };
  }
  // Runs a removal or skip, and offers to take it back. fn gets end(item), which sets the item's last day.
  function undoable(msg, fn) {
    var before = st().edits.slice(), ended = [];
    fn(function (it) { ended.push([it, it.until]); it.until = today(); });
    save();
    toast(msg, function () {
      st().edits = before;
      ended.forEach(function (p) { if (p[1]) p[0].until = p[1]; else delete p[0].until; });
    });
  }
  function removeEntirely(iso, key) {
    var td = today();
    undoable('Removed', function (end) {
      st().plan.workouts.forEach(function (w) { w.items.forEach(function (it) { if (it.ex === key && (!it.until || it.until > td)) end(it); }); });
      dropEdits(function (x) { return x.ex === key && x.kind === 'add' && x.date >= td; });
      (st().added || []).forEach(function (a) { if (a.date >= td && xId(a.name) === key) addEdit(a.date, key, 'remove'); });
      // a past day she already did keeps it
      if (iso >= td || !tracked(iso, key)) addEdit(iso, key, 'remove');
    });
  }
  function addToPlan(d, id) {
    var w = st().plan.workouts[d], td = today(), ex = api.BY[id];
    if (w.items.some(function (it) { return it.ex === id && (!it.until || it.until > td); })) { toast('Already added'); return; }
    w.items.push({ ex: id, sets: ex.type === 'stretch' ? 2 : 3, from: td });
    dropEdits(function (x) { return x.ex === id && x.kind === 'remove' && x.date >= td && dow(x.date) === d; });
    if (!st().plan.start) st().plan.start = td;
    save();
  }
  function addToDate(iso, id) {
    var on = entries(iso).filter(function (e) { return e.key === id; })[0];
    if (on && !on.skipped) { toast('Already added'); return; }
    dropEdits(function (x) { return x.date === iso && x.ex === id && x.kind !== 'add'; });
    if (!entries(iso).some(function (e) { return e.key === id; })) addEdit(iso, id, 'add');
    openKey = id; openDay = iso;
    save();
  }

  // ---------- tracking boxes ----------
  function rowsFor(iso, e) {
    var rows = [], n = 0;
    logsOn(iso, e.key).forEach(function (l) { rows = rows.concat(l.sets || []); n = Math.max(n, l.n || 0); });
    if (!rows.length && e.old) rows = e.old.slice();
    return { rows: rows, n: n };
  }
  function val(v) { return v || v === 0 ? (v === 0 ? '' : v) : ''; }
  function box(label, cls, v, mode) { return '<label>' + label + '<input class="' + cls + '" type="text" inputmode="' + (mode || 'decimal') + '" maxlength="6" autocomplete="off" value="' + esc(val(v)) + '"></label>'; }
  function bodyHtml(iso, e) {
    var m = e.metrics, got = rowsFor(iso, e), rows = got.rows, first = rows[0] || {};
    if (m.indexOf('time') >= 0) return '<div class="hl-set">' + box('Minutes', 't', first.t) + box('Level', 'lv', first.lv) + '</div>';
    if (m.indexOf('hold') >= 0) {
      // a second row once a second round is suggested
      var next = sug(iso, e), rounds = Math.max(rows.length, next && next.rounds || 1), holds = '';
      for (var h = 0; h < rounds; h++) {
        var one = rows[h] || {};
        holds += '<div class="hl-set">' + box('Seconds', 'r', one.r, 'numeric') + (!h && m.indexOf('reach') >= 0 ? '<label>Reach<select class="reach"><option value=""></option>' +
          window.Library.reaches.map(function (x) { return '<option' + (one.reach === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
      }
      return holds;
    }
    var k = iso + '|' + e.key, n = nRows[k] || Math.max(rows.length, got.n) || (sug(iso, e) || {}).sets || (e.plan && +e.plan.sets) || 3;
    nRows[k] = n;
    var bands = st().eq.bands && st().eq.bands.length ? st().eq.bands : BANDS, out = '';
    for (var i = 0; i < n; i++) {
      var s = rows[i] || {};
      out += '<div class="hl-set"><b>' + (i + 1) + '</b>' +
        (m.indexOf('weight') >= 0 ? box('Weight', 'w', s.w) : '') +
        (m.indexOf('band') >= 0 ? '<label>Band<select class="band">' + bands.map(function (b, bi) { return '<option value="' + bi + '"' + (+s.w === bi ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select></label>' : '') +
        box('Reps', 'r', s.r, 'numeric') + '</div>';
    }
    return '<div class="hl-step"><span>Sets</span><button type="button" data-step="-1" aria-label="Fewer sets">−</button><b>' + n + '</b><button type="button" data-step="1" aria-label="More sets">＋</button></div>' + out;
  }
  // the suggestion for a move on a date, once there are two weeks of logs
  function sug(iso, e) { return H.ready(st().logs, today()) ? H.suggest(st().logs, e.key, e.metrics, iso) : null; }
  // under the boxes: the next workout, the best-weight trend and, after a finished workout, how hard it was
  function moreHtml(iso, e) {
    var units = st().settings.units || 'lb', bands = st().eq.bands && st().eq.bands.length ? st().eq.bands : BANDS;
    var next = H.line(sug(iso, e), H.kindOf(e.metrics), units, bands), ls = logsOn(iso, e.key), out = '';
    if (next) out += '<p class="hl-next">' + esc(next) + '</p>';
    var best = e.metrics.indexOf('weight') >= 0 ? H.bests(st().logs, e.key, iso) : [];
    if (best.length > 1) out += '<p class="hl-trend">Best: ' + esc(best.join(' → ') + ' ' + units) + '</p>';
    if (ls.length && H.finished(st().logs, e.key, e.metrics, iso, [].concat.apply([], ls.map(function (l) { return l.sets || []; })))) {
      out += '<label class="hl-diff">How hard was it?<select class="diff"><option value=""></option>' + H.DIFFS.map(function (d) { return '<option' + (ls[0].diff === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label>';
    }
    return out;
  }
  function kcalText(iso) {
    var b = H.dayBurned(iso), t = iso === today() ? H.dayTarget(iso) : null, out = [];
    if (b != null) out.push('Burned ' + b.toLocaleString() + ' cal');
    if (t) out.push('Today ' + t.target.toLocaleString() + ' cal');
    return out.join(' · ');
  }
  function num(el) { var v = el ? parseFloat(String(el.value).replace(',', '.')) : 0; return v > 0 ? v : 0; }
  function upsert(iso, e, body) {
    var m = e.metrics, sets = [], rows = $$('.hl-set', body);
    rows.forEach(function (row) {
      if (m.indexOf('time') >= 0) { var t = num($('.t', row)), lv = num($('.lv', row)); if (t || lv) sets.push({ t: t, lv: lv }); }
      else if (m.indexOf('hold') >= 0) { var sec = num($('.r', row)), reach = $('.reach', row) ? $('.reach', row).value : ''; if (sec || reach) sets.push(reach ? { r: sec, reach: reach } : { r: sec }); }
      else {
        var w = num($('.w', row)), r = num($('.r', row)), band = $('.band', row);
        if (w || r) sets.push({ w: band ? +band.value : w, r: r });
        else if (band && +band.value) sets.push({ w: +band.value, r: 0 });
      }
    });
    var ls = logsOn(iso, e.key);
    if (!sets.length) {
      if (ls.length) {
        st().logs = st().logs.filter(function (l) { return ls.indexOf(l) < 0; });
        // the box she is typing in stays on this date
        if (!entries(iso).some(function (x) { return x.key === e.key; })) addEdit(iso, e.key, 'add');
      }
      // what an older screen kept as typed-but-unsaved is cleared with it
      (st().added || []).forEach(function (a) { if (a.date === iso && xId(a.name) === e.key) a.sets = []; });
    } else {
      var l = ls[0];
      if (!l) { l = { id: S.uid(), ex: e.key, date: iso, sets: [] }; if (!e.ex) { l.name = e.name; l.extra = true; } st().logs.push(l); }
      else if (ls.length > 1) st().logs = st().logs.filter(function (x) { return x === l || ls.indexOf(x) < 0; });
      l.sets = sets; l.t = Date.now(); delete l.sides;
      if (m.indexOf('sets') >= 0) l.n = rows.length;
    }
    save();
  }

  // ---------- views ----------
  function full() { var a = $('#app'); a.classList.add('picking', 'hlfull'); api.onLeave(function () { a.classList.remove('hlfull'); }); }
  function addButton(target) { return '<a class="hl-add" href="#/hlog/pick/' + target + '">ADD WORKOUT+</a>'; }
  function dayRow(on) {
    return '<div class="hl-days">' + WD.map(function (n, i) { return '<a href="#/hlog/week/' + i + '" class="' + (i === on ? 'on' : '') + '">' + n + '</a>'; }).join('') + '</div>';
  }
  function monthShift(n) { var t = new Date(+calMonth.slice(0, 4), +calMonth.slice(5, 7) - 1 + n, 1); calMonth = E.isoDay(t.getTime()).slice(0, 7); calendar(); }
  function calendar() {
    var main = $('#main'), td = today();
    if (!calMonth) calMonth = td.slice(0, 7);
    var y = +calMonth.slice(0, 4), m = +calMonth.slice(5, 7) - 1, first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate();
    var cells = WD.map(function (w) { return '<span class="hl-h">' + w + '</span>'; }).join('');
    for (var b = first.getDay(); b > 0; b--) cells += '<span></span>';
    for (var d = 1; d <= n; d++) {
      var iso = calMonth + '-' + pad(d), s = status(iso);
      cells += '<a class="hl-d' + (iso === td ? ' today' : '') + (s.done ? ' done' : s.n ? ' dot' : '') + '" href="#/hlog/day/' + iso + '" aria-label="' + esc(first.toLocaleDateString(undefined, { month: 'long' }) + ' ' + d) + (s.done ? ', done' : s.n ? ', planned' : '') + '"><span>' + d + '</span><i>' + (s.done ? '✓' : '') + '</i></a>';
    }
    main.innerHTML = '<div class="hl"><div class="hl-weekly"><a class="hl-wk" href="#/hlog/week/' + new Date().getDay() + '">Weekly plan</a>' + dayRow(-1) + '</div>' +
      '<a class="hl-btn hl-sel" href="#/hlog/select">Select date</a>' +
      '<div class="hl-month"><button type="button" class="hl-btn" data-m="-1" aria-label="Previous month">‹</button><h1>' + esc(first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })) + '</h1><button type="button" class="hl-btn" data-m="1" aria-label="Next month">›</button></div>' +
      '<div class="hl-cal">' + cells + '</div></div>';
    main.onclick = function (e) { var b = e.target.closest('button[data-m]'); if (b) monthShift(+b.getAttribute('data-m')); };
    swipeFn = monthShift;
  }
  function select() {
    var main = $('#main'), td = today();
    if (!pickY) { pickY = +td.slice(0, 4); pickM = +td.slice(5, 7) - 1; }
    var n = new Date(pickY, pickM + 1, 0).getDate(), cells = '';
    for (var b = new Date(pickY, pickM, 1).getDay(); b > 0; b--) cells += '<span></span>';
    for (var d = 1; d <= n; d++) { var iso = pickY + '-' + pad(pickM + 1) + '-' + pad(d); cells += '<a class="hl-d' + (iso === td ? ' today' : '') + '" href="#/hlog/day/' + iso + '"><span>' + d + '</span></a>'; }
    var months = '';
    for (var i = 0; i < 12; i++) months += '<button type="button" class="hl-btn' + (i === pickM ? ' on' : '') + '" data-mo="' + i + '">' + esc(new Date(2000, i, 1).toLocaleDateString(undefined, { month: 'short' })) + '</button>';
    main.innerHTML = '<div class="hl"><a class="hl-btn" href="#/hlog">‹ Calendar</a>' +
      '<div class="hl-month"><button type="button" class="hl-btn" data-y="-1" aria-label="Previous year">‹</button><h1>' + pickY + '</h1><button type="button" class="hl-btn" data-y="1" aria-label="Next year">›</button></div>' +
      '<div class="hl-months">' + months + '</div><div class="hl-cal">' + cells + '</div></div>';
    main.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-y')) pickY += +b.getAttribute('data-y');
      else if (b.hasAttribute('data-mo')) pickM = +b.getAttribute('data-mo');
      else return;
      select();
    };
  }
  function barHtml(iso, e) {
    var open = openKey === e.key, done = !e.skipped && tracked(iso, e.key);
    return '<div class="hl-bar' + (open ? ' open' : '') + (e.skipped ? ' skipped' : '') + (done ? ' done' : '') + '" data-k="' + esc(e.key) + '"><div class="hl-head">' +
      '<button type="button" class="hl-name" aria-expanded="' + open + '"><span>' + esc(e.name) + '</span><em>' + (e.skipped ? 'Skipped' : '') + '</em><i class="hl-ok">✓</i><i class="hl-arrow">▾</i></button>' +
      '<button type="button" class="hl-x" aria-label="Remove ' + esc(e.name) + '"><span>✕</span></button></div>' +
      '<div class="hl-menu" hidden><button type="button" data-act="skip">' + (e.skipped ? 'Unskip' : 'Skip for today') + '</button><button type="button" data-act="today">Remove today</button><button type="button" data-act="all">Remove entirely</button></div>' +
      (open ? '<div class="hl-body">' + bodyHtml(iso, e) + '<div class="hl-more">' + moreHtml(iso, e) + '</div></div>' : '') + '</div>';
  }
  function day(iso) {
    var main = $('#main');
    if (openDay !== iso) { openDay = iso; openKey = ''; nRows = {}; }
    calMonth = iso.slice(0, 7);
    var es = entries(iso);
    function find(el) { var k = el.closest('.hl-bar').getAttribute('data-k'); return es.filter(function (x) { return x.key === k; })[0]; }
    function redraw() { var t = main.scrollTop; day(iso); main.scrollTop = t; }
    main.innerHTML = '<div class="hl"><div class="hl-title"><a class="hl-btn" href="#/hlog" aria-label="Calendar">‹</a><h1>' + esc(new Date(E.toDay(iso)).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })) + '</h1></div>' +
      '<p class="hl-kcal">' + esc(kcalText(iso)) + '</p>' +
      es.map(function (e) { return barHtml(iso, e); }).join('') + addButton(iso) + '</div>';
    main.onclick = function (ev) {
      var t = ev.target, menuBtn = t.closest('.hl-x');
      $$('.hl-menu', main).forEach(function (m) { if (!menuBtn || m.parentNode !== menuBtn.closest('.hl-bar')) m.hidden = true; });
      if (t.closest('.hl-add')) { depth = 1; return; }
      if (menuBtn) { var m = $('.hl-menu', menuBtn.closest('.hl-bar')); m.hidden = !m.hidden; return; }
      var b = t.closest('button'); if (!b || !b.closest('.hl-bar')) return;
      var e = find(b), act = b.getAttribute('data-act');
      if (b.classList.contains('hl-name')) { openKey = openKey === e.key ? '' : e.key; redraw(); return; }
      if (b.hasAttribute('data-step')) {
        var k = iso + '|' + e.key, was = nRows[k];
        nRows[k] = Math.min(12, Math.max(1, was + +b.getAttribute('data-step')));
        var body = b.closest('.hl-body');
        if (nRows[k] < was) { $$('.hl-set', body).pop().remove(); upsert(iso, e, body); }
        else if (logsOn(iso, e.key).length) { logsOn(iso, e.key)[0].n = nRows[k]; save(); }
        redraw(); return;
      }
      if (act === 'skip') {
        if (e.skipped) { dropEdits(function (x) { return x.date === iso && x.ex === e.key && x.kind === 'skip'; }); save(); }
        else undoable('Skipped', function () { addEdit(iso, e.key, 'skip'); });
      } else if (act === 'today') undoable('Removed', function () { addEdit(iso, e.key, 'remove'); });
      else if (act === 'all') removeEntirely(iso, e.key);
      else return;
      redraw();
    };
    main.oninput = main.onchange = function (ev) {
      var body = ev.target.closest('.hl-body'); if (!body) return;
      var e = find(body), bar = body.closest('.hl-bar');
      if (ev.target.classList.contains('diff')) {
        logsOn(iso, e.key).forEach(function (l) { if (ev.target.value) l.diff = ev.target.value; else delete l.diff; l.t = Date.now(); });
        save();
      } else {
        upsert(iso, e, body);
        $('.hl-more', body).innerHTML = moreHtml(iso, e);
      }
      $('.hl-kcal', main).textContent = kcalText(iso);
      bar.classList.toggle('done', !e.skipped && tracked(iso, e.key));
    };
    swipeFn = function (n) { location.replace('#/hlog/day/' + shift(iso, n * 7)); };
  }
  function week(d) {
    var main = $('#main'), td = today();
    full();
    var items = st().plan.workouts[d].items.filter(function (it) { return api.BY[it.ex] && (!it.until || it.until > td); });
    main.innerHTML = '<div class="hl hl-week">' + items.map(function (it, i) {
      var ex = api.BY[it.ex];
      return '<div class="hl-block" data-i="' + i + '">' + (ex.img ? '<img data-img="' + ex.img[0] + '" alt="">' : '') + '<b>' + esc(ex.name) + '</b><button type="button" class="hl-x" aria-label="Remove ' + esc(ex.name) + '"><span>✕</span></button></div>';
    }).join('') + addButton('w' + d) + '<div class="hl-foot"><a class="hl-btn" href="#/hlog">‹ Calendar</a>' + dayRow(d) + '</div></div>';
    main.onclick = function (e) {
      if (e.target.closest('.hl-add')) { depth = 1; return; }
      var x = e.target.closest('.hl-x'); if (!x) return;
      var it = items[+x.closest('.hl-block').getAttribute('data-i')];
      undoable('Removed', function (end) { end(it); });
      week(d);
    };
  }

  // ---------- pick list ----------
  function words(s) { return String(s).toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(Boolean); }
  // Fewest edits (a swap counts as one) turning q into w or into the start of w.
  function near(q, w) {
    var a = [], i, j;
    for (i = 0; i <= q.length; i++) { a[i] = [i]; }
    for (j = 0; j <= w.length; j++) a[0][j] = j;
    for (i = 1; i <= q.length; i++) for (j = 1; j <= w.length; j++) {
      a[i][j] = Math.min(a[i - 1][j] + 1, a[i][j - 1] + 1, a[i - 1][j - 1] + (q[i - 1] === w[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && q[i - 1] === w[j - 2] && q[i - 2] === w[j - 1]) a[i][j] = Math.min(a[i][j], a[i - 2][j - 2] + 1);
    }
    return Math.min.apply(null, a[q.length]);
  }
  // null = no match; lower is better.
  function score(query, name) {
    var ws = words(name), joined = ws.join(''), total = 0, qs = words(query);
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i];
      if (joined.indexOf(q) >= 0) continue;
      var tol = q.length >= 6 ? 2 : q.length >= 4 ? 1 : 0, best = 9;
      ws.concat(joined).forEach(function (w) { if (tol) best = Math.min(best, near(q, w)); });
      if (best > tol) return null;
      total += best;
    }
    return total;
  }
  function pick(target) {
    var main = $('#main');
    full();
    var all = api.ALL.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    var recent = (st().settings.recentPicks || []).map(function (id) { return api.BY[id]; }).filter(Boolean);
    function row(e) { return '<a class="hl-row" href="#/hlog/ex/' + target + '/' + e.id + '">' + esc(e.name) + '</a>'; }
    function list(q) {
      if (!words(q).length) return (recent.length ? '<h2>Recent</h2><div class="hl-recent">' + recent.map(row).join('') + '</div><h2>All</h2>' : '') + all.map(row).join('');
      var hits = [];
      all.forEach(function (e, i) { var s = score(q, e.name); if (s != null) hits.push([s, i, e]); });
      hits.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      return hits.length ? hits.map(function (h) { return row(h[2]); }).join('') : '<p>No match</p>';
    }
    main.innerHTML = '<div class="hl"><div class="hl-search"><span aria-hidden="true">🔍</span><input type="search" id="hlq" placeholder="Search" aria-label="Search" autocomplete="off" maxlength="40"><button type="button" class="hl-btn hl-close" aria-label="Back">✕</button></div><div id="hlist">' + list('') + '</div></div>';
    $('#hlq').oninput = function () { $('#hlist').innerHTML = list(this.value); };
    main.onclick = function (e) {
      if (e.target.closest('.hl-row') && depth === 1) depth = 2;
      if (e.target.closest('.hl-close')) back(target, 1);
    };
  }
  function home(target) { return isDate(target) ? '#/hlog/day/' + target : '#/hlog/week/' + target.slice(1); }
  // Back to the day she came from, taking the pages in between out of the way.
  function back(target, pages) {
    if (depth === pages) { depth = 0; history.go(-pages); } else location.replace(home(target));
  }
  function exercise(target, ex) {
    var main = $('#main');
    full();
    var steps = (ex.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var tips = (ex.tips || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    main.innerHTML = '<div class="hl hl-ex"><div class="hl-top"><button type="button" class="hl-choose">Select and add to day</button></div>' +
      '<h1>' + esc(ex.name) + '</h1>' + (ex.primer ? '<p>' + esc(ex.primer) + '</p>' : '') + api.picsHTML(ex) +
      '<ol class="steps">' + steps + '</ol>' + (tips ? '<h3>Tips</h3><ul>' + tips + '</ul>' : '') +
      '<p class="safety">Stop if it hurts, and check your form. Move slowly and keep control.</p>' +
      '<p class="credit">' + (ex.src === 'ek' ? 'Pictures and steps: Everkinetic open exercise data (everkinetic.com), CC BY-SA 4.0. Pictures resized for this app.' : 'Drawings and steps made for this app.') + '</p></div>';
    api.mountExercise(ex);
    var btn = $('.hl-choose');
    function scrolled() { btn.classList.toggle('gone', main.scrollTop > 0); }
    main.addEventListener('scroll', scrolled);
    api.onLeave(function () { main.removeEventListener('scroll', scrolled); });
    btn.onclick = function () {
      var r = [ex.id].concat((st().settings.recentPicks || []).filter(function (x) { return x !== ex.id; })).slice(0, 5);
      st().settings.recentPicks = r;
      if (isDate(target)) addToDate(target, ex.id); else addToPlan(+target.slice(1), ex.id);
      S.save();
      back(target, 2);
    };
  }

  // ---------- swipe (left = next) and press feel ----------
  var x0 = null, y0 = 0;
  var mainEl = document.getElementById('main');
  mainEl.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 && !e.target.closest('input,select') ? e.touches[0].clientX : null; if (x0 != null) y0 = e.touches[0].clientY; }, { passive: true });
  mainEl.addEventListener('touchend', function (e) {
    if (x0 == null || !swipeFn) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) swipeFn(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button, .btn, #rail a, .hl a')) { try { if (navigator.vibrate) navigator.vibrate(15); } catch (x) {} } }, true);

  // opened from the menu, the calendar starts on this month again
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#rail a[href="#/hlog"]')) { calMonth = ''; pickY = 0; } }, true);

  window.HLog = {
    render: function (a, b, c, helpers) {
      api = helpers;
      api.onLeave(function () { swipeFn = null; });
      swipeFn = null;
      var target = /^w[0-6]$/.test(b || '') || isDate(b) ? b : '';
      if (a === 'select') select();
      else if (a === 'day' && isDate(b)) { depth = 0; day(b); }
      else if (a === 'week' && /^[0-6]$/.test(b || '')) { depth = 0; week(+b); }
      else if (a === 'pick' && target) pick(target);
      else if (a === 'ex' && target && api.BY[c]) exercise(target, api.BY[c]);
      else calendar();
    },
    score: score
  };
})();
