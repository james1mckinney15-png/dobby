// Drew's app only (not synced): Back button bottom left, and the Dobby button with its elf head and wheel.
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {} }

  // ---------- Back: to the screen he came from ----------
  // Each history entry carries its depth, so going A, B, A and then Back returns to B. The app's replaceState(null) keeps it.
  var put = history.replaceState.bind(history);
  history.replaceState = function (s, title, url) { return put(s == null ? history.state : s, title, url); };
  var depth = (history.state && history.state.dd) || 0;
  put({ dd: depth }, '');
  var back = document.createElement('button');
  back.type = 'button'; back.id = 'backBtn'; back.setAttribute('aria-label', 'Back');
  back.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  back.addEventListener('click', function () { buzz(); if (depth > 0) history.back(); else location.hash = '#/dobby'; });
  document.body.appendChild(back);
  window.addEventListener('hashchange', function () {
    if (history.state && typeof history.state.dd === 'number') depth = history.state.dd; else put({ dd: ++depth }, '');
    shut();
  });

  // ---------- the Dobby button: handyman elf head and ears (tools/elf-handyman-v4.svg) ----------
  var elf = $('#elfBtn');
  if (!elf) return;
  elf.innerHTML = window.ME.icon.replace('width="1.7em" height="0.7em"', 'width="50" height="21"');
  elf.setAttribute('draggable', 'false');

  // ---------- wheel: tap goes to the castle; hold or swipe the button opens a quarter circle, 3 showing, drag to turn ----------
  var ALL = {
    meals: ['#/meals/meals', '🥘', 'Meals'], list: ['#/meals/list', '🛒', 'Shopping'], food: ['#/meals/food', '📒', 'Food'],
    budget: ['#/budget/home', '🏠', 'Budget'], alerts: ['#/budget/alerts', '🔔', 'Alerts'], charges: ['#/budget/charges', '🧾', 'Charges'],
    sort: ['#/budget/new', '🏷️', 'Sort'], save: ['#/budget/save', '🐷', 'Savings'], workout: ['#/hlog', '📖', 'Workout'],
    weight: ['#/measure', '⚖️', 'Weight'], jobs: ['#/jobs', '📜', 'Jobs'], job: ['#/new', '✍️', 'New']
  };
  var SETS = {
    meals: ['list', 'food', 'meals', 'budget', 'workout', 'alerts', 'jobs'],
    budget: ['alerts', 'charges', 'sort', 'save', 'budget', 'meals', 'jobs', 'workout'],
    jobs: ['job', 'jobs', 'meals', 'budget', 'workout', 'alerts'],
    health: ['weight', 'workout', 'meals', 'food', 'list', 'budget', 'jobs']
  };
  function items() {
    var h = location.hash, at = h.replace(/^#\/?/, '').split('/')[0];
    var set = SETS[at] || (at === 'new' || at === 'answer' ? SETS.jobs : SETS.health);
    return set.map(function (k) { return ALL[k]; }).filter(function (i) {
      return !(h === i[0] || h.indexOf(i[0] + '/') === 0);   // not the screen already showing
    });
  }
  var wheel = document.createElement('div'); wheel.id = 'wheel'; wheel.hidden = true; document.body.appendChild(wheel);
  var R = 112, list = [], off = 0, drag = null, hold = 0, press = null, ate = false;
  function lay() {
    var n = list.length, c = elf.getBoundingClientRect(), z = +getComputedStyle(document.documentElement).zoom || 1;
    var cx = (c.left + c.width / 2) / z, cy = (c.top + c.height / 2) / z;
    Array.prototype.forEach.call(wheel.children, function (el, i) {
      var k = ((i - off) % n + n) % n; if (k > n - 1) k -= n;          // k: 0, 1, 2 show
      var seen = k > -0.5 && k < 2.5, a = Math.max(-1, Math.min(3, k)) * Math.PI / 4;
      el.style.left = (cx - R * Math.cos(a)) + 'px'; el.style.top = (cy - R * Math.sin(a)) + 'px';
      el.style.opacity = seen ? 1 : 0; el.style.visibility = seen ? 'visible' : 'hidden';
    });
  }
  function open() {
    list = items(); off = 0;
    wheel.innerHTML = list.map(function (i) { return '<a href="' + i[0] + '"><i aria-hidden="true">' + i[1] + '</i><span>' + i[2] + '</span></a>'; }).join('');
    wheel.hidden = false; lay(); buzz();
  }
  function shut() { wheel.hidden = true; drag = null; clearTimeout(hold); }
  elf.addEventListener('pointerdown', function (e) {
    ate = false; press = { x: e.clientX, y: e.clientY };
    try { elf.setPointerCapture(e.pointerId); } catch (x) {}
    clearTimeout(hold); if (wheel.hidden) hold = setTimeout(function () { if (press) { ate = true; open(); } }, 300);
  });
  elf.addEventListener('pointermove', function (e) {
    if (!press) return;
    var dx = e.clientX - press.x, dy = e.clientY - press.y;
    if (wheel.hidden && Math.abs(dx) + Math.abs(dy) > 14) { clearTimeout(hold); ate = true; open(); press = { x: e.clientX, y: e.clientY }; return; }
    if (!wheel.hidden && list.length > 3 && Math.abs(dy - dx) > 12) { ate = true; off = Math.round((dy - dx) / 60); lay(); }
  });
  function up() { press = null; clearTimeout(hold); }
  elf.addEventListener('pointerup', up);
  elf.addEventListener('pointercancel', up);
  elf.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  elf.addEventListener('click', function (e) { if (ate) { e.preventDefault(); ate = false; } else shut(); });
  wheel.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, o: off, moved: false }; });
  document.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var d = (e.clientY - drag.y) - (e.clientX - drag.x);
    if (Math.abs(d) > 12) drag.moved = true;
    if (drag.moved && list.length > 3) { off = drag.o + Math.round(d / 60); lay(); }
  });
  document.addEventListener('pointerup', function () { if (drag) { var m = drag.moved; drag = null; if (m) { wheel.dataset.moved = '1'; setTimeout(function () { delete wheel.dataset.moved; }, 0); } } });
  wheel.addEventListener('click', function (e) { if (wheel.dataset.moved) { e.preventDefault(); return; } if (e.target.closest('a')) buzz(); shut(); });   // a tap beside the bubbles closes
  wheel.addEventListener('dragstart', function (e) { e.preventDefault(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  window.addEventListener('resize', shut);
})();
