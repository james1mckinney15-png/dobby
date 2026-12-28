// Dobby app (Drew only): Talk with Dobby, see the job box, send new tickets, handle Misty's tasks. All traffic goes through link.js.
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t) { var e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.k); toast.k = setTimeout(function () { e.hidden = true; }, 3000); }
  var CHAT = 'dobby-chat', chat = []; try { chat = JSON.parse(localStorage.getItem(CHAT) || '[]'); } catch (e) {}
  // Last job list stays on the phone (JOBS), so an open shows it at once; the listener answers "same" when nothing changed
  // (one small ntfy message instead of a big split list; ntfy allows 250 messages a day, ticket job-20261224-1104).
  var JOBS = 'dobby-app-jobs', jobs = null, jobsAsked = 0, waiting = {}, page = 'talk', pend = [], shown = -1;
  try { jobs = JSON.parse(localStorage.getItem(JOBS) || 'null'); if (jobs && jobs.t !== 'jobs') jobs = null; } catch (e) {}
  function askJobs(full) { jobsAsked = Date.now(); return send({ t: 'jobs', have: !full && jobs && jobs.h ? jobs.h : '' }); }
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
      return '<div class="mt"><span>' + esc(t.title) + (t.say ? ' <span class="small">' + esc(t.say) + '</span>' : '') + (t.out ? ' <span class="tag h">Outside</span>' : '') + (t.ord ? ' <span class="tag h">Needs order</span>' : t.edits ? ' <span class="tag">Edit</span>' : '') + ' <span class="tag">' + esc(t.s) + '</span></span>' + b + '</div>';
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

  // ---------- Jobs screen (ticket job-20261224-2209): Needs you / All tabs, cards that answer a stopped ticket, plain words only ----------
  // #/jobs/<id> (every ntfy ping) and #/answer/<id>/<ship|change|look> (ping buttons) open it scrolled to that ticket's card.
  var J = { tab: '', focus: '', pre: '', pin: '', doneOpen: false, sent: {}, change: {}, flash: '' };
  var HOLD = { 'paused-5h': 'Paused: 5-hour limit', 'paused-weekly': 'Paused: weekly cap', 'spend-limit': 'Paused: spend limit', limit: 'Paused: usage limit' };
  function plain(s) {   // last-line cleanup in case an old listener sends raw notes
    var t = String(s || '').replace(/^JOBBOX:\s*[\w-]+\s*\|\s*/i, '').replace(/\[[^\]]*\]/g, ' ').replace(/\b(dobby|wk-mh|sw)-\d+\b/gi, ' ').replace(/\b(?=[a-f]*\d)[0-9a-f]{7,40}\b/g, ' ')
      .replace(/,?\s*\bsir\b/gi, '').replace(/\bmaster's\b/gi, 'your').replace(/\bmaster\b/gi, 'you').replace(/!+/g, '.').replace(/\s+([.,])/g, '$1').replace(/\s+/g, ' ').trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
  }
  function clock(ms) { var d = new Date(ms); return isNaN(d) ? '' : d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function needsList() { return ((jobs && jobs.stopped) || []).filter(function (r) { return r.ask; }); }
  function waitingOnYou(r) { var s = J.sent[r.id] || r.said; return r.ask && s !== 'sent' && s !== 'later'; }
  function shot(id) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz='; }
  function needCard(r) {
    var s = J.sent[r.id] || r.said, ch = J.change[r.id], rv = r.ask === 'review', id = esc(r.id);
    var h = '<article class="jc need' + (J.flash === r.id ? ' flash' : '') + '" id="c-' + id + '" data-id="' + id + '"><h3>' + esc(r.n) + '</h3>' +
      '<p class="ln">' + esc(plain(r.line || r.why) || 'Needs your answer.') + '</p>';
    if (r.shots && r.shots.length) h += '<div class="shots">' + r.shots.map(function (x, i) { return '<button type="button" class="th" data-shot="' + esc(x) + '" aria-label="Screenshot ' + (i + 1) + '"><img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + shot(x) + 'w480"><span>Screenshot</span></button>'; }).join('') + '</div>';
    if (s === 'sent') return h + '<p class="sent">Sent to Dobby</p></article>';
    if (ch != null) return h + '<textarea class="f chg" data-chg="' + id + '" placeholder="What to change">' + esc(ch) + '</textarea><div class="acts"><button class="pri" data-go="change" data-t="' + id + '">Send</button><button class="sec" data-x="' + id + '">Cancel</button></div></article>';
    return h + (s === 'later' ? '<p class="park">Not now</p>' : '') + '<div class="acts">' +
      (rv ? '<button class="pri' + (J.pre === 'ship' && J.focus === r.id ? ' hint' : '') + '" data-go="ship" data-t="' + id + '">Ship it</button><button class="sec" data-chgo="' + id + '">Change it</button>'
        : '<button class="pri" data-go="yes" data-t="' + id + '">Yes</button>' + (s === 'later' ? '<button class="sec" data-chgo="' + id + '">Change it</button>' : '<button class="sec" data-go="later" data-t="' + id + '">Not now</button>')) + '</div></article>';
  }
  function runCard(r) {
    var at = Date.parse(r.since || ''), who = r.who === 'misty' ? '<span class="tag m">Misty</span>' : '';
    return '<article class="jc run" id="c-' + esc(r.id) + '"><h3>' + esc(r.n) + who + '</h3><p class="ln">' + esc(r.line || 'Working on it') + (at ? ' · since ' + clock(at) : '') + '</p><div class="prog" role="progressbar" aria-label="Working"><i></i></div>' +
      '<div class="acts"><button class="sec" data-tell="' + esc(r.id) + '">Message</button></div></article>';
  }
  function jobsPage() {
    var m = $('#main');
    if (!jobs) {
      if (jobsAsked && Date.now() - jobsAsked > 20000) { m.innerHTML = '<div class="jobs"><div class="card">The Lenovo has not sent the job list yet. It may be asleep or out of messages for today.<div class="acts"><button class="sec" id="jr">Ask again</button></div></div></div>'; $('#jr').onclick = function () { buzz(); askJobs(true).catch(function () {}); route(true); }; return; }
      m.innerHTML = '<div class="jobs"><div class="sk"></div><div class="sk s"></div><div class="sk"></div></div>';
      clearTimeout(jobsPage.k); jobsPage.k = setTimeout(function () { if (!jobs && page === 'jobs') route(true); }, 21000); return;
    }
    var needs = needsList(), open = needs.filter(waitingOnYou), stray = J.pin && !J.sent[J.pin] && !((jobs.stopped || []).concat(jobs.done || [], jobs.running || [], jobs.queue || [])).some(function (r) { return r.id === J.pin; });
    if (stray) open = [{ id: J.pin, n: 'This job', line: 'Not in the latest list. Your answer still goes to the Lenovo.', ask: 'review', shots: [] }].concat(open);
    var tab = J.tab || (open.length ? 'needs' : 'all');
    if (J.focus && !J.tab) tab = open.some(function (r) { return r.id === J.focus; }) ? 'needs' : 'all';
    var shown = needs.filter(function (r) { return waitingOnYou(r) || J.sent[r.id]; });   // answered this visit: keep the card, it says "Sent to Dobby"
    if (stray) shown = open.slice(0, 1).concat(shown);
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var today = (jobs.done || []).filter(function (r) { return !r.at || r.at >= t0.getTime(); }), fails = (jobs.stopped || []).filter(function (r) { return !r.ask; });
    if (J.focus && today.some(function (r) { return r.id === J.focus; })) J.doneOpen = true;
    var h = '<div class="jobs"><div class="tabs" role="tablist"><button role="tab" data-tab="needs" aria-selected="' + (tab === 'needs') + '">Needs you' + (open.length ? ' <b>' + open.length + '</b>' : '') + '</button><button role="tab" data-tab="all" aria-selected="' + (tab === 'all') + '">All</button></div>';
    if (jobs.hold) h += '<div class="note warn">' + esc(HOLD[jobs.hold] || 'Paused') + '</div>';
    if (jobs.stale) h += '<div class="note">Drive is busy. Showing the last list.</div>';
    if (tab === 'needs') h += shown.length ? shown.map(needCard).join('') : '<div class="none">Nothing needs you.</div>';
    else {
      var all = stray ? open.slice(0, 1).concat(needs) : needs;
      if (all.length) h += '<h2>Needs you</h2>' + all.map(needCard).join('');
      h += '<h2>Running</h2>' + ((jobs.running || []).length ? jobs.running.map(runCard).join('') : '<div class="none">Nothing running.</div>');
      h += '<h2>Up next</h2>' + ((jobs.queue || []).length ? '<div class="list">' + jobs.queue.map(function (r) { return '<div class="li" id="c-' + esc(r.id) + '"><span>' + esc(r.n) + '</span>' + (r.who === 'misty' ? '<span class="tag m">Misty</span>' : '') + (r.held ? '<span class="tag h">Held</span>' : '') + (r.ord ? '<span class="tag h">Needs order</span>' : '') + '</div>'; }).join('') + '</div>' : '<div class="none">Nothing waiting.</div>');
      if (fails.length) h += '<h2>Stopped</h2><div class="list">' + fails.map(function (r) { return '<div class="li col" id="c-' + esc(r.id) + '"><span>' + esc(r.n) + '</span><small>' + esc(plain(r.line || r.why)) + '</small></div>'; }).join('') + '</div>';
      h += '<button type="button" class="fold" id="dt" aria-expanded="' + J.doneOpen + '"><span>Done today</span><b>' + today.length + '</b><i aria-hidden="true"></i></button>';
      if (J.doneOpen) h += today.length ? '<div class="list">' + today.map(function (r) { return '<div class="li col' + (J.flash === r.id ? ' flash' : '') + '" id="c-' + esc(r.id) + '"><span>' + esc(r.n) + '</span>' + (r.line ? '<small>' + esc(plain(r.line)) + '</small>' : '') + '</div>'; }).join('') + '</div>' : '<div class="none">None yet.</div>';
    }
    h += '<p class="upd">Updated ' + clock(jobs.at) + ' <button id="rf" class="sec">Refresh</button></p></div>';
    m.innerHTML = h;
    if (J.focus) {
      var f = document.getElementById('c-' + J.focus);
      if (f) { J.flash = J.focus; f.classList.add('flash'); setTimeout(function () { f.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }, 30); }
      J.focus = ''; setTimeout(function () { J.flash = ''; J.pre = ''; }, 2200);
    }
  }
  function answer(id, say, text, b) {
    if (b) b.disabled = true; buzz();
    send({ t: 'answer', ticket: id, say: say, text: text || '' }).then(function () { J.sent[id] = say === 'later' ? 'later' : 'sent'; delete J.change[id]; jobsPage(); }, function () { if (b) b.disabled = false; });
  }
  $('#main').addEventListener('click', function (e) {
    if (page !== 'jobs') return;
    var b = e.target.closest('button'); if (!b) return;
    var d = b.dataset;
    if (d.tab) { buzz(); J.tab = d.tab; jobsPage(); return; }
    if (b.id === 'dt') { buzz(); J.doneOpen = !J.doneOpen; jobsPage(); return; }
    if (b.id === 'rf') { b.disabled = true; buzz(); askJobs(true).then(function () { setTimeout(function () { b.disabled = false; }, 1500); }, function () { b.disabled = false; }); return; }
    if (d.shot) { buzz(); viewShot(d.shot); return; }
    if (d.chgo) { buzz(); J.change[d.chgo] = ''; jobsPage(); var ta = document.querySelector('[data-chg="' + d.chgo + '"]'); if (ta) ta.focus(); return; }
    if (d.x) { delete J.change[d.x]; jobsPage(); return; }
    if (d.tell) { var r = (jobs.running || []).filter(function (x) { return x.id === d.tell; })[0]; location.hash = '#/talk'; setTimeout(function () { if (r) talkToJob({ id: r.id, title: r.n }); }, 400); return; }
    if (d.go) {
      if (d.go === 'change') { var tx = (J.change[d.t] || '').trim(); if (!tx) return toast('Say what to change.'); return answer(d.t, 'change', tx, b); }
      answer(d.t, d.go, '', b);
    }
  });
  $('#main').addEventListener('input', function (e) { if (e.target.dataset && e.target.dataset.chg) J.change[e.target.dataset.chg] = e.target.value; });
  $('#main').addEventListener('error', function (e) {   // a thumbnail Drive won't serve: plain Screenshot button stays
    if (e.target.tagName === 'IMG' && e.target.closest('.th')) e.target.closest('.th').classList.add('noimg');
  }, true);
  function viewShot(id) {
    var v = document.createElement('div'); v.className = 'lbox'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', 'Screenshot');
    v.innerHTML = '<img alt="Screenshot" referrerpolicy="no-referrer" src="' + shot(id) + 'w2000"><div class="acts"><a class="sec btn" target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + esc(id) + '/view">Open in Drive</a><button class="pri" type="button">Close</button></div>';
    v.onclick = function (e) { if (e.target === v || e.target.closest('button')) v.remove(); };
    document.body.appendChild(v);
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

  // ---------- Menu: stacked sections, one folds open at a time. Links come from the Lenovo (jobs.links), not from this public repo. ----------
  var menuOpen = 'dobby';
  function drawMenu() {
    var nb = needsList().filter(waitingOnYou).length;
    var mn = $('#menu'), secs = [{ k: 'dobby', name: 'Dobby', items: [{ name: 'Jobs', href: '#/jobs', n: nb }, { name: 'New scroll', href: '#/new' }, { name: 'Castle', href: '#/talk' }] }];
    secs.push({ k: 'meals', name: 'Meals', items: [{ name: 'Meal planner', href: '#/meals' }] }, { k: 'budget', name: 'Budget', items: [{ name: 'Budget', href: '#/budget' }] }, { k: 'workout', name: 'Workout', items: [{ name: 'Workout', href: '#/workout' }] });
    secs.push({ k: 'more', name: 'More apps', items: [{ name: 'VibeCam', soon: 1 }, { name: 'Shop Helper', soon: 1 }] });
    mn.innerHTML = secs.map(function (s) {
      var on = s.k === menuOpen;
      return '<div class="ms' + (on ? ' on' : '') + '"><button type="button" class="mh" data-k="' + esc(s.k) + '" aria-expanded="' + on + '">' + esc(s.name) + '<i aria-hidden="true"></i></button><div class="mbody"><div>' +
        s.items.map(function (it) { if (it.soon) return '<div class="soon"><span>' + esc(it.name) + '</span><em>Coming soon</em></div>'; return '<a href="' + esc(it.href) + '"' + (it.ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(it.name) + (it.n ? '<b class="cnt">' + it.n + '</b>' : '') + '</a>'; }).join('') +
        (s.note ? '<p class="small">' + esc(s.note) + '</p>' : '') + '</div></div></div>';
    }).join('');
  }
  // the menu is a drawer that slides in from the left over a dim scrim (ticket 2209); closed = inert, off screen
  function menuOn() { return document.body.classList.contains('menuon'); }
  function menu(show) {
    var mn = $('#menu'), b = $('#mb'); if (show == null) show = !menuOn();
    if (show) { drawMenu(); mn.hidden = false; void mn.offsetWidth; }
    mn.inert = !show; mn.setAttribute('aria-hidden', String(!show)); b.setAttribute('aria-expanded', String(show)); document.body.classList.toggle('menuon', show);
  }
  $('#mb').onclick = function () { buzz(); menu(); };
  $('#scrim').onclick = function () { menu(false); };
  $('#menu').onclick = function (e) {
    var h = e.target.closest('.mh');
    if (h) { var k = h.getAttribute('data-k'); menuOpen = menuOpen === k ? '' : k; $('#menu').querySelectorAll('.ms').forEach(function (s) { var on = s.querySelector('.mh').getAttribute('data-k') === menuOpen; s.classList.toggle('on', on); s.querySelector('.mh').setAttribute('aria-expanded', String(on)); }); buzz(); return; }
    if (e.target.closest('a')) { buzz(); menu(false); }
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOn()) menu(false); });

  // ---------- Meals, Budget, Workout: frames (ticket 2121). The planner link arrives from the Lenovo in jobs.links (entry with "exec"); nothing private lives in this repo. ----------
  var FRAMES = { meals: 1, budget: 1, workout: 1 };
  function planner() { var l = ((jobs && jobs.links) || []).filter(function (x) { return x && x.exec && /^https:\/\/script\.google\.com\//.test(x.exec); })[0]; return l ? { exec: l.exec, url: l.url || l.exec } : null; }
  function tod() { var h = new Date().getHours(); return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'noon' : h >= 17 && h < 23 ? 'night' : 'midnight'; }
  function frameSrc(which) {
    var pl = planner();
    if (which === 'workout') return '../workouts/index.html?owner=drew&embed=1' + (pl ? '&fit=' + encodeURIComponent(pl.exec) : '') + '&t=' + Date.now() + '#/today';
    return pl ? pl.exec + (pl.exec.indexOf('?') < 0 ? '?' : '&') + 'embed=1&tab=' + which + '&tod=' + tod() + '&t=' + Date.now() : '';
  }
  function framePage(which) {
    var name = { meals: 'Meals', budget: 'Budget', workout: 'Workout' }[which], pl = planner(), m = $('#main');
    if (which !== 'workout' && !pl) { m.innerHTML = '<div class="card">Links load once linked.</div>'; return; }
    m.innerHTML = '<iframe class="wframe" id="wf" title="' + name + '" src="' + esc(frameSrc(which)) + '"></iframe>' + (which !== 'workout' ? '<a class="obrowser" target="_blank" rel="noopener" href="' + esc(pl.url) + '">Open in browser</a>' : '');
  }
  // every app open and return: the open frame gets fresh numbers; otherwise Workout loads once in a hidden frame so it sends its numbers to the planner
  function refreshFrames() {
    if (!DobbyLink.key()) return;
    if (FRAMES[page]) { var f = $('#wf'); if (f) f.src = frameSrc(page); return; }
    if (!planner()) return;
    var old = $('#wkbg'); if (old) old.remove();
    var b = document.createElement('iframe'); b.id = 'wkbg'; b.setAttribute('aria-hidden', 'true'); b.tabIndex = -1; b.src = frameSrc('workout'); document.body.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.remove(); }, 20000);
  }
  // ---------- messages from Dobby ----------
  DobbyLink.on(function (m) {
    if (m.t === '_up' || m.t === '_down') { $('#dot').className = m.t === '_up' ? 'on' : ''; return; }
    if (m.re) delete waiting[m.re];
    if (m.t === 'scroll') { var w = scrollWait[m.re]; delete scrollWait[m.re]; if (w) w({ text: m.text }); return; }
    if (m.t === 'tell') { if (m.id && m.text) { (tells[m.id] = tells[m.id] || []).push({ w: 'dob', x: m.text }); saveTells(); if (sch) sch.refresh(); else toast('Dobby says: ' + String(m.text).slice(0, 80)); } return; }
    if (m.t === 'reply' || m.t === 'err' || m.t === 'made') { chat.push({ w: 'dob', x: m.text, ticket: m.ticket || null }); saveChat(); if (m.t !== 'reply') toast(m.text); }
    if (m.t === 'jobs') {
      if (m.same) { if (!jobs || jobs.h !== m.same) { askJobs(true).catch(function () {}); return; } jobs.at = m.at || Date.now(); if (m.misty) jobs.misty = m.misty; }
      else jobs = m;
      try { localStorage.setItem(JOBS, JSON.stringify(jobs)); } catch (e) {}
      mistyCard(); drawMenu();
    }
    if (m.t === 'wrongkey' && !DobbyLink.mine(m.re)) return;   // an old one replayed from the last 12 h (fresh install): not about this phone
    if (m.t === 'wrongkey') { $('#main').innerHTML = '<div class="card">This phone\'s Dobby holds Misty\'s link, sir, not yours. Open your own Dobby install link once to fix it.</div>'; return; }
    route(true);
  });

  // ---------- pages ----------
  function route(soft) {
    var h = location.hash.replace(/^#\/?/, '');
    var k = h.match(/^key\/([A-Za-z0-9_-]{40,})$/);
    if (k) { if (k[1] !== DobbyLink.key()) { jobs = null; try { localStorage.removeItem(JOBS); } catch (e) {} } DobbyLink.setKey(k[1]); history.replaceState(null, '', location.pathname + '#/talk'); DobbyLink.start().then(function () { askJobs(true).catch(function () {}); }); toast('Linked to Dobby.'); h = 'talk'; }
    if (!DobbyLink.key()) { $('#main').innerHTML = '<div class="card">Open the install link from the Lenovo once to link this phone.</div>'; return; }
    // ping links: #/jobs/<id> (tap) and #/answer/<id>/<ship|change|look> (buttons) open the Jobs screen at that card
    var an = h.match(/^answer\/([A-Za-z0-9_-]{10,80})\/(ship|change|look)$/), jf = h.match(/^jobs\/([A-Za-z0-9_-]{10,80})$/);
    if (!soft && (an || jf)) {
      J.focus = (an || jf)[1]; J.tab = ''; J.pre = an ? an[2] : '';
      if (an) { J.pin = an[1]; if (an[2] === 'change' && J.change[an[1]] == null) J.change[an[1]] = ''; }
      history.replaceState(null, '', location.pathname + '#/jobs');
    }
    if (an || jf) h = 'jobs';
    var p = /^(talk|jobs|new|meals|budget|workout)$/.test(h) ? h : 'talk';
    $('#home').hidden = p === 'talk'; if (!soft && menuOn()) menu(false);
    $('#ttl').textContent = { talk: 'Dobby', jobs: 'Jobs', new: 'New scroll', meals: 'Meals', budget: 'Budget', workout: 'Workout' }[p];
    if (soft && p === page && (p === 'new' || (p === 'jobs' && document.activeElement && document.activeElement.classList.contains('chg')))) return;   // don't wipe half-typed words
    if (soft && p === 'talk' && page === 'talk') { drawLog(); return; }
    if (soft && p === page && FRAMES[p] && $('#wf')) return;   // never reload a frame because a message arrived
    var moved = p !== page || !soft; page = p;
    document.body.classList.toggle('talkmode', p === 'talk'); document.body.classList.toggle('framemode', !!FRAMES[p]);
    if (p !== 'talk') dropTalk();
    ({ talk: talk, jobs: jobsPage, new: newPage, meals: function () { framePage('meals'); }, budget: function () { framePage('budget'); }, workout: function () { framePage('workout'); } })[p]();
    // slide the new page in (CSS keyframe on transform/opacity; not View Transitions, which swallow taps)
    if (moved) { var mn = $('#main'); mn.classList.remove('enter'); void mn.offsetWidth; mn.classList.add('enter'); clearTimeout(route.k); route.k = setTimeout(function () { mn.classList.remove('enter'); }, 260); }
  }
  window.addEventListener('hashchange', function () { route(false); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#home')) buzz(); }, true);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refreshFrames(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && DobbyLink.ready() && Date.now() - jobsAsked > 30000) askJobs().catch(function () {}); });
  setInterval(function () { if (!document.hidden && DobbyLink.ready()) askJobs().catch(function () {}); }, 300000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  if (jobs) mistyCard();
  if (DobbyLink.key()) DobbyLink.start().then(function () { askJobs().catch(function () {}); });
  route(false);
  refreshFrames();   // cold open counts as an open: Workout sends today's numbers to the planner (ticket 2121)
})();
