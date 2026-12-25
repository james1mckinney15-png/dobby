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
      // Put live / Undo for her changes live only here (her app has no requests menu). Take turns: a new kind of task joins the turns (ticket 1446).
      var b = t.out && t.s === 'held' ? '<button class="go" data-a="ok" data-t="' + t.id + '">OK</button><button class="no" data-a="no" data-t="' + t.id + '">No</button>'
        : t.s === 'ready' ? '<button class="go" data-a="live" data-t="' + t.id + '">Put live</button><button data-a="clear" data-t="' + t.id + '">Seen</button>'
        : t.s === 'live' ? '<button class="no" data-a="undo" data-t="' + t.id + '">Undo</button><button data-a="clear" data-t="' + t.id + '">Seen</button>'
        : (t.ord ? '<button class="go" data-a="place" data-t="' + t.id + '">Take turns</button>' : '') + '<button data-a="clear" data-t="' + t.id + '">Seen</button>' + (t.up ? '' : '<button data-a="up" data-t="' + t.id + '">Move up</button>');
      return '<div class="mt"><span>' + esc(t.title) + (t.say ? ' <span class="small">' + esc(t.say) + '</span>' : '') + (t.out ? ' <span class="tag h">outside her apps</span>' : '') + (t.ord ? ' <span class="tag h">new kind: waits for your order</span>' : t.edits ? ' <span class="tag">edit, placed by Dobby</span>' : '') + ' <span class="tag">' + esc(t.s) + '</span></span>' + b + '</div>';
    }).join('');
  }
  $('#misty').onclick = function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    b.disabled = true; send({ t: b.getAttribute('data-a'), task: b.getAttribute('data-t') }).then(function () { toast('Sent.'); });
  };

  // ---------- Talk: elf lab scene on top (elf-lab.js), Dobby's reply in a bubble on the elf, last sent line, prompt bar ----------
  var GREET = [
    'Master is back! Dobby has kept the lab warm, sir.',
    'Dobby is here, sir. What shall Dobby do?',
    'Good to see you, master. Dobby is ready for work.',
    'Dobby bows low. Welcome back, sir!',
    'Master has come to the lab! Dobby is very glad.',
    'Dobby has his sleeves rolled up, sir. Give him a job.',
    'Hello, master! Dobby is all ears, both of them.',
    'Dobby was just tidying the potions, sir. What is it?',
    'Sir! Dobby hoped master would stop by.',
    'Dobby is listening, master. Say it however it comes.',
    'Ready when master is. Dobby is not going anywhere.',
    'Dobby can turn real work into a job-box ticket, sir. Just say it.',
    'Master needs something? Dobby is quick about it.',
    'Dobby has stirred the cauldron and swept the floor, sir. Ready.',
    'Hello, sir! Dobby is warmed up and eager.',
    'Dobby is honored, master. What shall it be today?',
    'Back again, sir! Dobby missed master.',
    'Dobby is standing by, master. Just say the word.',
    'A small job or a big one, sir? Dobby likes both.',
    'Dobby keeps the job box humming, master. Ask him anything.',
    'Master! Dobby was reading up on new tricks.',
    'Dobby tips his cap to master.',
    'Hello, master. The fire is lit and Dobby is ready.',
    'Dobby has fresh ink and fresh ideas, sir.',
    'Master is here, and Dobby could not be happier.',
    'Dobby will write it up plain, sir, before he builds a thing.',
    'Hello, sir! No job is too small for Dobby.',
    'Dobby waves both hands. Welcome, master!',
    'Tell Dobby what is wanted, sir, and he will see to it.',
    'Dobby is at master\'s service, as always.',
    'Sir! Dobby has dusted every shelf. What next?',
    'Good day, master. Dobby is eager as ever.',
    'Dobby is ready to fetch, fix or build, sir.',
    'Master calls, Dobby comes. What is it, sir?',
    'Hello again, master. Dobby saved you a seat by the fire.',
    'Dobby can check the jobs, start a ticket, or just talk, sir.',
    'Dobby straightens up and smiles. Hello, master!',
    'The lab is quiet, sir. Dobby would love a job.',
    'Dobby is delighted to see master. What can he do?',
    'Hello, sir! Dobby is careful with big jobs and quick with small ones.'
  ];
  var GREET_RECENT = 'dobby-app-greet-recent';
  function pickGreeting() {
    var seen = []; try { seen = JSON.parse(localStorage.getItem(GREET_RECENT) || '[]'); } catch (e) {}
    var pool = []; for (var i = 0; i < GREET.length; i++) if (seen.indexOf(i) < 0) pool.push(i);
    var n = pool[Math.floor(Math.random() * pool.length)];
    seen.push(n); try { localStorage.setItem(GREET_RECENT, JSON.stringify(seen.slice(-15))); } catch (e) {}
    return GREET[n];
  }
  var ec = null, openAt = 0, greet = '';
  function thinking() { var n = Date.now(), k = Object.keys(waiting).filter(function (id) { return n - waiting[id] < 300000; }); return k.length > 0 || pend.length > 0; }
  // Dobby's room in the castle (castle.js ROOMS) from what he is doing
  var ROOMS = /^(idle|build|test|read|file|free|wait|house|sleep)$/;
  function roomFor() {
    var run = jobs && jobs.running && jobs.running[0];
    if (jobs && jobs.hold) return 'sleep';
    if (run && ROOMS.test(run.doing || '')) return run.doing;
    if (run) return 'build';
    if (thinking()) return 'read';
    if (jobs && ((jobs.queue || []).some(function (r) { return r.held; }) || (jobs.misty || []).some(function (t) { return t.out && t.s === 'held'; }))) return 'wait';
    var h = new Date().getHours();
    if (h >= 23 || h < 5) return 'sleep';
    return 'idle';
  }
  var elfMode = roomFor;

  // ---------- Scrolls: every job-box ticket; blue seals Drew (left), red Misty (right) ----------
  var sc = null, sch = null, scrollWait = {}, TELL = 'dobby-tell', tells = {};
  try { tells = JSON.parse(localStorage.getItem(TELL) || '{}'); } catch (e) {}
  function saveTells() { var k = Object.keys(tells); if (k.length > 6) k.slice(0, k.length - 6).forEach(function (x) { delete tells[x]; }); localStorage.setItem(TELL, JSON.stringify(tells)); }
  function scrollView() {
    var v = { active: null, drew: [], misty: [] }; if (!jobs) return v;
    var r = (jobs.running || [])[0];
    if (r && r.id) v.active = { id: r.id, who: r.who === 'misty' ? 'misty' : 'drew', title: r.n, prompt: r.prompt || '' };
    (jobs.queue || []).forEach(function (q) { if (q.id) v[q.who === 'misty' ? 'misty' : 'drew'].push({ id: q.id, title: q.n }); });
    return v;
  }
  function openScroll(id) {
    return new Promise(function (ok, no) {
      send({ t: 'scroll', ticket: id }).then(function (mid) { scrollWait[mid] = ok; setTimeout(function () { if (scrollWait[mid]) { delete scrollWait[mid]; no(new Error('slow')); } }, 45000); }, no);
    });
  }
  function tellHtml(id) {
    var l = tells[id] || [];
    return l.length ? l.map(function (m) { return '<div class="m ' + (m.w === 'me' ? 'me' : 'dob') + '">' + esc(m.x) + '</div>'; }).join('') : '<div class="empty">Dobby reads messages here between his steps, sir.</div>';
  }
  function talkToJob(a) {
    if (!a || !ec) return;
    if (sch && sch.open()) return;
    sch = Scrolls.chat({ ec: ec, title: a.title, html: function () { return tellHtml(a.id); }, onClose: function () { sch = null; },
      onSend: function (t) { buzz(); (tells[a.id] = tells[a.id] || []).push({ w: 'me', x: t }); saveTells(); send({ t: 'tell', ticket: a.id, text: t }).catch(function () {}); } });
  }
  function ticketCard(c, i) {
    return '<div class="elc-card"><b>' + esc(c.ticket.title) + '</b><div class="small">' + esc(c.ticket.kind || 'other') + ' · ' + esc(c.ticket.size || 'medium') + '</div><div class="small">' + esc(c.ticket.body) + '</div>' +
      (c.made ? '<div class="elc-note">In the job box.</div>' : '<button data-mk="' + i + '">Make ticket</button><button class="sec" data-ed="' + i + '">Edit</button>') + '</div>';
  }
  function talk() {
    openAt = chat.length; greet = pickGreeting();
    dropTalk();
    ec = ElfChat.mount($('#main'), { scene: window.CastleLab, placeholder: 'Talk to Dobby', enterSends: true, mode: roomFor(), onSend: sendChat, history: historyHtml });
    ec.root.addEventListener('click', onCards);
    sc = Scrolls.mount(ec.scene, { me: 'drew', onOpen: openScroll, onActive: talkToJob, onNew: function () { location.hash = '#/new'; },
      onReorder: function (ids) { buzz(); send({ t: 'order', ids: ids }).then(function () { toast('Dobby will work them in that order, sir.'); }, function () {}); } });
    drawLog(true);
  }
  function dropTalk() { if (sch) { sch.close(); sch = null; } if (sc) { sc.destroy(); sc = null; } if (ec) { ec.destroy(); ec = null; } }
  function sendChat(t) {
    buzz();
    // the line shows at once; it is saved when the relay takes it, or goes back in the box if it can't be sent
    var p = { x: t }; pend.push(p); drawLog();
    send({ t: 'chat', text: t }).then(function (id) { pend.splice(pend.indexOf(p), 1); chat.push({ w: 'me', x: t, id: id }); waiting[id] = Date.now(); saveChat(); drawLog(); },
      function () { pend.splice(pend.indexOf(p), 1); drawLog(); if (ec && !ec.textarea.value) ec.textarea.value = t; });
  }
  function onCards(e) {
    var mk = e.target.closest('[data-mk]'), ed = e.target.closest('[data-ed]');
    if (mk) { var c = chat[+mk.getAttribute('data-mk')]; mk.disabled = true; send({ t: 'new', title: c.ticket.title, body: c.ticket.body, kind: c.ticket.kind, size: c.ticket.size, visible: true }).then(function () { c.made = 1; saveChat(); drawLog(); }, function () { mk.disabled = false; }); }
    if (ed) { var c2 = chat[+ed.getAttribute('data-ed')]; draft = c2.ticket; location.hash = '#/new'; }
  }
  function historyHtml() {
    if (!chat.length) return '<div class="empty">Nothing yet, sir.</div>';
    return chat.map(function (c, i) {
      return '<div class="m ' + (c.w === 'me' ? 'me' : 'dob') + '">' + esc(c.x) + '</div>' + (c.ticket ? ticketCard(c, i) : '');
    }).join('');
  }
  function drawLog(first) {
    if (!ec || !ec.alive()) return;
    ec.setMode(roomFor());
    if (sc) sc.update(scrollView());
    if (sch) sch.refresh();
    var lastMe = null, lastDob = -1;
    for (var i = openAt; i < chat.length; i++) { if (chat[i].w === 'me') lastMe = chat[i].x; else lastDob = i; }
    if (pend.length) lastMe = pend[pend.length - 1].x;
    ec.last(lastMe);
    var html, key;
    if (thinking()) { html = '<span class="elc-dots" aria-label="Dobby is thinking"><i></i><i></i><i></i></span>'; key = 'wait'; }
    else if (lastDob >= 0) { var c = chat[lastDob]; html = esc(c.x) + (c.ticket ? ticketCard(c, lastDob) : ''); key = lastDob + ':' + (c.made ? 1 : 0); }
    else { html = esc(greet); key = 'greet'; }
    if (key !== drawLog.key || first) { var quiet = !first && drawLog.key && drawLog.key.split(':')[0] === key.split(':')[0]; drawLog.key = key; ec.bubble(html, { quiet: quiet }); }
    ec.refreshHistory();
  }

  // ---------- Jobs ----------
  function jobsPage() {
    var m = $('#main');
    if (!jobs) { m.innerHTML = '<h2>Running</h2><div class="sk"></div><h2>Queue</h2><div class="sk"></div><div class="sk s"></div><div class="sk"></div>'; return; }
    function rows(a, f) { return a.length ? a.map(f).join('') : '<div class="empty">None.</div>'; }
    m.innerHTML = (jobs.stale ? '<div class="card small">' + esc(jobs.stale) + '</div>' : '') + (jobs.hold ? '<div class="card">Paused: ' + esc(jobs.hold) + '</div>' : '') +
      '<h2>Running</h2>' + rows(jobs.running, function (r) { return '<div class="row"><span>' + esc(r.n) + '</span><span class="tag">' + esc(r.since || '') + '</span></div>'; }) +
      '<h2>Queue</h2>' + rows(jobs.queue, function (r, i) { return '<div class="row"><span>' + (i + 1) + '. ' + esc(r.n) + '</span>' + (r.who === 'misty' ? '<span class="tag m">Misty</span>' : '') + (r.held ? '<span class="tag h">waits for you</span>' : '') + (r.ord ? '<span class="tag h">waits for your order</span>' : '') + '</div>'; }) +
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

  // ---------- Answer a stopped scroll (from a NEEDS YOU ping's Ship it / Change it, #/answer/<id>/<ship|change|look>) ----------
  var ans = { id: '', say: '' };
  function answerPage() {
    var r = ((jobs && jobs.stopped) || []).filter(function (x) { return x.id === ans.id; })[0];
    $('#main').innerHTML = '<h2>Answer Dobby</h2><div class="card">' + (r ? esc(r.n) + '<div class="small">' + esc(r.why) + '</div>' : (jobs ? 'Dobby cannot see that scroll in the stopped list, sir. Send anyway and the Lenovo will check.' : 'Dobby is fetching the scroll, sir.')) + '</div>' +
      '<div class="two"><div><button class="go pick" id="as" aria-pressed="' + (ans.say === 'ship') + '">Ship it</button></div><div><button class="go pick" id="ac" aria-pressed="' + (ans.say === 'change') + '">Change it</button></div></div>' +
      '<label>' + (ans.say === 'change' ? 'What to change' : 'Anything to add (optional)') + '<textarea class="f" id="at"></textarea></label><button class="go" id="asend"' + (ans.say ? '' : ' disabled') + '>Send</button>';
    $('#as').onclick = function () { buzz(); ans.say = 'ship'; keep(); };
    $('#ac').onclick = function () { buzz(); ans.say = 'change'; keep(); };
    function keep() { var t = $('#at').value; history.replaceState(null, '', location.pathname + '#/answer/' + ans.id + '/' + ans.say); answerPage(); $('#at').value = t; }
    $('#asend').onclick = function () {
      var o = { t: 'answer', ticket: ans.id, say: ans.say, text: $('#at').value.trim() };
      if (o.say === 'change' && !o.text) return toast('What should Dobby change, sir?');
      var b = this; b.disabled = true; buzz(); send(o).then(function () { toast('Sent to Dobby.'); }, function () { b.disabled = false; });
    };
  }

  // ---------- Menu: stacked sections, one folds open at a time. Links come from the Lenovo (jobs.links), not from this public repo. ----------
  var menuOpen = 'dobby';
  function drawMenu() {
    var mn = $('#menu'), secs = [{ k: 'dobby', name: 'Dobby', items: [{ name: 'Jobs list', href: '#/jobs' }, { name: 'New scroll', href: '#/new' }, { name: 'Castle', href: '#/talk' }] }];
    ((jobs && jobs.links) || []).forEach(function (l, i) { secs.push({ k: 'l' + i, name: l.name, items: (l.items || (l.url ? [{ name: 'Open ' + l.name, href: l.url, ext: 1 }] : [])), note: l.note }); });
    if (secs.length === 1) secs.push({ k: 'wait', name: 'More', items: [], note: 'Dobby fetches master\'s links from the Lenovo when the link is up.' });
    mn.innerHTML = secs.map(function (s) {
      var on = s.k === menuOpen;
      return '<div class="ms' + (on ? ' on' : '') + '"><button type="button" class="mh" data-k="' + esc(s.k) + '" aria-expanded="' + on + '">' + esc(s.name) + '<i aria-hidden="true"></i></button><div class="mbody"><div>' +
        s.items.map(function (it) { return '<a href="' + esc(it.href) + '"' + (it.ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(it.name) + '</a>'; }).join('') +
        (s.note ? '<p class="small">' + esc(s.note) + '</p>' : '') + '</div></div></div>';
    }).join('');
  }
  function menu(show) {
    var mn = $('#menu'), b = $('#mb'); if (show == null) show = mn.hidden;
    if (show) drawMenu();
    mn.hidden = !show; b.setAttribute('aria-expanded', String(show)); document.body.classList.toggle('menuon', show);
  }
  $('#mb').onclick = function () { buzz(); menu(); };
  $('#menu').onclick = function (e) {
    var h = e.target.closest('.mh');
    if (h) { var k = h.getAttribute('data-k'); menuOpen = menuOpen === k ? '' : k; $('#menu').querySelectorAll('.ms').forEach(function (s) { var on = s.querySelector('.mh').getAttribute('data-k') === menuOpen; s.classList.toggle('on', on); s.querySelector('.mh').setAttribute('aria-expanded', String(on)); }); buzz(); return; }
    if (e.target.closest('a')) { buzz(); menu(false); }
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#menu').hidden) menu(false); });

  // ---------- messages from Dobby ----------
  DobbyLink.on(function (m) {
    if (m.t === '_up' || m.t === '_down') { $('#dot').className = m.t === '_up' ? 'on' : ''; return; }
    if (m.re) delete waiting[m.re];
    if (m.t === 'scroll') { var w = scrollWait[m.re]; delete scrollWait[m.re]; if (w) w({ text: m.text }); return; }
    if (m.t === 'tell') { if (m.id && m.text) { (tells[m.id] = tells[m.id] || []).push({ w: 'dob', x: m.text }); saveTells(); if (sch) sch.refresh(); else toast('Dobby says: ' + String(m.text).slice(0, 80)); } return; }
    if (m.t === 'reply' || m.t === 'err' || m.t === 'made') { chat.push({ w: 'dob', x: m.text, ticket: m.ticket || null }); saveChat(); if (m.t !== 'reply') toast(m.text); }
    if (m.t === 'jobs') { jobs = m; mistyCard(); drawMenu(); }
    if (m.t === 'wrongkey') { $('#main').innerHTML = '<div class="card">This phone\'s Dobby holds Misty\'s link, sir, not yours. Open your own Dobby install link once to fix it.</div>'; return; }
    route(true);
  });

  // ---------- pages ----------
  function route(soft) {
    var h = location.hash.replace(/^#\/?/, '');
    var k = h.match(/^key\/([A-Za-z0-9_-]{40,})$/);
    if (k) { DobbyLink.setKey(k[1]); history.replaceState(null, '', location.pathname + '#/talk'); DobbyLink.start().then(function () { send({ t: 'jobs' }).catch(function () {}); }); toast('Linked to Dobby.'); h = 'talk'; }
    if (!DobbyLink.key()) { $('#main').innerHTML = '<div class="card">Open the install link from the Lenovo once to link this phone.</div>'; return; }
    var an = h.match(/^answer\/([A-Za-z0-9_-]{10,80})\/(ship|change|look)$/);
    if (an) { ans = { id: an[1], say: an[2] === 'look' ? '' : an[2] }; h = 'answer'; }
    var p = /^(talk|jobs|new|answer)$/.test(h) ? h : 'talk';
    $('#home').hidden = p === 'talk'; if (!soft && !$('#menu').hidden) menu(false);
    if (soft && p === page && (p === 'new' || (p === 'answer' && $('#at') && $('#at').value))) return;   // don't wipe half-typed words
    if (soft && p === 'talk' && page === 'talk') { drawLog(); return; }
    var moved = p !== page || !soft; page = p;
    document.body.classList.toggle('talkmode', p === 'talk');
    if (p !== 'talk') dropTalk();
    ({ talk: talk, jobs: jobsPage, new: newPage, answer: answerPage })[p]();
    // slide the new page in (CSS keyframe on transform/opacity; not View Transitions, which swallow taps)
    if (moved) { var mn = $('#main'); mn.classList.remove('enter'); void mn.offsetWidth; mn.classList.add('enter'); clearTimeout(route.k); route.k = setTimeout(function () { mn.classList.remove('enter'); }, 260); }
  }
  window.addEventListener('hashchange', function () { route(false); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#home')) buzz(); }, true);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && DobbyLink.ready()) send({ t: 'jobs' }).catch(function () {}); });
  setInterval(function () { if (!document.hidden && DobbyLink.ready()) send({ t: 'jobs' }).catch(function () {}); }, 120000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  if (DobbyLink.key()) DobbyLink.start().then(function () { send({ t: 'jobs' }).catch(function () {}); });
  route(false);
})();
