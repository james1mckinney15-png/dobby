// plan.js: Drew's dated home plan inside Health (his app only; me.js loads it, the sync tool leaves it alone).
// #/hlog = today's plan, #/hlog/plan/<date>, #/hlog/history, #/hlog/safety, #/hlog/cal = the old calendar.
// Data: plan-data.js (tools/plan-import.mjs writes it). Done / Skipped live apart, by date, so an import never touches them.
(function () {
  'use strict';
  var P = window.PLAN, H = window.HLog, KEY = 'dobby-plan-marks';
  if (!P || !H || !P.days.length) return;
  var BY = {}, DATES = P.days.map(function (d) { BY[d.date] = d; return d.date; });
  var WORD = { done: 'Done', skip: 'Skipped' };
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function marks() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function nice(iso) { return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
  // today's day; before the plan starts the first one, after it ends the last one
  function current() {
    var td = window.Engine.isoDay(Date.now());
    return DATES.filter(function (d) { return d >= td; })[0] || DATES[DATES.length - 1];
  }
  function page(html) { var m = $('#main'); m.innerHTML = '<div class="hl pl">' + html + '</div>'; return m; }
  function bar() { return '<div class="pl-bar"><a class="hl-btn" href="#/hlog/cal">Calendar</a><a class="hl-btn" href="#/hlog/history">History</a><a class="hl-btn" href="#/hlog/safety">Safety</a></div>'; }
  function arrow(iso, sign, label) { return iso ? '<a class="hl-btn" href="#/hlog/plan/' + iso + '" aria-label="' + label + '">' + sign + '</a>' : '<span class="pl-gap"></span>'; }

  function plan(iso) {
    var i = DATES.indexOf(iso);
    if (i < 0) { iso = current(); i = DATES.indexOf(iso); }
    var d = BY[iso], mark = (marks()[iso] || {}).s, td = window.Engine.isoDay(Date.now());
    var when = iso === td ? 'Today' : (td < DATES[0] && i === 0 ? 'Starts' : '');
    var m = page(bar() +
      '<div class="pl-head">' + arrow(DATES[i - 1], '‹', 'Previous day') + '<h1>' + (when ? when + ' · ' : '') + esc(nice(iso)) + '</h1>' + arrow(DATES[i + 1], '›', 'Next day') + '</div>' +
      '<p class="pl-title"><b>' + esc(d.title) + '</b><span>Day ' + (i + 1) + ' · ' + esc(d.est_minutes) + ' min</span></p>' +
      d.exercises.map(function (x, n) {
        return '<details class="pl-ex"><summary><span class="pl-n">' + (n + 1) + '</span><span class="pl-name">' + esc(x.exercise) + '<small>' + esc(x.sets) + ' × ' + esc(x.reps_or_seconds) + '</small></span></summary>' +
          '<p>' + esc(x.how_to) + '</p><p><b>Easier:</b> ' + esc(x.easier) + '</p><p><b>Harder:</b> ' + esc(x.harder) + '</p></details>';
      }).join('') +
      '<div class="pl-mark">' + ['done', 'skip'].map(function (s) {
        return '<button type="button" data-s="' + s + '" class="' + (mark === s ? 'on' : '') + '" aria-pressed="' + (mark === s) + '">' + WORD[s] + '</button>';
      }).join('') + '</div>');
    m.onclick = function (e) {
      var b = e.target.closest('button[data-s]'); if (!b) return;
      var all = marks(), s = b.getAttribute('data-s');
      if ((all[iso] || {}).s === s) delete all[iso]; else all[iso] = { s: s, t: Date.now() };   // a second tap takes it back
      localStorage.setItem(KEY, JSON.stringify(all));
      var top = m.scrollTop; plan(iso); m.scrollTop = top;
    };
  }

  function history() {
    var all = marks(), list = Object.keys(all).sort().reverse();
    page(bar() + '<div class="pl-head"><a class="hl-btn" href="#/hlog" aria-label="Today">‹</a><h1>History</h1><span class="pl-gap"></span></div>' +
      (list.length ? list.map(function (iso) {
        return '<a class="pl-row" href="#/hlog/plan/' + iso + '"><span>' + esc(nice(iso)) + '<small>' + esc(BY[iso] ? BY[iso].title : '') + '</small></span><b>' + WORD[all[iso].s] + '</b></a>';
      }).join('') : '<p>Nothing yet</p>'));
  }

  function lines(list) { return list.map(function (l) { return l.li ? '<li>' + esc(l.li) + '</li>' : '<p>' + esc(l.p) + '</p>'; }).join('').replace(/(<li>.*?<\/li>)+/g, '<ul>$&</ul>'); }
  function safety() {
    page('<div class="pl-head"><a class="hl-btn" href="#/hlog" aria-label="Today">‹</a><h1>Safety</h1><span class="pl-gap"></span></div><div class="pl-safe">' + lines(P.safety) + '<div id="plMine"></div></div>');
    // the lines about him are not readable in the public copy: they open with this phone's pairing key
    var k = localStorage.getItem(window.ME.K.key);
    if (!P.sealed || !k || !window.DobbyWire) return;
    window.DobbyWire.open(k).then(function (w) { return window.DobbyWire.unseal(w, P.sealed, 1e14); }).then(function (o) {
      var at = $('#plMine'); if (o && at) at.innerHTML = lines(o.lines);
    }).catch(function () {});
  }

  var old = H.render;
  H.render = function (a, b, c, helpers) {
    // leaving a hlog screen already dropped its month swipe, so the plan's own pages need nothing from hlog
    if (a === 'history') history();
    else if (a === 'safety') safety();
    else if (!a || a === 'plan') plan(b);
    else { old(a, b, c, helpers); decorate(); }   // 'cal' is not a hlog name, so it draws the calendar
  };

  // On hlog's own screens: its Calendar links go to the calendar, plan days carry their mark, a date links to its plan.
  function decorate() {
    var main = $('#main'), all = marks();
    main.querySelectorAll('a[href="#/hlog"]').forEach(function (x) { x.setAttribute('href', '#/hlog/cal'); });
    main.querySelectorAll('.hl-cal a.hl-d').forEach(function (x) {
      var iso = x.getAttribute('href').split('/').pop(), s = (all[iso] || {}).s;
      if (!BY[iso] || x.dataset.pl) return;
      x.dataset.pl = '1'; x.classList.add(s ? 'pl-' + s : 'dot');
      x.setAttribute('href', '#/hlog/plan/' + iso);
      x.setAttribute('aria-label', nice(iso) + ', ' + (s ? WORD[s].toLowerCase() : 'planned'));
      if (s) x.querySelector('i').textContent = s === 'done' ? '✓' : '–';
    });
  }

  var css = document.createElement('style');
  css.textContent =
    '.pl-bar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}' +
    '.pl-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 4px;text-align:center;text-wrap:balance}.pl-gap{width:44px}' +
    '.pl-title{display:flex;flex-direction:column;text-align:center;margin:4px 0 10px;font-size:16px}.pl-title span{color:var(--muted);font-size:14px}' +
    '.pl-ex{background:var(--card);border:1px solid var(--line);border-radius:12px;margin:6px 0;padding:0 12px}.pl-ex summary{display:flex;align-items:center;gap:10px;min-height:56px;cursor:pointer;list-style:none}' +
    '.pl-ex summary::-webkit-details-marker{display:none}.pl-ex summary::after{content:"▾";margin-left:auto;color:var(--muted)}.pl-ex[open] summary::after{content:"▴"}' +
    '.pl-n{color:var(--muted);min-width:18px}.pl-name{display:flex;flex-direction:column;font-weight:600;font-size:16px;padding:6px 0}.pl-name small{font-weight:400;font-size:15px;color:var(--muted)}.pl-ex p{margin:6px 0 10px;font-size:15px;line-height:1.4}' +
    '.pl-mark{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0 4px}.pl-mark button{min-height:56px;border-radius:14px;border:2px solid var(--line);background:var(--card);color:var(--text);font-family:inherit;font-size:18px;font-weight:700}' +
    '.pl-mark button[data-s=done].on{background:var(--good);border-color:var(--good);color:#fff}.pl-mark button[data-s=skip].on{background:#5f6b76;border-color:#5f6b76;color:#fff}' +
    '#app .pl .pl-row{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:56px;padding:6px 12px;margin:6px 0;background:var(--card);border:1px solid var(--line);border-radius:12px}.pl-row span{display:flex;flex-direction:column}.pl-row small{color:var(--muted);font-size:14px}' +
    '.pl-safe{font-size:16px;line-height:1.45}.pl-safe li{margin:6px 0}';
  document.head.appendChild(css);

  // the calendar redraws itself on a month change
  new MutationObserver(function () { if ($('#main .hl-cal')) decorate(); }).observe($('#main'), { childList: true });
  if (/^#\/hlog/.test(location.hash)) window.App.route();
})();
