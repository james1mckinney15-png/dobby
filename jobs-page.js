// Second half of jobs.js: the pages themselves, the history sheet's top, taps and messages. Works when ME.jobs or ME.jobsPage is set (me.js).
(function () {
  'use strict';
  var P = window.JobsParts; if (!P) return;
  var J = P.J, $ = P.$, esc = P.esc, list = P.list, on = '';   // on: the jobs route showing now ('jobs' | 'new' | '')
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} }
  function showing() { return $('#app').classList.contains('jobsmode') ? on : ''; }
  function redraw() { if (showing() === 'jobs') draw(); else if (!showing() && window.DobbyPage) DobbyPage.refresh(true); }
  function typing() { var a = document.activeElement; return !!(a && a.closest('.jobs') && /^(TEXTAREA|INPUT)$/.test(a.tagName)); }

  // History sheet, "Your jobs": what needs an answer first, then running, up next, done today.
  function top() {
    var h = '<h3>Your jobs</h3><div class="jobs jtop">';
    if (!P.jobs()) h += '<div class="none">The job list is on its way.</div>';
    else {
      var a = P.asks().filter(function (r) { return P.waitingOnYou(r) || J.sent[r.id]; }), q = list('queue').slice(0, 6), d = P.today().slice(0, 6);
      h += a.map(P.needCard).join('') + list('running').map(P.runCard).join('') + (q.length ? '<h2>Up next</h2>' + P.box(q, P.queueRow) : '') + (d.length ? '<h2>Done today</h2>' + P.box(d, P.colRow) : '');
      if (!a.length && !list('running').length && !q.length && !d.length) h += '<div class="none">Nothing in the job box.</div>';
    }
    return h + '<div class="acts"><button class="sec" data-to="#/jobs">All jobs</button><button class="sec" data-to="#/new">New scroll</button></div></div>';
  }
  // ---------- the page: Active, Pending, Completed ----------
  window.addEventListener('hashchange', function () { if (!/^#\/(jobs|answer|new)/.test(location.hash)) on = ''; });   // leaving the page: the next open starts clean
  function cant(k) { return '<div class="note warn cant">Can\'t connect <button class="sec" data-rf="' + k + '">Try again</button></div>'; }
  function none() { return '<div class="none">Nothing here</div>'; }
  function draw() {
    var m = $('#main'), jobs = P.jobs(), head = (ME.jobs ? '' : '<button type="button" class="sec jback" data-back="1">Back</button>');
    if (!jobs) {
      m.innerHTML = '<h1>Jobs</h1><div class="jobs">' + head + (J.down ? cant(1) : '<div class="sk"></div><div class="sk"></div>') + '</div>';
      return;
    }
    var asks = P.asks(), needs = asks.filter(P.waitingOnYou), has = function (r) { return r.id === J.pin; };
    if (J.pin && !J.sent[J.pin] && !['stopped', 'done', 'running', 'queue'].some(function (k) { return list(k).some(has); })) {
      var stray = { id: J.pin, n: 'This job', line: 'Not in the latest list.', ask: 'review', shots: [] };
      asks = [stray].concat(asks); needs = [stray].concat(needs);
    }
    if (J.focus) { J.flash = J.focus; J.tab = list('queue').some(function (r) { return r.id === J.focus; }) ? 'pending' : list('done').some(function (r) { return r.id === J.focus; }) ? 'done' : 'active'; }
    var tab = J.tab || 'active';
    var tb = function (k, t) { return '<button role="tab" data-tab="' + k + '" aria-selected="' + (tab === k) + '">' + t + '</button>'; };
    var h = '<h1>Jobs</h1><div class="jobs">' + head + '<div class="tabs" role="tablist">' + tb('active', 'Active' + (needs.length ? ' <b>' + needs.length + '</b>' : '')) + tb('pending', 'Pending') + tb('done', 'Completed') + '</div>';
    if (jobs.focus) h += '<p class="foc">' + esc(jobs.focus) + '</p>';
    if (jobs.hold) h += '<div class="note warn">' + esc(P.HOLD[jobs.hold] || 'Paused') + '</div>';
    if (J.down || jobs.stale) h += cant(1);
    if (tab === 'active') {
      var run = list('running'), fails = list('stopped').filter(function (r) { return !r.ask; });
      h += asks.map(P.needCard).join('') + run.map(P.runCard).join('') + (fails.length ? '<h2>Stopped</h2>' + P.box(fails, P.colRow) : '') + (asks.length || run.length || fails.length ? '' : none());
    } else if (tab === 'pending') {
      var q = list('queue');
      h += q.length ? '<div class="list">' + q.map(P.pendRow).join('') + '</div>' : none();
    } else {
      var d = J.done;
      if (!d.rows) h += d.failed ? cant('done') : '<div class="sk"></div><div class="sk"></div>';
      else h += (d.rows.length ? '<div class="list">' + d.rows.map(P.doneRow).join('') + '</div>' : none()) + (d.failed ? cant('done') : d.next ? '<button class="sec" data-more="1"' + (d.busy ? ' disabled' : '') + '>More</button>' : '');
    }
    m.innerHTML = h + '<p class="upd">Loaded ' + P.clock(jobs.at) + '</p></div>';
    if (J.focus) {
      var f = document.getElementById('c-' + J.focus); J.focus = '';
      if (f) setTimeout(function () { f.scrollIntoView({ block: 'center' }); }, 30);
      setTimeout(function () { J.flash = ''; J.pre = ''; }, 2200);
    }
  }
  P.hooks.changed = function () { if (showing() === 'jobs') { if (!typing()) draw(); } else if (window.DobbyPage) DobbyPage.refresh(); };
  // Finished jobs, a page at a time. from '' = the newest again.
  var doneT = 0;
  function moreDone(from) {
    var d = J.done; d.busy = true; d.failed = false; clearTimeout(doneT);
    var bad = function () { d.busy = false; d.failed = true; redraw(); };
    doneT = setTimeout(bad, 20000);
    P.send({ t: 'done', from: from }).catch(function () { clearTimeout(doneT); bad(); });
  }
  // Each open starts clean: Active tab, nothing left open, fresh list.
  function page(id) {
    var fresh = on !== 'jobs';
    on = 'jobs';
    if (fresh) { J.tab = ''; J.pick = ''; J.sel = ''; J.read = {}; J.msg = {}; J.plan = {}; J.wait = {}; J.done.rows = null; }
    if (id) { J.focus = id; J.tab = ''; history.replaceState(null, '', location.pathname + '#/jobs'); }
    draw();
    if (Date.now() - P.asked() > 5000) (DobbyLink.ready() ? Promise.resolve() : DobbyLink.start()).then(function () { return P.ask(); }).catch(function () { if (!P.jobs()) { J.down = true; redraw(); } });
  }
  function answerPage(id, say) { if (!/^[\w-]{10,80}$/.test(id || '')) return page(); J.pin = id; J.pre = say; if (say === 'change' && J.change[id] == null) J.change[id] = ''; page(id); }
  function newPage() {
    on = 'new';
    var sel = function (id, a, d) { return '<select id="' + id + '">' + a.map(function (x) { return '<option' + (x === d ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>'; };
    $('#main').innerHTML = '<h1>New scroll</h1><div class="jobs jnew"><label>Title<input id="nt" maxlength="60"></label><label>Task<textarea id="nb"></textarea></label><div class="acts"><label>Kind' + sel('nk', ['other', 'efficiency'], 'other') + '</label><label>Size' + sel('ns', ['small', 'medium', 'large'], 'medium') + '</label></div>' +
      '<div class="acts"><label class="ck"><input type="checkbox" id="np"> Top</label><label class="ck"><input type="checkbox" id="nv" checked> Visible</label></div><button class="pri" data-new="1">Send</button></div>';
  }
  function sendNew(b) {
    var o = { t: 'new', title: $('#nt').value.trim(), body: $('#nb').value.trim(), kind: $('#nk').value, size: $('#ns').value, top: $('#np').checked, visible: $('#nv').checked };
    if (!o.title || !o.body) return P.toast('Title and task, sir.');
    b.disabled = true; P.send(o).then(function () { P.toast('Sent to Dobby.'); location.hash = '#/jobs'; }, function () { b.disabled = false; });
  }
  function answer(id, say, text, b) {
    b.disabled = true;
    P.send({ t: 'answer', ticket: id, say: say, text: text || '' }).then(function () { J.sent[id] = say === 'later' ? 'later' : 'sent'; delete J.change[id]; if (say !== 'later') P.toast('Sent to Dobby.'); redraw(); }, function () { b.disabled = false; });
  }
  function read(id) {
    if (J.read[id] != null) { delete J.read[id]; return redraw(); }
    J.read[id] = 'Dobby is fetching it…'; redraw();
    var slow = function () { if (J.read[id] === 'Dobby is fetching it…') { J.read[id] = 'No answer from the Lenovo. Try again in a minute.'; redraw(); } };
    P.send({ t: 'scroll', ticket: id }).then(function (mid) { P.readWait[mid] = id; setTimeout(slow, 45000); }, slow);
  }
  function move(id, by) {   // one step; the listener gets the whole queue in its new order
    var q = list('queue'), i = q.findIndex(function (r) { return r.id === id; }), j = i + by; if (i < 0 || j < 0 || j >= q.length) return;
    q.splice(j, 0, q.splice(i, 1)[0]); redraw();
    P.send({ t: 'order', ids: q.filter(function (r) { return r.id; }).map(function (r) { return r.id; }) }).then(function () { P.toast('Dobby will work them in that order.'); }, function () { P.ask(true).catch(function () {}); });
  }
  function change(id, yes) {   // a finished job: first the plan, then Yes
    var text = (J.edit[id] || '').trim(); if (!text) return P.toast('Say what to change.');
    J.wait[id] = 'busy'; redraw();
    var bad = function () { if (J.wait[id] === 'busy') { delete J.wait[id]; P.toast('Can\'t connect. Try again.'); redraw(); } };
    setTimeout(bad, 90000);
    P.send(yes ? { t: 'again', ticket: id, text: text, plan: J.plan[id] || '' } : { t: 'redo', ticket: id, text: text }).then(function (mid) { P.readWait['c' + mid] = id; }, bad);
  }
  function shotView(id) {
    var v = document.createElement('div'); v.className = 'lbox'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', 'Screenshot');
    v.innerHTML = '<img alt="Screenshot" referrerpolicy="no-referrer" src="' + P.shot(id) + 'w2000"><div class="acts"><a target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view">Open in Drive</a><button type="button">Close</button></div>';
    v.onclick = function (e) { if (e.target === v || e.target.closest('button')) v.remove(); };
    document.body.appendChild(v);
  }
  function focus(attr, id) { var t = document.querySelector('[data-' + attr + '="' + id + '"]'); if (t) t.focus(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.jobs button'); if (!b) return;
    var d = b.dataset; buzz();
    if (d.to) location.hash = d.to;
    else if (d.tab) { J.tab = d.tab; J.pick = ''; J.sel = ''; J.read = {}; if (d.tab === 'done') moreDone(''); draw(); }
    else if (d.rf) { b.disabled = true; if (d.rf === 'done') { moreDone(J.done.rows ? J.done.next : ''); draw(); } else { J.down = false; draw(); (DobbyLink.ready() ? Promise.resolve() : DobbyLink.start()).then(function () { return P.ask(true); }).catch(function () {}); } }
    else if (d.back) { if (history.length > 1) history.back(); else location.hash = '#/dobby'; }
    else if (d.more) { b.disabled = true; moreDone(J.done.next); }
    else if (d.pick) { J.pick = J.pick === d.pick ? '' : d.pick; J.read = {}; draw(); }
    else if (d.mv) move(d.t, +d.mv);
    else if (d.sel) { J.sel = J.sel === d.sel ? '' : d.sel; J.read = {}; if (J.sel) read(J.sel); else draw(); }
    else if (d.redo) change(d.redo, false);
    else if (d.yes) change(d.yes, true);
    else if (d.no) { delete J.plan[d.no]; draw(); }
    else if (d.new) sendNew(b);
    else if (d.shot) shotView(d.shot);
    else if (d.chgo) { J.change[d.chgo] = ''; redraw(); focus('chg', d.chgo); }
    else if (d.x) { delete J.change[d.x]; redraw(); }
    else if (d.read) read(d.read);
    else if (d.up) move(d.up, -1);
    else if (d.tell) { J.msg[d.tell] = ''; redraw(); focus('msg', d.tell); }
    else if (d.mx) { delete J.msg[d.mx]; redraw(); }
    else if (d.say) {
      var t = (J.msg[d.say] || '').trim(); if (!t) return; b.disabled = true;
      P.send({ t: 'tell', ticket: d.say, text: t }).then(function () { told(d.say, 'me', t); J.msg[d.say] = ''; redraw(); }, function () { b.disabled = false; });
    } else if (d.go) {
      var x = (J.change[d.t] || '').trim(); if (d.go === 'change' && !x) return P.toast('Say what to change.');
      answer(d.t, d.go, d.go === 'change' ? x : '', b);
    }
  });
  function told(id, w, x) { var t = P.tells, k; (t[id] = t[id] || []).push({ w: w, x: x }); k = Object.keys(t); k.slice(0, Math.max(0, k.length - 6)).forEach(function (o) { if (o !== id) delete t[o]; }); P.put(P.TELL, t); }
  document.addEventListener('input', function (e) { var d = e.target.dataset || {}; if (d.chg) J.change[d.chg] = e.target.value; if (d.edit) { J.edit[d.edit] = e.target.value; delete J.plan[d.edit]; } if (d.msg) J.msg[d.msg] = e.target.value; });
  document.addEventListener('error', function (e) { var t = e.target.closest && e.target.tagName === 'IMG' && e.target.closest('.jobs .th'); if (t) t.classList.add('noimg'); }, true);   // no thumbnail: the plain button stays

  // A message from the listener. True = it was for the jobs part, nothing for the chat to add.
  function take(m) {
    if (m.t === 'scroll') { var id = P.readWait[m.re]; delete P.readWait[m.re]; if (id && J.read[id] != null) { J.read[id] = m.text || ''; if (!typing()) redraw(); } return true; }
    if (m.t === 'tell') { if (m.id && m.text) { told(m.id, 'dob', m.text); if (J.msg[m.id] == null) P.toast('Dobby says: ' + String(m.text).slice(0, 80)); else if (!typing()) redraw(); } return true; }
    if (m.t === 'done') {
      var d = J.done; clearTimeout(doneT); d.busy = false; d.failed = false;
      d.rows = m.from && d.rows ? d.rows.concat((m.rows || []).filter(function (r) { return !d.rows.some(function (x) { return x.id === r.id; }); })) : (m.rows || []);
      d.next = m.next || ''; if (!typing()) redraw(); return true;
    }
    var asked = m.re && P.readWait['c' + m.re];
    if (asked) {
      delete P.readWait['c' + m.re];
      if (m.t === 'plan') { delete J.wait[asked]; J.plan[asked] = m.text; }
      else if (m.t === 'redone') { J.wait[asked] = 'sent'; delete J.plan[asked]; if (m.text) P.toast(m.text); }
      else if (m.t === 'err') { delete J.wait[asked]; P.toast(m.text); }
      redraw(); return true;
    }
    if (m.t === 'plan' || m.t === 'redone') return true;   // an old one replayed
    if (m.t !== 'jobs') return false;
    P.heard();
    if (m.same) { var j = P.jobs(); if (!j || j.h !== m.same) { P.ask(true).catch(function () {}); return true; } j.at = m.at || Date.now(); }
    else P.set(P.own(m));
    P.put(P.JOBS, P.jobs()); P.links();
    if (showing() === 'jobs' && !typing()) draw();
    return true;
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && DobbyLink.ready() && (ME.jobs || showing() === 'jobs') && Date.now() - P.asked() > 30000) P.ask().catch(function () {}); });
  setInterval(function () { if (!document.hidden && DobbyLink.ready() && (ME.jobs || showing() === 'jobs')) P.ask().catch(function () {}); }, 300000);
  window.DobbyJobs = { on: take, ask: P.ask, needs: P.needs, room: P.room, top: top, page: page, newPage: newPage, answer: answerPage, reset: function () { P.set(null); try { localStorage.removeItem(P.JOBS); } catch (e) {} } };
})();
