// Main page code: menus, lists, exercise pages, body map, Quick select, workout logging, plan, progress, settings.
(function () {
  'use strict';
  var S = window.Store, E = window.Engine;
  var ALL = (window.EK_EXERCISES || []).concat(window.EXTRA_EXERCISES || []);
  var BY = {}; ALL.forEach(function (e) { BY[e.id] = e; });
  // One-arm and one-leg moves: she logs her left and right side separately.
  var UNI_RE = /one[- ]arm|one[- ]leg|single[- ]arm|single[- ]leg|alternat|lunge|step[- ]?up|side plank/i;
  var UNI_IDS = ['ek0017', 'ek0220', 'ek0221', 'ek0008', 'ek0033', 'ek0135', 'ek0034', 'ek0176', 'ek0267', 'ek0252', 'ek0024', 'ek0294', 'ek0131', 'ek0182', 'ek0204', 'ek0208', 'ek0111', 'ek0002', 'ek0270', 'ek0293', 'mv-birddog', 'mv-donkey', 'mv-abduction', 'mv-row1'];
  function isUni(ex) { return !!ex && ex.kind !== 'stretch' && ex.load !== 'hold' && (UNI_IDS.indexOf(ex.id) >= 0 || UNI_RE.test(ex.name)); }
  var byName = function (a, b) { return a.name.localeCompare(b.name); };
  var WORKOUTS = ALL.filter(function (e) { return e.kind === 'workout'; }).sort(byName);
  var STRETCHES = ALL.filter(function (e) { return e.kind === 'stretch'; }).sort(byName);
  var G = window.BODY_GROUPS, AREAS = window.QUICK_AREAS;
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var FULL = S.DAYS_FULL, ORDER = [1, 2, 3, 4, 5, 6, 0]; // weeks shown Monday first
  var EQUIP = { dumbbell: 'Dumbbells', barbell: 'Barbell', machine: 'Machine', cable: 'Cable machine', band: 'Band', plate: 'Weight plate', body: 'Body weight' };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function st() { return S.get(); }
  function units() { return st().settings.units || 'lb'; }
  function today() { return E.isoDay(Date.now()); }
  function fmtW(w, ex) { if (w == null || w === '') return ''; if (ex && ex.load === 'band') return bandName(w); return E.fmt(w, units()) + (ex && ex.equip === 'dumbbell' ? ' each' : ''); }
  function bandName(i) { var b = st().eq.bands || []; return b[i] || ('band ' + (+i + 1)); }
  function gname(g) { return G[g] ? G[g].name : g; }
  function niceDate(d) { var t = new Date(E.toDay(d)); return t.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }); }
  function toast(m) { var t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 2600); }
  // Pictures: on the website they are packed into a few big files (GitHub's uploader takes 100 files at a time).
  var Img = window.Img = (function () {
    var P = window.IMG_PACKS, bufs = {}, urls = {};
    function pack(i) {
      if (!bufs[i]) bufs[i] = fetch(P.files[i]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(function (e) { delete bufs[i]; throw e; });
      return bufs[i];
    }
    function url(path) {
      var e = P && P.idx[path];
      if (!e) return Promise.resolve(path);
      if (!urls[path]) urls[path] = pack(e[0]).then(function (b) { return URL.createObjectURL(new Blob([b.slice(e[1], e[1] + e[2])], { type: 'image/png' })); }).catch(function (x) { delete urls[path]; throw x; });
      return urls[path];
    }
    function fill(root) {
      $$('img[data-img]', root).forEach(function (im) {
        var p = im.getAttribute('data-img'); im.removeAttribute('data-img');
        url(p).then(function (u) { im.src = u; }).catch(function () { im.alt = 'Picture not loaded. Check your signal.'; });
      });
    }
    new MutationObserver(function () { fill(document); }).observe(document.documentElement, { childList: true, subtree: true });
    return { url: url, fill: fill };
  })();
  var cleanups = [];
  function onLeave(f) { cleanups.push(f); }

  // ---------- menu ----------
  var MENU = [['today', '📅', 'Today'], ['body', '🧍', 'Body'], ['quick', '⚡', 'Quick select'], ['workouts', '🏋️', 'Workouts A–Z'], ['stretches', '🧘', 'Stretches A–Z'], ['plan', '🗓️', 'My plan'], ['progress', '📈', 'Tracking'], ['food', '🍽️', 'Food'], ['settings', '⚙️', 'Settings']];
  // The Health menu shows only these two; the other pages above keep their routes (and titles) but left the menu.
  var PAGES = [['hlog', '📖', 'Workout log'], ['measure', '⚖️📏', 'Measurements']];
  // One Dobby app (ticket 1909 part 4): Meals and Budget are built-in tabs next to the Health pages, all from the three-line menu.
  var ME = window.ME, JOBS = !!((ME.jobs || ME.jobsPage) && window.DobbyJobs), DOBBY = ['dobby', ME.icon || '🧝', 'Dobby'];
  var EMB = !!window.EMB; // ?owner=drew: only the Workout pages, no chat, no Meals or Budget
  // The planner page's own sections (its TABS / PTABS keys), shown inside the app; def = the one a bare #/meals or #/budget opens.
  var SECS = {
    meals: { name: 'Meals', def: 'meals', list: [['meals', '🥘', 'Meal plan'], ['list', '🛒', 'Shopping list'], ['food', '📒', 'Food log']] },
    budget: { name: 'Budget', def: 'home', list: [['home', '🏠', 'Home'], ['accounts', '🏦', 'Accounts'], ['spending', '💸', 'Spending'], ['charges', '🧾', 'Charges'], ['save', '🐷', 'Bill savings'], ['new', '🏷️', 'Uncategorized'], ['alerts', '🔔', 'Alerts'], ['info', 'ℹ️', 'Information']] }
  };
  function secOf(which, k) { return SECS[which] ? SECS[which].list.filter(function (s) { return s[0] === k; })[0] : null; }
  var HEALTH = PAGES.concat(MENU).map(function (m) { return m[0]; }).concat(['group', 'area', 'log', 'do']); // every route that belongs to Health
  function link(m, active) { return '<a href="#/' + m[0] + '" class="' + (m[0] === active ? 'on' : '') + '"><span class="i" aria-hidden="true">' + m[1] + '</span>' + m[2] + '</a>'; }
  // Headings (Meals, Budget, Health, More apps) only fold open or shut, one at a time; the one holding the page showing now starts open.
  function menuHtml(active, withDobby) {
    var pages = PAGES.map(function (m) { return link(m, active); }).join('');
    if (EMB) return '<div class="navlinks"><div class="navhd">Health</div>' + pages + '</div>';
    var fold = function (k, name, open, items) {
      return '<button type="button" class="navsec' + (open ? ' open' : '') + '" data-sec="' + k + '" aria-expanded="' + open + '" aria-controls="nav-' + k + '">' + name + ' <span aria-hidden="true">▾</span></button>' +
        '<div class="navsub" id="nav-' + k + '"' + (open ? '' : ' hidden') + '>' + items + '</div>';
    };
    return '<div class="navlinks">' + (withDobby ? link(DOBBY, active) : '') +
      Object.keys(SECS).map(function (w) { return fold(w, SECS[w].name, active.split('/')[0] === w, SECS[w].list.map(function (s) { return link([w + '/' + s[0], s[1], s[2]], active); }).join('')); }).join('') +
      fold('workout', 'Health', HEALTH.indexOf(active) >= 0, pages) +
      (ME.more.length ? fold('more', 'More apps', false, ME.more.map(function (n) { return '<span class="soon">' + esc(n) + '<em>Coming soon</em></span>'; }).join('')) : '') + '</div>';
  }
  function wireMenu() {
    $$('#rail .navsec').forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation(); var was = b.classList.contains('open');
        $$('#rail .navsec').forEach(function (x) { var o = x === b && !was; x.classList.toggle('open', o); x.setAttribute('aria-expanded', o); $('#nav-' + x.getAttribute('data-sec')).hidden = !o; });
      };
    });
  }
  function renderRail(active) {
    if (active === 'dobby' || active === 'jobs') {
      // Dobby chat is the first screen (the jobs pages look the same): only a small three-line button, which opens every section.
      $('#rail').innerHTML = '<button type="button" class="dmenubtn" id="navBtn" aria-expanded="false" aria-label="Menu"><span></span><span></span><span></span></button>' + menuHtml(active, active === 'jobs');
      $('#navBtn').onclick = function (e) { e.stopPropagation(); var o = $('#app').classList.toggle('navopen'); this.setAttribute('aria-expanded', o); };
      wireMenu();
      return;
    }
    var at = active.split('/'), cur = secOf(at[0], at[1]) || PAGES.concat(MENU).filter(function (m) { return m[0] === active; })[0] || PAGES[0];
    // Phone: one "Menu" button on top opens the tabs and pages as a 3-across grid. Computer: the left rail as before.
    $('#rail').innerHTML = '<button type="button" class="navbtn" id="navBtn" aria-expanded="false"><span class="i" aria-hidden="true">' + cur[1] + '</span><span class="nt">' + cur[2] + '</span><span class="nm">☰ Menu</span></button>' + menuHtml(active, true);
    $('#navBtn').onclick = function () { var o = $('#app').classList.toggle('navopen'); this.setAttribute('aria-expanded', o); };
    wireMenu();
  }
  function setWidth() { var w = +st().settings.listWidth || 20; document.documentElement.style.setProperty('--list', w + 'vw'); }

  // ---------- list column (left, 20%) ----------
  function setList(html) {
    var app = $('#app');
    app.classList.remove('menu');
    if (html == null) { app.classList.remove('has-list', 'listopen'); $('#list').innerHTML = ''; return; }
    app.classList.add('has-list');
    $('#list').innerHTML = '<div class="lhead"><button type="button" id="menuBtn">☰ Menu</button><button type="button" id="listBtn" class="listbtn" aria-expanded="false"></button><input id="lfind" type="search" placeholder="Find" aria-label="Find in list"></div><div class="lbody">' + html + '</div>';
    $('#menuBtn').onclick = function () { app.classList.toggle('menu'); };
    // Phone: the list folds under one button; open when nothing is picked yet, shut once a move is showing.
    var picked = $('#list a.on'), n = $$('#list a[data-n]').length;
    $('#listBtn').innerHTML = '<span class="lt">' + (picked ? esc(picked.firstChild.textContent) : 'Pick one') + '</span><span class="lc">' + n + ' ▾</span>';
    app.classList.toggle('listopen', !picked);
    $('#listBtn').setAttribute('aria-expanded', !picked);
    $('#listBtn').onclick = function () { var o = app.classList.toggle('listopen'); this.setAttribute('aria-expanded', o); };
    $('#list .lbody').onclick = function (e) { if (e.target.closest('a')) app.classList.remove('listopen'); };
    $('#lfind').oninput = function () {
      var q = this.value.trim().toLowerCase();
      $$('#list a[data-n]').forEach(function (a) { a.style.display = !q || a.getAttribute('data-n').indexOf(q) >= 0 ? '' : 'none'; });
      $$('#list .lletter').forEach(function (h) { h.style.display = q ? 'none' : ''; });
    };
    var on = $('#list a.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  function listItems(items, base, active, opts) {
    opts = opts || {};
    var out = '', last = '';
    items.forEach(function (e) {
      var L = e.name[0].toUpperCase();
      if (opts.letters !== false && L !== last) { out += '<div class="lletter">' + esc(L) + '</div>'; last = L; }
      out += '<a href="#/' + base + '/' + e.id + '" data-n="' + esc(e.name.toLowerCase()) + '" class="' + (e.id === active ? 'on' : '') + '">' + esc(e.name) + (opts.note ? '<small>' + esc(opts.note(e)) + '</small>' : '') + '</a>';
    });
    return out || '<div class="empty small">Nothing here</div>';
  }

  // ---------- exercise page (right side) ----------
  function logsFor(id) { return st().logs.filter(function (l) { return l.ex === id; }).sort(function (a, b) { return E.toDay(a.date) - E.toDay(b.date) || (a.t || 0) - (b.t || 0); }); }
  // Plan items are never deleted once they have a history: 'until' ends them, 'from' says when they began.
  function current(it) { return !it.until || today() < it.until; }
  function onDate(it, date) { return date ? (!it.from || date >= it.from) && (!it.until || date < it.until) : current(it); }
  function planItem(id) { var w = st().plan.workouts; for (var i = 0; i < w.length; i++) for (var j = 0; j < w[i].items.length; j++) if (w[i].items[j].ex === id && current(w[i].items[j])) return w[i].items[j]; return null; }
  function ctxFor(ex, sets, when) {
    var pi = planItem(ex.id);
    return { eq: st().eq, units: units(), profile: st().profile, today: when || today(), sets: sets || (pi && pi.sets) || (ex.kind === 'stretch' ? 2 : 3), range: (pi && pi.range) || ex.reps };
  }
  function rec(ex, sets, when) { return E.next(ex, logsFor(ex.id), ctxFor(ex, sets, when)); }
  function addDays(iso, n) { var t = new Date(E.toDay(iso)); t.setDate(t.getDate() + n); return E.isoDay(t.getTime()); }
  function nextDate(d) { var td = today(), k = (d - new Date(E.toDay(td)).getDay() + 7) % 7; return addDays(td, k || 7); }
  // The day she will next do routine d: today if it is today's routine and not logged yet.
  function whenFor(d) { var td = today(); return d === new Date().getDay() && dayDone(d, td).n < dayItems(d).length ? td : nextDate(d); }
  function nextFor(id) { var best = null; ORDER.forEach(function (d) { if (routine(d).items.some(function (it) { return it.ex === id && current(it); })) { var n = nextDate(d); if (!best || n < best) best = n; } }); return best || addDays(today(), 2); }
  function skipped(iso) { return (st().skips || []).some(function (x) { return x.date === iso; }); }
  // ---------- day routines ----------
  function routine(d) { return st().plan.workouts[d]; }
  function dayTitle(d) { var r = routine(d); return FULL[d] + (r && r.label ? ' · ' + r.label : ''); }
  // A log counts for the day it was meant for (a missed day made up later counts for the missed day).
  function loggedOn(id, date) { return st().logs.some(function (l) { return l.ex === id && (l.lateFor || l.date) === date; }); }
  function lateOn(date) { return st().logs.some(function (l) { return l.lateFor === date; }); }
  function dayItems(d, date) { return routine(d).items.filter(function (it) { return BY[it.ex] && onDate(it, date); }); }
  function dayDone(d, date) { var its = dayItems(d, date); return { n: its.filter(function (it) { return loggedOn(it.ex, date); }).length, of: its.length }; }
  function dayList(ds) { ds = ds.slice().sort(function (a, b) { return ORDER.indexOf(a) - ORDER.indexOf(b); }).map(function (d) { return FULL[d]; }); return ds.length > 1 ? ds.slice(0, -1).join(', ') + ' and ' + ds[ds.length - 1] : ds[0] || ''; }
  // Short "what to do" line: sets x reps at weight.
  function presc(ex, r) {
    var lo = r.range ? r.range[0] : 8, hi = r.range ? r.range[1] : 12, each = ex.equip === 'dumbbell' ? ' each hand' : '';
    if (r.mode === 'hold') return 'Hold ' + r.target[0] + '–' + r.target[1] + (ex.holdUnit === 'rounds' ? ' slow rounds' : ' seconds') + (ex.sides ? ', each side' : '');
    if (r.mode === 'test') return 'Strength test: 1 set, as many good reps as you can at ' + E.fmt(r.weight, units()) + each;
    var unit = r.load === 'time' ? ' seconds' : ' reps';
    var reps = r.mode === 'start' || r.mode === 'work' || r.target == null ? lo + '–' + hi + unit : r.target + unit;
    var w = '';
    if (r.load === 'weight' && r.weight != null) w = ' at ' + E.fmt(r.weight, units()) + each;
    else if (r.load === 'band') { var bands = st().eq.bands.length ? st().eq.bands : ['Light', 'Medium', 'Heavy']; w = ', ' + (bands[r.weight || 0] || 'band') + ' band'; }
    return r.sets + ' sets × ' + reps + w;
  }
  function badges(r) {
    var words = { weight: 'weight', reps: 'reps', sets: 'sets' };
    return E.changes(r).map(function (c) { return '<span class="chg' + (c.dir === 'down' ? ' down' : '') + '">' + (c.dir === 'up' ? '▲ ' : '▼ ') + words[c.what] + '</span>'; }).join('');
  }
  function sideName(x) { return x === 'L' ? 'left' : 'right'; }
  function sideTip(ex) {
    if (!isUni(ex)) return '';
    var n = E.sideNote(logsFor(ex.id), ex.load);
    if (!n) return 'Log each side. Next time follows your weaker side, so it can catch up.';
    if (n.even) return 'Your sides were close last time. Keep them even: do the same on each side.';
    var w = sideName(n.weak), o = sideName(n.weak === 'L' ? 'R' : 'L');
    var unit = ex.load === 'time' ? ' seconds' : ' reps', wn = n.weak === 'L' ? n.L : n.R, on = n.weak === 'L' ? n.R : n.L;
    var what = n.band ? 'used a lighter band' : n.by === 'reps' ? 'did ' + wn + unit + ' in all to your ' + o + '\'s ' + on + ' (about ' + n.pct + '% less)' : 'was about ' + n.pct + '% weaker (counting weight and reps)';
    var t = 'Last time your ' + w + ' side ' + what + '. Start each set with your ' + w + ', and stop your ' + o + ' at the same number so your ' + w + ' can catch up.';
    if (n.streak >= 3) t += ' Your ' + w + ' has been behind ' + n.streak + ' times in a row. If the gap doesn\'t close over the next few weeks, or it hurts, have it checked.';
    return t;
  }
  function sideTipHtml(ex) { if (!isUni(ex)) return ''; var n = E.sideNote(logsFor(ex.id), ex.load); return '<div class="' + (n && !n.even ? 'tip down' : 'muted small') + ' sidetip">' + esc(sideTip(ex)) + '</div>'; }
  function weakFirst(ex) { var n = isUni(ex) && E.sideNote(logsFor(ex.id), ex.load); return n && !n.even && n.weak === 'R' ? ['R', 'L'] : ['L', 'R']; }
  function setsText(ex, list) { return list.map(function (x) { return (ex.load === 'weight' ? E.fmt(x.w, '') + '×' : ex.load === 'band' ? bandName(x.w) + ' ×' : '') + x.r; }).join(', '); }
  function logText(ex, l) { return l.sides ? 'Left ' + setsText(ex, l.sides.L || []) + ' · Right ' + setsText(ex, l.sides.R || []) : setsText(ex, l.sets); }
  function lastLine(ex, r) {
    var p = r.prev; if (!p || !p.reps || !p.reps.length) return '';
    var w = r.load === 'weight' && p.weight != null ? ' at ' + E.fmt(p.weight, units()) : '';
    return 'Last time' + (isUni(ex) ? ' (weaker side)' : '') + ': ' + p.sets + ' sets (' + p.reps.join(', ') + (r.load === 'time' ? ' seconds' : ' reps') + ')' + w;
  }
  function tipClass(r) { return r.mode === 'up' ? 'tip up' : (r.mode === 'down' || r.mode === 'back') ? 'tip down' : 'tip'; }
  function equipLine(ex) {
    var k = ex.kind === 'stretch' ? 'Stretch' : 'Strength';
    var what = ex.load === 'time' ? 'timed hold' : ex.load === 'reps' ? 'reps' : ex.load === 'band' ? 'band' : ex.load === 'hold' ? 'hold' : 'weight';
    return k + ' · ' + (EQUIP[ex.equip] || ex.equip) + ' · ' + what + (ex.level === 'advanced' ? ' · advanced' : '');
  }
  function picsHTML(ex) {
    var pics = '';
    if (ex.img) pics = '<div class="panels"><figure class="panel"><span class="badge">1</span><img data-img="' + ex.img[0] + '" alt="Start position"><figcaption>Start here.</figcaption></figure><figure class="panel"><span class="badge">2</span><img data-img="' + ex.img[1] + '" alt="Squeeze position"><figcaption>Squeeze here, then return slowly.</figcaption></figure></div>';
    else if (ex.fig) pics = '<div id="figpanels"></div>';
    return pics + (pics ? '<button type="button" class="btn sec sm play" id="playBtn">▶ Play</button><div id="animBox" hidden></div>' : '');
  }
  function exerciseHTML(ex) {
    var chips = ex.primary.map(function (g) { return '<a class="chip p" href="#/group/' + g + '">' + esc(gname(g)) + '</a>'; }).join('') +
      ex.secondary.map(function (g) { return '<a class="chip" href="#/group/' + g + '">' + esc(gname(g)) + '</a>'; }).join('');
    var has = logsFor(ex.id).length, r = rec(ex, null, has && logsFor(ex.id).slice(-1)[0].date === today() ? nextFor(ex.id) : today());
    var steps = (ex.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var tips = (ex.tips || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var logBtn = ex.kind === 'stretch' ? '' : '<a class="btn sec" href="#/log/' + ex.id + '">' + 'Log' + '</a>';
    return '<h1>' + esc(ex.name) + '</h1><div class="muted small">' + esc(equipLine(ex)) + (ex.sides ? ' · each side' : '') + '</div>' +
      '<div class="chips">' + chips + '</div>' +
      (ex.primer ? '<p>' + esc(ex.primer) + '</p>' : '') +
      picsHTML(ex) +
      '<div class="row" style="margin:10px 0"><button type="button" class="btn" id="addPlan">＋ Add</button>' + logBtn + '</div>' +
      ((has || ex.kind === 'stretch') ? '<div class="presc">Next time: ' + esc(presc(ex, r)) + badges(r) + '</div><div class="' + tipClass(r) + '">' + esc(r.msg) + '</div>' + (has ? sideTipHtml(ex) : '') : '') +
      '<h2>How to do it</h2><ol class="steps">' + steps + '</ol>' + (tips ? '<h3>Tips</h3><ul>' + tips + '</ul>' : '') +
      '<p class="safety">Stop if it hurts, and check your form. Move slowly and keep control.</p>' +
      '<p class="credit">' + (ex.src === 'ek' ? 'Pictures and steps: Everkinetic open exercise data (everkinetic.com), CC BY-SA 4.0. Pictures resized for this app.' : 'Drawings and steps made for this app.') + '</p>';
  }
  function mountExercise(ex) {
    if (ex.fig) Figure.renderPanels($('#figpanels'), ex.fig);
    var stop = null;
    var pb = $('#playBtn');
    if (pb) pb.onclick = function () {
      var box = $('#animBox');
      if (stop) { stop(); stop = null; box.hidden = true; pb.textContent = '▶ Play'; return; }
      box.hidden = false; box.className = 'anim'; pb.textContent = '■ Stop';
      if (ex.fig) stop = Figure.animate(box, ex.fig);
      else {
        var i = 0, h = null, off = false; box.innerHTML = '<img alt="">';
        var im = box.firstChild;
        Promise.all([Img.url(ex.img[0]), Img.url(ex.img[1])]).then(function (u) { if (off) return; im.src = u[0]; h = setInterval(function () { i = 1 - i; im.src = u[i]; }, 1000); });
        stop = function () { off = true; clearInterval(h); };
      }
    };
    onLeave(function () { if (stop) stop(); });
    var ap = $('#addPlan'); if (ap) ap.onclick = function () { addToPlanSheet([ex.id]); };
  }

  // ---------- add-to-plan sheet ----------
  function openSheet(html, bind) {
    var sh = $('#sheet'); sh.innerHTML = '<div role="dialog" aria-modal="true">' + html + '</div>'; sh.hidden = false;
    sh.onclick = function (e) { if (e.target === sh) closeSheet(); };
    bind(sh);
  }
  function closeSheet() { var sh = $('#sheet'); sh.hidden = true; sh.innerHTML = ''; }
  function addToPlanSheet(ids) {
    var s = st(), pick = (s.settings.lastDays && s.settings.lastDays.length ? s.settings.lastDays : [new Date().getDay()]).slice();
    function chips() { return ORDER.map(function (d) { return '<button type="button" class="chip day' + (pick.indexOf(d) >= 0 ? ' on' : '') + '" data-d="' + d + '">' + DAYS[d] + ' <span class="small">(' + dayItems(d).length + ')</span></button>'; }).join(''); }
    openSheet('<h2 style="margin-top:0">Add ' + (ids.length > 1 ? ids.length + ' moves' : esc(BY[ids[0]].name)) + ' to which days?</h2>' +
      '<div class="chips" id="dpick">' + chips() + '</div>' +
      '<div class="row" style="margin-top:10px"><button class="btn" id="okAdd">Add</button><button class="btn sec" id="noAdd">Cancel</button></div>', function (sh) {
      $('#noAdd', sh).onclick = closeSheet;
      $('#dpick', sh).onclick = function (e) { var b = e.target.closest('button[data-d]'); if (!b) return; var d = +b.getAttribute('data-d'), k = pick.indexOf(d); if (k >= 0) pick.splice(k, 1); else pick.push(d); $('#dpick', sh).innerHTML = chips(); };
      $('#okAdd', sh).onclick = function () {
        if (!pick.length) { toast('Pick at least one day.'); return; }
        var added = 0;
        pick.forEach(function (d) { var w = routine(d); ids.forEach(function (id) { if (!w.items.some(function (it) { return it.ex === id && current(it); })) { w.items.push({ ex: id, sets: BY[id].kind === 'stretch' ? 2 : 3, from: today() }); added++; } }); });
        s.settings.lastDays = pick.slice();
        if (!s.plan.start) s.plan.start = today();
        S.save(); closeSheet(); toast(added ? 'Added to ' + dayList(pick) + '.' : 'Already on ' + dayList(pick) + '.');
      };
    });
  }

  // ---------- views ----------
  var V = {};
  function listPage(title, items, base, id, intro) {
    setList(listItems(items, base, id));
    var ex = id && BY[id];
    if (ex) { $('#main').innerHTML = exerciseHTML(ex); mountExercise(ex); }
    else $('#main').innerHTML = '<h1>' + title + '</h1>' + (intro || '') + '<p class="muted">' + items.length + ' moves</p>';
  }
  V.workouts = function (id) { listPage('Workouts A–Z', WORKOUTS, 'workouts', id); };
  V.stretches = function (id) { listPage('Stretches A–Z', STRETCHES, 'stretches', id); };

  function forGroup(g) {
    var gs = [g].concat((G[g] && G[g].related) || []);
    var w = WORKOUTS.filter(function (e) { return e.primary.some(function (x) { return gs.indexOf(x) >= 0; }) || e.secondary.indexOf(g) >= 0; });
    var s = STRETCHES.filter(function (e) { return e.primary.some(function (x) { return gs.indexOf(x) >= 0; }) || e.secondary.indexOf(g) >= 0; });
    return { w: w, s: s };
  }
  V.group = function (g, id) {
    if (!G[g]) return go('body');
    var f = forGroup(g);
    setList('<div class="lsec">Workouts</div>' + listItems(f.w, 'group/' + g, id, { letters: false }) + '<div class="lsec">Stretches</div>' + listItems(f.s, 'group/' + g, id, { letters: false }));
    var ex = id && BY[id];
    if (ex) { $('#main').innerHTML = '<a class="small" href="#/group/' + g + '">‹ ' + esc(G[g].name) + '</a>' + exerciseHTML(ex); mountExercise(ex); return; }
    var gg = G[g];
    $('#main').innerHTML = '<a class="small" href="#/body">‹ Body</a><h1>' + esc(gg.name) + '</h1><div class="muted small">' + (gg.type === 'tendon' ? 'Tendon' : gg.type === 'connective' ? 'Connective tissue' : 'Muscle') + '</div><p>' + esc(gg.desc) + '</p>' +
      (gg.related ? '<p class="muted small">The list also includes moves for ' + gg.related.map(gname).join(', ') + ', which work this area.</p>' : '') +
      '<p class="muted">' + f.w.length + ' workouts and ' + f.s.length + ' stretches</p>';
  };

  // Quick select: a well-rounded set for a general area.
  function owned(equip) {
    var q = st().eq;
    if (equip === 'body') return true;
    if (equip === 'dumbbell') return (q.dumbbells || []).length > 0;
    if (equip === 'barbell') return !!(q.barbell && q.barbell.bar);
    if (equip === 'machine' || equip === 'cable') return !!q[equip];
    if (equip === 'band') return (q.bands || []).length > 0;
    if (equip === 'plate') return (q.plates || []).length > 0;
    return false;
  }
  function areaFit(a, e) { return !a.zone || e.primary.indexOf('abs') < 0 || !e.zone || e.zone === a.zone; }
  function areaPicks(a) {
    var used = {}, picks = [];
    function score(e, g) { return (e.primary.indexOf(g) >= 0 ? 4 : 0) + (owned(e.equip) ? 3 : 0) + (e.level !== 'advanced' ? 1 : 0) + (e.src === 'own' ? 1 : 0) + (a.zone && e.zone === a.zone ? 2 : 0) - (/circle|rotation|roll/i.test(e.name) ? 2 : 0) - (/stability ball|exercise ball|smith/i.test(e.name) ? 1 : 0) - 3 * e.primary.filter(function (x) { return a.groups.indexOf(x) < 0; }).length; }
    a.groups.forEach(function (g, gi) {
      var n = gi === 0 ? 3 : (a.groups.length > 3 ? 1 : 2);
      var c = WORKOUTS.filter(function (e) { return !used[e.id] && e.primary.indexOf(g) >= 0 && areaFit(a, e); })
        .sort(function (x, y) { return score(y, g) - score(x, g) || byName(x, y); }).slice(0, n);
      c.forEach(function (e) { used[e.id] = 1; picks.push(e); });
    });
    var sts = STRETCHES.filter(function (e) { return e.primary.some(function (g) { return a.groups.indexOf(g) >= 0; }); }).slice(0, 3);
    if (!sts.length) sts = STRETCHES.filter(function (e) { return e.secondary.some(function (g) { return a.groups.indexOf(g) >= 0; }); }).slice(0, 2);
    return { w: picks, s: sts };
  }
  V.area = function (aid, id) {
    var a = AREAS.filter(function (x) { return x.id === aid; })[0]; if (!a) return go('quick');
    var p = areaPicks(a);
    var more = WORKOUTS.filter(function (e) { return p.w.indexOf(e) < 0 && e.primary.some(function (g) { return a.groups.indexOf(g) >= 0; }) && areaFit(a, e); });
    setList('<div class="lsec">Suggested</div>' + listItems(p.w.concat(p.s), 'area/' + aid, id, { letters: false }) + '<div class="lsec">More A–Z</div>' + listItems(more, 'area/' + aid, id, { letters: false }));
    var ex = id && BY[id];
    if (ex) { $('#main').innerHTML = '<a class="small" href="#/area/' + aid + '">‹ ' + esc(a.name) + '</a>' + exerciseHTML(ex); mountExercise(ex); return; }
    function row(e) { return '<div class="card exrow">' + (e.img ? '<img data-img="' + e.img[1] + '" alt="">' : '') + '<div><a href="#/area/' + aid + '/' + e.id + '"><b>' + esc(e.name) + '</b></a><div class="muted small">' + esc(e.primary.map(gname).join(', ')) + ' · ' + esc(EQUIP[e.equip]) + (owned(e.equip) ? '' : ' (not in your equipment list)') + '</div></div></div>'; }
    $('#main').innerHTML = '<a class="small" href="#/quick">‹ Quick select</a><h1>' + esc(a.name) + '</h1><p>' + esc(a.groups.map(gname).join(', ')) + '.</p>' +
      '<button class="btn" id="addAll">＋ Add all</button><h2>Workouts</h2>' + p.w.map(row).join('') + '<h2>Stretches</h2>' + (p.s.map(row).join('') || '<p class="muted">Nothing here</p>');
    $('#addAll').onclick = function () { addToPlanSheet(p.w.concat(p.s).map(function (e) { return e.id; })); };
  };

  // Body map (front, back, 3D) and Quick select share one page.
  var AREA_COL = { 'upper-abs': '#e8553e', 'lower-abs': '#f08a5d', sides: '#f4b942', chest: '#5aa469', back: '#2f6fb0', shoulders: '#8e6cc0', arms: '#d1495b', hips: '#3aa6a0', legs: '#6b8e23' };
  function areaOf(g, upper) {
    if (g === 'abs') return upper ? 'upper-abs' : 'lower-abs';
    for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id !== 'upper-abs' && AREAS[i].id !== 'lower-abs' && AREAS[i].groups.indexOf(g) >= 0) return AREAS[i].id;
    if (g === 'hip-flexors') return 'hips';
    return null;
  }
  var bodyState = { side: 'front', sel: null };
  function mapSVG(side, quick) {
    var m = window.BODY_MAP[side], sil = '', shapes = '', defs = '';
    m.shapes.forEach(function (s) { sil += '<polygon class="sil" points="' + s.p + '"/>'; });
    if (quick) defs = '<defs><clipPath id="cu"><rect x="0" y="0" width="1000" height="800"/></clipPath><clipPath id="cl"><rect x="0" y="800" width="1000" height="1400"/></clipPath></defs>';
    m.shapes.forEach(function (s) {
      if (!s.g) { shapes += '<polygon class="head" points="' + s.p + '"/>'; return; }
      if (quick) {
        if (s.g === 'abs') ['cu', 'cl'].forEach(function (c) { var a = areaOf('abs', c === 'cu'); shapes += '<polygon class="m" data-a="' + a + '" clip-path="url(#' + c + ')" style="fill:' + AREA_COL[a] + '" points="' + s.p + '"><title>' + esc(areaName(a)) + '</title></polygon>'; });
        else { var a = areaOf(s.g); shapes += '<polygon class="m" data-a="' + a + '" style="fill:' + (AREA_COL[a] || '#ccc') + '" points="' + s.p + '"><title>' + esc(areaName(a)) + '</title></polygon>'; }
      } else shapes += '<polygon class="m' + (G[s.g] && G[s.g].type !== 'muscle' ? ' t' : '') + '" data-g="' + s.g + '" points="' + s.p + '"><title>' + esc(gname(s.g)) + '</title></polygon>';
    });
    return '<svg class="map-svg" viewBox="' + m.vb + '" role="img" aria-label="' + side + ' of body">' + defs + '<g>' + sil + '</g>' + shapes + '</svg>';
  }
  function areaName(a) { var x = AREAS.filter(function (y) { return y.id === a; })[0]; return x ? x.name : ''; }
  function groupCard(g) {
    var gg = G[g], f = forGroup(g);
    return '<div class="card desc"><b>' + esc(gg.name) + '</b> <span class="muted small">' + (gg.type === 'tendon' ? 'Tendon' : gg.type === 'connective' ? 'Connective tissue' : 'Muscle') + '</span><p class="small">' + esc(gg.desc) + '</p>' +
      '<a class="btn" href="#/group/' + g + '">Show moves (' + (f.w.length + f.s.length) + ')</a></div>';
  }
  function areaCard(a) {
    var x = AREAS.filter(function (y) { return y.id === a; })[0];
    return '<div class="card"><b>' + esc(x.name) + '</b><p class="small muted">' + esc(x.groups.map(gname).join(', ')) + '</p><a class="btn" href="#/area/' + a + '">Show list</a></div>';
  }
  V.body = function (quick) {
    setList(null);
    var sd = bodyState.side;
    var main = $('#main');
    main.innerHTML = '<div class="row" style="justify-content:space-between"><button class="btn ' + (quick ? '' : 'sec') + ' sm" id="qs" aria-pressed="' + !!quick + '">⚡ Quick select' + '</button>' +
      '<div class="seg" role="tablist"><button data-s="front" class="' + (sd === 'front' ? 'on' : '') + '">Front</button><button data-s="back" class="' + (sd === 'back' ? 'on' : '') + '">Back</button><button data-s="3d" class="' + (sd === '3d' ? 'on' : '') + '">3D</button></div></div>' +
      '<div class="map-wrap" id="mapBox"></div><div id="info"></div>' +
      (quick ? '<div class="chips">' + AREAS.map(function (a) { return '<a class="chip" style="border-color:' + AREA_COL[a.id] + '" href="#/area/' + a.id + '">' + esc(a.name) + '</a>'; }).join('') + '</div>' : '');
    $('#qs').onclick = function () { go(quick ? 'body' : 'quick'); };
    $$('.seg button', main).forEach(function (b) { b.onclick = function () { bodyState.side = b.getAttribute('data-s'); V.body(quick); }; });
    var box = $('#mapBox');
    function pick(g) {
      bodyState.sel = g;
      $$('.m', box).forEach(function (p) { var pg = p.getAttribute('data-g'); p.classList.toggle('hit', pg === g); p.classList.toggle('rel', !!(g && G[g].related && G[g].related.indexOf(pg) >= 0)); });
      $('#info').innerHTML = g ? groupCard(g) : '';
    }
    function pickArea(a) {
      $$('.m', box).forEach(function (p) { p.style.opacity = !a || p.getAttribute('data-a') === a ? '1' : '.35'; });
      $('#info').innerHTML = a ? areaCard(a) : '';
    }
    if (sd === '3d') {
      if (window.Body3D && Body3D.supported()) {
        box.innerHTML = '<canvas id="c3d"></canvas>';
        var stop3 = Body3D.mount($('#c3d'), { quick: quick, areaOf: areaOf, colors: AREA_COL, onPick: function (g, upper) { if (quick) pickArea(g ? areaOf(g, upper) : null); else { $('#info').innerHTML = g ? groupCard(g) : ''; bodyState.sel = g; } } , selected: quick ? null : bodyState.sel });
        onLeave(stop3);
      } else box.innerHTML = '<p class="muted">The 3D view needs WebGL, which this browser has turned off. The front and back maps work the same way.</p>';
      if (!quick && bodyState.sel && G[bodyState.sel]) $('#info').innerHTML = groupCard(bodyState.sel);
      return;
    }
    box.innerHTML = mapSVG(sd, quick);
    box.onclick = function (e) {
      var p = e.target.closest('.m'); if (!p) return;
      if (quick) pickArea(p.getAttribute('data-a')); else pick(p.getAttribute('data-g'));
    };
    if (!quick && bodyState.sel) pick(bodyState.sel);
  };
  V.quick = function () { V.body(true); };

  // ---------- logging ----------
  function draftKey(k) { return S.draftPrefix() + k; }
  function loadDraft(k) { try { return JSON.parse(localStorage.getItem(draftKey(k)) || 'null'); } catch (e) { return null; } }
  function saveDraft(k, d) { try { localStorage.setItem(draftKey(k), JSON.stringify(d)); } catch (e) {} }
  function exCard(ex, i, setsN, forceTest, draft) {
    var r = forceTest ? E.next(ex, [], ctxFor(ex, setsN)) : rec(ex, setsN);
    var test = r.mode === 'test';
    var n = test ? 1 : (r.sets || setsN || 3);
    var hdr = '<div class="row" style="justify-content:space-between"><a href="#/' + (ex.kind === 'stretch' ? 'stretches' : 'workouts') + '/' + ex.id + '"><b>' + esc(ex.name) + '</b></a><span class="muted small">' + esc(EQUIP[ex.equip]) + '</span></div>';
    if (ex.load === 'hold') {
      var dd = draft && draft[ex.id] && draft[ex.id].done;
      return '<div class="card" data-ex="' + ex.id + '" data-kind="hold">' + hdr + '<div class="presc">' + esc(presc(ex, r)) + '</div><div class="tip">' + esc(r.msg) + '</div><label class="row"><input type="checkbox" class="hdone"' + (dd ? ' checked' : '') + '> Done</label></div>';
    }
    var unitW = ex.load === 'weight', unitR = ex.load === 'time' ? 'Seconds' : 'Reps';
    var uni = isUni(ex), order = uni ? weakFirst(ex) : [''];
    var dsets = (draft && draft[ex.id] && draft[ex.id].sets) || [];
    // Sets she added or deleted on this page stay as she left them (draft wins over the plan count).
    if (!test && dsets.length) n = uni ? new Set(dsets.map(function (x) { return +x.s; })).size : dsets.length;
    var rows = '';
    for (var s = 0; s < n; s++) {
      order.forEach(function (side, si) {
        var dv = (uni ? dsets.filter(function (x) { return +x.s === s && x.side === side; })[0] : dsets[s]) || {};
        var wv = dv.w != null ? dv.w : (r.weight != null ? r.weight : '');
        var wcell = '';
        if (unitW) wcell = '<td><input inputmode="decimal" class="w" value="' + esc(wv) + '" aria-label="Weight"></td>';
        else if (ex.load === 'band') wcell = '<td><select class="w" aria-label="Band">' + (st().eq.bands.length ? st().eq.bands : ['Light', 'Medium', 'Heavy']).map(function (b, bi) { return '<option value="' + bi + '"' + (+wv === bi ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select></td>';
        var cls = (dv.d ? 'done-set' : '') + (uni && si ? ' pair2' : '');
        rows += '<tr data-s="' + s + '"' + (uni ? ' data-side="' + side + '"' : '') + ' class="' + cls + '"><td>' + (si ? '' : (test ? 'Test' : s + 1)) + '</td>' + (uni ? '<td class="sd">' + (side === 'L' ? 'Left' : 'Right') + '</td>' : '') + wcell + '<td><input inputmode="numeric" class="r" value="' + esc(dv.r != null ? dv.r : '') + '" placeholder="' + esc(r.target != null ? r.target : (test ? 'max' : '')) + '" aria-label="' + (uni ? (side === 'L' ? 'Left ' : 'Right ') : '') + unitR + '"></td><td><input type="checkbox" class="d"' + (dv.d ? ' checked' : '') + ' aria-label="Set done"></td>' + (test ? '' : '<td>' + (si ? '' : '<button type="button" class="delset" aria-label="Delete set" title="Delete this set">✕</button>') + '</td>') + '</tr>';
      });
    }
    var head = '<tr><th>Set</th>' + (uni ? '<th>Side</th>' : '') + (unitW ? '<th>' + units() + (ex.equip === 'dumbbell' ? ' each' : '') + '</th>' : ex.load === 'band' ? '<th>Band</th>' : '') + '<th>' + unitR + '</th><th>✓</th>' + (test ? '' : '<th></th>') + '</tr>';
    var ll = lastLine(ex, r);
    return '<div class="card" data-ex="' + ex.id + '" data-test="' + (test ? 1 : 0) + '"' + (uni ? ' data-uni="1"' : '') + ' data-rest="' + (ex.compound ? 120 : 75) + '">' + hdr +
      '<div class="presc">Today: ' + esc(presc(ex, r)) + badges(r) + '</div>' + (ll ? '<div class="muted small">' + esc(ll) + '</div>' : '') +
      '<div class="' + tipClass(r) + '">' + esc(r.msg) + (r.assumed ? ' (I assumed ' + (units() === 'kg' ? '2.5 kg' : '5 lb') + ' steps. Add your equipment in Settings for exact jumps.)' : '') + '</div>' + sideTipHtml(ex) +
      '<table class="sets' + (uni ? ' uni' : '') + '">' + head + rows + '</table>' + (test ? '' : '<button class="btn sec sm addset" type="button">＋ Set</button>') + '</div>';
  }
  // Extra workouts: any move she types on the log page, even one not in her plan.
  // Saved as logs with ex 'x-<name>', extra: true and her own name for it; the planner and weight advice never read them.
  function xId(name) { var k = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); return k ? 'x-' + k : ''; }
  function xRow(d, s) { d = d || {}; return '<tr data-s="' + s + '"' + (d.d ? ' class="done-set"' : '') + '><td>' + (s + 1) + '</td><td><input inputmode="decimal" class="w" value="' + esc(d.w != null && d.w !== 0 ? d.w : '') + '" aria-label="Weight"></td><td><input inputmode="numeric" class="r" value="' + esc(d.r != null ? d.r : '') + '" aria-label="Reps"></td><td><input type="checkbox" class="d"' + (d.d ? ' checked' : '') + ' aria-label="Set done"></td><td><button type="button" class="delset" aria-label="Delete set" title="Delete this set">✕</button></td></tr>'; }
  function xTable(sets, noDone) {
    sets = sets && sets.length ? sets : [{}, {}, {}];
    var t = '<table class="sets"><tr><th>Set</th><th>' + units() + '</th><th>Reps</th><th>✓</th><th></th></tr>' + sets.map(xRow).join('') + '</table>';
    if (noDone) t = t.replace(/<th>✓<\/th>/, '').replace(/<td><input type="checkbox" class="d"[^>]*><\/td>/g, '');
    return t + '<button class="btn sec sm addset" type="button">＋ Set</button>';
  }
  function xCard(x) { return '<div class="card xcard" data-x="' + esc(x.name) + '" data-rest="75"><div class="row" style="justify-content:space-between"><b>' + esc(x.name) + '</b><span class="row"><span class="muted small">Extra</span><button type="button" class="btn warn sm xrm">Remove</button></span></div>' + xTable(x.sets) + '</div>'; }
  function xSets(tb) { return $$('tr[data-s]', tb).map(function (tr) { var d = $('.d', tr); return { w: $('.w', tr).value, r: $('.r', tr).value, d: d ? d.checked : false }; }); }
  function xClean(sets) { return sets.filter(function (s) { return String(s.r).trim() !== ''; }).map(function (s) { return { w: parseFloat(s.w) || 0, r: parseFloat(s.r) || 0 }; }).filter(function (s) { return s.r > 0; }); }
  function xText(l) { return l.sets.map(function (x) { return (x.w > 0 ? E.fmt(x.w, '') + '×' : '') + x.r; }).join(', '); }
  function collectX(main) { return $$('.xcard', main).map(function (c) { return { name: c.getAttribute('data-x'), sets: xSets($('table', c)) }; }); }
  function xNames() { var seen = {}; st().logs.forEach(function (l) { if (l.extra && l.name) seen[l.name] = 1; }); return Object.keys(seen); }
  // ＋ Set and ✕ on a plain extra table (Tracking edit); the log page has its own handlers for these.
  function xTableClick(e) {
    if (e.target.classList.contains('addset')) { var t = e.target.previousElementSibling, n = t.rows.length - 1, last = t.rows[n], w0 = last ? $('.w', last).value : ''; t.tBodies[0].insertAdjacentHTML('beforeend', xRow({ w: w0 }, n)); if (!$('.d', last)) { var nr0 = t.rows[n + 1]; nr0.deleteCell(3); } $('.r', t.rows[n + 1]).focus(); return true; }
    if (e.target.classList.contains('delset')) { var tb = e.target.closest('table'); if ($$('tr[data-s]', tb).length <= 1) { $$('input', e.target.closest('tr')).forEach(function (x) { x.value = ''; }); return true; } e.target.closest('tr').remove(); $$('tr[data-s]', tb).forEach(function (x, k) { x.setAttribute('data-s', k); x.cells[0].textContent = k + 1; }); return true; }
    return false;
  }
  function collect(main) {
    var out = {};
    $$('.card[data-ex]', main).forEach(function (c) {
      var id = c.getAttribute('data-ex');
      if (c.getAttribute('data-kind') === 'hold') { out[id] = { done: $('.hdone', c).checked }; return; }
      out[id] = { test: c.getAttribute('data-test') === '1', sets: $$('tr', c).slice(1).map(function (tr) { var w = $('.w', tr), r = $('.r', tr); return { s: tr.getAttribute('data-s'), side: tr.getAttribute('data-side') || undefined, w: w ? w.value : null, r: r.value, d: $('.d', tr).checked }; }) };
    });
    return out;
  }
  var timer = null;
  function startRest(sec) {
    stopRest();
    var end = Date.now() + sec * 1000, el = document.createElement('div');
    el.className = 'timer'; document.body.appendChild(el);
    function tick() { var left = Math.max(0, Math.round((end - Date.now()) / 1000)); el.innerHTML = 'Rest ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') + ' <button type="button">+30</button><button type="button">✕</button>'; var b = el.querySelectorAll('button'); b[0].onclick = function () { end += 30000; tick(); }; b[1].onclick = stopRest; if (!left) { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); el.innerHTML = 'Rest done <button type="button">✕</button>'; el.querySelector('button').onclick = stopRest; clearInterval(timer.h); } }
    timer = { el: el, h: setInterval(tick, 1000) }; tick();
  }
  function stopRest() { if (timer) { clearInterval(timer.h); timer.el.remove(); timer = null; } }
  function nextTimePage(title, ids, savedIds, sets, when, nextIso, extras) {
    var main = $('#main');
    var rows = ids.filter(function (id) { return BY[id] && savedIds.indexOf(id) >= 0; }).map(function (id) {
      var ex = BY[id], r = rec(ex, sets && sets[id], nextIso || nextFor(id));
      return '<div class="card"><a href="#/progress/' + ex.id + '"><b>' + esc(ex.name) + '</b></a><div class="presc">' + esc(presc(ex, r)) + badges(r) + '</div><div class="' + tipClass(r) + '">' + esc(r.msg) + '</div>' + sideTipHtml(ex) + '</div>';
    });
    var notDone = ids.filter(function (id) { return BY[id] && savedIds.indexOf(id) < 0; }).map(function (id) { return BY[id].name; });
    main.innerHTML = '<h1>Saved</h1><p>' + esc(title) + ' is logged for ' + niceDate(today()) + '. Here is what to do ' + esc(when) + ':</p>' + rows.join('') +
      (extras && extras.length ? '<div class="card"><b>Extra workouts logged</b><div class="small">' + extras.map(function (x) { return '<a href="#/progress/' + encodeURIComponent(xId(x)) + '">' + esc(x) + '</a>'; }).join(', ') + '</div><div class="muted small">Edit or delete them on the Tracking page.</div></div>' : '') +
      (notDone.length ? '<p class="muted small">Not logged this time: ' + esc(notDone.join(', ')) + '.</p>' : '') +
      '<div class="row"><a class="btn" href="#/today">Back to Today</a><a class="btn sec" href="#/progress">Tracking</a></div>';
    main.scrollTop = 0;
  }
  function sessionPage(title, ids, key, opts) {
    opts = opts || {};
    var draft = loadDraft(key) || {};
    if (draft.date && draft.date !== today()) draft = {};
    var main = $('#main');
    var offBox = function (id) { return '<label class="offbox"><input type="checkbox" class="offc" id="' + id + '"' + (draft.off ? ' checked' : '') + '> <span><b>I felt off today</b> (tired, sick, sore, or any other reason). Your numbers won\'t go up next time.</span></label>'; };
    var quick = !!opts.quick;
    main.innerHTML = '<h1>' + esc(title) + '</h1><p class="muted small">' + niceDate(today()) + '</p>' +
      (quick ? '<div class="card qcard" id="qcard"><b class="qh">Did you finish the whole routine as shown?</b>' + offBox('offDay') +
        '<div class="row" id="qbtns"><button class="btn" id="allDone">✓ Yes, I completed all of them</button><button class="btn sec" id="notAll">No, I didn\'t complete it all</button></div>' +
        '<div id="qnote" class="tip" hidden></div></div>' : '') +
      ids.map(function (id, i) { return BY[id] ? exCard(BY[id], i, opts.sets && opts.sets[id], opts.test, draft.v) : ''; }).join('') +
      '<div id="xbox">' + (draft.x || []).map(xCard).join('') + '</div>' +
      '<a class="btn sec" id="xopen" href="#/add">＋ Add workout</a>' +
      (quick ? offBox('offDay2') : offBox('offDay')) +
      '<p class="safety">Stop if it hurts, and check your form.</p><div class="row"><button class="btn" id="saveW">Save workout</button><button class="btn sec" id="clrW">Clear</button></div>';
    function persist() { saveDraft(key, { date: today(), v: collect(main), x: collectX(main), off: $('#offDay').checked }); }
    // Fill every set with the planned numbers and tick it. Returns the moves that still need her own numbers.
    function fillPlanned() {
      var need = [];
      $$('.card[data-ex]', main).forEach(function (c) {
        c.classList.remove('needs');
        if (c.getAttribute('data-kind') === 'hold') { $('.hdone', c).checked = true; return; }
        var test = c.getAttribute('data-test') === '1', missing = false;
        $$('tr', c).slice(1).forEach(function (tr) {
          var r = $('.r', tr), w = $('.w', tr), ok = true;
          if (!String(r.value).trim()) { if (!test && r.placeholder && r.placeholder !== 'max') r.value = r.placeholder; else ok = false; }
          if (w && w.tagName === 'INPUT' && !(parseFloat(w.value) > 0)) ok = false;
          if (ok && !test) { $('.d', tr).checked = true; tr.classList.add('done-set'); } else missing = true;
        });
        if (missing) { need.push(BY[c.getAttribute('data-ex')].name); c.classList.add('needs'); }
      });
      return need;
    }
    function quickNote(msg) { $('#qbtns').hidden = true; var q = $('#qnote'); q.hidden = false; q.textContent = msg; }
    if (quick) {
      $('#allDone').onclick = function () {
        var need = fillPlanned(); persist();
        if (need.length) {
          quickNote('Everything else is filled in as planned. ' + need.join(', ') + (need.length === 1 ? ' needs' : ' need') + ' your own numbers (marked in orange), then tap Save workout at the bottom.');
          var f = $('.card.needs', main); if (f) f.scrollIntoView({ block: 'start' });
          return;
        }
        $('#saveW').click();
      };
      $('#notAll').onclick = function () {
        fillPlanned(); persist();
        quickNote('Everything is filled in as planned. Scroll down and change only what you didn\'t fully do: lower the reps or weight, or clear a set you skipped. Then tap Save workout at the bottom.');
        var f = $('.card[data-ex]', main); if (f) f.scrollIntoView({ block: 'start' });
      };
    }
    main.oninput = persist;
    main.onchange = function (e) {
      if (e.target.classList.contains('offc')) $$('.offc', main).forEach(function (b) { b.checked = e.target.checked; });
      if (e.target.classList.contains('d')) { var tr = e.target.closest('tr'); tr.classList.toggle('done-set', e.target.checked); if (e.target.checked) { var r = $('.r', tr); if (!r.value && r.placeholder && r.placeholder !== 'max') r.value = r.placeholder; var c = e.target.closest('.card'); var rest = +c.getAttribute('data-rest'); if (rest) startRest(rest); } }
      persist();
    };
    main.onclick = function (e) {
      if (e.target.classList.contains('xrm')) {
        var xc = e.target.closest('.xcard'), typed = $$('input.r, input.w', xc).some(function (x) { return String(x.value).trim(); });
        if (typed && !confirm('Remove ' + xc.getAttribute('data-x') + ' and what you typed for it?')) return;
        xc.remove(); persist(); return;
      }
      if (e.target.classList.contains('addset')) {
        var t = e.target.previousElementSibling, take = e.target.closest('.card').getAttribute('data-uni') === '1' ? 2 : 1;
        var src = Array.prototype.slice.call(t.rows, t.rows.length - take), ns = (t.rows.length - 1) / take;
        src.forEach(function (row, qi) { var cl = row.cloneNode(true); cl.classList.remove('done-set'); $('.d', cl).checked = false; $('.r', cl).value = ''; var w0 = $('.w', row), w1 = $('.w', cl); if (w0 && w1) w1.value = w0.value; cl.setAttribute('data-s', ns); cl.cells[0].textContent = qi ? '' : ns + 1; t.tBodies[0].appendChild(cl); });
        var nr = t.rows[t.rows.length - take], nw = nr && $('.w', nr), fr = nr && (nw && nw.tagName === 'INPUT' && !nw.value ? nw : $('.r', nr)); if (fr) fr.focus();
        persist();
      }
      if (e.target.classList.contains('delset')) {
        var tb = e.target.closest('table'), s0 = e.target.closest('tr').getAttribute('data-s');
        var mine = $$('tr[data-s="' + s0 + '"]', tb), nsets = new Set($$('tr[data-s]', tb).map(function (x) { return x.getAttribute('data-s'); })).size;
        if (nsets <= 1) { mine.forEach(function (x) { $('.r', x).value = ''; $('.d', x).checked = false; x.classList.remove('done-set'); }); toast('Set cleared. Type new numbers, or leave it empty to skip this move.'); }
        else {
          mine.forEach(function (x) { x.remove(); });
          var k = -1, last = null; $$('tr[data-s]', tb).forEach(function (x) { var sv = x.getAttribute('data-s'); if (sv !== last) { k++; last = sv; x.cells[0].textContent = k + 1; } x.setAttribute('data-s', k); });
          toast('Set deleted.');
        }
        persist();
      }
    };
    // Weight typed on a set carries down to the later sets that are still empty.
    var carry = function (e) {
      var w = e.target; if (!w.classList || !w.classList.contains('w') || w.tagName !== 'INPUT' || !(parseFloat(w.value) > 0)) return;
      var rowsW = $$('tr[data-s]', w.closest('table')), i = rowsW.indexOf(w.closest('tr'));
      rowsW.slice(i + 1).forEach(function (x) { var wx = $('.w', x); if (wx && !String(wx.value).trim()) wx.value = w.value; });
      persist();
    };
    main.addEventListener('change', carry);
    cleanups.push(function () { main.removeEventListener('change', carry); }); // never let this page's handler run on the next one
    $('#clrW').onclick = function () { if (confirm('Clear what you typed on this page?')) { localStorage.removeItem(draftKey(key)); route(); } };
    $('#saveW').onclick = function () {
      var v = collect(main), bad = '', oneSide = null, savedIds = [], pending = [], late = opts.lateFor || undefined, off = $('#offDay').checked || undefined;
      Object.keys(v).forEach(function (id) {
        var ex = BY[id], d = v[id], sets;
        if (d.done != null) { if (d.done) { pending.push({ id: S.uid(), ex: id, date: today(), lateFor: late, sets: [{ w: 0, r: 1 }], t: Date.now() }); savedIds.push(id); } return; }
        if (isUni(ex)) {
          var rowsU = d.sets.filter(function (s) { return String(s.r).trim() !== ''; }).map(function (s) { return { s: +s.s, side: s.side, w: ex.load === 'weight' || ex.load === 'band' ? parseFloat(s.w) || 0 : 0, r: parseFloat(s.r) || 0 }; }).filter(function (s) { return s.r > 0 && (s.side === 'L' || s.side === 'R'); });
          if (!rowsU.length) return;
          if (ex.load === 'weight' && rowsU.some(function (s) { return !(s.w > 0); })) { bad = bad || ex.name; return; }
          var pr = E.pairSides(ex.load, rowsU);
          if (pr.half.length) { var has = rowsU.filter(function (x) { return x.s === pr.half[0]; })[0].side; oneSide = oneSide || { name: ex.name, set: pr.half[0] + 1, has: has }; return; }
          var sideList = function (sd) { return rowsU.filter(function (x) { return x.side === sd; }).sort(function (a, b) { return a.s - b.s; }).map(function (x) { return { w: x.w, r: x.r }; }); };
          pending.push({ id: S.uid(), ex: id, date: today(), lateFor: late, off: off, sets: pr.sets, sides: { L: sideList('L'), R: sideList('R') }, test: !!d.test, t: Date.now() }); savedIds.push(id);
          return;
        }
        sets = d.sets.filter(function (s) { return String(s.r).trim() !== ''; }).map(function (s) { return { w: ex.load === 'weight' || ex.load === 'band' ? parseFloat(s.w) || 0 : 0, r: parseFloat(s.r) || 0 }; }).filter(function (s) { return s.r > 0; });
        if (!sets.length) return;
        if (ex.load === 'weight' && sets.some(function (s) { return !(s.w > 0); })) { bad = bad || ex.name; return; }
        pending.push({ id: S.uid(), ex: id, date: today(), lateFor: late, off: off, sets: sets, test: !!d.test, t: Date.now() }); savedIds.push(id);
      });
      var xv = collectX(main), xSaved = [];
      xv.forEach(function (x) {
        var xs = xClean(x.sets); if (!xs.length) return;
        pending.push({ id: S.uid(), ex: xId(x.name), name: x.name, extra: true, date: today(), lateFor: late, off: off, sets: xs, t: Date.now() }); xSaved.push(x.name);
      });
      // check everything before saving anything
      if (bad) { alert('Please enter the weight you used for ' + bad + '.'); return; }
      if (oneSide) { alert(oneSide.name + ', set ' + oneSide.set + ' has your ' + sideName(oneSide.has) + ' side but not your ' + sideName(oneSide.has === 'L' ? 'R' : 'L') + '. Enter the other side (or clear this one), then save again.'); return; }
      if (!pending.length) { toast('Nothing to save yet. Enter your reps first.'); return; }
      var draftNow = { date: today(), v: v, x: xv, off: !!off }, skipsBefore = (st().skips || []).slice(), newIds = pending.map(function (l) { return l.id; });
      Array.prototype.push.apply(st().logs, pending);
      if (late) st().skips = (st().skips || []).filter(function (x) { return x.date !== late; });
      var n = pending.length;
      S.save(); localStorage.removeItem(draftKey(key)); stopRest();
      if (window.Sync) Sync.push();
      toast('Saved ' + n + (n === 1 ? ' exercise.' : ' exercises.'));
      nextTimePage(title, ids, savedIds, opts.sets, opts.when || 'next time', opts.nextIso, xSaved);
      var ub = document.createElement('button'); ub.className = 'btn sec sm'; ub.id = 'undoSave'; ub.type = 'button'; ub.textContent = 'Undo this save';
      ub.onclick = function () {
        st().logs = st().logs.filter(function (l) { return newIds.indexOf(l.id) < 0; });
        st().skips = skipsBefore; S.save(); saveDraft(key, draftNow);
        if (window.Sync) Sync.push();
        toast('Save undone. Your entries are back.'); route();
      };
      $('#main').appendChild(ub);
    };
  }
  V.log = function (id, test) { var ex = BY[id]; if (!ex) return go('workouts'); setList(null); sessionPage(ex.name, [id], 'ex-' + id, { test: false, when: 'next time (' + niceDate(nextFor(id)) + ')', nextIso: nextFor(id) }); };
  V['do'] = function (wid, forIso) {
    var w = st().plan.workouts.filter(function (x) { return x.id === wid; })[0]; if (!w) return go('today');
    var d = w.days[0], td = today();
    setList(null);
    if (!dayItems(d).length) return go('plan/' + d);
    // forIso: a missed day she is making up now (must be an earlier date on the same weekday)
    if (forIso && !(/^\d{4}-\d\d-\d\d$/.test(forIso) && forIso < td && new Date(E.toDay(forIso)).getDay() === d)) forIso = '';
    var its = w.items.filter(current), sets = {}; its.forEach(function (it) { sets[it.ex] = it.sets; });
    var lateBy = forIso ? E.daysBetween(forIso, td) : 0;
    var forDate = forIso || td, already = its.some(function (it) { return loggedOn(it.ex, forDate); });
    sessionPage(dayTitle(d) + (forIso ? ' (for ' + niceDate(forIso) + ', ' + lateBy + (lateBy === 1 ? ' day' : ' days') + ' late)' : ''), its.map(function (it) { return it.ex; }), 'w-' + wid + (forIso ? '-' + forIso : ''), { sets: sets, when: 'next ' + FULL[d] + ' (' + niceDate(nextDate(d)) + ')', nextIso: nextDate(d), lateFor: forIso || '', quick: !already });
  };

  // ---------- calendar: any move on any date, past or future ----------
  // A move she picks waits in st().added with her typed sets; once saved with reps it is an ordinary extra log,
  // so planned workouts, past logs and weight advice are never touched.
  var calMonth = null;
  function addedOn(iso) { return (st().added || []).filter(function (a) { return a.date === iso; }); }
  function extrasOn(iso) { return st().logs.filter(function (l) { return l.extra && (l.lateFor || l.date) === iso; }); }
  function calendarPage() {
    var main = $('#main'), td = today();
    if (!calMonth) calMonth = td.slice(0, 7);
    var y = +calMonth.slice(0, 4), m = +calMonth.slice(5, 7) - 1, first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate();
    var cells = ORDER.map(function (d) { return '<span class="calh">' + DAYS[d] + '</span>'; }).join('');
    for (var b = (first.getDay() + 6) % 7; b > 0; b--) cells += '<span></span>';
    for (var d = 1; d <= n; d++) {
      var iso = calMonth + '-' + String(d).padStart(2, '0'), has = addedOn(iso).length || extrasOn(iso).length;
      cells += '<a class="cald' + (iso === td ? ' today' : '') + (has ? ' has' : '') + '" href="#/add/' + iso + '" aria-label="' + esc(niceDate(iso)) + (has ? ', has workouts' : '') + '">' + d + '</a>';
    }
    main.innerHTML = '<h1>Pick a date</h1><div class="card"><div class="calnav"><button type="button" class="btn sec" data-m="-1" aria-label="Previous month">‹</button><b>' +
      esc(first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })) + '</b><button type="button" class="btn sec" data-m="1" aria-label="Next month">›</button></div><div class="cal">' + cells + '</div></div>' +
      '<button type="button" class="btn sec" id="calback">Back</button>';
    main.onclick = function (e) {
      if (e.target.id === 'calback') { history.back(); return; }
      var b = e.target.closest('button[data-m]'); if (!b) return;
      var t = new Date(y, m + +b.getAttribute('data-m'), 1);
      calMonth = E.isoDay(t.getTime()).slice(0, 7); calendarPage();
    };
  }
  function datePage(iso) {
    var main = $('#main');
    calMonth = iso.slice(0, 7);
    var seen = {}, moves = [];
    xNames().sort().concat(ALL.filter(function (e) { return e.kind !== 'cardio'; }).sort(byName).map(function (e) { return e.name; })).forEach(function (n) { var k = xId(n); if (k && !seen[k]) { seen[k] = 1; moves.push(n); } });
    moves.sort(function (a, b) { return a.localeCompare(b); });
    main.innerHTML = '<h1>' + esc(niceDate(iso)) + '</h1><div class="row"><a class="btn sec" href="#/add">‹ Calendar</a></div><div id="dents"></div>' +
      '<label class="field">Find<input id="pfind" type="search" maxlength="40" autocomplete="off"></label><button type="button" class="btn sm" id="pown" hidden></button>' +
      '<div class="card" id="plist">' + moves.map(function (n) { return '<button type="button" class="pmove" data-n="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div>';
    function draw() {
      $('#dents').innerHTML = addedOn(iso).map(function (a) {
        return '<div class="card dent" data-id="' + a.id + '"><div class="row" style="justify-content:space-between"><b>' + esc(a.name) + '</b><button type="button" class="btn warn sm" data-act="rm">Remove</button></div>' +
          xTable(a.sets, true) + '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-act="save">Save</button></div></div>';
      }).join('') + extrasOn(iso).map(function (l) {
        return '<div class="card dent" data-id="' + l.id + '"><div class="row" style="justify-content:space-between"><b>' + esc(l.name) + '</b><span class="good small">✓ Saved</span></div><div class="small">' + esc(xText(l)) + '</div>' +
          '<div class="xed"></div><div class="row xbtns" style="margin-top:8px"><button type="button" class="btn sec sm" data-act="edit">Edit</button><button type="button" class="btn warn sm" data-act="del">Delete</button></div></div>';
      }).join('');
    }
    function entry(el) { var id = el.closest('.dent').getAttribute('data-id'); return addedOn(iso).concat(extrasOn(iso)).filter(function (x) { return x.id === id; })[0]; }
    // Keep what she has typed on the not-yet-saved cards.
    function keep() {
      $$('.dent', main).forEach(function (c) { var a = addedOn(iso).filter(function (x) { return x.id === c.getAttribute('data-id'); })[0]; if (a) a.sets = xSets($('table', c)).map(function (s) { return { w: s.w, r: s.r }; }); });
      S.save();
    }
    function pushed() { if (window.Sync) Sync.push(); }
    function add(name) {
      var a = addedOn(iso).filter(function (x) { return xId(x.name) === xId(name); })[0];
      if (!a) { a = { id: S.uid(), date: iso, name: name, sets: [] }; st().added = (st().added || []).concat([a]); S.save(); pushed(); draw(); }
      $('#pfind').value = ''; $('#pown').hidden = true; $$('.pmove', main).forEach(function (b) { b.hidden = false; });
      var c = $('.dent[data-id="' + a.id + '"]', main); c.scrollIntoView({ block: 'center' });
      toast(name + ' added.');
    }
    function typedName() { return $('#pfind').value.replace(/\s+/g, ' ').trim().slice(0, 40); }
    draw();
    main.oninput = function (e) {
      if (e.target.id === 'pfind') {
        var q = typedName().toLowerCase();
        $$('.pmove', main).forEach(function (b) { b.hidden = !!q && b.getAttribute('data-n').toLowerCase().indexOf(q) < 0; });
        var own = $('#pown'), k = xId(q);
        own.hidden = !k || !!seen[k]; own.textContent = '＋ Add “' + typedName() + '”';
        return;
      }
      if (e.target.closest('.dent') && !e.target.closest('.xed')) keep();
    };
    main.onclick = function (e) {
      var p = e.target.closest('.pmove');
      if (p) { add(p.getAttribute('data-n')); return; }
      if (e.target.id === 'pown') { add(typedName()); return; }
      var inCard = e.target.closest('.dent'); if (!inCard) return;
      if (xTableClick(e)) { if (!e.target.closest('.xed')) { keep(); pushed(); } return; }
      var b = e.target.closest('button[data-act]'); if (!b) return;
      var act = b.getAttribute('data-act'), x = entry(b); if (!x) return;
      if (act === 'rm') {
        if ($$('input', inCard).some(function (i) { return String(i.value).trim(); }) && !confirm('Remove ' + x.name + ' and what you typed for it?')) return;
        st().added = st().added.filter(function (a) { return a.id !== x.id; }); S.save(); pushed(); draw(); return;
      }
      if (act === 'save' || act === 'xsave') {
        var sets = xClean(xSets($('table', inCard)));
        if (!sets.length) { toast('Enter reps first.'); return; }
        if (act === 'save') {
          st().added = st().added.filter(function (a) { return a.id !== x.id; });
          st().logs.push({ id: x.id, ex: xId(x.name), name: x.name, extra: true, date: iso, sets: sets, t: Date.now() });
        } else x.sets = sets;
        S.save(); pushed(); toast('Saved.'); draw(); return;
      }
      if (act === 'del') { if (!confirm('Delete ' + x.name + ' from ' + niceDate(iso) + '?')) return; st().logs = st().logs.filter(function (l) { return l !== x; }); S.save(); pushed(); toast('Entry deleted.'); draw(); return; }
      if (act === 'edit') { draw(); var c = $('.dent[data-id="' + x.id + '"]', main); $('.xbtns', c).hidden = true; $('.xed', c).innerHTML = xTable(x.sets, true) + '<div class="row" style="margin-top:8px"><button type="button" class="btn sm" data-act="xsave">Save changes</button><button type="button" class="btn sec sm" data-act="xcancel">Cancel</button></div>'; return; }
      if (act === 'xcancel') draw();
    };
  }
  V.add = function (iso) { setList(null); if (/^\d{4}-\d\d-\d\d$/.test(iso || '')) datePage(iso); else calendarPage(); };

  // ---------- today ----------
  function weekStart(ms) { var dt = new Date(E.toDay(E.isoDay(ms))); var back = (dt.getDay() + 6) % 7; dt.setDate(dt.getDate() - back); return dt; }
  V.today = function () {
    setList(null);
    var s = st(), main = $('#main');
    if (!s.settings.welcomed) return welcome();
    var dow = new Date().getDay(), its = dayItems(dow), td = today();
    var lastDone = s.logs.reduce(function (a, l) { return l.date <= td && l.date > a ? l.date : a; }, '') || null;
    var html = '<h1>Today</h1><p class="muted">' + niceDate(td) + (lastDone ? ' · last workout ' + niceDate(lastDone) : '') + '</p>';
    if (its.length) {
      var dd = dayDone(dow, td), all = dd.n === dd.of;
      html += '<div class="card"><div class="row" style="justify-content:space-between"><b style="font-size:18px">' + esc(dayTitle(dow)) + '</b><span class="' + (all ? 'good' : 'muted') + ' small">' + (all ? '✓ Done for today' : dd.n + ' of ' + dd.of + ' done') + '</span></div>' +
        its.map(function (it) { var ex = BY[it.ex], ok = loggedOn(it.ex, td), r = rec(ex, it.sets, ok ? nextDate(dow) : td); return '<div class="mv' + (ok ? ' ok' : '') + '"><span class="mk">' + (ok ? '✓' : '○') + '</span><span><a href="#/' + (ex.kind === 'stretch' ? 'stretches' : 'workouts') + '/' + ex.id + '">' + esc(ex.name) + '</a><span class="small presc2">' + (ok ? 'Next ' + FULL[dow] + ': ' : '') + esc(presc(ex, r)) + badges(r) + '</span></span></div>'; }).join('') +
        '<div class="row" style="margin-top:10px"><a class="btn" href="#/do/d' + dow + '">' + (all ? 'Open again' : dd.n ? 'Continue ' + FULL[dow] + '\'s routine' : 'Start ' + FULL[dow] + '\'s routine') + '</a><a class="btn sec" href="#/plan/' + dow + '">Edit ' + FULL[dow] + '</a></div></div>';
    } else {
      var any = ORDER.some(function (d) { return dayItems(d).length; });
      html += '<div class="card"><b>Nothing here</b><div class="chips">' + (any ? '<a class="chip" href="#/plan/' + dow + '">Set up ' + FULL[dow] + '</a>' : '<a class="chip" href="#/quick">Quick select</a><a class="chip" href="#/body">Body map</a>') + '</div></div>';
    }
    var xToday = s.logs.filter(function (l) { return l.extra && (l.lateFor || l.date) === td; });
    if (xToday.length) html += '<div class="card"><b>Extra workouts today</b>' + xToday.map(function (l) { return '<div class="mv ok"><span class="mk">✓</span><span><a href="#/progress/' + encodeURIComponent(l.ex) + '">' + esc(l.name) + '</a><span class="small presc2">' + esc(xText(l)) + '</span></span></div>'; }).join('') + '<div class="muted small">Tap one to edit or delete it.</div></div>';
    var waiting = addedOn(td);
    if (waiting.length) html += '<div class="card"><b>Added today</b>' + waiting.map(function (a) { return '<div class="mv"><span class="mk">○</span><span><a href="#/add/' + td + '">' + esc(a.name) + '</a></span></div>'; }).join('') + '</div>';
    // missed days in the last week: make it up late, or skip it
    var start = s.plan.start || td, miss = [];
    for (var back = 7; back >= 1; back--) {
      var iso0 = addDays(td, -back), d0 = new Date(E.toDay(iso0)).getDay();
      if (iso0 < start || !dayItems(d0, iso0).length) continue;
      var dn0 = dayDone(d0, iso0);
      if (dn0.n < dn0.of) miss.push({ iso: iso0, d: d0, n: dn0.n, of: dn0.of, sk: skipped(iso0), late: back });
    }
    if (miss.length) html += '<h2>Missed days</h2><div class="card">' + miss.map(function (m) {
      return '<div class="mrow" data-iso="' + m.iso + '" data-d="' + m.d + '"><div><b>' + esc(niceDate(m.iso)) + '</b> · ' + esc(dayTitle(m.d)) + ' <span class="muted small">' + (m.sk ? 'skipped' : m.n + ' of ' + m.of + ' done') + '</span></div>' +
        (m.sk ? '<div class="row"><button class="btn sec sm" data-act="unskip">Undo skip</button></div>' : '<div class="row"><a class="btn sm" href="#/do/d' + m.d + '/' + m.iso + '">Do it now (' + m.late + (m.late === 1 ? ' day' : ' days') + ' late)</a><button class="btn sec sm" data-act="skip">Skip it</button></div>') + '</div>';
    }).join('') + '<p class="muted small">Done late counts as that day\'s workout. Skipping one day changes no weights; a move left undone for over 2 weeks eases back a little.</p></div>';
    // this week, Monday first
    var ws = weekStart(Date.now());
    html += '<h2>This week</h2><div class="week">' + ORDER.map(function (d, i) {
      var dt = new Date(ws); dt.setDate(ws.getDate() + i); var iso = E.isoDay(dt.getTime()), n = dayItems(d, iso).length, st0 = '', cls = 'wd';
      if (iso === td) cls += ' today';
      if (!n) st0 = 'rest';
      else { var dn = dayDone(d, iso); if (dn.n === dn.of) { st0 = lateOn(iso) ? '✓ late' : '✓'; cls += ' done'; } else if (iso > td) st0 = n + ' moves'; else if (skipped(iso)) { st0 = 'skipped'; cls += ' skip'; } else if (dn.n) { st0 = dn.n + '/' + dn.of; cls += ' part'; } else st0 = iso === td ? 'to do' : 'missed'; }
      return '<a class="' + cls + '" href="#/plan/' + d + '"><b>' + DAYS[d] + '</b><span>' + dt.getDate() + '</span><span class="small">' + st0 + '</span></a>';
    }).join('') + '</div>';
    var others = ORDER.filter(function (d) { return d !== dow && dayItems(d).length; });
    if (others.length) html += '<p class="small muted" style="margin-top:12px">Doing a different day\'s routine today?</p><div class="chips">' + others.map(function (d) { return '<a class="chip" href="#/do/d' + d + '">' + esc(dayTitle(d)) + '</a>'; }).join('') + '</div>';
    if (s.food && s.food.goal) { var lw = (s.weighins || []).slice(-1)[0]; html += '<div class="card small" style="margin-top:12px">' + (lw ? 'Last weigh-in ' + esc(niceDate(lw.date)) + '. ' : 'No weigh-ins yet. ') + '<a href="#/food">Weigh in and see today\'s calories</a></div>'; }
    html += '<p class="safety">Stop if it hurts, and check your form. If you have a health condition or an injury, check with your doctor before starting.</p>';
    main.innerHTML = html;
    main.onclick = function (e) {
      var b = e.target.closest('button[data-act]'); if (!b) return;
      var row = b.closest('[data-iso]'), iso = row.getAttribute('data-iso'), d = +row.getAttribute('data-d');
      s.skips = (s.skips || []).filter(function (x) { return x.date !== iso; });
      if (b.getAttribute('data-act') === 'skip') { s.skips.push({ date: iso, day: d }); toast('Skipped ' + FULL[d] + '. One skip changes no weights.'); }
      S.save(); if (window.Sync) Sync.push(); V.today();
    };
  };
  function welcome() {
    var p = st().profile;
    $('#main').innerHTML = '<h1>Welcome</h1>' +
      '<p class="safety">Stop if it hurts, and check your form. If you have a health condition or an injury, check with your doctor before starting.</p>' +
      '<h2>About you</h2>' +
      '<div class="grid2"><label class="field">Body weight<input id="pw" inputmode="decimal" value="' + esc(p.weight) + '"></label><label class="field">Units<select id="pu"><option value="lb">lb</option><option value="kg"' + (units() === 'kg' ? ' selected' : '') + '>kg</option></select></label>' +
      '<label class="field">Height<input id="ph" placeholder="e.g. 5\'6&quot;" value="' + esc(p.height) + '"></label><label class="field">Age<input id="pa" inputmode="numeric" value="' + esc(p.age) + '"></label></div>' +
      '<label class="field">Experience<select id="px"><option value="new">New to lifting</option><option value="some" selected>Some</option><option value="regular">Lift regularly</option></select></label>' +
      '<label class="field">Dumbbells<input id="pd" placeholder="5, 8, 10, 12, 15, 20" value="' + esc((st().eq.dumbbells || []).join(', ')) + '"></label>' +
      '<div class="row"><button class="btn" id="wgo">Start</button><button class="btn sec" id="wskip">Skip</button></div>';
    $('#px').value = p.experience || 'some';
    $('#wgo').onclick = function () {
      Object.assign(p, { weight: $('#pw').value.trim(), height: $('#ph').value.trim(), age: $('#pa').value.trim(), experience: $('#px').value });
      st().settings.units = $('#pu').value; st().eq.dumbbells = nums($('#pd').value); st().settings.welcomed = true; S.save(); route();
    };
    $('#wskip').onclick = function () { st().settings.welcomed = true; S.save(); route(); };
  }
  function nums(s) { return String(s || '').split(/[,;\s]+/).map(parseFloat).filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; }); }

  // ---------- plan ----------
  V.plan = function (dsel) {
    setList(null);
    var p = st().plan, main = $('#main');
    var d = /^[0-6]$/.test(String(dsel)) ? +dsel : (st().settings.planDay != null ? st().settings.planDay : new Date().getDay());
    st().settings.planDay = d;
    var w = routine(d), shown = w.items.filter(current);
    var html = '<h1>My plan</h1>' +
      '<div class="chips">' + ORDER.map(function (k) { var n = dayItems(k).length; return '<a class="chip' + (k === d ? ' on' : '') + '" href="#/plan/' + k + '">' + DAYS[k] + (n ? ' (' + n + ')' : '') + '</a>'; }).join('') + '</div>' +
      '<div class="card"><h2 style="margin:4px 0">' + FULL[d] + '</h2><input id="dlabel" aria-label="Day name" value="' + esc(w.label || '') + '" placeholder="Day name…" style="width:100%;border:0;border-bottom:1px dashed #ccd;padding:6px 0;font-size:15px" aria-label="Name for ' + FULL[d] + '\'s routine">';
    if (!shown.length) html += '<p>Nothing here</p><div class="chips"><a class="chip" href="#/quick">Quick select</a><a class="chip" href="#/body">Body map</a><a class="chip" href="#/workouts">A–Z lists</a></div>';
    html += w.items.map(function (it, ii) { var ex = BY[it.ex]; if (!ex || !current(it)) return ''; var r = rec(ex, it.sets, whenFor(d)); return '<div class="prow" data-i="' + ii + '"><div class="row" style="width:100%"><a style="flex:1;min-width:140px" href="#/' + (ex.kind === 'stretch' ? 'stretches' : 'workouts') + '/' + ex.id + '">' + esc(ex.name) + '</a><span class="row small">Sets <button class="btn sec sm" data-act="minus" aria-label="Fewer sets">−</button><b>' + it.sets + '</b><button class="btn sec sm" data-act="plus" aria-label="More sets">＋</button></span><button class="btn sec sm" data-act="up" aria-label="Move up">↑</button><button class="btn sec sm" data-act="down" aria-label="Move down">↓</button><button class="btn warn sm" data-act="rm" aria-label="Remove">✕</button></div><div class="small muted">Next: ' + esc(presc(ex, r)) + '</div></div>'; }).join('');
    html += '<div class="row" style="margin-top:10px">' + (shown.length ? '<a class="btn" href="#/do/d' + d + '">Start ' + FULL[d] + '</a>' : '') +
      (shown.length ? '<select id="copyto" class="btn sec" aria-label="Copy this routine to another day"><option value="">Copy to…</option>' + ORDER.filter(function (k) { return k !== d; }).map(function (k) { return '<option value="' + k + '">' + FULL[k] + '</option>'; }).join('') + '</select><button class="btn warn sm" data-act="clear">Clear ' + FULL[d] + '</button>' : '') + '</div></div>';
    if (p.saved && p.saved.length) html += '<h2>Saved moves (not on a day yet)</h2>' + p.saved.map(function (it, si) { var ex = BY[it.ex]; if (!ex) return ''; return '<div class="row" style="border-top:1px solid #eef0f2;padding:6px 0" data-s="' + si + '"><span style="flex:1">' + esc(ex.name) + '</span><button class="btn sec sm" data-act="sv">Add to ' + DAYS[d] + '</button><button class="btn warn sm" data-act="srm" aria-label="Remove">✕</button></div>'; }).join('');
    html += '<label class="field" style="max-width:220px;margin-top:16px">Start date<input type="date" id="pstart" value="' + esc(p.start || '') + '"></label>';
    main.innerHTML = html;
    $('#pstart').onchange = function () { p.start = this.value; S.save(); };
    $('#dlabel').onchange = function () { w.label = this.value.trim().slice(0, 40); S.save(); };
    var ct = $('#copyto'); if (ct) ct.onchange = function () { if (this.value === '') return; var k = +this.value, t = routine(k), n = 0; w.items.filter(current).forEach(function (it) { if (!t.items.some(function (x) { return x.ex === it.ex && current(x); })) { t.items.push({ ex: it.ex, sets: it.sets, from: today() }); n++; } }); S.save(); toast(n ? 'Copied ' + n + (n === 1 ? ' move' : ' moves') + ' to ' + FULL[k] + '.' : FULL[k] + ' already has these moves.'); V.plan(d); };
    main.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'sv' || act === 'srm') { var si = +b.closest('[data-s]').getAttribute('data-s'), it0 = p.saved[si]; if (act === 'sv' && !w.items.some(function (x) { return x.ex === it0.ex && current(x); })) w.items.push({ ex: it0.ex, sets: it0.sets || 3, from: today() }); p.saved.splice(si, 1); S.save(); V.plan(d); return; }
      if (act === 'clear') { if (!confirm('Take every move off ' + FULL[d] + '? Your logged history stays.')) return; w.items.filter(current).forEach(function (it) { it.until = today(); }); w.label = ''; S.save(); V.plan(d); return; }
      var row = b.closest('[data-i]'), i = row ? +row.getAttribute('data-i') : -1; if (i < 0) return;
      if (act === 'minus') w.items[i].sets = Math.max(1, w.items[i].sets - 1);
      else if (act === 'plus') w.items[i].sets = Math.min(8, w.items[i].sets + 1);
      else if (act === 'up' || act === 'down') { var step = act === 'up' ? -1 : 1, j = i + step; while (w.items[j] && !current(w.items[j])) j += step; if (!w.items[j]) return; var other = w.items[j]; w.items[j] = w.items[i]; w.items[i] = other; }
      else if (act === 'rm') w.items[i].until = today();
      else return;
      S.save(); V.plan(d);
    };
  };

  // ---------- tracking ----------
  function perWeek(id) { var n = 0; st().plan.workouts.forEach(function (w) { if (w.items.some(function (it) { return it.ex === id && current(it); })) n += (w.days || []).length; }); return n || 2; }
  function chartSVG(ex, logs) {
    var weighted = ex.load === 'weight';
    var pts = logs.map(function (l) { return { x: E.toDay(l.date), y: weighted ? E.bestE1(l) : Math.max.apply(null, l.sets.map(function (s) { return +s.r || 0; })) }; });
    var fc = [];
    if (weighted && pts.length) {
      var f = E.forecast(pts[0].y, logs[0].date, perWeek(ex.id), Math.max(8, Math.ceil(E.daysBetween(logs[0].date, today()) / 7) + 8), ex, ctxFor(ex));
      fc = f.map(function (p) { return { x: E.toDay(p.date), y: p.e1 }; });
    }
    var all = pts.concat(fc); if (!all.length) return '';
    var x0 = Math.min.apply(null, all.map(function (p) { return p.x; })), x1 = Math.max.apply(null, all.map(function (p) { return p.x; })) || x0 + 1;
    var y0 = Math.min.apply(null, all.map(function (p) { return p.y; })) * 0.9, y1 = Math.max.apply(null, all.map(function (p) { return p.y; })) * 1.05 || 1;
    if (x1 === x0) x1 = x0 + 86400000; if (y1 === y0) y1 = y0 + 1;
    var W = 600, H = 240, P = 36;
    var sx = function (x) { return P + (x - x0) / (x1 - x0) * (W - P - 10); }, sy = function (y) { return H - P + 10 - (y - y0) / (y1 - y0) * (H - P - 10); };
    var line = function (a, cls) { return a.length > 1 ? '<polyline fill="none" ' + cls + ' points="' + a.map(function (p) { return sx(p.x).toFixed(1) + ',' + sy(p.y).toFixed(1); }).join(' ') + '"/>' : ''; };
    var ticks = ''; for (var k = 0; k <= 3; k++) { var yv = y0 + (y1 - y0) * k / 3; ticks += '<text x="4" y="' + (sy(yv) + 4).toFixed(1) + '" font-size="19" fill="#5f6b76">' + Math.round(yv) + '</text><line x1="' + P + '" x2="' + (W - 10) + '" y1="' + sy(yv).toFixed(1) + '" y2="' + sy(yv).toFixed(1) + '" stroke="#eef0f2"/>'; }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Progress chart">' + ticks +
      line(fc, 'stroke="#9fb7cf" stroke-width="2" stroke-dasharray="6 5"') + line(pts, 'stroke="#2f6fb0" stroke-width="3"') +
      pts.map(function (p) { return '<circle cx="' + sx(p.x).toFixed(1) + '" cy="' + sy(p.y).toFixed(1) + '" r="4.5" fill="#2f6fb0"/>'; }).join('') +
      '<text x="' + P + '" y="' + (H - 6) + '" font-size="19" fill="#5f6b76">' + esc(niceDate(E.isoDay(x0))) + '</text><text x="' + (W - 10) + '" y="' + (H - 6) + '" font-size="19" fill="#5f6b76" text-anchor="end">' + esc(niceDate(E.isoDay(x1))) + '</text></svg>' +
      '<p class="muted small">' + (weighted ? 'Solid line: your estimated one-rep strength from each session. Dashed line: a rough guide for steady gains at ' + perWeek(ex.id) + ' sessions a week. It is a guide, not a target; everyone gains at their own pace.' : 'Your best set each session.') + '</p>';
  }
  V.progress = function (id) {
    var logged = {}; st().logs.forEach(function (l) { logged[l.ex] = 1; });
    var items = Object.keys(logged).map(function (k) { return BY[k]; }).filter(function (e) { return e && e.kind === 'workout'; }).sort(byName);
    setList(items.length ? listItems(items, 'progress', id, { letters: false }) : '<div class="empty small">Nothing here</div>');
    var main = $('#main'), ex = id && BY[id];
    var xl = {}; st().logs.forEach(function (l) { if (l.extra) { var o = xl[l.ex] || (xl[l.ex] = { id: l.ex, name: l.name, n: 0, last: '' }); o.n++; if (l.date >= o.last) { o.last = l.date; o.name = l.name || o.name; } } });
    if (id && /^x-/.test(id)) return extraPage(id);
    if (!ex) {
      var xs = Object.keys(xl).map(function (k) { return xl[k]; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
      main.innerHTML = '<h1>Tracking</h1>' + (items.length ? items.map(function (e) {
        var r = rec(e); return '<div class="card"><a href="#/progress/' + e.id + '"><b>' + esc(e.name) + '</b></a><div class="' + tipClass(r) + '">' + esc(r.msg) + '</div></div>'; }).join('') : xs.length ? '' : '<div class="empty">Nothing here</div>') +
        (xs.length ? '<h2>Extra workouts</h2>' + xs.map(function (x) { return '<div class="card"><a href="#/progress/' + encodeURIComponent(x.id) + '"><b>' + esc(x.name) + '</b></a><div class="muted small">' + x.n + (x.n === 1 ? ' entry' : ' entries') + ', last ' + esc(niceDate(x.last)) + '</div></div>'; }).join('') : '');
      return;
    }
    var logs = logsFor(id), r = rec(ex), last = logs[logs.length - 1];
    var ot = ex.load === 'weight' ? E.onTrack(logs, perWeek(id), today()) : null;
    main.innerHTML = '<h1>' + esc(ex.name) + '</h1>' +
      '<div class="card"><div class="stat"><small>Next time</small><span class="big">' + (r.weight != null && ex.load !== 'reps' && ex.load !== 'time' ? esc(fmtW(r.weight, ex)) : '') + '</span>' + (r.target ? ' × ' + r.target + (ex.load === 'time' ? ' s' : ' reps') : '') + (r.sets && r.mode !== 'test' ? ', ' + r.sets + ' sets' : '') + '</div>' +
      (last ? '<div class="stat"><small>Last time (' + esc(niceDate(last.date)) + ')</small>' + esc(logText(ex, last)) + '</div>' : '') +
      '<div class="' + tipClass(r) + '">' + esc(r.msg) + '</div><div class="row"><a class="btn" href="#/log/' + id + '">Log</a>' + '</div></div>' +
      (ot ? '<div class="tip ' + (ot.ratio >= 0.97 ? 'up' : '') + '">' + (ot.ratio >= 1.03 ? 'You are ahead of the rough guide. Nice work.' : ot.ratio >= 0.97 ? 'You are right on the rough guide.' : 'You are a little behind the rough guide. That is normal; sleep, food and stress all play a part. Keep logging.') + '</div>' : '') +
      chartSVG(ex, logs) +
      '<h2>History</h2>' + logs.slice().reverse().map(function (l) { return '<div class="row small" style="border-bottom:1px solid #eef0f2;padding:6px 0;justify-content:space-between"><span><b>' + esc(niceDate(l.date)) + '</b>' + (l.test ? ' (test)' : '') + (l.off ? ' (felt off)' : '') + ' · ' + esc(logText(ex, l)) + '</span><button class="btn warn sm" data-del="' + l.id + '">Delete</button></div>'; }).join('');
    main.onclick = function (e) { var d = e.target.getAttribute && e.target.getAttribute('data-del'); if (!d) return; if (!confirm('Delete this entry?')) return; st().logs = st().logs.filter(function (l) { return l.id !== d; }); S.save(); if (window.Sync) Sync.push(); V.progress(id); };
  };

  // One extra workout's entries: edit the sets of any day, or delete an entry.
  function extraPage(id) {
    var main = $('#main'), logs = logsFor(id);
    if (!logs.length) { main.innerHTML = '<h1>Tracking</h1><div class="empty">Nothing here <a href="#/progress">Back</a></div>'; return; }
    var name = logs[logs.length - 1].name || 'Extra workout';
    main.innerHTML = '<h1>' + esc(name) + '</h1>' +
      '<h2>History</h2>' + logs.slice().reverse().map(function (l) { return '<div class="xent" data-id="' + l.id + '" style="border-bottom:1px solid #eef0f2;padding:6px 0"><div class="row small" style="justify-content:space-between"><span><b>' + esc(niceDate(l.lateFor || l.date)) + '</b>' + (l.off ? ' (felt off)' : '') + ' · ' + esc(xText(l)) + '</span><span class="row"><button class="btn sec sm" data-act="xedit">Edit</button><button class="btn warn sm" data-act="xdel">Delete</button></span></div><div class="xed"></div></div>'; }).join('') +
      '<div class="row" style="margin-top:12px"><a class="btn sec" href="#/progress">Back to Tracking</a></div>';
    function find(b) { var lid = b.closest('.xent').getAttribute('data-id'); return st().logs.filter(function (l) { return l.id === lid; })[0]; }
    main.onclick = function (e) {
      if (xTableClick(e)) return;
      var b = e.target.closest('button[data-act]'); if (!b) return;
      var act = b.getAttribute('data-act'), l = find(b), ed = $('.xed', b.closest('.xent'));
      if (!l) return;
      if (act === 'xdel') { if (!confirm('Delete ' + name + ' from ' + niceDate(l.lateFor || l.date) + '?')) return; st().logs = st().logs.filter(function (x) { return x !== l; }); S.save(); if (window.Sync) Sync.push(); toast('Entry deleted.'); extraPage(id); return; }
      if (act === 'xedit') { $$('.xed', main).forEach(function (x) { x.innerHTML = ''; }); ed.innerHTML = xTable(l.sets, true) + '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="xsave">Save changes</button><button class="btn sec sm" data-act="xcancel">Cancel</button></div>'; return; }
      if (act === 'xcancel') { ed.innerHTML = ''; return; }
      if (act === 'xsave') {
        var xs = xClean(xSets($('table', ed)));
        if (!xs.length) { toast('Enter reps for at least one set, or tap Delete.'); return; }
        l.sets = xs; S.save(); if (window.Sync) Sync.push(); toast('Changes saved.'); extraPage(id);
      }
    };
  }

  // ---------- food: weigh-ins, calorie and protein targets, and the meal planner link ----------
  var FD = window.Food;
  var MALE = S.who() === 'drew'; // Drew's profile: men's formulas, no breastfeeding question, no meal planner link
  function fmtKg(kg) { var u = units(), v = FD.fromKg(kg, u); return (Math.round(v * 10) / 10) + ' ' + u; }
  function isWeighted(id) { return !!BY[id] && BY[id].load === 'weight'; }
  function foodPlan() {
    var s = st(), f = s.food;
    if (!f.goal || (!MALE && !f.bf)) return null;
    var stg = FD.strength(s.logs, today(), E.bestE1, isWeighted);
    return FD.plan(f, s.profile, s.weighins, today(), { units: units(), strength: stg, sex: MALE ? 'm' : 'f', own: MALE ? f.own : 0 });
  }
  // The weekly nudge from the weight trend, at most once every 7 days.
  function foodWeekly() {
    var s = st(), f = s.food, pl = foodPlan(); if (!pl || !pl.ok || pl.own) return false;
    var since = f.since || '', wi = s.weighins.filter(function (x) { return x.date >= since; });
    var w = FD.weekly(f, pl, FD.trend(wi, today()), today()); if (!w) return false;
    var changed = w.adj !== (+f.adj || 0);
    f.adj = w.adj; f.adjOn = w.adjOn; f.note = w.note; S.save(); return changed;
  }
  // Today's target from the Health tab's math (dinner and lunch with it) once her measurements are in; the old Food plan number until then.
  // Drew sends nothing without measurements, so the planner keeps his plate at 2x Misty's.
  if (window.FitLink) FitLink.setCompute(function () {
    var pl = foodPlan(); if (!pl || !pl.ok) return null;
    var h = window.HMath && HMath.dayTarget(today()), old = FD.forPlanner(pl, today());
    if (!h) return MALE ? null : old;
    return { v: 1, t: h.target, m: h.total, p: old.p, d: old.d, dn: h.dinner, ln: h.lunch };
  });
  function sendPlanner() { if (window.FitLink) FitLink.send(false); }
  var SHARED_PART = 4400 / 14; // calories in one of the planner's 7 parts of half a dinner (batches run 4,000 to 4,800)
  V.food = function () {
    setList(null);
    var s = st(), f = s.food, p = s.profile, main = $('#main'), u = units(), td = today();
    if (foodWeekly()) sendPlanner();
    var pl = foodPlan(), tr = FD.trend(s.weighins, td);
    var html = '<h1>Food</h1>' +
      '<p class="safety">These are general guidelines, not medical advice. If your doctor' + (MALE ? '' : ', midwife') + ' or a dietitian has told you something different, go with them.</p>';
    // today's numbers
    html += '<h2>Your numbers</h2><div class="card">';
    if (!f.goal || (!MALE && !f.bf)) html += '<p><b>Set your goal</b> below.</p>';
    else if (!pl.ok) html += pl.warn.map(function (w) { return '<p>' + esc(w) + '</p>'; }).join('');
    else {
      var parts = Math.round(2 * Math.max(0.6, Math.min(1.15, pl.target / pl.maint)) * 4) / 4, shared = Math.round(SHARED_PART * 2 * parts / 10) * 10, rest = pl.target - shared;
      html += '<div class="stat"><small>Eat about</small><span class="big">' + pl.target.toLocaleString() + '</span> calories a day</div>' +
        '<div class="stat"><small>Protein</small><span class="big">' + pl.protein + ' g</span> a day or more</div>' +
        '<p class="small">To keep your weight you\'d eat about ' + pl.maint.toLocaleString() + '.' + (MALE ? '' : ' Dinner and lunch from the meal planner come to about ' + shared.toLocaleString() + ', which leaves about ' + Math.max(0, rest).toLocaleString() + ' for breakfast and snacks.') + '</p>';
      if (pl.pace > 0) {
        html += '<p>Pace: about ' + fmtKg(pl.pace) + ' a week.' + (pl.weeksToNotice ? ' You\'d likely notice a difference in about <b>' + pl.weeksToNotice + ' weeks</b> (about ' + fmtKg(pl.noticeKg) + ').' : '') + '</p>';
        if (pl.realistic === false) html += '<div class="tip down">' + esc(f.weeks) + ' weeks would need losing faster than is safe' + (!MALE && f.bf !== 'no' ? ' while breastfeeding' : '') + ', so the plan uses the safe pace instead.</div>';
      }
      pl.msgs.forEach(function (m) { html += '<div class="tip">' + esc(m) + '</div>'; });
      if (f.note) html += '<p class="small muted">This week: ' + esc(f.note) + '</p>';
    }
    html += '<p class="small muted">' + (tr == null ? '' : 'Weight trend over 3 weeks: ' + (Math.abs(tr) < 0.02 ? 'steady' : (tr < 0 ? 'losing ' : 'gaining ') + fmtKg(Math.abs(tr)) + ' a week') + '.') + '</p></div>';
    // weigh-in
    var last = s.weighins.slice(-8).reverse();
    html += '<h2>Weigh in</h2><div class="card"><div class="row"><label class="field" style="max-width:170px">Weight (' + u + ')<input id="wiW" inputmode="decimal"></label><label class="field" style="max-width:190px">Date<input id="wiD" type="date" value="' + td + '" max="' + td + '"></label></div><button class="btn" id="wiSave">Save weigh-in</button>' +
      (last.length ? last.map(function (x) { return '<div class="row small" style="justify-content:space-between;border-bottom:1px solid #eef0f2;padding:6px 0"><span><b>' + esc(niceDate(x.date)) + '</b> · ' + esc(fmtKg(x.kg)) + '</span><button class="btn warn sm" data-wdel="' + x.date + '">Delete</button></div>'; }).join('') : '') + '</div>';
    // goal
    var opt = function (obj, cur) { return Object.keys(obj).map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(typeof obj[k] === 'string' ? obj[k] : obj[k].name) + '</option>'; }).join(''); };
    html += '<h2>Your goal</h2><div class="card">' +
      '<label class="field">Goal<select id="fgGoal"><option value="">Choose one</option>' + opt(FD.GOALS, f.goal) + '</select></label>' +
      '<label class="field">Weeks<input id="fgWeeks" inputmode="numeric" value="' + esc(f.weeks) + '" placeholder="e.g. 12"></label>' +
      '<label class="field">Target (' + u + ')<input id="fgGoalW" inputmode="decimal" value="' + esc(f.goalKg ? Math.round(FD.fromKg(+f.goalKg, u) * 10) / 10 : '') + '"></label>' +
      '<label class="field">Daily activity<select id="fgAct">' + opt(FD.TIERS, f.activity || 'low') + '</select></label>' +
      (MALE ? '<label class="field">Calorie target<input id="fgOwn" inputmode="numeric" value="' + esc(f.own || '') + '" placeholder="e.g. 2800"></label>'
        : '<label class="field">Are you breastfeeding?<select id="fgBf"><option value="">Choose one</option>' + opt(FD.BF, f.bf) + '</select></label>') +
      '<p class="muted small">Uses the height and age in Settings (now: ' + (FD.parseHeight(p.height) ? esc(p.height) : 'no height') + ', ' + (p.age ? esc(p.age) + ' years' : 'no age') + '). Set up for a ' + (MALE ? 'man' : 'woman') + ', 19 or older.</p>' +
      '<button class="btn" id="fgSave">Save goal</button></div>';
    // planner link (Misty only: the planner sizes her share of dinner from these numbers; Drew's app says nothing about it)
    if (!MALE) html +='<h2>Meal planner link</h2><div class="card"><p class="muted small">Sends only your calorie target, usual calories and protein goal to the family meal planner after each weigh-in, never your weight. Drew can send you a setup link that fills in the address.</p>' +
      '<label class="field">Planner link<input id="flU" placeholder="https://script.google.com/macros/s/…/exec" value="' + esc(s.settings.fitUrl) + '"></label>' +
      '<label class="field">Password (only if the planner has one)<input id="flK" type="password" value="' + esc(s.settings.fitKey) + '"></label>' +
      '<div class="row"><button class="btn sec" id="flSave">Save and test</button><button class="btn sec" id="flSend">Send now</button></div><p class="small" id="fitStat">' + esc(f.linkStatus || '') + '</p></div>';
    main.innerHTML = html;
    $('#wiSave').onclick = function () {
      var kg = FD.toKg($('#wiW').value, u), d = $('#wiD').value || td;
      if (!kg || kg < 25 || kg > 250) { toast('Type your weight in ' + u + '.'); return; }
      if (d > td) d = td;
      s.weighins = s.weighins.filter(function (x) { return x.date !== d; }).concat([{ date: d, kg: Math.round(kg * 100) / 100, t: Date.now() }]).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      S.save(); foodWeekly(); if (window.Sync) Sync.push(); sendPlanner(); toast('Weigh-in saved.'); V.food();
    };
    main.onclick = function (e) {
      var d = e.target.getAttribute && e.target.getAttribute('data-wdel'); if (!d) return;
      if (!confirm('Delete this weigh-in?')) return;
      s.weighins = s.weighins.filter(function (x) { return x.date !== d; }); S.save(); if (window.Sync) Sync.push(); sendPlanner(); V.food();
    };
    $('#fgSave').onclick = function () {
      var g = $('#fgGoal').value, bf = MALE ? '' : $('#fgBf').value;
      if (!g || (!MALE && !bf)) { toast(MALE ? 'Please choose what you\'re working toward.' : 'Please answer what you\'re working toward and the breastfeeding question.'); return; }
      var own = MALE ? $('#fgOwn').value.replace(/[,\s]/g, '') : '';
      if (own && !(+own >= 1000 && +own <= 6000)) { toast('Type your own target as calories a day, like 2800, or leave it blank.'); return; }
      var wk = $('#fgWeeks').value.trim(), gw = $('#fgGoalW').value.trim();
      if (wk && !(+wk >= 1 && +wk <= 104)) { toast('Weeks should be a number from 1 to 104, or blank.'); return; }
      var gkg = gw ? FD.toKg(gw, u) : '';
      if (gw && !(gkg > 25 && gkg < 250)) { toast('Type the goal weight in ' + u + ', or leave it blank.'); return; }
      var reset = g !== f.goal || bf !== f.bf || $('#fgAct').value !== f.activity || (MALE && own !== String(f.own || ''));
      Object.assign(f, { goal: g, weeks: wk, goalKg: gkg ? Math.round(gkg * 100) / 100 : '', activity: $('#fgAct').value, bf: bf });
      if (MALE) f.own = own;
      if (reset) { f.adj = 0; f.adjOn = ''; f.note = ''; f.since = td; }
      S.save(); if (window.Sync) Sync.push(); sendPlanner(); toast('Goal saved.'); V.food();
    };
    if (MALE) return;
    $('#flSave').onclick = function () {
      var url = $('#flU').value.trim(), key = $('#flK').value;
      if (url && !FitLink.okUrl(url)) { $('#fitStat').textContent = 'That does not look like the meal planner\'s address (it should end in /exec).'; return; }
      s.settings.fitUrl = url; s.settings.fitKey = key; S.save();
      if (!url) { $('#fitStat').textContent = 'The meal planner link is off.'; return; }
      $('#fitStat').textContent = 'Testing…';
      FitLink.test(url, key).then(function (j) { $('#fitStat').textContent = j && j.ok ? 'Connected. Sending your numbers…' : 'The meal planner said: ' + (j && j.error || 'no answer'); if (j && j.ok) FitLink.send(true); })
        .catch(function () { $('#fitStat').textContent = 'Could not reach the meal planner. Check the address.'; });
    };
    $('#flSend').onclick = function () { $('#fitStat').textContent = 'Sending…'; FitLink.send(true).then(function (ok) { if (!ok && !foodPlan()) $('#fitStat').textContent = 'Set your goal first.'; }); };
  };

  // setup link from Drew: #/link/<planner address>. Saves the address, opens Food and tests the link.
  V.link = function (u) {
    var s = st();
    if (!window.FitLink || !FitLink.okUrl(u || '')) { toast(ME.askAgain); location.replace('#/food'); return; }
    s.settings.fitUrl = u; s.food.linkStatus = 'Testing the meal planner link…'; S.save();
    location.replace('#/food');
    FitLink.test(u, s.settings.fitKey).then(function (j) {
      if (j && j.ok) { FitLink.setStatus(foodPlan() ? 'Connected. Sending your numbers…' : 'Connected. Answer the goal questions below and your numbers go to the meal planner.'); toast('Meal planner linked.'); FitLink.send(true); }
      else FitLink.setStatus('The meal planner said: ' + (j && j.error || 'no answer'));
      S.save();
    }).catch(function () { FitLink.setStatus('Could not reach the meal planner yet. Open the Food page again when you have signal.'); S.save(); });
  };

  // ---------- settings ----------
  V.settings = function () {
    setList(null);
    var s = st(), q = s.eq, p = s.profile, main = $('#main');
    var plates = (q.barbell && q.barbell.plates || []).map(function (x) { return x.w + 'x' + x.pairs; }).join(', ');
    main.innerHTML = '<h1>Settings</h1>' +
      '<h2>About you</h2><div class="grid2"><label class="field">Body weight<input id="sw" inputmode="decimal" value="' + esc(p.weight) + '"></label><label class="field">Height<input id="sh" value="' + esc(p.height) + '"></label><label class="field">Age<input id="sa" inputmode="numeric" value="' + esc(p.age) + '"></label><label class="field">Experience<select id="sx"><option value="new">New to lifting</option><option value="some">Some</option><option value="regular">Lift regularly</option></select></label></div>' +
      '<label class="field" style="max-width:160px">Units<select id="su"><option value="lb">lb</option><option value="kg">kg</option></select></label>' +
      '<h2>Your equipment</h2>' +
      '<label class="field">Dumbbells<input id="ed" value="' + esc((q.dumbbells || []).join(', ')) + '" placeholder="5, 8, 10, 12, 15, 20, 25"></label>' +
      '<div class="grid2"><label class="field">Bar weight<input id="ebb" inputmode="decimal" value="' + esc(q.barbell ? q.barbell.bar : '') + '" placeholder="45"></label><label class="field">Plates<input id="ebp" value="' + esc(plates) + '" placeholder="2.5x1, 5x2, 10x1, 25x1"></label></div>' +
      '<div class="grid2"><label class="field">Machine: lightest<input id="emm" inputmode="decimal" value="' + esc(q.machine ? q.machine.min : '') + '" placeholder="10"></label><label class="field">Machine: step<input id="ems" inputmode="decimal" value="' + esc(q.machine ? q.machine.step : '') + '" placeholder="10"></label>' +
      '<label class="field">Cable: lightest<input id="ecm" inputmode="decimal" value="' + esc(q.cable ? q.cable.min : '') + '" placeholder="5"></label><label class="field">Cable: step<input id="ecs" inputmode="decimal" value="' + esc(q.cable ? q.cable.step : '') + '" placeholder="5"></label></div>' +
      '<label class="field">Single plates<input id="ep" value="' + esc((q.plates || []).join(', ')) + '" placeholder="10, 25"></label>' +
      '<label class="field">Bands<input id="eb" value="' + esc((q.bands || []).join(', ')) + '" placeholder="Yellow, Red, Green, Blue"></label>' +
      '<h2>Screen</h2><label class="field" style="max-width:260px">Width of the left list (wide screens; on a phone the list folds under a button)<select id="lw"><option value="20">20% of the screen</option><option value="30">30%</option><option value="40">40%</option></select></label>' +
      '<button class="btn" id="saveS">Save settings</button>' +
      '<h2>Google Sheet copy</h2><div id="syncBox"></div>' +
      '<h2>Backup</h2><div class="row"><button class="btn sec" id="exp">Save backup</button><label class="btn sec">Load backup<input type="file" id="imp" accept=".json,application/json" hidden></label></div>' +
      '<h2>Safety</h2><p class="safety">Stop if it hurts, and check your form. If you have a health condition or an injury, check with your doctor before starting. This app is a general fitness tool and gives no medical advice. The weight suggestions come from simple, fixed rules, not from a coach or a doctor.</p>' +
      '<details class="fold"><summary><h2>Credits</h2></summary><ul class="small">' +
      '<li>Strength exercise pictures and steps: Everkinetic open exercise data by Greg Priday and contributors (everkinetic.com), licensed CC BY-SA 4.0. Pictures were resized and reduced to 16 shades; names lightly cleaned up. Full license notes are in LICENSES.txt.</li>' +
      '<li>Front and back body map outlines: react-body-highlighter by GV79, MIT License (© 2020 GV79). Hip flexor, IT band and rotator cuff shapes were added for this app.</li>' +
      '<li>Stretch and beginner move drawings, their steps, the muscle descriptions, the 3D body and the weight math: made for this app.</li>' +
      (window.Body3D && Body3D.credit ? '<li>' + esc(Body3D.credit) + '</li>' : '') +
      '<li>Strength estimate: the Epley formula (a long-published public formula).</li></ul><p class="small"><a href="LICENSES.txt">Read the full license notes</a></p></details>' +
      '<h2>Start over</h2><button class="btn warn" id="wipe">Erase ' + esc(S.name()) + '\'s data</button>' +
      '<p class="muted small">Version <span data-app-version></span></p>';
    $('#sx').value = p.experience || 'some'; $('#su').value = units(); $('#lw').value = String(s.settings.listWidth || 20);
    function numOrNull(v) { var n = parseFloat(v); return n > 0 ? n : null; }
    $('#saveS').onclick = function () {
      Object.assign(p, { weight: $('#sw').value.trim(), height: $('#sh').value.trim(), age: $('#sa').value.trim(), experience: $('#sx').value });
      s.settings.units = $('#su').value; s.settings.listWidth = +$('#lw').value;
      q.dumbbells = nums($('#ed').value); q.plates = nums($('#ep').value);
      q.bands = $('#eb').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      var bar = numOrNull($('#ebb').value);
      q.barbell = bar ? { bar: bar, plates: $('#ebp').value.split(',').map(function (x) { var m = x.trim().match(/^([\d.]+)\s*[x×*]\s*(\d+)$/i) || x.trim().match(/^([\d.]+)$/); return m ? { w: parseFloat(m[1]), pairs: m[2] ? +m[2] : 1 } : null; }).filter(function (x) { return x && x.w > 0; }) } : null;
      var mm = numOrNull($('#emm').value), ms = numOrNull($('#ems').value), cm = numOrNull($('#ecm').value), cs = numOrNull($('#ecs').value);
      q.machine = mm || ms ? { min: mm || ms, step: ms || mm } : null;
      q.cable = cm || cs ? { min: cm || cs, step: cs || cm } : null;
      S.save(); setWidth(); toast('Settings saved.');
    };
    $('#exp').onclick = function () {
      var blob = new Blob([JSON.stringify(st(), null, 1)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'workouts-backup-' + S.who() + '-' + today() + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    };
    $('#imp').onchange = function () {
      var f = this.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () {
        var o; try { o = JSON.parse(rd.result); } catch (e) { alert('That file is not a backup from this app.'); return; }
        if (!S.validate(o)) { alert('That file is not a backup from this app.'); return; }
        if (!confirm('Replace everything in ' + S.name() + '\'s profile with this backup (' + o.logs.length + ' entries)?')) return;
        S.replace(o); toast('Backup loaded.'); route();
      }; rd.readAsText(f);
    };
    $('#wipe').onclick = function () { if (confirm('Erase all of ' + S.name() + '\'s workouts, plans and settings on this phone? This cannot be undone unless you saved a backup.') && confirm('Are you sure?')) { S.reset(); route(); } };
    if (window.Sync) Sync.renderSettings($('#syncBox')); else $('#syncBox').innerHTML = '<p class="muted small">Not available.</p>';
  };

  // ---------- Dobby: chat with the helper on the family PC (dobby.js does the work) ----------
  // Meals and Budget tabs: the same meal planner and budget page (same Budget sheet data, nothing built twice), opened inside the app
  // in Dobby's colors. The web address is the meal planner link already saved on this phone (Food page setup), never in this public code.
  function plannerUrl() { return st().settings.fitUrl || ''; }
  var fr = null;   // the frame showing now: { el, which, sec, url, at, ready, src, origin, dirty, t }
  function okSec(which, sec) { return secOf(which, sec) ? sec : SECS[which].def; }
  function tabPage(which, sec) {
    setList(null);
    sec = okSec(which, sec);
    var u = plannerUrl(), name = secOf(which, sec)[2];
    var f = $('#tabF');
    if (f && fr && fr.el === f) { goSec(which, sec); return; }
    fr = null;
    if (!u || !window.FitLink || !FitLink.okUrl(u)) {
      $('#main').innerHTML = '<div class="tabwrap"><div class="card tabmiss"><h2>' + name + '</h2><p>' + esc(ME.tabMiss) + '</p>' +
        '<label class="field">Planner link<input id="tabU" placeholder="https://script.google.com/macros/s/…/exec"></label><button type="button" id="tabSave">Save</button></div></div>';
      $('#tabSave').onclick = function () { var v = $('#tabU').value.trim(); if (!window.FitLink || !FitLink.okUrl(v)) { toast('That is not a meal planner link.'); return; } st().settings.fitUrl = v; S.save(); route(); };
      return;
    }
    $('#main').innerHTML = '<div class="tabwrap"><div class="tabload" id="tabLoad">Dobby is opening ' + esc(name) + '…</div><iframe class="tabframe" id="tabF"></iframe></div>';
    fr = { el: $('#tabF'), url: u };
    loadSec(which, sec);
    $('#tabF').onload = function () { var l = $('#tabLoad'); if (l) l.remove(); };
  }
  // &t= is the open time: the frame is loaded again (new t) each time the app opens or comes back, so the planner shows fresh numbers.
  function loadSec(which, sec) {
    clearTimeout(fr.t);
    fr.which = which; fr.sec = sec; fr.at = Date.now(); fr.ready = fr.dirty = false; fr.src = null;
    fr.el.title = secOf(which, sec)[2];
    // frame.html (our own page) fetches the planner with no Google sign-ins, which is what breaks a direct script.google.com frame
    fr.el.src = 'frame.html?embed=1&tab=' + which + '&sec=' + sec + '&tod=' + tod() + (ME.who === 'drew' ? '&skin=drew' : '') + '&t=' + fr.at + '#u=' + encodeURIComponent(fr.url);
    stamp(fr.at); watchFrame();
  }
  // No 'ready' from the planner in 30 s (or no signal): a plain line and Try again, never an endless wait.
  function watchFrame() {
    var me = fr; clearTimeout(me.err); frameOk();
    var fail = function () {
      if (fr !== me || me.ready || !document.contains(me.el) || $('#tabFail')) return;
      var l = $('#tabLoad'); if (l) l.remove();
      me.el.parentNode.insertAdjacentHTML('beforeend', '<div class="tabfail" id="tabFail"><p>Can\'t connect</p><button type="button">Try again</button></div>');
      $('#tabFail button').onclick = function () { loadSec(me.which, me.sec); };
    };
    if (!navigator.onLine) fail(); else me.err = setTimeout(fail, 30000);
  }
  function frameOk() { var f = $('#tabFail'); if (f) f.remove(); }
  // Small "when was this loaded" line, same spot on every page (CSS hides it where it does not belong).
  function stamp(at) {
    var el = $('#loadedAt');
    if (!el) { el = document.createElement('div'); el.id = 'loadedAt'; document.body.appendChild(el); }
    el.textContent = 'Loaded ' + new Date(at || Date.now()).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  // Another section: ask the open frame to switch. It answers {dobby:'sec'}; no answer in 1.5 s: load it fresh.
  function goSec(which, sec) {
    if (fr.which === which && fr.sec === sec) return;
    if (!fr.ready) return loadSec(which, sec);
    var me = fr; clearTimeout(fr.t);
    fr.want = which + '/' + sec;
    try { fr.src.postMessage({ dobby: 'go', tab: which, sec: sec }, fr.origin); } catch (e) { return loadSec(which, sec); }
    fr.t = setTimeout(function () { if (fr === me && document.contains(me.el)) loadSec(which, sec); }, 1500);
  }
  // Only the planner frame may talk to the app, and only with these words: ready, sec, dirty.
  window.addEventListener('message', function (e) {
    var d = e.data, f = $('#tabF'), w = e.source, i;
    if (!f || !fr || fr.el !== f || !d || typeof d !== 'object' || !/^(ready|sec|dirty)$/.test(d.dobby)) return;
    if (e.origin !== location.origin) return;
    for (i = 0; i < 5 && w && w !== f.contentWindow; i++) { if (w === w.parent) return; w = w.parent; }   // Google wraps the page in frames of its own
    if (w !== f.contentWindow) return;
    if (d.dobby === 'dirty') { fr.dirty = !!d.on; return; }
    if (!secOf(d.tab, d.sec)) return;
    if (d.dobby === 'ready') { fr.ready = true; fr.src = e.source; fr.origin = e.origin; clearTimeout(fr.err); frameOk(); }
    else if (fr.want && fr.want !== d.tab + '/' + d.sec) return;   // an older answer: a newer switch is on its way
    clearTimeout(fr.t); fr.want = '';
    if (fr.which === d.tab && fr.sec === d.sec && location.hash === '#/' + d.tab + '/' + d.sec) return;
    fr.which = d.tab; fr.sec = d.sec; fr.el.title = secOf(d.tab, d.sec)[2];
    history.replaceState(null, '', '#/' + d.tab + '/' + d.sec);
    renderRail(d.tab + '/' + d.sec);
  });
  V.meals = function (sec) { tabPage('meals', sec); };
  V.budget = function (sec) { tabPage('budget', sec); };
  if (JOBS) {   // the job box pages (jobs-page.js)
    V.jobs = function (id) { setList(null); DobbyJobs.page(id); };
    if (ME.jobs) {   // writing a new job and answering one are Drew's only
      V['new'] = function () { setList(null); DobbyJobs.newPage(); };
      V.answer = function (id, say) { setList(null); DobbyJobs.answer(id, say); };
    }
  }
  // Dobby's colors follow the phone's clock: morning 5-11, noon 11-17, night 17-23, midnight 23-5.
  function tod() { var h = new Date().getHours(); return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'noon' : h >= 17 && h < 23 ? 'night' : 'midnight'; }
  function setTod() { var t = tod(); if (document.documentElement.dataset.tod !== t) document.documentElement.dataset.tod = t; }
  setTod(); setInterval(setTod, 300000);
  window.DobbyTod = tod;
  V.dobby = function () { setList(null); if (window.DobbyPage) DobbyPage.render($('#main'), toast); else { $('#main').innerHTML = '<div class="empty"><p>Can\'t connect</p><button type="button" class="btn">Try again</button></div>'; $('#main button').onclick = function () { location.reload(); }; } };
  // install link: #/key/<key> links this phone to Dobby, then opens the Dobby page
  V.key = function (k) { if (window.DobbyPage && /^[A-Za-z0-9_-]{40,}$/.test(k || '')) { DobbyPage.link(k); toast('Linked to Dobby.'); } location.replace('#/dobby'); };

  // ---------- Health: Workout log (hlog.js) and Measurements (measure.js) ----------
  V.hlog = function (a, b, c) { setList(null); HLog.render(a, b, c, { BY: BY, ALL: ALL, onLeave: onLeave, mountExercise: mountExercise, picsHTML: picsHTML }); };
  V.measure = function () { setList(null); Measure.render(); };

  // ---------- router ----------
  function go(h) { location.hash = '#/' + h; }
  function route() {
    cleanups.splice(0).forEach(function (f) { try { f(); } catch (e) {} });
    closeSheet(); $('#main').onclick = null; $('#main').oninput = null; $('#main').onchange = null;
    $('#app').classList.remove('picking');
    var home = EMB ? 'hlog' : 'dobby';
    var parts = (location.hash.replace(/^#\/?/, '') || home).split('/').map(decodeURIComponent);
    var v = parts[0];
    if (v === 'workout' || (EMB && /^(dobby|meals|budget|key|link)$/.test(v))) { v = home; parts = [home]; }
    var railKey = { group: 'body', area: 'quick', log: 'today', 'do': 'today', add: 'today', link: 'food', key: 'dobby', 'new': 'jobs', answer: 'jobs' }[v] || v;
    if (!V[v] || (railKey === 'jobs' && !DobbyLink.key())) { v = home; railKey = home; parts = [home]; }
    if (SECS[v]) {   // a bare or unknown section opens the tab's first page, and the address says so
      railKey = v + '/' + okSec(v, parts[1]);
      if (parts[1] !== okSec(v, parts[1])) { parts[1] = okSec(v, parts[1]); history.replaceState(null, '', '#/' + railKey); }
    }
    var kept = !!(SECS[v] && $('#tabF'));   // switching sections inside the open planner frame
    $('#app').classList.toggle('dobbymode', railKey === 'dobby' || railKey === 'jobs');
    $('#app').classList.toggle('jobsmode', railKey === 'jobs');
    if (railKey !== 'dobby') $('#app').classList.remove('elfon');
    $('#app').classList.toggle('tabmode', v === 'meals' || v === 'budget');
    setTod();
    $('#app').classList.remove('navopen');
    renderRail(railKey);
    if (!kept) stamp();
    V[v](parts[1], parts[2], parts[3]);
    $('#main').scrollTop = 0;
    // slide the new page in (CSS keyframe on transform/opacity; not View Transitions, which swallow taps)
    if (kept) return;
    var mn = $('#main'); mn.classList.remove('enter'); void mn.offsetWidth; mn.classList.add('enter');
  }
  // short buzz on Android when a page or tab is picked (no-op elsewhere)
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {} }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#rail a, .navbtn, .listbtn')) buzz(); }, true);
  // Esc closes the open sheet or menu (never while typing)
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return;
    if (!$('#sheet').hidden) closeSheet(); else $('#app').classList.remove('navopen', 'listopen', 'menu');
  });
  $('#main').addEventListener('animationend', function (e) { if (e.target === this) this.classList.remove('enter'); });
  // Health pages: round elf-face button bottom right (where the thumb sits for backspace) goes back to the Dobby chat.
  if (!EMB) (function () {
    var HEAD = ['........CP......', '......CCCC......', '.....CCCCCC.....', 's...SSSSSSSS...s', 'ss.SSSSSSSSSS.ss', '.sSSSWWSSWWSSSs.', '..sSSWKSSWKSSs..', '....SSSSSSSS....', '.....SSmmSS.....', '......SSSS......'];
    var PAL = { C: '#d0562a', P: '#ffd84a', S: '#9cc97a', s: '#6f9d55', W: '#f4f4f4', K: '#1a1a1a', m: '#7a2b2b' };
    var r = '';
    HEAD.forEach(function (row, y) { row.split('').forEach(function (ch, x) { if (PAL[ch]) r += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02" fill="' + PAL[ch] + '"/>'; }); });
    var b = document.createElement('a');
    b.id = 'elfBtn'; b.href = '#/dobby'; b.setAttribute('aria-label', 'Back to Dobby'); b.title = 'Back to Dobby';
    b.innerHTML = '<svg viewBox="0 -2 16 14" width="38" height="33" aria-hidden="true" shape-rendering="crispEdges">' + r + '</svg>';
    b.addEventListener('click', buzz);
    document.body.appendChild(b);
    // keep it off the keyboard: hide while she types in a box
    function typing(el) { return el && (/^(TEXTAREA|SELECT)$/.test(el.tagName) || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|color|file)$/.test(el.type))); }
    document.addEventListener('focusin', function (e) { document.body.classList.toggle('typing', typing(e.target)); });
    document.addEventListener('focusout', function () { setTimeout(function () { document.body.classList.toggle('typing', typing(document.activeElement)); }, 50); });
  })();
  // tap outside the open Dobby menu closes it
  document.addEventListener('click', function (e) { var a = $('#app'); if (a.classList.contains('dobbymode') && a.classList.contains('navopen') && !e.target.closest('#rail')) a.classList.remove('navopen'); });
  // Chrome "Desktop site" on a phone lays the page out about 980 px wide and ignores the viewport tag: everything came out
  // under half size. Scale the page back to phone size and use the phone layout rules. --z corrects viewport units in app.css.
  var rules = [];
  [].forEach.call(document.styleSheets, function (sh) {
    try { [].forEach.call(sh.cssRules, function (r) { var m = r.media && /(min|max)-width:\s*\d+px/.exec(r.media.mediaText); if (m) rules.push([r, r.media.mediaText, m[1] === 'max']); }); } catch (e) { }
  });
  function deskFit() {
    var root = document.documentElement, sw = screen.width, z = navigator.maxTouchPoints > 0 && sw < 600 && innerWidth > sw * 1.4 ? innerWidth / sw : 1;
    root.style.zoom = z === 1 ? '' : z;
    if (z === 1) root.style.removeProperty('--z'); else root.style.setProperty('--z', z);
    rules.forEach(function (x) { var want = z === 1 ? x[1] : x[2] ? 'all' : 'not all'; if (x[0].media.mediaText !== want) x[0].media.mediaText = want; });
  }
  deskFit();
  window.addEventListener('resize', deskFit);
  window.addEventListener('hashchange', route);
  setWidth();
  // An embedding Dobby passes the meal planner address as ?fit=...: keep it in the settings, then drop it from the address.
  if (EMB) {
    try {
      var qs = new URLSearchParams(location.search), fu = qs.get('fit');
      if (fu !== null) {
        if (window.FitLink && FitLink.okUrl(fu)) { st().settings.fitUrl = fu; S.save(); }
        qs.delete('fit'); var rest = qs.toString();
        history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
      }
    } catch (e) {}
  }
  window.App = { route: route, BY: BY, toast: toast };   // before the first route: jobs.js and jobs-page.js use it
  route();
  // One line in the planner sheet's Opens tab per app open: which app, its version (the sheet adds the time). Nothing in the background.
  var loggedAt = 0;
  function logOpen() {
    var u = plannerUrl();
    if (EMB || !u || !window.FitLink || !FitLink.okUrl(u) || Date.now() - loggedAt < 60000 || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
    loggedAt = Date.now();
    fetch(u, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'rpc', fn: 'logOpen', args: [{ who: ME.who, version: window.APP_VERSION || '' }] }) }).catch(function () { loggedAt = 0; });
  }
  // Each time the app opens or comes back: send today's number to the meal planner, and show the Meals tab fresh.
  function onOpen() {
    logOpen();
    if (window.FitLink) FitLink.send(true);
    var f = $('#tabF'); if (f && fr && fr.el === f && !fr.dirty && Date.now() - fr.at > 5000) loadSec(fr.which, fr.sec);   // unsaved edits stay put
  }
  onOpen();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) onOpen(); });
  if (!EMB && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
