// Castle home scene (ticket job-20261224-1830-castle-scroll-home). Drawing code ported from Drew's approved
// mockup-castle-v8-approved.html (Drive hippocampus-sync). Pixel grid 200x240, 1 canvas pixel = 1 art pixel; CSS scales it.
// CastleLab(canvas) has the same face as elf-lab.js Lab() so ElfChat.mount(el, {scene: CastleLab}) can use it.
// One Dobby sprite walks to the room that matches what he is doing (setRoom) and does that room's action.
(function () {
  'use strict';
  var W = 200, H = 240;
  var ST = ['#0e0c12', '#1a1622', '#282232', '#383044', '#4c445a', '#645a74', '#80769a'], RF = ['#180810', '#2a0e18', '#421620', '#5e1e2a', '#7c2a36'];
  var GR = ['#060c0a', '#0c1612', '#12201a', '#1a2c22', '#243a2c'], RK = ['#0c0a10', '#16121a', '#221c28', '#302836', '#403646'];
  var GN = ['#0a1614', '#12282a', '#1c3c36', '#285446', '#386a58'], BL = ['#0c0a1e', '#181434', '#26204a', '#383062', '#4c447c'];
  // room key -> where Dobby goes and what he does there (e = door x, s = spot x, y = floor y)
  var ROOMS = {
    idle: { n: 'Living hall', e: 68, s: 88, y: 172, a: 'play' },
    build: { n: 'Workshop', e: 68, s: 77, y: 136, a: 'hammer' },
    test: { n: 'Alchemist lab', e: 34, s: 39, y: 134, a: 'stir' },
    read: { n: 'Library', e: 34, s: 40, y: 170, a: 'read' },
    file: { n: 'Vault', e: 150, s: 157, y: 171, a: 'file' },
    free: { n: 'Crystal room', e: 150, s: 151, y: 99, a: 'cast' },
    wait: { n: 'Observatory', e: 150, s: 150, y: 66, a: 'scope' },
    house: { n: 'Garden balcony', e: 197, s: 190, y: 103, a: 'water' },
    sleep: { n: 'Bedroom', e: 106, s: 110, y: 136, a: 'sleep' }
  };
  var EYES = [{ x: 4, y: 198, t: 'c', p: 61 }, { x: 186, y: 206, t: 'l', p: 71 }, { x: 40, y: 230, t: 'l', p: 83 }, { x: 160, y: 232, t: 'c', p: 77 }];
  var KEYS = [[0, [6, 4, 12], [36, 23, 60]], [5, [6, 4, 12], [36, 23, 60]], [6.5, [58, 42, 90], [224, 128, 80]], [9, [70, 140, 215], [170, 210, 240]], [16, [70, 140, 215], [170, 210, 240]], [18.5, [70, 40, 100], [230, 110, 70]], [20, [10, 7, 22], [40, 26, 64]], [24, [6, 4, 12], [36, 23, 60]]];
  var PAL = { s: '#e8bea0', S: '#c8967a', B: '#b07e68', g: '#9a968c', G: '#6c685e', b: '#7a4e2a', i: '#4a8ad8', m: '#5a2a22' };

  function h(i, j) { i = Math.round(i); j = Math.round(j); return (((i * 73856093) ^ (j * 19349663) ^ (i * j * 83492791)) >>> 0) % 100; }
  function cl(v, n) { return Math.max(0, Math.min(n - 1, Math.round(v))); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) { return c1.map(function (v, i) { return Math.round(lerp(v, c2[i], t)); }); }
  function sky(hr) { var k = 0; while (k < KEYS.length - 2 && hr >= KEYS[k + 1][0]) k++; var a = KEYS[k], b = KEYS[k + 1], t = (hr - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; }

  function Painter(x) {                                     // the mockup's pixel helpers bound to one 2D context
    var p = {};
    p.P = function (a, b, col) { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), 1, 1); };
    p.R = function (a, b, c2, d, col) { a = Math.round(a); b = Math.round(b); c2 = Math.round(c2); d = Math.round(d); if (c2 < a || d < b) return; x.fillStyle = col; x.fillRect(a, b, c2 - a + 1, d - b + 1); };
    p.E = function (cx, cy, rx, ry, col) { for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) if (Math.pow((i - cx) / rx, 2) + Math.pow((y - cy) / ry, 2) <= 1) p.P(i, y, col); };
    p.Q = function (l1, r1, y1, l2, r2, y2, col) { for (var y = y1; y <= y2; y++) { var t = y2 === y1 ? 0 : (y - y1) / (y2 - y1); p.R(l1 + (l2 - l1) * t, y, r1 + (r2 - r1) * t, y, col); } };
    p.glow = function (cx, cy, r, rgb, amt) { for (var y = Math.floor(cy - r); y <= cy + r; y++) for (var i = Math.floor(cx - r); i <= cx + r; i++) { var d = Math.hypot(i - cx, y - cy); if (d < r) { if (d > r * 0.55 && (i + y) % 2) continue; x.fillStyle = 'rgba(' + rgb + ',' + (amt * (1 - d / r)).toFixed(3) + ')'; x.fillRect(i, y, 1, 1); } } };
    return p;
  }

  // ---------- the still castle, drawn once into an offscreen canvas ----------
  function buildBase() {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d'), p = Painter(x), P = p.P, R = p.R, E = p.E, Q = p.Q, glow = p.glow;
    function stone(a, b, c2, d, sh) { for (var i = a; i <= c2; i++) for (var y = b; y <= d; y++) { var v = sh + (h(i, y) % 10 - 5) * 0.08 - (i - a) / (c2 - a + 1) * 0.9; var row = Math.floor((y - b) / 3), off = row % 2 ? 3 : 0; if ((y - b) % 3 === 0 || (i - a + off) % 6 === 0) v -= 1.2; P(i, y, ST[cl(v, 7)]); } }
    function merlons(a, c2, y, sh) { for (var i = a; i <= c2; i++) { P(i, y, ST[cl(sh - 1.5, 7)]); if (Math.floor((i - a) / 3) % 2 === 0) { R(i, y - 3, i, y - 1, ST[cl(sh, 7)]); P(i, y - 3, ST[cl(sh + 0.8, 7)]); } } }
    function cyl(cx, top, bot, r) {
      for (var i = -r; i <= r; i++) { var nx = i / (r + 0.5), nz = Math.sqrt(Math.max(0, 1 - nx * nx)), l = 0.6 * nz - 0.55 * nx, bb = bot + Math.round(nz * r * 0.25); for (var y = top; y <= bb; y++) { var v = l * 2.6 + 2.5 + (h(cx + i, y) % 10 - 5) * 0.07; var row = Math.floor((y - top) / 3), off = row % 2 ? 2 : 0; if ((y - top) % 3 === 0 || (((i + r + off) % 5 === 0) && Math.abs(nx) < 0.9)) v -= 1.3; P(cx + i, y, ST[cl(v, 7)]); } }
      for (var k = -r - 1; k <= r + 1; k++) { var nx2 = k / (r + 1.5), l2 = 0.6 * Math.sqrt(Math.max(0, 1 - nx2 * nx2)) - 0.55 * nx2, v2 = l2 * 2.6 + 2.8; P(cx + k, top - 1, ST[cl(v2 - 1.5, 7)]); P(cx + k, top, ST[cl(v2 - 0.6, 7)]); if (Math.floor((k + r + 1) / 3) % 2 === 0) { R(cx + k, top - 4, cx + k, top - 2, ST[cl(v2, 7)]); P(cx + k, top - 4, ST[cl(v2 + 0.8, 7)]); } }
    }
    function cone(cx, base, r, hg, ramp) { for (var y = base - hg; y <= base; y++) { var t = (y - (base - hg)) / hg, w = Math.round((r + 2) * t); for (var i = -w; i <= w; i++) { var nx = w ? i / (w + 0.5) : 0, l = 0.6 * Math.sqrt(Math.max(0, 1 - nx * nx)) - 0.55 * nx, v = l * 2 + 2.1 + (h(cx + i, y) % 10 - 5) * 0.05; if ((base - y) % 3 === 0) v -= 0.9; P(cx + i, y, ramp[cl(v, ramp.length)]); } } R(cx - r - 2, base + 1, cx + r + 2, base + 1, ramp[0]); }
    function flag(cx, top, col) { R(cx, top - 8, cx, top, '#3a3040'); R(cx + 1, top - 8, cx + 5, top - 7, col); R(cx + 1, top - 6, cx + 3, top - 6, col); }
    function slit(a, b, lit) { R(a, b, a, b + 3, lit ? '#f0a040' : '#06040a'); P(a, b - 1, lit ? '#f0a040' : '#06040a'); if (lit) glow(a, b + 1, 5, '240,160,60', 0.3); }
    function box(a, b, c2, d, back, floor, sideC, ceil) { var dl = 6, dr = 2, dt = 3, db = 5; R(a - 1, b - 1, c2 + 1, d + 1, '#08060a'); R(a - 2, b - 2, c2 + 2, b - 2, ST[5]); R(a - 2, d + 2, c2 + 2, d + 3, ST[4]); Q(a, c2, b, a + dl, c2 - dr, b + dt, ceil); Q(a + dl, c2 - dr, d - db, a, c2, d, floor); for (var y = b; y <= d; y++) { var f = Math.min(1, (y - b) / dt, (d - y) / db), l = Math.round(dl * f), r = Math.round(dr * f); R(a, y, a + l - 1, y, sideC); R(c2 - r + 1, y, c2, y, sideC); } R(a + dl, b + dt, c2 - dr, d - db, back); for (var y2 = b + dt + 2; y2 < d - db; y2 += 4) for (var i = a + dl; i <= c2 - dr; i++) if (h(i, y2) < 30) P(i, y2, 'rgba(0,0,0,0.3)'); for (var y3 = d - db + 2; y3 <= d; y3 += 2) R(a, y3, c2, y3, 'rgba(0,0,0,0.2)'); }
    function pine(px, py, s) { for (var k = 0; k < 3; k++) { var ty = py - s * 2 + k * Math.round(s * 0.7), w = Math.round(s * 0.5 + k * s * 0.35); for (var y = ty; y <= ty + s; y++) { var ww = Math.round(w * (y - ty) / s); for (var i = -ww; i <= ww; i++) { var v = 2.2 - i / (ww + 1) * 1.0 - (y - ty) / s * 0.7 + (h(px + i, y) % 10 - 5) * 0.09; P(px + i, y, GR[cl(v, 5)]); } } } R(px, py, px, py + 2, '#140a06'); }
    var i, y;
    for (i = 0; i < W; i++) { var m = 150 - Math.round(16 * Math.abs(Math.sin(i / 19)) + 5 * Math.sin(i / 6)); R(i, m, i, H - 1, '#26203a'); }
    for (i = -4; i < W + 4; i += 6) pine(i + (h(i, 1) % 4), 160 + (h(i, 2) % 8), 5 + h(i, 3) % 3);
    var hillTop = []; for (i = 0; i < W; i++) { var dd = (i - 100) / 92; hillTop[i] = Math.round(178 + Math.max(0, Math.abs(dd) - 0.62) * 90 + 3 * Math.sin(i / 5) + 2 * Math.sin(i / 2.3)); }
    for (i = 0; i < W; i++) for (y = hillTop[i]; y < H; y++) { var v = 2.3 - (i - 100) / 150 + (h(i, y) % 10 - 5) * 0.13 - (y - hillTop[i]) * 0.006, col = RK[cl(v, 5)]; if (h(i * 3, y) < 45 || y < hillTop[i] + 3) col = GR[cl(v + 0.2, 5)]; P(i, y, col); }
    [[30, 198, 6], [156, 194, 5], [60, 214, 7], [172, 216, 6], [18, 228, 5]].forEach(function (q) { var a = q[0], b = q[1], r = q[2]; for (var yy = b - r; yy <= b + 2; yy++) for (var ii = a - r; ii <= a + r; ii++) if (Math.pow((ii - a) / r, 2) + Math.pow((yy - b) / (r * 0.7), 2) <= 1) { var vv = 2.6 - (ii - a) / r - (yy - b) / r + (h(ii, yy) % 10 - 5) * 0.1; P(ii, yy, RK[cl(vv, 5)]); } });
    for (y = 180; y < H; y++) { var t = (y - 180) / 60, px = 100 + Math.round(26 * Math.sin(t * 5.2) * t + 4 * t), w = 3 + Math.round(t * 5); R(px - w, y, px + w, y, y % 3 ? '#3a3026' : '#2e261c'); P(px - w - 1, y, '#1a1410'); P(px + w + 1, y, '#1a1410'); }
    for (i = -4; i < W + 6; i += 7) for (y = 184; y < 246; y += 8) { var tx = i + (h(i, y) % 6) - 3, ty = y + (h(y, i) % 4), tt = (ty - 180) / 60, pp = 100 + 26 * Math.sin(tt * 5.2) * tt + 4 * tt; if (Math.abs(tx - pp) < 12 + tt * 6) continue; if (Math.abs(tx - 100) < 70 && ty < hillTop[Math.max(0, Math.min(W - 1, tx))] + 14) continue; if (h(tx, ty) < 55) pine(tx, ty, 5 + Math.floor((ty - 184) / 22)); }
    EYES.forEach(function (e) { for (var yy = e.y - 3; yy <= e.y + 4; yy++) for (var ii = e.x - 3; ii <= e.x + 8; ii++) { var d2 = Math.pow((ii - e.x - 2.5) / 5.5, 2) + Math.pow((yy - e.y - 0.5) / 3.5, 2); if (d2 <= 1 && (d2 < 0.6 || h(ii, yy) < 55)) P(ii, yy, '#040506'); } });
    stone(4, 154, 30, 178, 2.6); merlons(4, 30, 154, 3); cyl(8, 142, 174, 6); cone(8, 138, 4, 12, RF); slit(8, 152, true);
    stone(170, 154, 196, 178, 2); merlons(170, 196, 154, 2.4); cyl(192, 140, 174, 6); cone(192, 136, 4, 12, RF); slit(192, 150, false);
    cyl(43, 74, 172, 17); cone(43, 69, 14, 32, GN); P(43, 37, '#9affc8'); flag(43, 37, '#a01a2a'); slit(36, 84, true); slit(50, 90, false);
    cyl(157, 34, 172, 17); cone(157, 29, 14, 26, BL); [[151, 16], [162, 20], [157, 9]].forEach(function (q) { P(q[0], q[1], '#f0d060'); }); flag(157, 3, '#a01a2a'); for (y = 106; y < 136; y += 12) { slit(148, y, true); slit(164, y + 6, h(y, 3) > 40); }
    stone(60, 104, 140, 176, 3.2); merlons(60, 140, 104, 3.4);
    for (y = 74; y <= 100; y++) { var t2 = (y - 74) / 26, l = Math.round(100 - 28 * t2), r = Math.round(100 + 28 * t2); for (i = l; i <= r; i++) { var v3 = (i < 100 ? 3 : 1.6) + (h(i, y) % 10 - 5) * 0.06; if ((y - 74) % 3 === 0) v3 -= 0.9; P(i, y, RF[cl(v3, 5)]); } }
    R(72, 100, 128, 101, RF[0]); E(100, 92, 2.5, 3, '#f0a040'); R(100, 89, 100, 95, '#3a2010'); flag(100, 74, '#a01a2a'); R(114, 82, 117, 92, ST[3]); R(113, 81, 118, 82, ST[4]);
    cyl(64, 96, 112, 4); cone(64, 92, 3, 10, RF); cyl(136, 96, 112, 4); cone(136, 92, 3, 10, RF);
    [[78, 104], [122, 104]].forEach(function (q) { var a = q[0], b = q[1]; R(a - 1, b - 6, a + 1, b - 4, '#06040a'); P(a - 2, b - 7, '#06040a'); P(a + 2, b - 7, '#06040a'); P(a, b - 6, '#d03030'); });
    R(184, 104, 198, 106, ST[3]); R(184, 107, 198, 107, ST[0]); Q(185, 191, 107, 190, 190, 114, ST[2]); R(184, 98, 198, 98, ST[4]); for (i = 184; i <= 198; i += 3) R(i, 98, i, 103, ST[4]);
    [[188, '90,176,255', '#5ab0ff'], [193, '192,90,255', '#c05aff'], [197, '90,176,255', '#5ab0ff']].forEach(function (q) { var a = q[0]; R(a - 1, 101, a + 1, 103, '#5a3020'); E(a, 98, 1.5, 2, '#1e4a2a'); P(a, 96, q[2]); P(a - 1, 97, q[2]); glow(a, 97, 5, q[1], 0.3); }); for (y = 108; y < 118; y++) { P(187, y, '#1e4a2a'); P(194, y, '#1e4a2a'); }
    box(30, 102, 56, 136, '#12261c', '#22180e', '#0c1a12', '#0a160e'); glow(47, 129, 12, '90,255,120', 0.35); E(47, 131, 5, 3, '#08080a'); E(47, 128, 4, 1.2, '#5aff7a'); R(43, 134, 51, 135, '#d0601e'); R(49, 110, 54, 110, '#3a2412'); R(49, 118, 54, 118, '#3a2412');
    [[50, '#c05ad0'], [52, '#5ab0d0'], [54, '#e0d05a']].forEach(function (q) { R(q[0], 107, q[0], 109, q[1]); R(q[0], 115, q[0], 117, q[1] === '#e0d05a' ? '#e05a5a' : q[1]); }); for (i = 38; i < 46; i += 3) R(i, 106, i, 109, '#3a5a24');
    var BK = ['#7a2a22', '#a47a30', '#2a4a6a', '#2a5a3a', '#5a3a7a'];
    box(30, 142, 56, 172, '#2a1a10', '#3a2414', '#1a100a', '#160c08'); for (y = 149; y <= 164; y += 5) { R(36, y, 54, y, '#160a04'); for (i = 37; i < 54; i++) if (h(i, y) < 80) R(i, y - 3, i, y - 1, BK[(i + y) % 5]); } R(47, 162, 53, 170, '#6a1a22'); R(46, 160, 54, 162, '#7a2a30'); R(39, 158, 39, 160, '#e8dcc0'); P(39, 157, '#f8c040'); glow(39, 159, 9, '255,200,120', 0.3);
    box(63, 110, 99, 138, '#20182c', '#3a2414', '#140e1e', '#100a18'); Q(84, 97, 128, 82, 99, 130, '#5a3a1e'); R(84, 131, 85, 136, '#3a2210'); R(96, 131, 97, 136, '#3a2210'); R(88, 125, 92, 127, '#5a7a9a'); P(95, 126, '#c0c8d0'); R(70, 115, 82, 122, '#3a2210'); R(71, 116, 73, 118, '#d8d0b8'); R(75, 116, 77, 118, '#8abf7a'); R(79, 116, 81, 118, '#d8d0b8'); R(71, 119, 73, 121, '#d07a6a'); R(92, 116, 92, 119, '#e8dcc0'); P(92, 115, '#f8c040'); glow(92, 117, 9, '255,200,120', 0.3);
    box(101, 110, 137, 138, '#1e1a30', '#3a2414', '#140e1e', '#100a18'); R(118, 115, 126, 123, '#06081a'); P(121, 117, '#ffffff'); P(124, 120, '#e8ecff'); R(122, 115, 122, 123, '#2a2030'); R(106, 128, 128, 134, '#5a3a2a'); R(107, 127, 111, 129, '#d8d0c0'); R(105, 124, 105, 134, '#2a1a10'); R(130, 129, 133, 134, '#3a2414'); R(131, 126, 131, 128, '#e8dcc0'); P(131, 125, '#f8c040'); glow(131, 127, 8, '255,200,120', 0.28);
    box(63, 144, 137, 174, '#2a1418', '#3a2214', '#1a0c10', '#160a0e'); R(68, 156, 82, 172, '#3a3446'); R(67, 154, 83, 156, '#4e475c'); R(71, 160, 79, 172, '#0a0606'); R(72, 167, 78, 172, '#d0601e'); R(73, 163, 77, 168, '#f09030'); R(74, 161, 76, 164, '#f8d050'); glow(75, 167, 20, '255,130,40', 0.32); E(75, 151, 1.5, 1.5, '#d8d0c0');
    R(120, 150, 134, 170, '#2e180c'); for (y = 155; y <= 169; y += 4) { R(121, y, 133, y, '#160a04'); for (i = 122; i < 133; i++) if (h(i, y) < 80) R(i, y - 3, i, y - 1, BK[(i + y) % 5]); }
    Q(100, 117, 163, 98, 119, 165, '#5a3a1e'); R(99, 166, 100, 172, '#3a2210'); R(117, 166, 118, 172, '#3a2210'); R(103, 161, 106, 163, '#c08850'); E(110, 162, 1.2, 1.2, '#b02a2a'); R(113, 161, 114, 163, '#9a9a9a'); [106, 110, 114].forEach(function (a) { R(a, 158, a, 160, '#e8dcc0'); P(a, 157, '#f8c040'); }); glow(110, 159, 10, '255,200,120', 0.3); E(100, 172, 22, 1.5, '#4a1018'); R(84, 170, 86, 172, '#3a5aa0'); R(87, 170, 89, 172, '#a08a30'); R(85, 167, 87, 169, '#a03030');
    R(100, 146, 100, 149, '#1a1210'); R(94, 150, 106, 150, '#a07a28'); [94, 98, 102, 106].forEach(function (a) { P(a, 149, '#f8c040'); }); glow(100, 150, 12, '255,190,110', 0.25);
    box(144, 40, 170, 68, '#141830', '#2a1e2a', '#0c1020', '#0a0c18'); R(157, 44, 167, 55, '#06081a'); P(159, 46, '#ffffff'); P(164, 50, '#e8ecff'); for (var k = 0; k < 7; k++) P(155 + k, 60 - k, '#a87a28'); R(154, 60, 156, 66, '#3a2614');
    box(144, 72, 170, 100, '#1e1230', '#2a1e2a', '#140c22', '#100a1c'); R(157, 94, 161, 99, '#3a2e44'); E(159, 91, 2.5, 2.5, '#7a5ac0'); R(151, 78, 154, 80, '#8a1e1e'); E(165, 79, 1.5, 1.5, '#d8d0c0');
    box(144, 142, 170, 172, '#161c2e', '#2a1e2a', '#0e1220', '#0a0e1a'); R(152, 148, 167, 167, '#2a2030'); for (y = 152; y <= 166; y += 5) { R(153, y, 166, y, '#120a10'); for (i = 154; i < 166; i += 2) R(i, y - 3, i + 1, y - 1, h(i, y) < 50 ? '#e8dcb0' : '#c8a060'); } R(146, 165, 151, 171, '#6a4a20'); R(146, 164, 151, 165, '#8a6a30');
    R(88, 176, 112, 178, ST[5]); R(90, 179, 110, 180, ST[4]);
    return cv;
  }

  function CastleLab(canvas) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d'), p = Painter(ctx), P = p.P, R = p.R, E = p.E, glow = p.glow;
    var base = null, mode = 'idle', cur = 'idle', want = 'idle', phase = 'act', px = ROOMS.idle.s, tick = 0, last = 0, talkUntil = 0, clock = null;
    var now = function () { return Date.now() / 1000; };
    function hourNow() { if (clock != null) return clock; var d = new Date(); return d.getHours() + d.getMinutes() / 60; }
    // Sprite (ticket: peach skin, bald, ears up then flop like a dog's, blue eyes, bags under them, saggy skin,
    // oversized torn gray shirt, slimmer sleeves, leather tool belt). Ears perk up for a moment now and then, then flop.
    function elf(cx, fy, aL, aR, flip, walk) {
      var px2 = [], add = function (dx, dy, k) { px2.push([flip ? -dx : dx, dy, k]); };
      [[-1, 1, -13], [-2, 2, -12], [-2, 2, -11], [-2, 2, -10], [-1, 1, -9]].forEach(function (q) { for (var d = q[0]; d <= q[1]; d++) add(d, q[2], q[2] === -9 || (q[2] === -10 && d === 2) ? 'S' : 's'); });
      add(-1, -11, 'i'); add(1, -11, 'i'); add(-1, -10, 'B'); add(1, -10, 'B');                 // blue eyes, tired bags under them
      if (now() < talkUntil && Math.floor(now() * 6) % 2) add(0, -9, 'm');                      // mouth flaps while he talks
      var perk = tick % 46 < 5 && !walk;
      (perk ? [[-3, -12, 's'], [-4, -13, 's'], [-4, -14, 'S'], [-5, -15, 'S'], [3, -12, 's'], [4, -13, 's'], [4, -14, 'S'], [5, -15, 'S']]
        : [[-3, -12, 's'], [-4, -12, 's'], [-5, -11, 'S'], [-5, -10, 'S'], [3, -12, 's'], [4, -12, 's'], [5, -11, 'S'], [5, -10, 'S']]).forEach(function (q) { add(q[0], q[1], q[2]); });
      for (var d = -2; d <= 2; d++) add(d, -8, 'g');
      for (var dy = -7; dy <= -3; dy++) for (var e = -3; e <= 3; e++) add(e, dy, dy === -5 ? 'b' : (e === 3 ? 'G' : 'g'));
      [-3, -1, 1, 3].forEach(function (q) { add(q, -2, 'g'); });                                // torn hem
      if (walk === 1) { add(-2, -1, 's'); add(-2, 0, 'S'); add(1, -1, 's'); add(1, 0, 'S'); }
      else if (walk === 2) { add(-1, -1, 's'); add(-1, 0, 'S'); add(2, -1, 's'); add(2, 0, 'S'); }
      else { [[-1, -1], [-1, 0], [1, -1], [1, 0]].forEach(function (q) { add(q[0], q[1], 's'); }); add(-2, 0, 'S'); add(2, 0, 'S'); }
      var arm = function (sg, m) { if (m === 'down') { add(4 * sg, -7, 'g'); add(4 * sg, -6, 'G'); add(4 * sg, -5, 's'); } else if (m === 'up') { add(4 * sg, -8, 'g'); add(5 * sg, -9, 'G'); add(5 * sg, -10, 's'); } else if (m === 'fwd') { add(4 * sg, -6, 'g'); add(5 * sg, -6, 'G'); add(6 * sg, -6, 's'); } else { add(4 * sg, -7, 'g'); add(5 * sg, -8, 's'); } };
      arm(-1, aL); arm(1, aR);
      var key = {}; px2.forEach(function (q) { key[q[0] + ',' + q[1]] = 1; });
      px2.forEach(function (q) { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (u) { if (!key[(q[0] + u[0]) + ',' + (q[1] + u[1])]) P(cx + q[0] + u[0], fy + q[1] + u[1], '#120c0c'); }); });
      px2.forEach(function (q) { P(cx + q[0], fy + q[1], PAL[q[2]]); });
    }
    function sleeper(cx, cy) { [[-1, 1, -2], [-2, 2, -1], [-2, 2, 0], [-1, 1, 1]].forEach(function (q) { for (var d = q[0]; d <= q[1]; d++) P(cx + d, cy + q[2], '#e8bea0'); }); P(cx - 1, cy, '#3a2a2a'); P(cx + 1, cy, '#3a2a2a'); P(cx - 3, cy - 1, '#e8bea0'); P(cx - 4, cy, '#c8967a'); P(cx + 3, cy - 1, '#e8bea0'); P(cx + 4, cy, '#c8967a'); R(cx + 3, cy + 1, cx + 17, cy + 4, '#4a5aa0'); R(cx + 3, cy + 1, cx + 17, cy + 1, '#6a7ac0'); }
    var ACT = {
      play: function (sx, fy, f) { elf(sx, fy, 'down', f ? 'up' : 'mid', false); E(sx + 6, f ? fy - 14 : fy - 8, 1.6, 1.6, '#e04a6a'); },
      hammer: function (sx, fy, f) { if (f) { elf(sx, fy, 'down', 'up', false); R(sx + 5, fy - 14, sx + 7, fy - 13, '#c0c8d0'); P(sx + 6, fy - 12, '#a8743c'); P(sx + 6, fy - 11, '#a8743c'); } else { elf(sx, fy, 'down', 'fwd', false); R(sx + 7, fy - 8, sx + 9, fy - 7, '#c0c8d0'); P(sx + 10, fy - 9, '#f8d050'); P(sx + 11, fy - 10, '#f8d050'); } },
      stir: function (sx, fy, f) { elf(sx, fy, 'down', 'fwd', false); P(sx + 6, fy - 1, '#8a6a40'); P(sx + 7, fy - 1 - f, '#8a6a40'); P(sx + 8, fy - 2 - f, '#8a6a40'); P(47 + f, 126 - f, '#b8ffc0'); },
      read: function (sx, fy, f) { elf(sx, fy, 'fwd', 'fwd', false); R(sx + 3, fy - 7, sx + 7, fy - 4, '#6a3a1a'); R(sx + 4, fy - 7, sx + 6, fy - 5, '#e8dcc0'); P(f ? sx + 4 : sx + 6, fy - 6, '#a08a70'); },
      file: function (sx, fy, f) { elf(sx, fy, 'down', f ? 'up' : 'mid', false); if (f) R(sx + 4, fy - 13, sx + 6, fy - 12, '#e8dcb0'); },
      cast: function (sx, fy, f) { elf(sx, fy, 'up', 'up', false); E(159, 91, 2.5, 2.5, '#b89aff'); glow(159, 91, f ? 14 : 9, '190,140,255', 0.4); P(158, 90, '#ffffff'); },
      scope: function (sx, fy, f) { elf(sx, fy, 'down', 'fwd', false); if (f) P(164, 48, '#ffffff'); },
      water: function (sx, fy, f) { elf(sx, fy, 'down', 'fwd', true); R(sx - 8, fy - 7, sx - 5, fy - 5, '#8a929c'); P(sx - 9, fy - 6, '#8a929c'); P(sx - 10 + f, fy - 4 + f, '#8ac8ff'); P(sx - 11, fy - 2 + f, '#8ac8ff'); },
      sleep: function (sx, fy, f, z) { sleeper(110, 129); var zz = [[116, 122], [119, 118], [122, 114]]; for (var k = 0; k <= z; k++) { var a = zz[k][0], b = zz[k][1]; R(a, b, a + 2, b, '#cfd6ff'); P(a + 1, b + 1, '#cfd6ff'); R(a, b + 2, a + 2, b + 2, '#cfd6ff'); } }
    };
    function drawSky(hr) {
      var s = sky(hr), y; for (y = 0; y < 170; y++) R(0, y, W - 1, y, 'rgb(' + mix(s[0], s[1], y / 170) + ')');
      var el = -Math.cos(2 * Math.PI * hr / 24), sa = Math.max(0, Math.min(1, -el * 2));
      if (sa > 0) { for (var i = 0; i < 70; i++) { ctx.globalAlpha = sa * (h(i, 3) > 70 ? 1 : 0.6); P((h(i, 7) * 2 + h(i, 9)) % W, (h(i, 13) * 0.8) | 0, '#ffffff'); } ctx.globalAlpha = 1; }
      var st = (hr - 6) / 12; if (st > -0.05 && st < 1.05) { var sx = 10 + st * 180, sy = 130 - Math.sin(Math.PI * Math.max(0, Math.min(1, st))) * 112; glow(sx, sy, 16, '255,220,140', 0.3); E(sx, sy, 6, 6, '#ffe9a0'); }
      var mt = (((hr + 12) % 24) - 6) / 12; if (mt > -0.05 && mt < 1.05) { var mx = 10 + mt * 180, my = 130 - Math.sin(Math.PI * Math.max(0, Math.min(1, mt))) * 112; glow(mx, my, 18, '180,230,200', 0.2); E(mx, my, 7, 7, '#d4ecd6'); E(mx - 2, my - 2, 1.5, 1.5, '#aecab2'); }
    }
    function light(hr) {
      var el = -Math.cos(2 * Math.PI * hr / 24), dark = Math.max(0, Math.min(1, -el * 1.6 + 0.1)), day = Math.max(0, el), dusk = Math.max(0, 1 - Math.abs(el) / 0.3);
      if (day > 0) { ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(150,140,120,' + (day * 0.38).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
      if (dusk > 0) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,140,60,' + (dusk * 0.35).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
      if (dark > 0) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(70,70,140,' + (dark * 0.55).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
      ctx.globalCompositeOperation = 'source-over'; return el;
    }
    function step() {                                       // walk out of the old room, into the new one, then act there
      var rm = ROOMS[cur];
      if (phase === 'act') { if (want !== cur) phase = 'out'; return; }
      if (phase === 'out') { if (px === rm.e) { cur = want; px = ROOMS[cur].e; phase = 'in'; } else px += Math.sign(rm.e - px); return; }
      if (phase === 'in') { if (want !== cur) { phase = 'out'; return; } if (px === rm.s) phase = 'act'; else px += Math.sign(rm.s - px); }
    }
    function render(still) {
      if (!base) base = buildBase();
      var hr = hourNow(); ctx.clearRect(0, 0, W, H); drawSky(hr); ctx.drawImage(base, 0, 0); var el = light(hr);
      var rm = ROOMS[cur], f = Math.floor(tick / 2) % 2, z = Math.floor(tick / 3) % 3, stp = (tick % 2) + 1;
      if (phase === 'act' || still) ACT[rm.a](still ? rm.s : px, rm.y, still ? 0 : f, still ? 2 : z);
      else elf(px, rm.y, 'down', 'down', (phase === 'in' ? rm.s : rm.e) < px, stp);
      if (el < 0 && !still) EYES.forEach(function (e, i) { var ph = (tick + i * 11) % e.p; if (ph >= 3) return; var col = e.t === 'c' ? '#a89a30' : '#a85a18', gap = e.t === 'c' ? 4 : 5; [0, gap].forEach(function (d) { R(e.x + d - 1, e.y, e.x + d + 1, e.y, col); P(e.x + d, e.y, '#100804'); }); });
    }
    return {
      fixed: true, w: W,
      size: function () { return false; },
      height: function () { return H; },
      floor: function () { return ROOMS[cur].y; },
      talk: function (s) { talkUntil = now() + s; },
      setMode: function (m) { mode = m; if (ROOMS[m]) want = m; },
      mode: function () { return mode; },
      setClock: function (hr) { clock = hr; },
      room: function () { return { key: cur, name: ROOMS[cur].n }; },
      focus: function () { var rm = ROOMS[want]; return [rm.s, rm.y - 12]; },
      skyTop: function () { return 'rgb(' + sky(hourNow())[0] + ')'; },
      frame: function (still) {
        var t = Date.now();
        if (still) { cur = want; px = ROOMS[cur].s; phase = 'act'; render(true); return; }
        if (t - last >= 220) { last = t; step(); tick++; }
        render(false);
      },
      anchor: function () { var rm = ROOMS[cur]; return [phase === 'act' ? rm.s : px, (cur === 'sleep' ? 126 : rm.y - 16)]; }
    };
  }
  CastleLab.ROOMS = ROOMS;
  window.CastleLab = CastleLab;
})();
