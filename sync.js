// Optional copy of everything to her own Google Sheet, through a small Apps Script she owns (sheet/Code.gs).
// The phone stays the main copy, so the app works with no signal; the Sheet catches up when it can.
(function () {
  'use strict';
  var S = window.Store, busy = false, again = false, timer = null;
  function cfg() { var s = S.get().settings; return { url: (s.syncUrl || '').trim(), key: s.syncKey || '' }; }
  function okUrl(u) { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u); }
  function status(t) { var s = S.get().settings; s.syncStatus = t; S.persist(); var el = document.getElementById('syncStat'); if (el) el.textContent = t; }
  function withNames(st) { var o = JSON.parse(JSON.stringify(st)); var by = (window.App && App.BY) || {}; o.logs.forEach(function (l) { if (by[l.ex]) l.name = by[l.ex].name; }); delete o.settings.syncKey; delete o.settings.fitKey; return o; }
  function send() {
    var c = cfg(); if (!c.url || !okUrl(c.url) || !c.key) return Promise.resolve(false);
    if (busy) { again = true; return Promise.resolve(false); }
    busy = true;
    return fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: c.key, data: withNames(S.get()) }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) throw new Error(j.error || 'failed'); S.get().settings.syncPending = false; status('Copied to the Sheet ' + new Date().toLocaleString()); return true; })
      .catch(function (e) { S.get().settings.syncPending = true; status('Not copied yet (' + (navigator.onLine ? e.message : 'no signal') + '). It will try again.'); return false; })
      .then(function (ok) { busy = false; if (again) { again = false; send(); } return ok; });
  }
  function push() { clearTimeout(timer); timer = setTimeout(send, 1500); }
  function load() {
    var c = cfg();
    return fetch(c.url + '?key=' + encodeURIComponent(c.key)).then(function (r) { return r.json(); });
  }
  window.addEventListener('online', function () { if (S.get().settings.syncPending) send(); });
  setTimeout(function () { if (S.get().settings.syncPending) send(); }, 3000);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function renderSettings(box) {
    var s = S.get().settings;
    box.innerHTML = '<p class="muted small">Optional. Keeps a copy in a Google Sheet you own, so nothing is lost if the phone is. Setup steps are in the guide that came with the app.</p>' +
      '<label class="field">Web app address<input id="syu" placeholder="https://script.google.com/macros/s/…/exec" value="' + esc(s.syncUrl) + '"></label>' +
      '<label class="field">Password (the SECRET in the script)<input id="syk" type="password" value="' + esc(s.syncKey) + '"></label>' +
      '<div class="row"><button class="btn sec" id="sysave">Save and test</button><button class="btn sec" id="sypush">Copy now</button><button class="btn sec" id="syload">Load from the Sheet</button></div><p class="small" id="syncStat">' + esc(s.syncStatus || '') + '</p>';
    document.getElementById('sysave').onclick = function () {
      var u = document.getElementById('syu').value.trim(), k = document.getElementById('syk').value;
      if (u && !okUrl(u)) { status('That does not look like an Apps Script web app address (it should end in /exec).'); return; }
      s.syncUrl = u; s.syncKey = k; S.save();
      if (!u) { status('Sheet copy is off.'); return; }
      status('Testing…');
      fetch(u + '?action=ping&key=' + encodeURIComponent(k)).then(function (r) { return r.json(); }).then(function (j) { status(j.ok ? 'Connected. Copying now…' : 'The Sheet said: ' + j.error); if (j.ok) send(); }).catch(function () { status('Could not reach the Sheet. Check the address and that the web app is deployed for "Anyone".'); });
    };
    document.getElementById('sypush').onclick = function () { status('Copying…'); send(); };
    document.getElementById('syload').onclick = function () {
      status('Loading…');
      load().then(function (j) {
        if (!j.ok) { status('The Sheet said: ' + j.error); return; }
        if (!j.data || !S.validate(j.data)) { status('The Sheet has no saved data yet.'); return; }
        if (!confirm('Replace what is on this phone with the Sheet copy (' + j.data.logs.length + ' entries)?')) { status(''); return; }
        j.data.settings.syncUrl = s.syncUrl; j.data.settings.syncKey = s.syncKey; j.data.settings.fitUrl = s.fitUrl; j.data.settings.fitKey = s.fitKey;
        S.replace(j.data); status('Loaded from the Sheet.'); if (window.App) App.route();
      }).catch(function () { status('Could not reach the Sheet.'); });
    };
  }
  window.Sync = { push: push, send: send, renderSettings: renderSettings, okUrl: okUrl };
})();
