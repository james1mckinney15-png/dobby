// Jobs pages (#/jobs, #/new, #/answer/<id>/<say>) and the "Your jobs" part of the history sheet. Works when ME.jobs (Drew) or ME.jobsPage (Misty: her own jobs, through the hand-off) is set in me.js.
// The list comes from the Lenovo listener and is kept on the phone, so an open shows it at once.
(function () {
  'use strict';
  if (!window.ME || !(ME.jobs || ME.jobsPage)) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s) { return document.querySelector(s); }
  function toast(t) { if (window.App && App.toast) App.toast(t); }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }
  function send(o) { return DobbyLink.send(ME.jobs ? o : { t: 'my', q: o }).catch(function () { toast('Not sent. Check your signal.'); throw new Error('x'); }); }
  var JOBS = ME.K.jobs, TELL = ME.K.tell, tells = get(TELL, {}), asked = 0, readWait = {};
  var J = { tab: '', focus: '', pre: '', pin: '', flash: '', pick: '', sel: '', down: false, sent: {}, change: {}, read: {}, msg: {}, done: { rows: null, next: '', busy: false }, edit: {}, plan: {}, wait: {} };
  // Only this person's own rows are kept, whatever the listener sends.
  function own(m) { ['queue', 'running', 'done', 'stopped'].forEach(function (k) { m[k] = (m[k] || []).filter(function (r) { return r && (!r.who || r.who === ME.who); }); }); delete m.misty; return m; }
  var jobs = get(JOBS, null); if (jobs && jobs.t !== 'jobs') jobs = null; if (jobs) { own(jobs); put(JOBS, jobs); }
  function links() {   // the planner's address comes with the job list, never from this public code
    var l = ((jobs && jobs.links) || []).filter(function (x) { return x && x.exec; })[0], s = window.Store && Store.get();
    if (!l || !s || !window.FitLink || !FitLink.okUrl(l.exec) || s.settings.fitUrl === l.exec) return;
    s.settings.fitUrl = l.exec; Store.save(); FitLink.send(true);
    if (window.App && $('#app').classList.contains('tabmode') && !$('#tabF')) App.route();
  }
  links();
  // No list back in 20 s (or not sent): the page says Can't connect.
  var lateT = 0, hooks = {};
  function lost() { J.down = true; if (hooks.changed) hooks.changed(); }
  function heard() { clearTimeout(lateT); lateT = 0; J.down = false; }
  function ask(full) {
    asked = Date.now(); if (!lateT) lateT = setTimeout(lost, 20000);
    return send({ t: 'jobs', have: !full && jobs && jobs.h ? jobs.h : '' }).catch(function (e) { clearTimeout(lateT); lateT = 0; lost(); throw e; });
  }

  var HOLD = { 'paused-5h': 'Paused: 5-hour limit', 'paused-weekly': 'Paused: weekly cap', 'spend-limit': 'Paused: spend limit', limit: 'Paused: usage limit' };
  function plain(s) {   // last-line cleanup in case the listener sends raw notes
    var t = String(s || '').replace(/^JOBBOX:\s*[\w-]+\s*\|\s*/i, '').replace(/\[[^\]]*\]/g, ' ').replace(/\b(dobby|wk-mh|sw)-\d+\b/gi, ' ').replace(/\b(?=[a-f]*\d)[0-9a-f]{7,40}\b/g, ' ')
      .replace(/,?\s*\bsir\b/gi, '').replace(/\bmaster's\b/gi, 'your').replace(/\bmaster\b/gi, 'you').replace(/!+/g, '.').replace(/\s+([.,])/g, '$1').replace(/\s+/g, ' ').trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
  }
  function clock(ms) { var d = new Date(ms); return isNaN(d) ? '' : d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function list(k) { return (jobs && jobs[k]) || []; }
  function waitingOnYou(r) { var s = J.sent[r.id] || r.said; return r.ask && s !== 'sent' && s !== 'later'; }
  function asks() { return list('stopped').filter(function (r) { return r.ask; }); }
  function needs() { return asks().filter(waitingOnYou).length; }
  function today() { var t = new Date().setHours(0, 0, 0, 0); return list('done').filter(function (r) { return !r.at || r.at >= t; }); }
  function room(busy) {   // Dobby's room in the castle (castle.js ROOMS) from what he is doing
    var run = list('running')[0], h = new Date().getHours();
    if (jobs && jobs.hold) return 'sleep';
    if (run) return /^(idle|build|test|read|file|free|wait|house|sleep)$/.test(run.doing || '') ? run.doing : 'build';
    if (busy) return 'read';
    if (list('queue').some(function (r) { return r.held; })) return 'wait';
    return h >= 23 || h < 5 ? 'sleep' : 'idle';
  }

  // ---------- pieces used by the page and the history sheet ----------
  function shot(id) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz='; }
  function fl(r) { return J.flash === r.id ? ' flash' : ''; }
  function needCard(r) {
    var s = J.sent[r.id] || r.said, ch = J.change[r.id], id = esc(r.id);
    var h = '<article class="jc need' + fl(r) + '" id="c-' + id + '"><h3>' + esc(r.n) + '</h3><p class="ln">' + esc(plain(r.line || r.why) || 'Needs your answer.') + '</p>';
    if (r.shots && r.shots.length) h += '<div class="shots">' + r.shots.map(function (x, i) { return '<button type="button" class="th" data-shot="' + esc(x) + '" aria-label="Screenshot ' + (i + 1) + '"><img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + shot(x) + 'w480"><span>Screenshot</span></button>'; }).join('') + '</div>';
    if (s === 'sent') return h + '<p class="sent">Sent to Dobby</p></article>';
    if (ch != null) return h + '<textarea class="chg" aria-label="What to change" data-chg="' + id + '" placeholder="What to change…">' + esc(ch) + '</textarea><div class="acts"><button class="pri" data-go="change" data-t="' + id + '">Send</button><button class="sec" data-x="' + id + '">Cancel</button></div></article>';
    var chg = '<button class="sec" data-chgo="' + id + '">Change it</button>', no = s === 'later' ? '' : '<button class="sec" data-go="later" data-t="' + id + '">Not now</button>';
    return h + (s === 'later' ? '<p class="park">Not now</p>' : '') + '<div class="acts"><button class="pri' + (J.pre === 'ship' && J.flash === r.id ? ' hint' : '') + '" data-go="' + (r.ask === 'review' ? 'ship' : 'yes') + '" data-t="' + id + '">' + (r.ask === 'review' ? 'Ship it' : 'Yes') + '</button>' + (r.ask === 'review' ? chg : no || chg) + '</div></article>';
  }
  // Read / Hide: the whole ticket (hers: her own words), fetched when asked for.
  function reader(id) { var t = J.read[id]; return t == null ? '' : '<pre>' + esc(t) + '</pre>'; }
  function readBtn(id) { return '<button class="sec" data-read="' + id + '" aria-expanded="' + (J.read[id] != null) + '">' + (J.read[id] == null ? 'Read' : 'Hide') + '</button>'; }
  function runCard(r) {
    var at = Date.parse(r.since || ''), id = esc(r.id), m = J.msg[r.id], l = tells[r.id] || [], last = r.last || '';
    return '<article class="jc run' + fl(r) + '" id="c-' + id + '"><h3>' + esc(r.n) + '</h3><p class="ln">' + esc(r.line || 'Working on it') + (at ? ' · since ' + clock(at) : '') + '</p><div class="prog" role="progressbar" aria-label="Working"><i></i></div>' +
      (last ? '<p class="ln last">' + esc(last) + '</p>' : '') + (r.hand ? '<p class="ln hand">' + esc(r.hand) + '</p>' : '') + reader(r.id) +
      (m == null ? '' : '<div class="tl">' + l.map(function (x) { return '<div class="m ' + (x.w === 'me' ? 'me' : 'dob') + '">' + esc(x.x) + '</div>'; }).join('') + '</div><textarea class="chg" data-msg="' + id + '" aria-label="Message to this job" placeholder="Message">' + esc(m) + '</textarea>') +
      '<div class="acts">' + readBtn(id) + (!ME.jobs ? '' : m == null ? '<button class="sec" data-tell="' + id + '">Message</button>' : '<button class="pri" data-say="' + id + '">Send</button><button class="sec" data-mx="' + id + '">Close</button>') + '</div></article>';
  }
  // Pending tab: tap a row, its arrows show on the right.
  function pendRow(r, i, a) {
    var id = esc(r.id), on = J.pick === r.id, mv = function (d, k, t, off) { return '<button class="sec mv" data-mv="' + d + '" data-t="' + id + '" aria-label="' + k + '"' + (off ? ' disabled' : '') + '>' + t + '</button>'; };
    return '<div class="li pend" id="c-' + id + '"><button class="row" data-pick="' + id + '" aria-expanded="' + on + '">' + esc(r.n) + (r.held ? ' <span class="tag">Held</span>' : '') + '</button>' +
      (on ? mv(-1, 'Up', '↑', !i) + mv(1, 'Down', '↓', i === a.length - 1) + readBtn(id) + reader(r.id) : '') + '</div>';
  }
  // Completed tab: tap a job to see what it asked, say a change, Dobby says the plan, Yes makes a new job.
  function doneRow(r) {
    var id = esc(r.id), on = J.sel === r.id, d = r.at ? new Date(r.at).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '';
    var h = '<div class="li done" id="c-' + id + '"><button class="row" data-sel="' + id + '" aria-expanded="' + on + '"><span>' + esc(r.n) + '</span><small>' + esc(d) + '</small></button>';
    if (!on) return h + '</div>';
    var p = J.plan[r.id], w = J.wait[r.id], off = w ? ' disabled' : '';
    h += '<pre>' + esc(J.read[r.id] == null ? '' : J.read[r.id]) + '</pre>';
    if (w === 'sent') return h + '<p class="sent">Sent to Dobby</p></div>';
    h += '<textarea class="chg" data-edit="' + id + '" aria-label="Change" placeholder="Change">' + esc(J.edit[r.id] || '') + '</textarea>';
    if (p) return h + '<p class="plan">' + esc(p) + '</p><div class="acts"><button class="pri" data-yes="' + id + '"' + off + '>Yes</button><button class="sec" data-no="' + id + '">No</button></div></div>';
    return h + '<div class="acts"><button class="pri" data-redo="' + id + '"' + off + '>' + (w ? 'Thinking…' : 'Send') + '</button></div></div>';
  }
  function queueRow(r, i) {
    var id = esc(r.id), t = J.read[r.id];
    return '<div class="li" id="c-' + id + '"><span>' + esc(r.n) + '</span>' + (r.held ? '<span class="tag">Held</span>' : '') + (r.id ? '<button class="sec" data-read="' + id + '">' + (t == null ? 'Read' : 'Hide') + '</button>' + (i ? '<button class="sec" data-up="' + id + '">Up</button>' : '') : '') + (t == null ? '' : '<pre>' + esc(t) + '</pre>') + '</div>';
  }
  function colRow(r) { var l = plain(r.line || r.why); return '<div class="li col' + fl(r) + '" id="c-' + esc(r.id) + '"><span>' + esc(r.n) + '</span>' + (l ? '<small>' + esc(l) + '</small>' : '') + '</div>'; }
  function box(a, f, none) { return a.length ? '<div class="list">' + a.map(f).join('') + '</div>' : '<div class="none">' + none + '</div>'; }
  window.JobsParts = { hooks: hooks, heard: heard, pendRow: pendRow, doneRow: doneRow, J: J, esc: esc, $: $, toast: toast, put: put, send: send, own: own, links: links, ask: ask, HOLD: HOLD, clock: clock, list: list, asks: asks, waitingOnYou: waitingOnYou, today: today, shot: shot, needCard: needCard, runCard: runCard, queueRow: queueRow, colRow: colRow, box: box, needs: needs, room: room, tells: tells, TELL: TELL, JOBS: JOBS, readWait: readWait,
    asked: function () { return asked; }, jobs: function () { return jobs; }, set: function (j) { jobs = j; } };
})();
