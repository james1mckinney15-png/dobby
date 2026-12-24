// Dobby app (Drew only): Talk with Dobby, see the job box, send new tickets, handle Misty's tasks. All traffic goes through link.js.
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t) { var e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.k); toast.k = setTimeout(function () { e.hidden = true; }, 3000); }
  var CHAT = 'dobby-chat', chat = []; try { chat = JSON.parse(localStorage.getItem(CHAT) || '[]'); } catch (e) {}
  var jobs = null, waiting = {}, page = 'talk', pend = [], shown = -1;
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} }
  function saveChat() { chat = chat.slice(-80); localStorage.setItem(CHAT, JSON.stringify(chat)); }
  function send(o) { return DobbyLink.send(o).catch(function () { toast('Not sent. Check the signal.'); throw new Error('x'); }); }

  // ---------- Misty card (pinned while any Misty task is not cleared) ----------
  function mistyCard() {
    var box = $('#misty'), list = jobs ? jobs.misty.filter(function (t) { return !t.cleared || (t.out && t.s === 'held'); }) : [];
    box.hidden = !list.length; if (!list.length) return;
    box.innerHTML = '<h3>Misty\'s tasks</h3>' + list.map(function (t) {
      var b = t.out && t.s === 'held' ? '<button class="go" data-a="ok" data-t="' + t.id + '">OK</button><button class="no" data-a="no" data-t="' + t.id + '">No</button>'
        : '<button data-a="clear" data-t="' + t.id + '">Seen</button>' + (t.up ? '' : '<button data-a="up" data-t="' + t.id + '">Move up</button>');
      return '<div class="mt"><span>' + esc(t.title) + (t.out ? ' <span class="tag h">outside her apps</span>' : '') + ' <span class="tag">' + esc(t.s) + '</span></span>' + b + '</div>';
    }).join('');
  }
  $('#misty').onclick = function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    b.disabled = true; send({ t: b.getAttribute('data-a'), task: b.getAttribute('data-t') }).then(function () { toast('Sent.'); });
  };

  // ---------- Talk ----------
  function talk() {
    var m = $('#main');
    m.innerHTML = '<div class="log" id="log"></div><div class="bar"><textarea id="say" placeholder="Talk to Dobby"></textarea><button class="go" id="go">Send</button></div>';
    drawLog();
    var say = $('#say');
    function fit() { say.style.height = '42px'; say.style.height = Math.min(140, Math.max(42, say.scrollHeight + 2)) + 'px'; }
    say.oninput = fit;
    $('#go').onclick = function () {
      var t = say.value.trim(); if (!t) return;
      say.value = ''; fit(); buzz();
      // show the bubble at once; it turns solid when the relay takes it, or the text goes back in the box if it can't be sent
      var p = { x: t }; pend.push(p); drawLog();
      send({ t: 'chat', text: t }).then(function (id) { pend.splice(pend.indexOf(p), 1); chat.push({ w: 'me', x: t, id: id }); waiting[id] = Date.now(); saveChat(); drawLog(); },
        function () { pend.splice(pend.indexOf(p), 1); drawLog(); if (!say.value) { say.value = t; fit(); } });
    };
    $('#say').onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#go').click(); } };
  }
  function drawLog() {
    var l = $('#log'); if (!l) return;
    // only messages that arrived since the last draw get the pop-in; the first draw of the page is still
    var from = shown < 0 ? chat.length : shown, fresh = chat.length > from; shown = chat.length;
    l.innerHTML = (chat.length || pend.length ? '' : '<div class="empty">Say anything. Real work becomes a job-box ticket.</div>') + chat.map(function (c, i) {
      var nw = i >= from && c.w !== 'me' ? ' new' : '';
      var h = '<div class="b ' + (c.w === 'me' ? 'me' : 'dob') + nw + '">' + esc(c.x) + '</div>';
      if (c.ticket) h += '<div class="card' + nw + '"><h4>' + esc(c.ticket.title) + '</h4><div class="small">' + esc(c.ticket.kind || 'other') + ' · ' + esc(c.ticket.size || 'medium') + '</div><p class="small">' + esc(c.ticket.body) + '</p>' +
        (c.made ? '<div class="small">In the job box.</div>' : '<button class="go" data-mk="' + i + '">Make ticket</button> <button data-ed="' + i + '">Edit</button>') + '</div>';
      return h;
    }).join('') + pend.map(function (p) { return '<div class="b me sending">' + esc(p.x) + '</div>'; }).join('') +
      (Object.keys(waiting).length ? '<div class="b dob wait" aria-label="Dobby is thinking"><span class="dots"><i></i><i></i><i></i></span></div>' : '');
    l.onclick = function (e) {
      var mk = e.target.closest('[data-mk]'), ed = e.target.closest('[data-ed]');
      if (mk) { var c = chat[+mk.getAttribute('data-mk')]; mk.disabled = true; send({ t: 'new', title: c.ticket.title, body: c.ticket.body, kind: c.ticket.kind, size: c.ticket.size, visible: true }).then(function () { c.made = 1; saveChat(); }); }
      if (ed) { var c2 = chat[+ed.getAttribute('data-ed')]; draft = c2.ticket; location.hash = '#/new'; }
    };
    window.scrollTo({ top: document.body.scrollHeight, behavior: fresh || pend.length ? 'smooth' : 'auto' });
  }

  // ---------- Jobs ----------
  function jobsPage() {
    var m = $('#main');
    if (!jobs) { m.innerHTML = '<h2>Running</h2><div class="sk"></div><h2>Queue</h2><div class="sk"></div><div class="sk s"></div><div class="sk"></div>'; return; }
    function rows(a, f) { return a.length ? a.map(f).join('') : '<div class="empty">None.</div>'; }
    m.innerHTML = (jobs.hold ? '<div class="card">Paused: ' + esc(jobs.hold) + '</div>' : '') +
      '<h2>Running</h2>' + rows(jobs.running, function (r) { return '<div class="row"><span>' + esc(r.n) + '</span><span class="tag">' + esc(r.since || '') + '</span></div>'; }) +
      '<h2>Queue</h2>' + rows(jobs.queue, function (r, i) { return '<div class="row"><span>' + (i + 1) + '. ' + esc(r.n) + '</span>' + (r.who === 'misty' ? '<span class="tag m">Misty</span>' : '') + (r.held ? '<span class="tag h">waits for you</span>' : '') + '</div>'; }) +
      '<h2>Stopped</h2>' + rows(jobs.stopped, function (r) { return '<div class="row"><span>' + esc(r.n) + '<div class="small">' + esc(r.why) + '</div></span></div>'; }) +
      '<h2>Done</h2>' + rows(jobs.done, function (r) { return '<div class="row"><span>' + esc(r.n) + '<div class="small">' + esc(r.why) + '</div></span></div>'; }) +
      '<p class="small">Updated ' + new Date(jobs.at).toLocaleTimeString() + ' <button id="rf">Refresh</button></p>';
    $('#rf').onclick = function () { var b = this; b.disabled = true; buzz(); send({ t: 'jobs' }).then(function () { setTimeout(function () { b.disabled = false; }, 1500); }, function () { b.disabled = false; }); };
  }

  // ---------- New ticket ----------
  var draft = null;
  function newPage() {
    var d = draft || {}; draft = null;
    $('#main').innerHTML = '<label>Title<input id="nt" maxlength="60" value="' + esc(d.title || '') + '"></label><label>Task<textarea class="f" id="nb">' + esc(d.body || '') + '</textarea></label>' +
      '<div class="two"><div><label>Kind<select id="nk"><option>other</option><option' + (d.kind === 'efficiency' ? ' selected' : '') + '>efficiency</option></select></label></div>' +
      '<div><label>Size<select id="ns"><option>small</option><option' + (d.size !== 'small' && d.size !== 'large' ? ' selected' : '') + '>medium</option><option' + (d.size === 'large' ? ' selected' : '') + '>large</option></select></label></div></div>' +
      '<div class="chk"><label><input type="checkbox" id="np"> Top</label><label><input type="checkbox" id="nv" checked> Visible</label></div><button class="go" id="nsend">Send</button>';
    $('#nsend').onclick = function () {
      var o = { t: 'new', title: $('#nt').value.trim(), body: $('#nb').value.trim(), kind: $('#nk').value, size: $('#ns').value, top: $('#np').checked, visible: $('#nv').checked };
      if (!o.title || !o.body) return toast('Title and task, sir.');
      var b = this; b.disabled = true; buzz(); send(o).then(function () { toast('Sent to Dobby.'); }, function () { b.disabled = false; });
    };
  }

  // ---------- messages from Dobby ----------
  DobbyLink.on(function (m) {
    if (m.t === '_up' || m.t === '_down') { $('#dot').className = m.t === '_up' ? 'on' : ''; return; }
    if (m.re) delete waiting[m.re];
    if (m.t === 'reply' || m.t === 'err' || m.t === 'made') { chat.push({ w: 'dob', x: m.text, ticket: m.ticket || null }); saveChat(); if (m.t !== 'reply') toast(m.text); }
    if (m.t === 'jobs') { jobs = m; mistyCard(); }
    route(true);
  });

  // ---------- pages ----------
  function route(soft) {
    var h = location.hash.replace(/^#\/?/, '');
    var k = h.match(/^key\/([A-Za-z0-9_-]{40,})$/);
    if (k) { DobbyLink.setKey(k[1]); history.replaceState(null, '', location.pathname + '#/talk'); DobbyLink.start().then(function () { send({ t: 'jobs' }); }); toast('Linked to Dobby.'); h = 'talk'; }
    if (!DobbyLink.key()) { $('#main').innerHTML = '<div class="card">Open the install link from the Lenovo once to link this phone.</div>'; return; }
    var p = /^(talk|jobs|new)$/.test(h) ? h : 'talk';
    document.querySelectorAll('nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-p') === p); });
    if (soft && p === page && p === 'new') return;   // don't wipe a half-typed ticket
    if (soft && p === 'talk' && page === 'talk') { drawLog(); return; }
    var moved = p !== page || !soft; page = p; if (p === 'talk' && moved) shown = -1;
    ({ talk: talk, jobs: jobsPage, new: newPage })[p]();
    // slide the new page in (CSS keyframe on transform/opacity; not View Transitions, which swallow taps)
    if (moved) { var mn = $('#main'); mn.classList.remove('enter'); void mn.offsetWidth; mn.classList.add('enter'); clearTimeout(route.k); route.k = setTimeout(function () { mn.classList.remove('enter'); }, 260); }
  }
  window.addEventListener('hashchange', function () { route(false); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('nav a')) buzz(); }, true);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && DobbyLink.ready()) send({ t: 'jobs' }).catch(function () {}); });
  setInterval(function () { if (!document.hidden && DobbyLink.ready()) send({ t: 'jobs' }).catch(function () {}); }, 120000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  if (DobbyLink.key()) DobbyLink.start().then(function () { send({ t: 'jobs' }).catch(function () {}); });
  route(false);
})();
