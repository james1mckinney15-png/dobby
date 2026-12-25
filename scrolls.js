// Scroll tickets over the castle (ticket job-20261224-1830-castle-scroll-home). Same file in dobby/ and workouts/.
// Drew's scrolls: blue wax seal, left column. Misty's: red wax seal, right column. Each scroll is a job-box ticket.
// Only the scroll being worked on is unrolled (top of its column, glowing); the rest sit rolled and sealed, no labels.
// Scrolls.mount(sceneEl, {me, onOpen(id) -> Promise<{title,text}>, onReorder(ids), onActive(active), onNew()}) -> {update(view), destroy()}
// view: {active: {id, who, title, prompt} | null, drew: [{id, title}], misty: [{id, title}]}
// Scrolls.chat({ec, title, html(), onSend(text), onClose()}) zooms the castle into Dobby's room and opens a chat with the session.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var FANCY = "'Palatino Linotype','Book Antiqua',Palatino,'URW Palladio L',Georgia,serif";
  var CSS = '.scol{position:absolute;top:8px;bottom:8px;z-index:3;width:clamp(46px,15%,120px);display:flex;flex-direction:column;align-items:center;gap:7px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:2px 0 8px}.scol::-webkit-scrollbar{display:none}' +
    '.scol.l{left:6px}.scol.r{right:6px}' +
    '.sroll{position:relative;flex:none;width:78%;max-width:70px;height:40px;margin:-4px 0;border:0;padding:0;background:none;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}' +   // 40 px tap box, 20 px roll drawn inside
    '.sroll::before{content:"";position:absolute;left:0;right:0;top:10px;bottom:10px;border-radius:9px;background:linear-gradient(180deg,#f3e4bd 0%,#e2c98e 45%,#b8955a 100%);box-shadow:0 2px 0 #0006,inset 0 0 0 1px #8a6a3a}' +
    '.sroll::after{content:"";position:absolute;left:-3px;right:-3px;top:8px;bottom:8px;border-left:6px solid #b8955a;border-right:6px solid #b8955a;border-radius:3px}.sroll i{z-index:1}' +
    '.sroll i{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;box-shadow:inset -2px -2px 0 #0004,0 1px 1px #0006}' +
    '.scol.l .sroll i,.sopen.drew .seal{background:radial-gradient(circle at 40% 35%,#7fb2ff,#2456b8 60%,#163a80)}.scol.r .sroll i,.sopen.misty .seal{background:radial-gradient(circle at 40% 35%,#ff8a8a,#b82424 60%,#801616)}' +
    '.sroll.drag{z-index:5;transform:scale(1.12);transition:none}.sroll.drag::before{box-shadow:0 6px 14px #000a}.sroll.ph{opacity:.35}.sroll:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
    '.snew{flex:none;width:44px;height:44px;border-radius:50%;border:2px dashed #e2c98e99;background:#0005;color:#f3e4bd;font:700 20px/1 system-ui,sans-serif;cursor:pointer;padding:0}' +
    '.sopen{position:relative;flex:none;width:100%;border:0;padding:12px 6px 10px;cursor:pointer;color:#2a1a0c;text-align:left;font:12px/1.3 ' + FANCY + ';border-radius:4px;' +
    'background:linear-gradient(90deg,#d9bf86,#f6ead0 12%,#f6ead0 88%,#d9bf86);box-shadow:0 0 10px 3px #b89aff88,0 0 22px 8px #7a5ac055;animation:s-aura 2.6s ease-in-out infinite}' +
    '.sopen::before,.sopen::after{content:"";position:absolute;left:-3px;right:-3px;height:7px;border-radius:4px;background:linear-gradient(180deg,#e2c98e,#8a6a3a)}.sopen::before{top:-3px}.sopen::after{bottom:-3px}' +
    '.sopen b{display:block;font-size:13px;margin-bottom:4px;overflow-wrap:break-word;hyphens:auto}.sopen .pr{display:block;max-height:30vh;overflow:hidden;font-size:11px;color:#4a3420;white-space:pre-wrap;overflow-wrap:anywhere;-webkit-mask-image:linear-gradient(#000 80%,transparent)}' +
    '.sopen .seal{display:block;width:12px;height:12px;border-radius:50%;margin:6px auto 0}' +
    '.sopen .tw{position:absolute;width:4px;height:4px;background:#fff;border-radius:50%;box-shadow:0 0 6px 2px #e6d8ff;animation:s-tw 1.8s infinite;pointer-events:none}' +
    '@keyframes s-aura{50%{box-shadow:0 0 14px 5px #c8aaffaa,0 0 30px 12px #7a5ac077}}@keyframes s-tw{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}' +
    '.sread{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;background:#1a120a;animation:s-in .25s ease-out}@keyframes s-in{from{opacity:0;transform:scaleY(.2)}to{opacity:1;transform:none}}' +
    '.sread .pg{flex:1;min-height:0;overflow-y:auto;margin:calc(12px + env(safe-area-inset-top,0px)) 10px 0;padding:26px 22px;border-radius:6px;color:#2a1a0c;font:17px/1.55 ' + FANCY + ';' +
    'background:radial-gradient(ellipse at center,#f8eed6 60%,#e6cf9c 100%);box-shadow:inset 0 0 40px #a07a3a66;white-space:pre-wrap;overflow-wrap:anywhere}' +
    '.sread .pg h2{font:italic 700 24px/1.2 ' + FANCY + ';margin:0 0 14px;text-align:center;color:#3a200c}.sread .pg .tx::first-letter{float:left;font-size:3.1em;line-height:.85;padding:4px 6px 0 0;color:#7a1a1a;font-weight:700}' +
    '.sread .ft{flex:none;display:flex;justify-content:center;padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px))}.sread .ft button{min-height:48px;padding:0 28px;border:0;border-radius:24px;background:#6b4a22;color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer}' +
    '.szoom canvas{transition:transform .6s cubic-bezier(.3,.7,.2,1)}' +
    '.schat{position:absolute;left:0;right:0;bottom:0;height:56%;z-index:6;display:flex;flex-direction:column;background:#1d1728f2;border-top:2px solid #8a6fc0;border-radius:16px 16px 0 0;animation:s-up .3s ease-out;color:#e7eaf0}@keyframes s-up{from{transform:translateY(100%)}to{transform:none}}' +
    '.schat .hd{flex:none;display:flex;align-items:center;gap:8px;padding:10px 12px}.schat .hd b{flex:1;min-width:0;font:600 15px system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.schat .hd button{min-height:40px;padding:0 14px;border:0;border-radius:20px;background:#fff2;color:#fff;font:600 14px system-ui,sans-serif;cursor:pointer}' +
    '.schat .lg{flex:1;min-height:0;overflow-y:auto;padding:0 12px 8px;font:15px/1.4 system-ui,sans-serif}.schat .lg .m{max-width:85%;margin:6px 0;padding:8px 11px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere}.schat .lg .me{margin-left:auto;background:#2f5a8a}.schat .lg .dob{background:#3a2e50}.schat .lg .small{color:#b8aed0;font-size:13px}' +
    '.schat form{flex:none;display:flex;gap:8px;padding:8px 12px calc(10px + env(safe-area-inset-bottom,0px))}.schat input{flex:1;min-width:0;height:44px;border-radius:22px;border:1px solid #4a3d60;background:#120d18;color:#fff;padding:0 16px;font:16px system-ui,sans-serif}' +
    '.schat form button{flex:none;height:44px;padding:0 16px;border:0;border-radius:22px;background:#2f7d5b;color:#fff;font:600 15px system-ui,sans-serif;cursor:pointer}' +
    '@media (prefers-reduced-motion:reduce){.sopen,.sopen .tw,.sread,.schat{animation:none}.szoom canvas{transition:none}}';
  function style() { if (document.getElementById('scr-css')) return; var s = document.createElement('style'); s.id = 'scr-css'; s.textContent = CSS; document.head.appendChild(s); }

  function mount(scene, o) {
    style();
    var cols = { drew: document.createElement('div'), misty: document.createElement('div') };
    cols.drew.className = 'scol l'; cols.misty.className = 'scol r';
    cols.drew.setAttribute('aria-label', 'Drew\'s scrolls'); cols.misty.setAttribute('aria-label', 'Misty\'s scrolls');
    scene.appendChild(cols.drew); scene.appendChild(cols.misty);
    var view = { active: null, drew: [], misty: [] }, drag = null, key = '';
    function draw(force) {
      var k = JSON.stringify(view); if (k === key && !force) return; key = k;
      ['drew', 'misty'].forEach(function (who) {
        var c = cols[who], a = view.active && view.active.who === who ? view.active : null, h = '';
        if (a) {
          h += '<button type="button" class="sopen ' + who + '" data-act="1" aria-label="Working now: ' + esc(a.title) + '. Tap to talk to Dobby about it."><b>' + esc(a.title) + '</b><span class="pr">' + esc(a.prompt || '') + '</span><span class="seal"></span>';
          [[8, 14, 0], [78, 30, .6], [20, 62, 1.1], [70, 80, .3], [40, 8, 1.4]].forEach(function (t) { h += '<i class="tw" style="left:' + t[0] + '%;top:' + t[1] + '%;animation-delay:' + t[2] + 's"></i>'; });
          h += '</button>';
        }
        (view[who] || []).forEach(function (s) { h += '<button type="button" class="sroll" data-id="' + esc(s.id) + '" aria-label="Scroll: ' + esc(s.title) + '"><i></i></button>'; });
        if (who === o.me && o.onNew) h += '<button type="button" class="snew" data-new="1" aria-label="New scroll">+</button>';
        c.innerHTML = h;
      });
    }
    function own(el) { return el && el.parentNode === cols[o.me]; }
    function onDown(e) {
      var b = e.target.closest('.sroll'); if (!b) return;
      var d = drag = { b: b, y0: e.clientY, x0: e.clientX, on: false, id: e.pointerId };
      if (own(b)) d.t = setTimeout(function () { if (drag !== d) return; d.on = true; b.classList.add('drag'); try { b.setPointerCapture(d.id); } catch (x) {} try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) {} }, 450);
    }
    function onMove(e) {
      var d = drag; if (!d) return;
      if (!d.on) { if (Math.abs(e.clientY - d.y0) > 8 || Math.abs(e.clientX - d.x0) > 8) { clearTimeout(d.t); drag = null; } return; }
      e.preventDefault();
      var c = d.b.parentNode, list = [].slice.call(c.querySelectorAll('.sroll'));
      d.b.style.transform = 'translateY(' + (e.clientY - d.y0) + 'px) scale(1.12)';
      for (var i = 0; i < list.length; i++) {
        if (list[i] === d.b) continue;
        var r = list[i].getBoundingClientRect(), mid = r.top + r.height / 2, me = d.b.getBoundingClientRect(), myMid = me.top + me.height / 2;
        var before = list.indexOf(d.b) < i;
        if ((before && myMid > mid) || (!before && myMid < mid)) {
          var old = d.b.getBoundingClientRect().top;
          c.insertBefore(d.b, before ? list[i].nextSibling : list[i]);
          d.y0 += d.b.getBoundingClientRect().top - old;
          d.b.style.transform = 'translateY(' + (e.clientY - d.y0) + 'px) scale(1.12)';
          break;
        }
      }
    }
    function onUp() {
      var d = drag; drag = null; if (!d) return; clearTimeout(d.t);
      if (d.on) {
        d.b.classList.remove('drag'); d.b.style.transform = '';
        var ids = [].slice.call(cols[o.me].querySelectorAll('.sroll')).map(function (x) { return x.getAttribute('data-id'); });
        var was = (view[o.me] || []).map(function (s) { return s.id; });
        if (ids.join() !== was.join()) {
          var by = {}; view[o.me].forEach(function (s) { by[s.id] = s; }); view[o.me] = ids.map(function (i) { return by[i]; }); key = JSON.stringify(view);
          if (o.onReorder) o.onReorder(ids);
        }
        d.b.dataset.noclick = '1'; setTimeout(function () { delete d.b.dataset.noclick; }, 50);
      }
    }
    function onClick(e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.noclick) return;
      if (b.dataset.act && o.onActive) return o.onActive(view.active);
      if (b.dataset.new && o.onNew) return o.onNew();
      if (b.classList.contains('sroll')) read(b.getAttribute('data-id'), b.getAttribute('aria-label').replace(/^Scroll: /, ''));
    }
    function read(id, title) {
      var ov = document.createElement('div'); ov.className = 'sread'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', title);
      ov.innerHTML = '<div class="pg"><h2>' + esc(title) + '</h2><div class="tx">Dobby is fetching the scroll…</div></div><div class="ft"><button type="button">Roll it up</button></div>';
      document.body.appendChild(ov);
      var close = function () { ov.remove(); document.removeEventListener('keydown', kd); }, kd = function (e) { if (e.key === 'Escape') close(); };
      ov.querySelector('.ft button').onclick = close; document.addEventListener('keydown', kd); ov.querySelector('.ft button').focus();
      if (o.onOpen) o.onOpen(id).then(function (r) { var tx = ov.querySelector('.tx'); if (tx) tx.textContent = (r && r.text) || 'This scroll is empty, sir.'; }, function () { var tx = ov.querySelector('.tx'); if (tx) tx.textContent = 'Dobby could not fetch this scroll just now.'; });
    }
    cols.drew.addEventListener('pointerdown', onDown); cols.misty.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove, { passive: false }); document.addEventListener('pointerup', onUp); document.addEventListener('pointercancel', onUp);
    cols.drew.addEventListener('click', onClick); cols.misty.addEventListener('click', onClick);
    cols.drew.addEventListener('contextmenu', function (e) { e.preventDefault(); }); cols.misty.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    draw(true);
    return {
      update: function (v) { if (drag && drag.on) return; view = { active: v.active || null, drew: v.drew || [], misty: v.misty || [] }; draw(); },
      destroy: function () { document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', onUp); document.removeEventListener('pointercancel', onUp); cols.drew.remove(); cols.misty.remove(); },
      read: read
    };
  }

  // Zoom into Dobby's room and talk to the session working that scroll. Messages reach it between its steps.
  function chat(c) {
    var ec = c.ec, scene = ec.scene, cv = ec.canvas, f = ec.lab.focus ? ec.lab.focus() : [100, 120];
    var pt = ec.toScreen(f), w = scene.clientWidth, hh = scene.clientHeight, z = 2.4;
    scene.classList.add('szoom');
    var tx = w / 2 - pt[0], ty = hh * 0.22 - pt[1];
    cv.style.transformOrigin = pt[0] - (parseFloat(cv.style.left) || 0) + 'px ' + pt[1] + 'px';
    cv.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')';
    var bub = scene.querySelector('.elc-bub'); if (bub) bub.style.visibility = 'hidden';
    var box = document.createElement('div'); box.className = 'schat'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Talk to Dobby about ' + c.title);
    box.innerHTML = '<div class="hd"><b>' + esc(c.title) + '</b><button type="button" data-x="1">Back</button></div><div class="lg"></div><form><input enterkeyhint="send" placeholder="Tell Dobby mid-job" aria-label="Message to the session"><button>Send</button></form>';
    scene.appendChild(box);
    var lg = box.querySelector('.lg'), inp = box.querySelector('input');
    function refresh() { lg.innerHTML = c.html(); lg.scrollTop = lg.scrollHeight; }
    function close() { box.remove(); cv.style.transform = ''; if (bub) bub.style.visibility = ''; setTimeout(function () { scene.classList.remove('szoom'); cv.style.transformOrigin = ''; }, 650); if (c.onClose) c.onClose(); }
    box.querySelector('[data-x]').onclick = close;
    box.querySelector('form').onsubmit = function (e) { e.preventDefault(); var t = inp.value.trim(); if (!t) return; inp.value = ''; c.onSend(t); refresh(); };
    refresh();
    return { refresh: refresh, close: close, open: function () { return document.body.contains(box); } };
  }
  window.Scrolls = { mount: mount, chat: chat };
})();
