// Photos to Dobby (Misty's Dobby only): a Photo button by the message box, small previews, sending in small sealed parts,
// and the "check the sets Dobby read" card. Nothing goes into the workout log until Yes, and old logs are never changed.
(function () {
  'use strict';
  if (!window.ME || ME.who !== 'misty') return;
  var MAX = 4, PART = 8000, LIMIT = 70000, GAP = 3200;   // the relay takes 20 posts a minute and 12,000 characters a post
  var H = null, ec = null, picked = [], sending = null, sent = {}, lastPost = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function many(n) { return n === 1 ? '1 photo' : n + ' photos'; }

  var CSS = '.elc-bar .ph-btn{background:#6b5a8e;font:600 12px system-ui,sans-serif}' +
    '.ph-row{flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;background:#241c32;color:#e8e0f8;font:14px/1.3 system-ui,sans-serif}' +
    '.ph-row[hidden]{display:none}.ph-t{position:relative}.ph-t img{display:block;width:56px;height:56px;object-fit:cover;border-radius:8px}' +
    '.ph-row .ph-t button{position:absolute;top:-6px;right:-6px;width:24px;height:24px;padding:0;border:0;border-radius:50%;background:#c0392b;color:#fff;font-size:12px}' +
    '.ph-row .ph-pick{border:0;border-radius:10px;padding:10px 14px;background:#2f7d5b;color:#fff;font:600 14px system-ui,sans-serif}' +
    '.elc-hb .m img.ph-s{width:72px;height:72px;object-fit:cover;border-radius:8px;margin:4px 4px 0 0}' +
    '.ph-card .ph-ex{margin-top:8px}.ph-card .ph-set{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:14px}' +
    '.ph-card .ph-set input{width:64px;min-width:0;box-sizing:border-box;padding:6px;border:1px solid #c9b98f;border-radius:8px;font:16px system-ui,sans-serif;background:#fff;color:#20180f}' +
    '.ph-card input.ph-date{display:block;margin-top:4px;padding:6px;border:1px solid #c9b98f;border-radius:8px;font:16px system-ui,sans-serif;background:#fff;color:#20180f}';

  // ---------- picking ----------
  function shrink(file) {
    return new Promise(function (ok, no) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error('not a picture')); };
      img.onload = function () {
        URL.revokeObjectURL(url);
        function draw(side, q) {
          var k = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          return c.toDataURL('image/jpeg', q);
        }
        var tries = [[1200, 0.7], [1200, 0.55], [1200, 0.45], [1000, 0.45], [800, 0.45], [640, 0.4]], u = '';
        for (var i = 0; i < tries.length; i++) { u = draw(tries[i][0], tries[i][1]); if ((u.length - 23) * 0.75 <= LIMIT) break; }
        ok({ data: u.slice(u.indexOf(',') + 1), thumb: draw(96, 0.6) });
      };
      img.src = url;
    });
  }
  function add(files) {
    var list = Array.prototype.slice.call(files || []);
    if (picked.length + list.length > MAX) H.toast('Up to ' + MAX + ' photos at a time, Miss Misty.');
    list.slice(0, Math.max(0, MAX - picked.length)).reduce(function (p, f) {
      return p.then(function () { return shrink(f).then(function (x) { if (picked.length < MAX) { picked.push(x); row(); } }, function () { H.toast('That one is not a picture Dobby can open.'); }); });
    }, Promise.resolve());
  }
  var menu = false, status = '';
  function row() {
    if (!ec) return;
    var r = ec.root.querySelector('.ph-row'); if (!r) return;
    var h = picked.map(function (p, i) { return '<span class="ph-t"><img src="' + p.thumb + '" alt="Photo ' + (i + 1) + '"><button type="button" data-phx="' + i + '" aria-label="Remove photo ' + (i + 1) + '">✕</button></span>'; }).join('');
    if (menu) h += '<button type="button" class="ph-pick" data-ph="cam">Take a photo</button><button type="button" class="ph-pick" data-ph="lib">My pictures</button>';
    if (status) h += '<span class="ph-st" role="status">' + esc(status) + '</span>';
    r.innerHTML = h; r.hidden = !h; ec.layout();
  }

  // ---------- sending ----------
  function post(o) {
    var left = 3;
    function go() {
      return sleep(Math.max(0, lastPost + GAP - Date.now())).then(function () {
        lastPost = Date.now();
        return DobbyLink.send(Object.assign({}, o)).catch(function (e) { if (--left <= 0) throw e; return sleep(10000).then(go); });
      });
    }
    return go();
  }
  function parts(batch, only) {
    var list = [];
    batch.photos.forEach(function (p) {
      var n = Math.ceil(p.data.length / PART), want = only ? only[p.pid] : true;
      if (!want) return;
      for (var i = 0; i < n; i++) if (want === true || want.indexOf(i) >= 0) list.push({ t: 'photo', pid: p.pid, i: i, n: n, d: p.data.slice(i * PART, (i + 1) * PART) });
    });
    return list;
  }
  function deliver(batch, only) {
    var list = parts(batch, only), done = 0;
    sending = batch;
    function say() { status = 'Sending ' + many(batch.photos.length) + '… ' + Math.round(100 * done / (list.length + 1)) + '% (keep Dobby open)'; row(); }
    say();
    return list.reduce(function (p, o) { return p.then(function () { return post(o).then(function () { done++; say(); }); }); }, Promise.resolve())
      .then(function () { return post({ t: 'photos', pids: batch.photos.map(function (p) { return p.pid; }), note: batch.note }); })
      .then(function (id) { sending = null; status = ''; row(); sent = {}; sent[id] = batch; H.wait(id); });
  }
  function send() {
    if (sending) { H.toast('Dobby is still sending the last photos.'); return; }
    if (!DobbyLink.ready()) { H.toast('Not sent. Check your signal.'); return; }
    var note = ec.textarea.value.trim(), photos = picked, batch = { note: note, photos: photos.map(function (p) { return { pid: rid(), data: p.data, thumb: p.thumb }; }), again: 0 };
    ec.textarea.value = ''; ec.textarea.style.height = ''; picked = []; menu = false;
    deliver(batch).then(function () { H.said('📷 ' + many(photos.length) + (note ? '\n' + note : ''), batch.photos.map(function (p) { return p.thumb; })); },
      function () { sending = null; status = ''; picked = photos; ec.textarea.value = note; row(); H.toast('The photos did not go through. Tap send to try again.'); });
  }
  // The listener asks again for parts that got lost on the way.
  function on(m) {
    if (m.t !== 'photoneed') return false;
    var batch = sent[m.re]; if (!batch) return true;
    if (++batch.again > 2) { H.toast('The photos did not all get there. Please send them again.'); return true; }
    deliver(batch, m.missing || {}).catch(function () { sending = null; status = ''; row(); H.toast('The photos did not go through. Please send them again.'); });
    return true;
  }

  // ---------- the check-these-sets card ----------
  function card(c, i, act) {
    var w = c.workout; if (!w) return '';
    var dis = act ? '' : ' disabled';
    return '<div class="elc-card ph-card' + (act ? ' needs' : '') + '"><b>Check these sets</b>' +
      '<input type="date" class="ph-date" aria-label="Workout day" data-wd="' + i + '" value="' + esc(w.date) + '"' + dis + '>' +
      w.sets.map(function (x, e) {
        return '<div class="ph-ex"><strong>' + esc(x.ex) + '</strong>' + x.sets.map(function (s, k) {
          var at = ' data-wi="' + i + ':' + e + ':' + k + '"' + dis;
          return '<div class="ph-set">Set ' + (k + 1) + ' <input type="number" inputmode="decimal" min="0" step="any" aria-label="' + esc(x.ex) + ' set ' + (k + 1) + ' weight" data-f="w" value="' + esc(s.w) + '"' + at + '> lb <input type="number" inputmode="decimal" min="0" step="any" aria-label="' + esc(x.ex) + ' set ' + (k + 1) + ' reps" data-f="r" value="' + esc(s.r) + '"' + at + '> reps</div>';
        }).join('') + '</div>';
      }).join('') +
      (c.wdone ? '<div class="elc-note">' + esc(c.wdone) + '</div>' : act ? '<button data-wyes="' + i + '">Yes, save them</button><button class="sec" data-wno="' + i + '">No, don\'t save</button>' : '') + '</div>';
  }
  function edit(e, chat) {
    var t = e.target, d = t.getAttribute && t.getAttribute('data-wd'), at = t.getAttribute && t.getAttribute('data-wi');
    if (d != null && chat[+d] && chat[+d].workout && t.value) { chat[+d].workout.date = t.value; H.save(); }
    if (!at) return;
    var p = at.split(':'), c = chat[+p[0]]; if (!c || !c.workout) return;
    c.workout.sets[+p[1]].sets[+p[2]][t.getAttribute('data-f')] = t.value === '' ? '' : +t.value; H.save();
  }
  function xId(name) { var k = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); return k ? 'x-' + k : ''; }
  function keep(w) {   // adds new log rows only, the same shape as the log page's added workouts
    var S = window.Store, st = S.get(), n = 0;
    w.sets.forEach(function (x) {
      var id = xId(x.ex), sets = x.sets.map(function (s) { return { w: Math.max(0, +s.w || 0), r: +s.r || 0 }; }).filter(function (s) { return s.r > 0; });
      if (!id || !sets.length) return;
      st.logs.push({ id: S.uid(), ex: id, name: x.ex, extra: true, date: w.date, sets: sets, t: Date.now() }); n++;
    });
    if (n) { S.save(); if (window.Sync) Sync.push(); }
    return n;
  }
  function click(e, chat) {
    var y = e.target.closest('[data-wyes]'), no = e.target.closest('[data-wno]');
    if (!y && !no) return false;
    var c = chat[+(y || no).getAttribute(y ? 'data-wyes' : 'data-wno')];
    if (!c || !c.workout || c.wdone) return true;
    if (no) c.wdone = 'Not saved.';
    else if (!/^\d{4}-\d\d-\d\d$/.test(c.workout.date)) { H.toast('Pick the workout day first.'); return true; }
    else { var n = keep(c.workout); if (!n) { H.toast('Put the reps in first.'); return true; } c.wdone = 'Saved to your log. See it under Tracking.'; H.toast('Saved ' + n + (n === 1 ? ' exercise.' : ' exercises.')); }
    H.save(); H.draw(true); return true;
  }

  // ---------- the button ----------
  function attach(chatUi, hooks) {
    ec = chatUi; H = hooks;
    if (!document.getElementById('ph-css')) { var s = document.createElement('style'); s.id = 'ph-css'; s.textContent = CSS; document.head.appendChild(s); }
    var bar = ec.root.querySelector('.elc-bar');
    var r = document.createElement('div'); r.className = 'ph-row'; r.hidden = true; bar.parentNode.insertBefore(r, bar);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ph-btn'; b.textContent = 'Photo'; b.setAttribute('data-ph', 'menu'); bar.insertBefore(b, bar.firstChild);
    ['cam', 'lib'].forEach(function (k) {
      var f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.hidden = true; f.id = 'ph-' + k;
      if (k === 'cam') f.setAttribute('capture', 'environment'); else f.multiple = true;
      f.addEventListener('change', function () { add(f.files); f.value = ''; });
      ec.root.appendChild(f);
    });
    ec.root.addEventListener('click', function (e) {
      var p = e.target.closest('[data-ph]'), x = e.target.closest('[data-phx]');
      if (p) { var k = p.getAttribute('data-ph'); if (k === 'menu') { menu = !menu; row(); } else { menu = false; row(); ec.root.querySelector('#ph-' + k).click(); } return; }
      if (x) { picked.splice(+x.getAttribute('data-phx'), 1); row(); return; }
      // send with photos waiting: they go first, with whatever is typed as their note
      if (picked.length && e.target.closest('[data-elc="send"]')) { e.stopPropagation(); send(); }
    }, true);
    // a tap on a bar button must not take the focus from the typing box: the menu bar would come back and the button slide away
    bar.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    ec.root.addEventListener('input', function (e) { edit(e, hooks.chat()); });
    row();
  }
  window.DobbyPhotos = { attach: attach, on: on, card: card, click: click };
})();
