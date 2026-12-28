/* figure.js — draws the comic-style step panels for stretches and the extra exercises.
   Original code for this app (no outside artwork). A pose is a set of joint angles;
   the figure is drawn from them, so panels and the "Play" animation come from the same data.

   Angle rule (degrees), side view, figure facing right:
     0 = segment points straight down, 90 = points forward, 180 = up, -90 = points backward.
   Front view: 90 = points out to that side, -90 = points across the body.
   A segment can be [angle, lengthFactor] to shorten it when it points toward the viewer.
*/
(function () {
  'use strict';
  var L = { torso: 50, neck: 8, head: 10.5, upper: 29, fore: 26, thigh: 43, shin: 42, foot: 14 };
  var W = { torso: 27, upper: 10.5, fore: 8.5, thigh: 16, shin: 11.5, foot: 6, neck: 9, torsoFront: 32 };

  function seg(v) { return Array.isArray(v) ? { a: v[0], f: v[1] == null ? 1 : v[1] } : { a: v, f: 1 }; }
  function dir(a) { var r = a * Math.PI / 180; return [Math.sin(r), -Math.cos(r)]; } // y-up
  function add(p, a, len, mirror) { var d = dir(a); return [p[0] + (mirror ? -d[0] : d[0]) * len, p[1] + d[1] * len]; }
  function lerpAngle(a, b, t) { var d = ((b - a + 540) % 360) - 180; return a + d * t; }

  // Compute joint positions (y-up, hip center at 0,0 before placement).
  function solve(p) {
    var front = p.view === 'front';
    var J = {}, S = [];
    var ts = seg(p.torso == null ? 180 : p.torso);
    var hip = [0, 0];
    var sh = add(hip, ts.a, L.torso * ts.f, false);
    J.hip = hip; J.shoulder = sh;
    // neck and head
    var tilt = p.head || 0;
    var na = ts.a + (front ? tilt : -tilt);
    var nk = add(sh, na, L.neck, false);
    var hc = add(nk, na, L.head * 0.95, false);
    J.neckTop = nk; J.headC = hc; J.headA = na;
    // limb roots
    var perp = dir(ts.a + 90);
    var shoulderOff = front ? 15 : 0, hipOff = front ? 8 : 0;
    function root(base, off, side) { return [base[0] + perp[0] * off * side, base[1] + perp[1] * off * side]; }
    var sides = { N: 1, F: -1 };
    ['N', 'F'].forEach(function (k) {
      var m = front && k === 'F'; // far limbs are mirrored in front view
      var sRoot = root(sh, shoulderOff, sides[k]);
      var arm = p['arm' + k] || [0, 0];
      var u = seg(arm[0]), fo = seg(arm[1]);
      var el = add(sRoot, u.a, L.upper * u.f, m);
      var wr = add(el, fo.a, L.fore * fo.f, m);
      J['shoulder' + k] = sRoot; J['elbow' + k] = el; J['hand' + k] = wr;
      var hRoot = root(hip, hipOff, sides[k]);
      var leg = p['leg' + k] || [0, 0];
      var th = seg(leg[0]), sn = seg(leg[1]);
      var kn = add(hRoot, th.a, L.thigh * th.f, m);
      var an = add(kn, sn.a, L.shin * sn.f, m);
      var fa = leg[2] != null ? seg(leg[2]) : { a: sn.a + 90, f: front ? 0.45 : 1 };
      var toe = add(an, fa.a, L.foot * fa.f, m);
      J['hip' + k] = hRoot; J['knee' + k] = kn; J['ankle' + k] = an; J['toe' + k] = toe;
    });
    // segments in draw order: far side first
    function limb(k, shade) {
      return [
        { a: J['hip' + k], b: J['knee' + k], w: W.thigh, s: shade, part: 'leg' },
        { a: J['knee' + k], b: J['ankle' + k], w: W.shin, s: shade, part: 'leg' },
        { a: J['ankle' + k], b: J['toe' + k], w: W.foot, s: shade, part: 'foot' }
      ];
    }
    function arm(k, shade) {
      return [
        { a: J['shoulder' + k], b: J['elbow' + k], w: W.upper, s: shade, part: 'arm' },
        { a: J['elbow' + k], b: J['hand' + k], w: W.fore, s: shade, part: 'arm' }
      ];
    }
    var torso = { a: hip, b: sh, w: front ? W.torsoFront : W.torso, s: 'body', part: 'torso', curve: p.curve || 0, front: front };
    if (front) {
      if (p.legsFront) S = S.concat([torso], limb('F', 'near'), limb('N', 'near'), arm('F', 'near'), arm('N', 'near'));
      else S = S.concat(limb('F', 'near'), limb('N', 'near'), [torso], arm('F', 'near'), arm('N', 'near'));
    } else {
      S = S.concat(arm('F', 'far'), limb('F', 'far'), [torso], limb('N', 'near'), arm('N', 'near'));
    }
    if (p.armOrder === 'front' && !front) { // near arm drawn behind the torso (e.g. reaching behind)
      var na2 = S.splice(S.length - 2, 2); S.splice(S.indexOf(torso), 0, na2[0], na2[1]);
    }
    return { J: J, S: S, front: front };
  }

  function bounds(model) {
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    model.S.forEach(function (s) {
      [s.a, s.b].forEach(function (q) {
        minX = Math.min(minX, q[0] - s.w / 2); maxX = Math.max(maxX, q[0] + s.w / 2);
        minY = Math.min(minY, q[1] - s.w / 2); maxY = Math.max(maxY, q[1] + s.w / 2);
      });
    });
    var h = model.J.headC, r = L.head;
    minX = Math.min(minX, h[0] - r); maxX = Math.max(maxX, h[0] + r);
    minY = Math.min(minY, h[1] - r); maxY = Math.max(maxY, h[1] + r);
    return { minX: minX, maxX: maxX, minY: minY, maxY: maxY };
  }

  function groundY(model, pose) {
    // lowest point of the parts that touch the floor (all parts unless the pose names them)
    var parts = pose.ground; var min = 1e9;
    if (!parts) return bounds(model).minY;
    parts.forEach(function (name) {
      var q = model.J[name]; if (!q) return;
      var w = /toe|ankle/.test(name) ? W.foot / 2 + 1 : /knee/.test(name) ? W.shin / 2 : /hand/.test(name) ? 4 : /hip|shoulder/.test(name) ? W.torso / 2 : 0;
      min = Math.min(min, q[1] - w);
    });
    return min;
  }

  // Place a pose: ground it and fix its anchor point at x = 0.
  function place(pose, anchor) {
    var m = solve(pose);
    var gy = groundY(m, pose) - (pose.lift || 0);
    var ax = anchor && m.J[anchor] ? m.J[anchor][0] : 0;
    function mv(q) { return [q[0] - ax, q[1] - gy]; }
    Object.keys(m.J).forEach(function (k) { if (Array.isArray(m.J[k])) m.J[k] = mv(m.J[k]); });
    m.S.forEach(function (s) { s.a = mv(s.a); s.b = mv(s.b); });
    return m;
  }

  function interp(p1, p2, t) {
    var out = {}; Object.keys(p1).forEach(function (k) { out[k] = p1[k]; });
    ['torso', 'head', 'curve', 'lift'].forEach(function (k) {
      if (typeof p1[k] === 'number' || typeof p2[k] === 'number') {
        var a = p1[k] || (k === 'torso' ? 180 : 0), b = p2[k] || (k === 'torso' ? 180 : 0);
        out[k] = k === 'torso' ? lerpAngle(a, b, t) : a + (b - a) * t;
      }
    });
    if (Array.isArray(p1.torso) || Array.isArray(p2.torso)) {
      var A = seg(p1.torso == null ? 180 : p1.torso), B = seg(p2.torso == null ? 180 : p2.torso);
      out.torso = [lerpAngle(A.a, B.a, t), A.f + (B.f - A.f) * t];
    }
    ['armN', 'armF', 'legN', 'legF'].forEach(function (k) {
      var a = p1[k] || [0, 0], b = p2[k] || [0, 0];
      var n = Math.max(a.length, b.length), r = [];
      for (var i = 0; i < n; i++) {
        var x = a[i], y = b[i];
        if (x == null && y == null) continue;
        if (x == null) x = y; if (y == null) y = x;
        var sx = seg(x), sy = seg(y);
        r.push([lerpAngle(sx.a, sy.a, t), sx.f + (sy.f - sx.f) * t]);
      }
      out[k] = r;
    });
    out.props = t < 0.5 ? p1.props : p2.props;
    return out;
  }

  var COLORS = { skin: '#f2c9a8', near: '#3f7fbf', far: '#2c5d8f', body: '#4a8fd4', hair: '#5b3a29', line: '#1d1d1f', prop: '#9aa3ad', accent: '#e8553e' };

  function pathFor(s) {
    var a = s.a, b = s.b;
    if (s.curve && s.part === 'torso' && !s.front) {
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      // positive curve = rounded back: bows away from the side the face is on
      var ux = dx / len, uy = dy / len, k = s.curve * 16;
      var c = [mx - uy * k, my + ux * k];
      return 'M' + f(a) + 'Q' + f(c) + ' ' + f(b);
    }
    return 'M' + f(a) + 'L' + f(b);
  }
  function f(q) { return q[0].toFixed(1) + ',' + (-q[1]).toFixed(1); }

  function svgFigure(m, pose, opts) {
    var out = [];
    var C = COLORS;
    var props = pose.props || {};
    // props behind the body
    if (props.wall != null) {
      var wx = typeof props.wall === 'string' ? m.J[props.wall][0] + (props.wallGap || 5) : props.wall;
      out.push('<rect x="' + wx.toFixed(1) + '" y="-200" width="8" height="200" fill="#d9dde2" stroke="' + C.line + '" stroke-width="1.5"/>');
    }
    if (props.box) {
      var bp = m.J[props.box.at]; var bw = props.box.w || 44; var top = props.box.h != null ? props.box.h : bp[1] - (props.box.drop || 14);
      var bx = bp[0] - bw * (props.box.side === 'left' ? 0.85 : 0.5);
      out.push('<rect x="' + bx.toFixed(1) + '" y="' + (-top).toFixed(1) + '" width="' + bw + '" height="' + top.toFixed(1) + '" rx="3" fill="#cfd5db" stroke="' + C.line + '" stroke-width="1.5"/>');
    }
    if (props.chair) {
      var hp = m.J.hip, seatY = hp[1] - 13;
      out.push('<g stroke="' + C.line + '" stroke-width="3" stroke-linecap="round" fill="none">' +
        '<line x1="' + (hp[0] - 16) + '" y1="' + (-seatY) + '" x2="' + (hp[0] + 22) + '" y2="' + (-seatY) + '"/>' +
        '<line x1="' + (hp[0] - 14) + '" y1="' + (-seatY) + '" x2="' + (hp[0] - 14) + '" y2="0"/>' +
        '<line x1="' + (hp[0] + 20) + '" y1="' + (-seatY) + '" x2="' + (hp[0] + 20) + '" y2="0"/>' +
        '<line x1="' + (hp[0] - 14) + '" y1="' + (-seatY) + '" x2="' + (hp[0] - 18) + '" y2="' + (-seatY - 42) + '"/></g>');
    }
    if (props.mat) out.push('<rect x="' + (props.mat[0]) + '" y="-3" width="' + (props.mat[1] - props.mat[0]) + '" height="4" rx="2" fill="#8fc9a3"/>');
    // body
    m.S.forEach(function (s) {
      var col = s.part === 'torso' ? C.body : (s.part === 'arm' ? C.skin : (s.s === 'far' ? C.far : C.near));
      if (s.part === 'arm' && s.s === 'far') col = '#d9a988';
      if (s.part === 'foot') col = s.s === 'far' ? '#444' : '#555';
      var d = pathFor(s);
      out.push('<path d="' + d + '" stroke="' + C.line + '" stroke-width="' + (s.w + 3.2).toFixed(1) + '" stroke-linecap="round" fill="none"/>');
      out.push('<path d="' + d + '" stroke="' + col + '" stroke-width="' + s.w.toFixed(1) + '" stroke-linecap="round" fill="none"/>');
    });
    // hands
    ['F', 'N'].forEach(function (k) {
      var h = m.J['hand' + k];
      out.push('<circle cx="' + h[0].toFixed(1) + '" cy="' + (-h[1]).toFixed(1) + '" r="5" fill="' + (k === 'F' && !m.front ? '#d9a988' : C.skin) + '" stroke="' + C.line + '" stroke-width="1.6"/>');
    });
    // neck + head
    var sh = m.J.shoulder, hc = m.J.headC;
    out.push('<path d="M' + f(sh) + 'L' + f(m.J.neckTop) + '" stroke="' + C.line + '" stroke-width="' + (W.neck + 3) + '" stroke-linecap="round"/>');
    out.push('<path d="M' + f(sh) + 'L' + f(m.J.neckTop) + '" stroke="' + C.skin + '" stroke-width="' + W.neck + '" stroke-linecap="round"/>');
    if (!m.front) {
      // ponytail behind the head
      var back = dir(m.J.headA - 90 + 180); var up = dir(m.J.headA);
      var p1 = [hc[0] + back[0] * 9 + up[0] * 3, hc[1] + back[1] * 9 + up[1] * 3];
      var p2 = [hc[0] + back[0] * 18 - up[0] * 6, hc[1] + back[1] * 18 - up[1] * 6];
      out.push('<path d="M' + f(p1) + 'Q' + f([p1[0] + back[0] * 8 + up[0] * 2, p1[1] + back[1] * 8 + up[1] * 2]) + ' ' + f(p2) + '" stroke="' + C.line + '" stroke-width="8.5" stroke-linecap="round" fill="none"/>');
      out.push('<path d="M' + f(p1) + 'Q' + f([p1[0] + back[0] * 8 + up[0] * 2, p1[1] + back[1] * 8 + up[1] * 2]) + ' ' + f(p2) + '" stroke="' + C.hair + '" stroke-width="5.5" stroke-linecap="round" fill="none"/>');
    }
    out.push('<circle cx="' + hc[0].toFixed(1) + '" cy="' + (-hc[1]).toFixed(1) + '" r="' + L.head + '" fill="' + C.skin + '" stroke="' + C.line + '" stroke-width="1.8"/>');
    if (!m.front) {
      var face = dir(m.J.headA - 90); var upv = dir(m.J.headA);
      var eye = [hc[0] + face[0] * 5.5 + upv[0] * 2, hc[1] + face[1] * 5.5 + upv[1] * 2];
      out.push('<circle cx="' + eye[0].toFixed(1) + '" cy="' + (-eye[1]).toFixed(1) + '" r="1.4" fill="' + C.line + '"/>');
      // hair cap
      var hb = [hc[0] - face[0] * 2 + upv[0] * 6, hc[1] - face[1] * 2 + upv[1] * 6];
      out.push('<circle cx="' + hb[0].toFixed(1) + '" cy="' + (-hb[1]).toFixed(1) + '" r="6.5" fill="' + C.hair + '"/>');
    } else {
      var up2 = dir(m.J.headA);
      out.push('<circle cx="' + (hc[0] + up2[0] * 5).toFixed(1) + '" cy="' + (-(hc[1] + up2[1] * 5)).toFixed(1) + '" r="8" fill="' + C.hair + '"/>');
      [-3.5, 3.5].forEach(function (dx) {
        out.push('<circle cx="' + (hc[0] + dx).toFixed(1) + '" cy="' + (-(hc[1] - 1)).toFixed(1) + '" r="1.3" fill="' + C.line + '"/>');
      });
    }
    // held props
    if (props.dumbbell) props.dumbbell.forEach(function (k) {
      var h = m.J[k]; var x = h[0], y = -h[1];
      out.push('<g fill="#4b5563" stroke="' + C.line + '" stroke-width="1.2"><rect x="' + (x - 9) + '" y="' + (y - 2) + '" width="18" height="4"/><rect x="' + (x - 12) + '" y="' + (y - 6) + '" width="5" height="12" rx="1"/><rect x="' + (x + 7) + '" y="' + (y - 6) + '" width="5" height="12" rx="1"/></g>');
    });
    if (props.strap) {
      var a = m.J[props.strap[0]], b = m.J[props.strap[1]];
      out.push('<path d="M' + f(a) + 'L' + f(b) + '" stroke="#c0392b" stroke-width="2.5" stroke-dasharray="1 0"/>');
    }
    if (opts.arrows && pose.arrow) [].concat(pose.arrow[0] && pose.arrow[0].at ? pose.arrow : [pose.arrow]).forEach(function (ar) {
      var q = m.J[ar.at]; if (!q) return;
      var d = dir(ar.dir); var len = ar.len || 18; var off = ar.off || [0, 0];
      var s0 = [q[0] + off[0], q[1] + off[1]], e0 = [s0[0] + d[0] * len, s0[1] + d[1] * len];
      var hx = dir(ar.dir + 150), hy = dir(ar.dir - 150);
      out.push('<g stroke="' + C.accent + '" stroke-width="3" stroke-linecap="round" fill="none"><path d="M' + f(s0) + 'L' + f(e0) + '"/><path d="M' + f([e0[0] + hx[0] * 7, e0[1] + hx[1] * 7]) + 'L' + f(e0) + 'L' + f([e0[0] + hy[0] * 7, e0[1] + hy[1] * 7]) + '"/></g>');
    });
    return out.join('');
  }

  // Shared frame so every panel of one move uses the same scale.
  function frameFor(seq) {
    var b = { minX: 1e9, maxX: -1e9, minY: 0, maxY: -1e9 };
    var poses = seq.frames.map(function (fr) { return fr.pose; });
    for (var i = 0; i < poses.length; i++) for (var t = 0; t <= 1; t += 0.25) {
      var p = i + 1 < poses.length ? interp(poses[i], poses[i + 1], t) : poses[i];
      var m = place(p, seq.anchor);
      var bb = bounds(m);
      b.minX = Math.min(b.minX, bb.minX); b.maxX = Math.max(b.maxX, bb.maxX); b.maxY = Math.max(b.maxY, bb.maxY);
      var pr = p.props || {};
      if (pr.wall != null) { var wx = typeof pr.wall === 'string' ? m.J[pr.wall][0] + (pr.wallGap || 5) : pr.wall; b.minX = Math.min(b.minX, wx - 2); b.maxX = Math.max(b.maxX, wx + 10); }
      if (pr.box) { var bp = m.J[pr.box.at]; var bw = pr.box.w || 44; var bx = bp[0] - bw * (pr.box.side === 'left' ? 0.85 : 0.5); b.minX = Math.min(b.minX, bx - 2); b.maxX = Math.max(b.maxX, bx + bw + 2); }
      if (pr.chair) { b.minX = Math.min(b.minX, m.J.hip[0] - 22); b.maxX = Math.max(b.maxX, m.J.hip[0] + 26); b.maxY = Math.max(b.maxY, m.J.hip[1] + 32); }
    }
    var pad = 12, w = b.maxX - b.minX + pad * 2, h = b.maxY - b.minY + pad * 2 + 6;
    var size = Math.max(w, h * 1.05);
    var cx = (b.minX + b.maxX) / 2;
    return { x: cx - size / 2, y: -(b.maxY + pad), w: size, h: size };
  }

  function panelSVG(seq, pose, vb, opts) {
    opts = opts || {};
    var m = place(pose, seq.anchor);
    return '<svg class="fig" viewBox="' + [vb.x, vb.y, vb.w, vb.h].map(function (n) { return n.toFixed(1); }).join(' ') + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (opts.label || '') + '">' +
      '<line x1="' + (vb.x) + '" y1="1.5" x2="' + (vb.x + vb.w) + '" y2="1.5" stroke="#8a939c" stroke-width="2"/>' +
      svgFigure(m, pose, { arrows: opts.arrows !== false }) + '</svg>';
  }

  // Public: renders numbered comic panels into el, with a Play button that animates the move.
  function renderPanels(el, seq) {
    var vb = frameFor(seq);
    var html = '<div class="panels">';
    seq.frames.forEach(function (fr, i) {
      html += '<figure class="panel"><span class="badge">' + (i + 1) + '</span>' + panelSVG(seq, fr.pose, vb, { label: fr.cap }) + '<figcaption>' + esc(fr.cap) + '</figcaption></figure>';
    });
    html += '</div>';
    el.innerHTML = html;
  }

  function animate(el, seq) {
    var vb = frameFor(seq), frames = seq.frames, hold = 700, move = 1100, total = frames.length * (hold + move);
    var start = null, stop = false;
    function step(ts) {
      if (stop) return;
      if (!start) start = ts;
      var t = (ts - start) % total, i = Math.floor(t / (hold + move)), r = t - i * (hold + move);
      var a = frames[i].pose, b = frames[(i + 1) % frames.length].pose;
      var k = r < hold ? 0 : (r - hold) / move; k = k * k * (3 - 2 * k);
      el.innerHTML = panelSVG(seq, interp(a, b, k), vb, { arrows: r < hold });
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    return function () { stop = true; };
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  window.Figure = { renderPanels: renderPanels, animate: animate, panelSVG: panelSVG, frameFor: frameFor, solve: solve, place: place, interp: interp };
})();
