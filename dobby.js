// Dobby page, the home screen of both Dobby apps: chat with Dobby (the helper on the family PC), OK his plain-words plans, see this person's own jobs.
// Same file in workouts/ and dobby/: names, words and storage keys come from me.js (window.ME).
// Traffic goes through link.js (sealed with wire.js). The key comes from the install link (#/key/<key>) and stays on this phone.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var ME = window.ME, K = ME.K, CHAT = K.chat, RECENT = K.recent, GREET = ME.greet, PROJ = ME.proj, chat = [], tasks = [], tasksAt = 0, waiting = {}, root = null, toast = function () {};
  var openAt = 0, showOld = false, greet = '', badKey = false;
  try { chat = JSON.parse(localStorage.getItem(CHAT) || '[]'); } catch (e) {}
  // Lines me.js says to leave out (old welcomes the PC sent on every open).
  function dropped(c) { return !!(ME.drop && c.w === 'dob' && ME.drop.test(c.x || '')); }
  chat = chat.filter(function (c) { return !dropped(c); });
  // An "... is live" note arrives while the old version runs and keeps that version (v). Once a newer version runs
  // (or the note has no v, so it came to an older build), it is old news: drop it. Ticket 2121.
  function oldLive(c) {
    if (!(c && c.w === 'dob' && /\bis (?:now )?live\b/i.test(c.x || ''))) return false;
    var n = function (v) { var x = /(\d+)$/.exec(v || ''); return x ? +x[1] : 0; };
    return !c.v || n(window.APP_VERSION) > n(c.v);
  }
  if (!ME.jobs) chat = chat.filter(function (c) { return !oldLive(c); });

  // One greeting per open, picked on this phone. The last 15 are skipped.
  function pickGreeting() {
    var seen = []; try { seen = JSON.parse(localStorage.getItem(RECENT) || '[]'); } catch (e) {}
    var pool = []; for (var i = 0; i < GREET.length; i++) if (seen.indexOf(i) < 0) pool.push(i);
    var n = pool[Math.floor(Math.random() * pool.length)];
    seen.push(n); seen = seen.slice(-15);
    try { localStorage.setItem(RECENT, JSON.stringify(seen)); } catch (e) {}
    return GREET[n];
  }
  if (K.tasks) try { tasks = JSON.parse(localStorage.getItem(K.tasks) || '[]'); } catch (e) {}
  function save() { chat = chat.slice(-80); try { localStorage.setItem(CHAT, JSON.stringify(chat)); if (K.tasks) localStorage.setItem(K.tasks, JSON.stringify(tasks)); } catch (e) {} }
  function send(o) { return DobbyLink.send(o).catch(function () { toast('Not sent. Check your signal.'); throw new Error('x'); }); }

  // Chat screen = elf lab scene (elf-lab.js ElfChat): Dobby's reply is a bubble on the elf, her last message in a strip, prompt bar below.
  var ec = null, bubKey = '', WAIT_MS = 300000;
  function br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function app() { return document.getElementById('app'); }
  function onPage() { return root && document.body.contains(root) && app() && app().classList.contains('dobbymode') && !app().classList.contains('jobsmode'); }
  function busy() { var n = Date.now(), k; for (k in waiting) if (n - waiting[k] < WAIT_MS) return true; return false; }
  function openTasks() { return tasks.filter(function (t) { return t.s !== 'undone' && t.s !== 'refused'; }).slice(-6); }
  function pending() { var a = []; chat.forEach(function (c, i) { if (c.concept && !c.done) a.push(i); }); return a; }
  // A plan to OK: a concept from the listener, or a ready job-box ticket (same card, Yes puts it in the job box).
  function plan(c) { return c.concept || (c.ticket ? { title: c.ticket.title, plain: c.ticket.body } : null); }
  function conceptCard(c, i, act) {
    var p = plan(c);
    return '<div class="elc-card' + (act ? ' needs' : '') + '"><b>' + esc(p.title) + '</b><div class="small">' + br(p.plain) + '</div>' +
      (c.done ? '<div class="elc-note">' + esc(c.done) + '</div>' : act ? '<button data-yes="' + i + '">Yes, do it</button><button class="sec" data-fix="' + i + '">Change it</button>' : '') + '</div>';
  }
  // Photos (photos.js, her app only): the small pictures she sent, and the card with the sets Dobby read from them.
  function thumbs(c) { return (c.thumbs || []).map(function (u) { return /^data:image\//.test(u) ? '<img class="ph-s" src="' + esc(u) + '" alt="Photo sent">' : ''; }).join(''); }
  function sets(c, i, act) { return window.DobbyPhotos ? DobbyPhotos.card(c, i, act) : ''; }
  // This person's jobs (Undo on a change once live), then earlier talk. An idea not OK'd yet keeps its Yes / Change buttons in the talk.
  var WORD = { waiting: 'in line', held: 'in line', building: 'Dobby is building it', ready: 'built, going live', done: 'done', stuck: 'stuck, not done', live: 'live', undone: 'put back', refused: 'not done' };
  function jobsHtml() {
    var a = tasks.slice(-8).reverse(), all = ME.jobsPage ? '<button data-show="1">All jobs</button>' : '';
    if (!a.length) return all;
    return '<h3>Your jobs</h3>' + all + a.map(function (t) {
      return '<div class="elc-card"><b>' + esc(t.title) + '</b> <span class="small">' + esc(WORD[t.s] || t.s) + '</span>' + (t.say ? '<div class="small">' + esc(t.say) + '</div>' : '') +
        ((t.s === 'live' || t.s === 'done') && OPEN[t.to] ? '<button data-open="' + esc(t.to) + '">Open it</button>' : '') +
        (t.undo ? '<button class="sec" data-undo="' + esc(t.id) + '">Undo</button>' : '') + '</div>';
    }).join('');
  }
  // "Open it" on a finished job (ticket 1909 part 2): planner and budget jobs open their tab; app jobs reload the app so the new code shows.
  var OPEN = { planner: '#/meals', budget: '#/budget', health: 'reload', new: 'talk' };
  function openJob(to) {
    var w = OPEN[to];
    if (w === 'talk') return;   // its steps are in the talk below
    if (ec) ec.closeHistory();
    if (w === 'reload') { toast('Dobby is loading the newest app…'); var go = function () { location.reload(); };
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }).then(go, go); else go(); return; }
    location.hash = w;
  }

  // Guided ask: Add info or Fix something, then which project, then typed words; Dobby spells it back (a card) and a Yes makes the job.
  var guide = { step: 0, kind: '', proj: null };
  function myProj() { try { return JSON.parse(localStorage.getItem(K.projects) || '[]'); } catch (e) { return []; } }
  function saveProj(a) { try { localStorage.setItem(K.projects, JSON.stringify(a.slice(-8))); } catch (e) {} }
  function needs() { return ME.jobs && window.DobbyJobs ? DobbyJobs.needs() : 0; }
  function needLine() { var n = needs(); return n ? '<div class="elc-needs">' + (n === 1 ? 'One job needs' : n + ' jobs need') + ' your answer, ' + esc(ME.call) + '. <button data-show="1">Show me</button></div>' : ''; }
  function guideHtml() {
    if (guide.step === 0) return esc(greet) + needLine() + '<div class="elc-guide"><button data-ga="add">Add info</button><button data-ga="fix">Fix something</button></div>';
    if (guide.step === 1) return esc(guide.kind === 'add' ? 'What should Dobby add to, ' + ME.call + '?' : 'What should Dobby fix, ' + ME.call + '?') + '<div class="elc-guide">' +
      PROJ.map(function (p) { return '<button data-p="' + p[0] + '">' + esc(p[1]) + '</button>'; }).join('') +
      myProj().map(function (n, i) { return '<span class="elc-mine"><button data-pm="' + i + '">' + esc(n) + '</button><button class="sec" data-px="' + i + '" aria-label="Stop showing ' + esc(n) + '">✕</button></span>'; }).join('') +
      '</div><button class="sec" data-ga="back">Back</button>';
    return esc('Tell Dobby what you want' + (guide.kind === 'add' ? ' added to ' : ' fixed in ') + guide.proj[1] + ', ' + ME.call + '. Dobby will spell it back before anything is made.') + '<div class="elc-guide"><button class="sec" data-ga="back">Back</button></div>';
  }
  function guided(t) {   // the typed words with the choice in front, so the listener knows the project
    if (guide.step !== 2 || !guide.proj) return t;
    var p = guide.proj, pre = (guide.kind === 'add' ? 'Add info to ' : 'Fix something in ') + p[2] + ': ';
    if (p[0] === 'new') { var nm = t.split(/\s+/).slice(0, 3).join(' ').replace(/[^\w '&-]/g, '').slice(0, 24); var a = myProj(); if (nm && a.indexOf(nm) < 0) { a.push(nm); saveProj(a); } }
    guide = { step: 0, kind: '', proj: null }; if (ec) ec.textarea.placeholder = 'Tell Dobby what you want';
    return pre + t;
  }
  function historyHtml() {
    return (ME.jobs && window.DobbyJobs ? DobbyJobs.top() : jobsHtml()) + '<h3>Talk</h3>' + (chat.length ? chat.map(function (c, i) {
      return '<div class="m ' + (c.w === 'me' ? 'me' : 'dob') + '">' + br(c.x) + (c.thumbs ? '<br>' + thumbs(c) : '') + '</div>' + (plan(c) ? conceptCard(c, i, !c.done) : '') + sets(c, i, !c.wdone);
    }).join('') : '<div class="empty">Nothing here</div>');
  }
  function onSend(t0) {
    var t = guided(t0);
    send({ t: 'chat', text: t }).then(function (id) { chat.push({ w: 'me', x: t }); waiting[id] = Date.now(); save(); setTimeout(draw, WAIT_MS + 50); draw(); },
      function () { if (ec && !ec.textarea.value) ec.textarea.value = t; });
  }
  function onCards(e) {
    if (window.DobbyPhotos && DobbyPhotos.click(e, chat)) return;
    var g = e.target.closest('[data-ga]'), p = e.target.closest('[data-p]'), pm = e.target.closest('[data-pm]'), px = e.target.closest('[data-px]'), op = e.target.closest('[data-open]');
    if (op) { openJob(op.getAttribute('data-open')); return; }
    if (e.target.closest('[data-net]')) { e.stopPropagation(); retry(); return; }
    if (e.target.closest('[data-show]')) { location.hash = '#/jobs'; return; }
    if (g) { var k = g.getAttribute('data-ga'); if (k === 'back') guide = { step: Math.max(0, guide.step - 1), kind: guide.step > 1 ? guide.kind : '', proj: null }; else guide = { step: 1, kind: k, proj: null }; bubKey = ''; update(); return; }
    if (p || pm) { guide.proj = p ? PROJ.filter(function (x) { return x[0] === p.getAttribute('data-p'); })[0] : (function (n) { return ['mine', n, 'my ' + n + ' project']; })(myProj()[+pm.getAttribute('data-pm')]); guide.step = 2; bubKey = ''; update();
      if (ec) { ec.textarea.placeholder = 'Tell Dobby about ' + guide.proj[1]; ec.textarea.focus(); } return; }
    if (px) { var a = myProj(); a.splice(+px.getAttribute('data-px'), 1); saveProj(a); bubKey = ''; update(); return; }
    var y = e.target.closest('[data-yes]'), f = e.target.closest('[data-fix]'), u = e.target.closest('[data-undo]');
    if (u) { u.disabled = true; send({ t: 'undo', task: u.getAttribute('data-undo') }).then(function () { toast('Dobby will put it back.'); }, function () { u.disabled = false; }); }
    if (y) { var c = chat[+y.getAttribute('data-yes')], tk = c.ticket; y.disabled = true;
      if (tk) { send({ t: 'new', title: tk.title, body: tk.body, kind: tk.kind, size: tk.size, visible: true }).then(function () { c.made = 1; c.done = 'Sent to Dobby.'; save(); draw(); }, function () { y.disabled = false; }); return; }
      send({ t: 'yes', concept: c.concept.id }).then(function (id) { c.done = 'Sent to Dobby.'; waiting[id] = Date.now(); save(); draw(); }, function () { y.disabled = false; }); }
    if (f) { ec.closeHistory(); ec.textarea.placeholder = 'Tell Dobby what to change'; ec.textarea.focus(); }
  }
  function mountChat() {
    app().classList.add('elfon');
    bubKey = '';
    // Castle scene (castle.js); falls back to the elf lab if it didn't load.
    ec = ElfChat.mount(root, { scene: window.CastleLab, placeholder: 'Tell Dobby what you want', enterSends: false, mode: 'idle', onSend: onSend, history: historyHtml });
    ec.root.addEventListener('click', onCards);
    if (window.DobbyPhotos) DobbyPhotos.attach(ec, { toast: function (x) { toast(x); }, chat: function () { return chat; }, save: save, draw: draw,
      wait: function (id) { waiting[id] = Date.now(); setTimeout(draw, WAIT_MS + 50); },
      said: function (x, t) { chat.push({ w: 'me', x: x, thumbs: t }); save(); draw(); } });
  }
  function update(force) {
    var ot = openTasks(), b = busy();
    var h = new Date().getHours();
    ec.setMode(ME.jobs && window.DobbyJobs ? DobbyJobs.room(b) : b ? 'read' : ot.some(function (t) { return t.s === 'building'; }) ? 'build' : (h >= 23 || h < 5) ? 'sleep' : 'idle');
    ec.controls('');   // no requests button
    var lastMe = ''; for (var j = chat.length - 1; j >= 0; j--) if (chat[j].w === 'me') { lastMe = chat[j].x; break; }
    ec.last(lastMe);
    var di = -1; for (var i = chat.length - 1; i >= openAt; i--) if (chat[i].w === 'dob') { di = i; break; }
    var key, html;
    if (b) { key = 'dots'; html = '<span class="elc-dots" aria-label="Dobby is thinking"><i></i><i></i><i></i></span>'; }
    else if (di >= 0) { var c = chat[di]; key = 'm' + di + ':' + (c.done || '') + (c.wdone || ''); html = br(c.x) + (plan(c) ? conceptCard(c, di, true) : '') + sets(c, di, !c.wdone); }
    else { key = 'g' + guide.step + (guide.proj ? guide.proj[0] : '') + ':' + needs(); html = guideHtml(); }
    if (key !== bubKey) { var quiet = bubKey && bubKey.split(':')[0] === key.split(':')[0]; bubKey = key; ec.bubble(html, { quiet: quiet }); }
    // a half-typed message on the history sheet is never redrawn away
    var a = document.activeElement;
    if (force || !(a && a.closest('.elc-hb') && /^(TEXTAREA|INPUT)$/.test(a.tagName))) ec.refreshHistory();
    netLine();
  }
  // The castle: when the job list was last loaded (in the talk strip), or Can't connect with Try again above it.
  function netLine() {
    var P = window.JobsParts;
    if (!P || !ec) return;
    var j = P.jobs(), strip = ec.root.querySelector('.elc-last'), at = strip.querySelector('.elc-at'), bar = ec.root.querySelector('.elc-cant');
    if (!at) { at = document.createElement('small'); at.className = 'elc-at'; strip.insertBefore(at, strip.lastChild); }
    at.textContent = j && j.at ? 'Loaded ' + P.clock(j.at) : '';
    var down = P.J.down || navigator.onLine === false;
    if (down && !bar) { bar = document.createElement('div'); bar.className = 'elc-cant'; bar.innerHTML = '<span>Can\'t connect</span><button type="button" data-net="1">Try again</button>'; strip.parentNode.insertBefore(bar, strip); }
    else if (!down && bar) bar.remove();
  }
  function retry() {
    var P = window.JobsParts; P.J.down = false; draw();
    (DobbyLink.ready() ? Promise.resolve() : DobbyLink.start().then(first)).then(function () { return P.ask(true); }).catch(function () { P.J.down = true; draw(); });
  }

  function draw(force) {
    if (!onPage()) return;
    if (DobbyLink.key() && !badKey) {
      if (!ec || !ec.alive() || !root.contains(ec.root)) mountChat();
      update(force === true);
      return;
    }
    if (ec) { ec.destroy(); ec = null; }
    app().classList.remove('elfon');
    {
      root.innerHTML = '<h1>Dobby</h1><div class="card"><p>' + esc(badKey ? ME.wrongkey : 'Dobby is not linked to this phone yet.') + '</p>' +
        '<p>' + esc(ME.linkText) + '</p>' +
        '<label class="field"><textarea id="dpaste" rows="3" placeholder="' + esc(ME.linkBox) + '"></textarea></label>' +
        '<button class="btn" id="dlink">Link</button><p class="small" id="dmsg"></p></div>';
      root.querySelector('#dlink').onclick = function () {
        var k = findKey(root.querySelector('#dpaste').value);
        if (!k) { root.querySelector('#dmsg').textContent = ME.linkBad; return; }
        link(k).then(first); justLinked = false; toast('Linked to Dobby.'); draw();
      };
      return;
    }
  }

  DobbyLink.on(function (m) {
    if (m.t === '_up' || m.t === '_down') return;
    if (m.re) delete waiting[m.re];
    // The listener says this phone's key is not this app's: show the link box.
    if (m.t === 'wrongkey' && !DobbyLink.mine(m.re)) return;   // an old one replayed from the last 12 h (fresh install): not about this phone
    if (m.t === 'wrongkey' && ME.wrongkey) { badKey = true; draw(); return; }
    if ((ME.jobs || ME.jobsPage) && window.DobbyJobs && DobbyJobs.on(m)) { draw(); return; }
    if (m.t === 'wrongkey') { try { if (localStorage.getItem('mh-dobby-moved') === '1') { localStorage.setItem('mh-dobby-nocarry', localStorage.getItem('mh-dobby-key') || ''); localStorage.removeItem(CHAT); } localStorage.removeItem('mh-dobby-key'); localStorage.removeItem('mh-dobby-since'); localStorage.removeItem('mh-dobby-moved'); } catch (e) {} location.reload(); return; }
    // First answer after the wk-mh-9 carry-over: bring the old chat along once.
    if (ME.carry && m.t === 'tasks' && localStorage.getItem('mh-dobby-moved') === '1') {
      try { if (!chat.length) chat = JSON.parse(localStorage.getItem('dobby-chat') || '[]').filter(function (c) { return c && c.x && !dropped(c); }); localStorage.setItem('mh-dobby-moved', '2'); } catch (e) {}
    }
    if (window.DobbyPhotos && DobbyPhotos.on(m)) { draw(); return; }
    if (m.t === 'reply' && dropped({ w: 'dob', x: m.text })) { draw(); return; }
    if (m.t === 'reply' || m.t === 'err' || m.t === 'note' || m.t === 'made') { chat.push({ w: 'dob', x: m.text, concept: m.concept || null, ticket: m.ticket || undefined, workout: m.workout || undefined, v: window.APP_VERSION || '' }); }
    // Newest list wins: a fresh install replays 12 h, and an old list can finish unsealing after the new answer.
    if (m.t === 'tasks' && (m._at || 0) >= tasksAt) { tasks = m.list || []; tasksAt = m._at || 0; }
    save(); draw();
  });

  window.addEventListener('online', function () { if (window.JobsParts && DobbyLink.key()) retry(); else draw(); });
  window.addEventListener('offline', function () { draw(); });
  window.DobbyPage = {
    refresh: function (force) { draw(force); },
    render: function (el, t) {
      root = el; toast = t || toast;
      openAt = chat.length; greet = pickGreeting();
      if (ec) { ec.destroy(); ec = null; }
      if (justLinked) { justLinked = false; toast('Linked to Dobby.'); }
      if (DobbyLink.key() && !DobbyLink.ready()) DobbyLink.start().then(first).catch(function () { if (window.JobsParts) { JobsParts.J.down = true; draw(); } });
      else first();
      draw();
    }
  };
  function first() {
    if (!DobbyLink.ready()) return;
    if (ME.jobs) { if (window.DobbyJobs && Date.now() - JobsParts.asked() > 30000) DobbyJobs.ask().catch(function () {}); return; }
    send({ t: 'tasks' }).catch(function () {});
  }
  // Linking is forgiving: the key is taken from the address on any page (also when the # was turned into %23),
  // and the not-linked screen takes a pasted link (or text holding it). The key is then removed from the address.
  function findKey(text) {
    var s = String(text || '');
    for (var i = 0; i < 3; i++) { try { var d = decodeURIComponent(s); if (d === s) break; s = d; } catch (e) { break; } }
    var m = s.match(/key\/([A-Za-z0-9_-]{40,})/);
    if (m) return m[1];
    s = s.trim();
    return /^[A-Za-z0-9_-]{40,}$/.test(s) ? s : '';
  }
  var justLinked = false;
  function link(k) { if (k !== DobbyLink.key()) { DobbyLink.setKey(k); if (window.DobbyJobs) DobbyJobs.reset(); } badKey = false; justLinked = true; return DobbyLink.start(); }
  window.DobbyPage.findKey = findKey;
  window.DobbyPage.link = function (k) { return link(k).then(first); };
  var bootKey = findKey(location.href);
  if (bootKey) { link(bootKey).then(ME.jobs ? first : null); try { history.replaceState(null, '', location.pathname + '#/dobby'); } catch (e) { location.replace('#/dobby'); } }
  else if (DobbyLink.key()) DobbyLink.start().then(ME.jobs ? first : null);
})();
