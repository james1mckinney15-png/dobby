// Elf lab chat screen, shared by the Dobby app and Misty's app (identical copies in dobby/ and workouts/).
// Pixel-art lab ported from hippocampus/tools/jobbox-elf.cs (original elf, drawn in code). Layout (Drew's mockup
// 2026-12-24): portrait room fills the space between the top bar and the bottom (wall ~2/3, floor ~1/3), thin
// "Earlier talk / Show" row (34 px), message bar 86 px (pill input + round Send). Dobby's reply is a speech bubble
// over the elf. The elf is the handyman (bald, peach, big ears, long gray shirt, tool belt) from mockup-elf-v4-handyman.svg.
// ElfChat.mount(el, {placeholder, enterSends, onSend(text), controls}) -> api (see bottom).
(function () {
  'use strict';
  var W = 120, HMIN = 185, HMAX = 260, SW = 18, SH = 24;
  function mod(a, n) { return ((a % n) + n) % n; }
  function pack(rgb) { return (0xFF000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 255)) >>> 0; }
  function hash(a, b) { var h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0; h = Math.imul(h ^ (h >> 13), 1274126177); return (h ^ (h >> 16)) & 0x7fffffff; }
  function lerp(c1, c2, f) {
    var r = ((c1 >> 16) & 255) * (1 - f) + ((c2 >> 16) & 255) * f, g = ((c1 >> 8) & 255) * (1 - f) + ((c2 >> 8) & 255) * f, b = (c1 & 255) * (1 - f) + (c2 & 255) * f;
    return ((r | 0) << 16) | ((g | 0) << 8) | (b | 0);
  }
  function R(a, b) { return a + Math.random() * (b - a); }
  function rint(n) { return Math.floor(Math.random() * n); }
  var GLYPH = {
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], A: ['.###.', '#...#', '#####', '#...#', '#...#'], S: ['.####', '#....', '.###.', '....#', '####.'],
    T: ['#####', '..#..', '..#..', '..#..', '..#..'], E: ['#####', '#....', '####.', '#....', '#####'], R: ['####.', '#...#', '####.', '#..#.', '#...#'],
    '!': ['..#..', '..#..', '..#..', '.....', '..#..'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], I: ['#####', '..#..', '..#..', '..#..', '#####'],
    Z: ['#####', '...#.', '..#..', '.#...', '#####'], z: ['####', '..#.', '.#..', '####'], n: ['..##', '..#.', '..#.', '###.', '##..'], '*': ['.#.', '###', '.#.']
  };
  var BOOKS = [0x8a2020, 0x20508a, 0x2a7a3a, 0x8a6a20, 0x5a2a7a, 0x7a4a2a, 0x206a6a, 0x9a3a5a];
  var WORK = ['potion', 'study', 'sweep', 'dust', 'fire'], IDLE = ['sleep', 'dance', 'chandelier', 'handstand'];
  // handyman elf, 18x24 (rows 0-7 head, 8-20 shirt and belt; legs, feet and arms are drawn in code)
  var SPR = [
    'S.....SHHSSS.....S', 'SS...SSSSSSSS...SS', '.SssSSbbSSbbSSssS.', '..SsSSWKSSWKSSsS..', '...SSSWKSSWKSSS...', '.....SSSssSSS.....',
    '.....SSSmmSSS.....', '......SSSSSS......', '....ggggSSgggg....', '...GGGGGGGGGGGG...', '...GGGGSGGGGGGG...', '....GGGGGGGGGG....',
    '....GGGGGGGGGG....', '....LLLLYYLLLL....', '....GpppGGMMMG....', '....GPPPkGGnwG....', '....GPPPkGGnww....', '....GhGGGGGSGG....',
    '....GGGGGGGGGG....', '....G.GGGGGG.G....', '......G..G.G......'];
  var PAL = { S: 0xe8b896, s: 0xd49a7c, H: 0xf4cdb0, b: 0xb88866, W: 0xffffff, K: 0x3a2a5a, m: 0x8a5a46, g: 0x868378, G: 0x9a978c, h: 0x7a7769,
    L: 0x6a4022, Y: 0xc9a227, p: 0x5a3418, P: 0x7a4a28, M: 0x77778a, n: 0x8a5a32, w: 0xa9a9b8, k: 0xc9a227 };
  var STARS = [[93, 22], [96, 34], [106, 33], [92, 29], [108, 19], [97, 20]];

  // ---------- the lab (pixels) ----------
  function Lab(canvas) {
    var H = HMIN, ctx = canvas.getContext('2d'), img, buf, bg;
    var t0 = performance.now(), lastT = 0, parts = [], talkUntil = 0;
    var mode = 'idle', act = '', actStart = 0, arrivedT = 0, ex = 51, efy = 150, faceLeft = false, arrived = false, walking = false;
    var eox = 0, eoy = 0, eleft = false, einv = false, anchor = [60, 100];
    // room layout: FY = floor line; each furniture group keeps its original drawing coords plus an offset
    var FY = 123, CHY = 31, G = {}, SPOT = {}, TX = 0, TY = 0;
    function plan() {
      FY = H - Math.max(62, Math.round(H * 0.33)); CHY = FY - 92;
      G = { fire: [-1, FY - 92], book: [-1, FY - 92], win: [0, FY - 106], shelf: [-38, FY - 87], bed: [-72, FY - 80], caul: [-40, FY - 68], rug: [-40, FY - 58], none: [0, 0] };
      SPOT = { potion: [30, FY + 30], study: [62, FY + 8], sweep: [70, FY + 48], dust: [84, FY + 32], fire: [30, FY + 10], sleep: [86, FY + 17],
        dance: [51, FY + 53], chandelier: [36, FY + 40], handstand: [28, FY + 53], home: [51, FY + 53] };
    }
    function grp(g) { TX = g[0]; TY = g[1]; }
    function now() { return (performance.now() - t0) / 1000; }
    function Px(x, y, c) { x += TX; y += TY; if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = pack(c); }
    function PA(x, y, c) { if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = pack(c); }
    function B(x, y, c) { x += TX; y += TY; if (x >= 0 && x < W && y >= 0 && y < H) bg[y * W + x] = pack(c); }
    function BA(x, y, c) { if (x >= 0 && x < W && y >= 0 && y < H) bg[y * W + x] = pack(c); }
    function BRect(x0, y0, w, h, c) { for (var y = y0; y < y0 + h; y++) for (var x = x0; x < x0 + w; x++) B(x, y, c); }
    function Rect(x0, y0, w, h, c) { for (var y = y0; y < y0 + h; y++) for (var x = x0; x < x0 + w; x++) Px(x, y, c); }
    function Line(x0, y0, x1, y1, c) {
      var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1, err = dx + dy;
      for (var n = 0; n < 400; n++) { Px(x0, y0, c); if (x0 === x1 && y0 === y1) break; var e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
    }
    function Glyph(ch, x, y, c) { var g = GLYPH[ch]; if (!g) return; for (var r = 0; r < g.length; r++) for (var k = 0; k < g[r].length; k++) if (g[r][k] === '#') Px(x + k, y + r, c); }
    function PixText(s, x, y, c) { for (var i = 0; i < s.length; i++) { Glyph(s[i], x, y, c); x += 6; } }

    function build() {
      img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer); bg = new Uint32Array(W * H);
      var x, y, d;
      grp(G.none);
      for (y = 0; y < FY; y++) for (x = 0; x < W; x++) {                   // stone wall
        var row = Math.floor(y / 6), off = mod(row, 2) * 6;
        var mortar = mod(y, 6) === 5 || (x + off) % 12 === 11, k = hash(Math.floor((x + off) / 12), row) % 3;
        BA(x, y, mortar ? 0x231d30 : (k === 0 ? 0x3b3350 : (k === 1 ? 0x403757 : 0x372f4a)));
      }
      for (y = 0; y < 3; y++) for (x = 0; x < W; x++) BA(x, y, 0x3a2416);    // ceiling beam
      for (x = 0; x < W; x++) BA(x, 3, 0x24160c);
      [[10, 0x5a8a3a], [24, 0x8a7a3a], [100, 0x6a9a4a]].forEach(function (hb, i) {   // herbs drying from the beam
        var len = 6 + i * 3; for (y = 4; y < 4 + len; y++) BA(hb[0], y, 0x8a6a3a);
        for (y = 0; y < 7; y++) for (x = -2; x <= 2; x++) if (Math.abs(x) <= 2 - (y > 4 ? y - 4 : 0) && hash(x + hb[0], y) % 4) BA(hb[0] + x, 4 + len + y, lerp(hb[1], 0x000000, (hash(x, y + i) % 3) * 0.12));
      });
      var cy = FY - 80, cx = 9;                                             // framed star chart over the mantel
      for (y = 0; y < 18; y++) for (x = 0; x < 26; x++) BA(cx + x, cy + y, (x < 2 || x > 23 || y < 2 || y > 15) ? (x + y) % 5 ? 0xc9a227 : 0x8a6d1a : 0x1b2550);
      [[5, 5], [9, 11], [14, 6], [19, 10], [21, 4], [7, 13]].forEach(function (s) { BA(cx + s[0], cy + s[1], 0xf8f8ff); });
      BA(cx + 10, cy + 8, 0x6a74a0); BA(cx + 12, cy + 7, 0x6a74a0); BA(cx + 16, cy + 8, 0x6a74a0);
      for (y = FY; y < H; y++) for (x = 0; x < W; x++) {                   // plank floor
        var pr = Math.floor((y - FY) / 5), seam = (y - FY) % 5 === 4 || (x + pr * 17) % 40 === 0;
        BA(x, y, seam ? 0x3e2614 : (pr % 2 === 0 ? 0x6b4526 : 0x63401f));
      }
      BRect(0, FY, W, 1, 0x2a1a10);
      grp(G.rug);
      for (y = 103; y <= 115; y++) for (x = 62; x <= 138; x++) {           // rug
        var edge = y === 103 || y === 115 || x === 62 || x === 138, inner = y === 105 || y === 113 || x === 64 || x === 136;
        B(x, y, edge ? 0xc9a227 : (inner ? 0xa88a1f : ((Math.abs(x - 100) + Math.abs(y - 109)) % 6 === 0 ? 0x9a3040 : 0x7a2030)));
      }
      grp(G.win);
      for (y = 16; y <= 40; y++) for (x = 88; x <= 112; x++) {             // round window, night sky
        d = Math.sqrt((x - 100) * (x - 100) + (y - 28) * (y - 28));
        if (d <= 11) B(x, y, d > 9.2 || x === 100 || y === 28 ? 0x6d6a75 : 0x1b2550);
      }
      for (y = 21; y <= 26; y++) for (x = 102; x <= 107; x++) { d = Math.sqrt((x - 104.5) * (x - 104.5) + (y - 23.5) * (y - 23.5)); if (d <= 2.6 && x !== 100) B(x, y, 0xf0e8b0); }
      B(102, 22, 0x1b2550); B(102, 23, 0x1b2550); B(103, 22, 0x1b2550);
      grp(G.book);
      BRect(46, 18, 34, 74, 0x2a1a12);                                     // bookshelf
      BRect(46, 18, 2, 74, 0x4a2f1f); BRect(78, 18, 2, 74, 0x4a2f1f); BRect(46, 18, 34, 2, 0x4a2f1f);
      var shelves = [31, 45, 59, 73, 87], top = 20;
      for (var s = 0; s < shelves.length; s++) {
        var bottom = shelves[s] - 1;
        for (x = 48; x < 78;) {
          var w = 2 + hash(x, s) % 2, h = Math.min(bottom - top, 7 + hash(x + 1, s) % 5), col = BOOKS[hash(x + 3, s * 7) % BOOKS.length];
          if (s === 2 && x >= 66 && x <= 70) { x++; continue; }
          if (x + w > 78) w = 78 - x;
          if (hash(x, s + 9) % 9 === 0) { BRect(x, bottom - h + 2, w + 1, h - 2, col); x += w + 2; continue; }
          BRect(x, bottom - h + 1, w, h, col);
          B(x, bottom - h + 1, lerp(col, 0xffffff, 0.35));
          if (hash(x, s + 4) % 2 === 0) BRect(x, bottom - h + 3, w, 1, 0xc9a227);
          x += w;
        }
        BRect(46, shelves[s], 34, 2, 0x3a2416);
        top = shelves[s] + 2;
      }
      grp(G.fire);
      for (y = 50; y < 92; y++) for (x = 4; x < 42; x++) {                 // fireplace
        var row2 = Math.floor((y - 50) / 4), off2 = (row2 % 2) * 3;
        var m2 = (y - 50) % 4 === 3 || (x + off2) % 6 === 5;
        B(x, y, m2 ? 0x48454f : (hash(Math.floor((x + off2) / 6), row2) % 2 === 0 ? 0x6d6a75 : 0x5d5a65));
      }
      BRect(10, 62, 26, 30, 0x140c0c); B(10, 62, 0x6d6a75); B(35, 62, 0x6d6a75); BRect(11, 62, 24, 1, 0x1e1414);
      BRect(1, 47, 44, 4, 0x5a3a22); BRect(1, 47, 44, 1, 0x7a5232);
      BRect(13, 87, 20, 2, 0x5b3a1e); BRect(15, 89, 17, 2, 0x4b2f17); B(13, 87, 0x8a6a3a); B(32, 88, 0x8a6a3a); B(15, 90, 0x8a6a3a);
      BRect(7, 42, 2, 5, 0xe8e0c8); BRect(37, 42, 2, 5, 0xe8e0c8);
      BRect(21, 41, 5, 1, 0x8a6d1a); BRect(21, 46, 5, 1, 0x8a6d1a);
      [[22, 42], [23, 42], [24, 42], [23, 43], [23, 44], [22, 45], [23, 45], [24, 45]].forEach(function (p) { B(p[0], p[1], 0xe0c070); });
      BRect(30, 43, 3, 4, 0x2a7a3a); B(31, 42, 0x2a7a3a); B(31, 41, 0x8a6a3a);
      grp(G.shelf);
      BRect(120, 40, 37, 2, 0x5a3a22); BRect(120, 58, 37, 2, 0x5a3a22);       // potion shelves
      [[122, 42], [122, 43], [154, 42], [154, 43], [122, 60], [122, 61], [154, 60], [154, 61]].forEach(function (p) { B(p[0], p[1], 0x3a2416); });
      var pot = [0x3ad04a, 0xb04be0, 0xe04040, 0x40a0e0, 0xe0c040, 0x40e0c0];
      for (var i = 0; i < 6; i++) {
        x = 122 + i * 6; var bh = 4 + i % 2 * 2;
        BRect(x, 40 - bh, 4, bh, pot[i]); B(x, 40 - bh, lerp(pot[i], 0xffffff, 0.6));
        BRect(x + 1, 40 - bh - 2, 2, 2, lerp(pot[i], 0x202020, 0.3)); BRect(x + 1, 40 - bh - 3, 2, 1, 0x8a6a3a);
      }
      var jar = [0x6a8a3a, 0x8a3a3a, 0xc0a060, 0x3a5a8a];
      for (i = 0; i < 4; i++) { x = 123 + i * 7; BRect(x, 53, 5, 5, 0x8a8478); BRect(x + 1, 54, 3, 4, jar[i]); BRect(x, 52, 5, 1, 0x5a3a22); }
      BRect(151, 55, 5, 3, 0x20508a); BRect(150, 52, 6, 3, 0x8a2020);
      BRect(117, 44, 2, 1, 0x8a6d1a);
      grp(G.bed);
      BRect(186, 62, 5, 34, 0x5a3a22); BRect(186, 62, 5, 1, 0x7a5232); B(188, 61, 0x7a5232);   // bed
      BRect(155, 74, 3, 22, 0x5a3a22); BRect(155, 74, 3, 1, 0x7a5232);
      BRect(158, 80, 28, 6, 0xd8d0c0); BRect(156, 86, 34, 3, 0x4a2f1f);
      BRect(158, 89, 2, 7, 0x4a2f1f); BRect(183, 89, 2, 7, 0x4a2f1f);
      BRect(172, 75, 14, 5, 0xf0ece0); BRect(172, 79, 14, 1, 0xc8c0b0);
      BRect(158, 78, 18, 8, 0x6a2f7a); BRect(158, 80, 18, 1, 0x8a4f9a); BRect(158, 83, 18, 1, 0x8a4f9a); BRect(175, 78, 1, 8, 0xe0d8c8);
      grp(G.caul);
      for (y = 83; y <= 94; y++) {                                         // cauldron
        var f = (y - 83) / 12, hw = Math.round(12 * Math.sqrt(Math.max(0, 1 - f * f)));
        for (x = 100 - hw; x <= 100 + hw; x++) B(x, y, x <= 100 - hw + 2 ? 0x3a3a48 : 0x23232b);
      }
      BRect(87, 80, 27, 1, 0x5a5a68); BRect(88, 83, 25, 1, 0x30303a); BRect(89, 81, 23, 2, 0x1a1a20);
      BRect(91, 94, 2, 4, 0x23232b); BRect(108, 94, 2, 4, 0x23232b);
      BRect(94, 97, 3, 1, 0x5d5a65); BRect(104, 97, 3, 1, 0x5d5a65); BRect(98, 98, 5, 1, 0x5d5a65);
      grp(G.none);
    }

    // ---------- state ----------
    function list() { return mode === 'work' ? WORK : mode === 'drew' ? ['sign'] : mode === 'limit' ? ['wait'] : IDLE; }
    function pick(l) { if (l.length === 1) return l[0]; var n; do { n = l[rint(l.length)]; } while (n === act); return n; }
    function spot(a) { return SPOT[a] || SPOT.home; }
    function begin(a, t, snap) {
      if ((act === 'sleep' || act === 'chandelier') && arrived) { var s0 = spot(act); ex = s0[0]; efy = s0[1]; }
      var first = act === '';
      act = a; actStart = t; arrived = false;
      if (first || snap) { var s = spot(a); ex = s[0]; efy = s[1]; }
    }
    function step(snap) {
      var t = now(), dt = Math.min(0.25, Math.max(0, t - lastT)); lastT = t;
      var l = list(), dur = mode === 'work' ? 300 : (act === 'sleep' ? 240 : 180);
      if (l.indexOf(act) < 0 || (l.length > 1 && t - actStart > dur)) begin(pick(l), t, snap);
      var s = spot(act), dx = s[0] - ex, dy = s[1] - efy, d = Math.sqrt(dx * dx + dy * dy);
      if (snap) { ex = s[0]; efy = s[1]; d = 0; }
      if (d > 0.6) {
        var stp = 30 * dt;
        if (stp >= d) { ex = s[0]; efy = s[1]; } else { ex += dx / d * stp; efy += dy / d * stp; }
        if (Math.abs(dx) > 0.3) faceLeft = dx < 0;
        walking = true;
      } else { walking = false; if (!arrived) { arrived = true; arrivedT = t - (snap ? 1 : 0); } }
      for (var i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.age >= p.life) parts.splice(i, 1); }
      if (parts.length > 200) parts.splice(0, parts.length - 200);
      if (!snap) spawn(t, dt);
    }
    function add(x, y, vx, vy, life, col, kind, ch) { parts.push({ x: x, y: y, vx: vx, vy: vy, life: life, age: 0, c: col, kind: kind, ch: ch }); }
    function addG(g, x, y, vx, vy, life, col, kind, ch) { add(x + g[0], y + g[1], vx, vy, life, col, kind, ch); }
    function chance(ps, dt) { return Math.random() < ps * dt; }
    function spawn(t, dt) {
      var at = t - actStart, i;
      if (chance(0.6, dt)) addG(G.caul, R(92, 108), 79, R(-1, 1), -5, 2.0, 0x8a8a9a, 0, ' ');
      if (walking) return;
      switch (act) {
        case 'potion':
          if (chance(4, dt)) addG(G.caul, R(91, 109), 79, R(-2, 2), R(-9, -5), 2.2, 0xb8b8c8, 0, ' ');
          if (at % 10 < 0.12 && at > 1) for (i = 0; i < 10; i++) addG(G.caul, 100, 79, R(-14, 14), R(-22, -8), 1.2, i % 2 === 0 ? 0xffd84a : 0x7ae0ff, 2, '*');
          break;
        case 'study': if (chance(1.5, dt)) addG(G.book, R(62, 86), R(44, 60), 0, -3, 0.8, 0xffe890, 0, ' '); if (at % 7 < 0.12 && at > 1) add(ex + 7, efy - 32, 0, -6, 1.4, 0xffd84a, 1, '!'); break;
        case 'fire': if (chance(7, dt)) addG(G.fire, R(14, 32), 80, R(-4, 4), R(-18, -10), 1.0, rint(2) === 0 ? 0xffa030 : 0xffe060, 0, ' '); break;
        case 'sleep': if (arrived && chance(0.8, dt)) addG(G.bed, 176, 63, R(2, 4), -4, 3.2, 0xe8e8ff, 3, 'z'); break;
        case 'dance': if (chance(1.6, dt)) add(ex + 9, efy - 28, R(-4, 4), -8, 2.0, rint(3) === 0 ? 0xffd84a : (rint(2) === 0 ? 0x7ae0ff : 0xff7ab0), 1, 'n'); break;
        case 'chandelier': if (chance(1.2, dt)) add(R(45, 75), R(CHY - 8, CHY + 8), R(-3, 3), 4, 1.2, 0xffe890, 0, ' '); break;
        case 'handstand': if (chance(1.0, dt)) add(ex + R(0, 18), efy - R(12, 28), 0, -4, 1.0, 0xffe890, 2, '*'); break;
        case 'sign': if (chance(1.4, dt)) add(ex + R(-12, 28), efy - 40, R(-3, 3), -7, 1.2, 0xff3020, 1, '!'); break;
        case 'wait': if (chance(0.5, dt)) add(ex + 16, efy - 36, 3, -4, 2.4, 0xe8e8ff, 3, 'z'); break;
      }
    }

    // ---------- the elf (18x24 handyman sprite, facing right; flips) ----------
    // poses below are written in the old 16x18 grid; MX/MY map those hand spots onto the new body
    function MX(x) { return Math.round(x * 17 / 15); }
    function MY(y) { return y <= 11 ? Math.round(y * 10 / 11) : 10 + (y - 11) * 2; }
    function EP(sx, sy, c) { Px(eox + (eleft ? SW - 1 - sx : sx), eoy + (einv ? SH - 1 - sy : sy), c); }
    function handW(sx, sy) { sx = MX(sx); sy = MY(sy); return [eox + (eleft ? SW - 1 - sx : sx), eoy + (einv ? SH - 1 - sy : sy)]; }
    function Arm(x0, y0, x1, y1) {                       // sleeve at the shoulder, bare arm, darker hand
      var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1, err = dx + dy;
      for (var n = 0; n < 60; n++) {
        var end = x0 === x1 && y0 === y1; EP(x0, y0, end ? PAL.s : (n === 0 ? PAL.G : PAL.S)); if (end) break;
        var e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
    function Leg(x) { for (var y = 19; y <= 22; y++) EP(x, y, PAL.S); EP(x - 1, 23, PAL.s); EP(x, 23, PAL.s); EP(x + 1, 23, PAL.s); }
    function Pts(a, c) { for (var i = 0; i < a.length; i += 2) EP(a[i], a[i + 1], c); }
    // legs: 0 stand, 1 walkA, 2 walkB, 3 kick, 4 splits; eyes: 0 open, 1 closed, 2 up
    function Elf(ox, oy, left, inv, fhx, fhy, bhx, bhy, legs, eyes, mouth, headOnly) {
      eox = ox; eoy = oy; eleft = left; einv = inv; anchor = [ox + 9, oy - 1];
      var r, k, t = now();
      if (!mouth && t < talkUntil && Math.floor(t * 7) % 2 === 0) mouth = true;     // talking: mouth flaps
      if (!headOnly) {
        Arm(3, 10, MX(bhx), MY(bhy));
        if (legs === 3) { Leg(7); Pts([10, 19, 11, 20, 12, 20, 13, 21, 14, 21], PAL.S); Pts([15, 20, 15, 21, 16, 21], PAL.s); }
        else if (legs === 4) { Pts([7, 19, 6, 20, 5, 21, 4, 21, 3, 22, 10, 19, 11, 20, 12, 21, 13, 21, 14, 22], PAL.S); Pts([2, 22, 1, 22, 1, 23, 15, 22, 16, 22, 16, 23], PAL.s); }
        else { var bl = legs === 1 ? 6 : legs === 2 ? 8 : 7, fl = legs === 1 ? 11 : legs === 2 ? 9 : 10; Leg(bl); Leg(fl); }
      }
      var rows = headOnly ? 8 : SPR.length;
      for (r = 0; r < rows; r++) for (k = 0; k < SW; k++) {
        var ch = SPR[r][k];
        if (eyes === 1 && (r === 3 || r === 4) && (ch === 'W' || ch === 'K')) ch = r === 3 ? 'S' : 'b';
        if (eyes === 2 && r === 4 && ch === 'K') ch = 'W';
        if (mouth && r === 7 && (k === 8 || k === 9)) ch = 'm';
        if (ch !== '.') EP(k, r, PAL[ch]);
      }
      if (headOnly) return;
      if (legs !== 4 || fhx >= 0) Arm(14, 10, MX(fhx), MY(fhy));
    }

    // ---------- props ----------
    function Fire(t, boost) {
      for (var c = 0; c < 20; c++) {
        var env = 1 - Math.abs(c - 9.5) / 13, h = Math.floor((3 + boost * 4 + 6 * (0.5 + 0.5 * Math.sin(t * 8 + c * 1.3 + (hash(c, 7) % 10) * 0.6))) * env);
        for (var k = 0; k < h; k++) Px(13 + c, 88 - k, k < h * 0.4 ? 0xffd84a : (k < h * 0.75 ? 0xff8a1e : 0xd8381c));
      }
      for (var x = 14; x < 32; x += 3) if (hash(x, Math.floor(t * 6)) % 3 === 0) Px(x, 89, 0xffd84a);
      var glow = lerp(0x6d6a75, 0xffa040, 0.25 + 0.1 * Math.sin(t * 5));
      for (x = 8; x < 38; x++) Px(x, 91, glow);
    }
    function Flame(x, y, t, i) { Px(x, y, (Math.floor(t * 10) + i) % 3 === 0 ? 0xff8a1e : 0xffd84a); if (hash(Math.floor(t * 8), i) % 3 !== 0) Px(x, y - 1, 0xfff0a0); }
    function Stars(t) { for (var i = 0; i < STARS.length; i++) Px(STARS[i][0], STARS[i][1], hash(Math.floor(t * 2), i) % 4 === 0 ? 0x6a74a0 : 0xf8f8ff); }
    function Cauldron(t, stir) {
      var liq = lerp(0x4be04b, 0xb04be0, 0.5 + 0.5 * Math.sin(t * 0.25)), hi = lerp(liq, 0xffffff, 0.45), x;
      for (x = 89; x <= 111; x++) { Px(x, 81, liq); Px(x, 82, lerp(liq, 0, 0.3)); }
      var nb = stir ? 5 : 2, tick = Math.floor(t * (stir ? 6 : 3));
      for (var i = 0; i < nb; i++) { var bx = 90 + hash(tick, i) % 21; Px(bx, 80, hi); if (hash(tick, i + 9) % 2 === 0) { Px(bx, 79, hi); Px(bx + 1, 80, hi); } }
      for (x = 95; x <= 105; x++) if (hash(x, Math.floor(t * 7)) % 2 === 0) Px(x, 96, x % 3 === 0 ? 0xffd84a : 0xff8a1e);
    }
    function Chandelier(cx, cy, t) {
      var x = Math.round(cx), y = Math.round(cy);
      for (var ry = 4; ry < CHY - 13; ry++) PA(60, ry, 0x8a8a8a);             // chain from the beam to the pivot
      Line(60, CHY - 13, x, y - 1, 0x8a8a8a);
      Rect(x - 10, y, 21, 1, 0xc9a227); Rect(x - 9, y + 1, 19, 1, 0x8a6d1a); Rect(x - 1, y + 2, 3, 2, 0xc9a227); Px(x, y + 4, 0xc9a227);
      [-9, -4, 4, 9].forEach(function (o, i) { Rect(x + o, y - 3, 1, 3, 0xe8e0c8); Flame(x + o, y - 4, t, i + 3); });
    }
    function Broom(bx, by, tx, ty) {
      Line(bx, by - 5, tx, ty, 0x8a5a2b);
      var wid = [1, 2, 2, 3, 3];
      for (var r = 0; r < 5; r++) for (var k = -wid[r]; k <= wid[r]; k++) Px(bx + k, by - 4 + r, mod(k + r, 3) === 0 ? 0xb8943a : 0xd8b45a);
      Px(bx, by - 5, 0xc9a227);
    }
    function Duster(x, y, fr) {
      Line(x, y + 2, x + 2, y + 8, 0x8a5a2b);
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy > 5) continue;
        Px(x + dx + ((dy === -2 && fr % 4 < 2) ? 1 : 0), y + dy, mod(Math.floor(fr / 2) + dx + dy, 2) === 0 ? 0xe070b0 : 0xb050a0);
      }
    }
    function OpenBook(hx, hy, at) {
      Rect(hx - 7, hy - 4, 8, 5, 0x6b3a1e); Rect(hx - 6, hy - 4, 6, 4, 0xf0ead8); Px(hx - 3, hy - 4, 0x8a6a3a); Px(hx - 3, hy - 3, 0x8a6a3a);
      Px(hx - 5, hy - 3, 0x9a9080); Px(hx - 1, hy - 3, 0x9a9080); Px(hx - 5, hy - 2, 0x9a9080);
      var ph = at % 3; if (ph < 0.5) { var x = hx - 1 - Math.floor(ph / 0.5 * 5); Px(x, hy - 5, 0xffffff); Px(x, hy - 4, 0xffffff); }
    }
    function Sign(cx, bottom, text, col) {
      var w = text.length * 6 + 5, x0 = cx - Math.floor(w / 2), y0 = bottom - 10;
      Rect(x0, y0, w, 11, 0x6b3a1e); Rect(x0 + 1, y0 + 1, w - 2, 9, 0xf2e2b0); PixText(text, x0 + 3, y0 + 3, col);
      anchor = [cx, y0 - 1];
    }

    // ---------- frame ----------
    function render() {
      buf.set(bg);
      var t = now(), at = t - actStart, fr = Math.floor(t * 10), still = !walking && arrived, hx, hy, p;
      grp(G.fire); Fire(t, still && act === 'fire' ? 1 : 0);
      Flame(7, 41, t, 0); Flame(38, 41, t, 1);
      grp(G.win); Stars(t);
      grp(G.caul); Cauldron(t, still && act === 'potion');
      grp(G.none);
      var sw = (still && act === 'chandelier') ? 0.45 * Math.sin((t - arrivedT) * 2.2) : 0.04 * Math.sin(t * 0.7);
      var rx = 60 + 13 * Math.sin(sw), ry = CHY - 13 + 13 * Math.cos(sw);
      Chandelier(rx, ry, t);
      if (!(still && act === 'sweep')) { grp(G.bed); Broom(150, 96, 153, 68); }
      if (!(still && act === 'dust')) { grp(G.shelf); Duster(118, 47, 0); }
      grp(G.none);
      var asleep = still && act === 'sleep';
      if (asleep) {
        Elf(98, FY - 11, true, false, 0, 0, 0, 0, 0, 1, false, true);
        var br = Math.floor(t / 1.6) % 2;
        grp(G.bed);
        Rect(158, 77 - br, 18, 9 + br, 0x6a2f7a); Rect(158, 79 - br, 18, 1, 0x8a4f9a); Rect(158, 82, 18, 1, 0x8a4f9a);
        Rect(176, 77 - br, 1, 9 + br, 0xe0d8c8); Rect(160, 76 - br, 8, 1, 0x6a2f7a);
        grp(G.none);
      }
      var ox = Math.round(ex), oy = Math.round(efy) - 23, blink = (fr % 43) < 2;
      if (walking) {
        var ph = Math.floor(fr / 2) % 2;
        Elf(ox, oy - (fr % 4 === 0 ? 1 : 0), faceLeft, false, ph === 0 ? 13 : 11, 14, ph === 0 ? 2 : 4, 14, ph === 0 ? 1 : 2, blink ? 1 : 0, false, false);
      } else switch (act) {
        case 'potion':
          if (at % 10 < 1.0 && at > 1) Elf(ox, oy - 1, false, false, 13, 5, 2, 5, 3, 0, true, false);
          else { Elf(ox, oy - (Math.floor(fr / 5) % 2), false, false, 14, 11, 13, 12, 0, blink ? 1 : 0, false, false); p = handW(14, 11); Line(p[0], p[1], 55 + Math.round(3 * Math.sin(t * 4)), FY + 16, 0x8a5a2b); }
          break;
        case 'study': {
          Elf(ox, oy, false, false, 14, 12, 13, 12, 0, blink ? 1 : 0, false, false);
          p = handW(14, 12); OpenBook(p[0] + 1, p[1], at);
          var q = at * 0.6, bx = 72 + Math.round(12 * Math.sin(q)), by = 52 + Math.round(6 * Math.sin(q * 2));
          grp(G.book);
          if (Math.floor(fr / 3) % 2 === 0) { Rect(bx, by, 5, 3, 0x20508a); Rect(bx + 1, by + 1, 3, 1, 0xf0ead8); }
          else { Px(bx, by, 0x20508a); Px(bx + 1, by + 1, 0xf0ead8); Px(bx + 2, by + 2, 0x20508a); Px(bx + 3, by + 1, 0xf0ead8); Px(bx + 4, by, 0x20508a); }
          grp(G.none);
          break; }
        case 'sweep': {
          var q2 = at * 0.5, bx2 = 56 + Math.round(36 * Math.sin(q2)), dir = Math.cos(q2) >= 0 ? 1 : -1;
          Broom(bx2, FY + 49, bx2 - dir * 7, FY + 26);
          Elf(ox, oy, bx2 < ox + 8, false, 15, 9, 3, 14, 0, blink ? 1 : 0, false, false);
          p = handW(15, 9);
          for (var i = 1; i < 6; i++) if ((i + fr) % 3 === 0) Px(p[0] + Math.trunc((bx2 - dir * 7 - p[0]) * i / 6), p[1] + Math.trunc((FY + 26 - p[1]) * i / 6), 0xffe890);
          if (rint(3) === 0) add(bx2 - dir * 3, FY + 48, -dir * R(4, 10), R(-5, -2), 0.8, 0xa08a6a, 0, ' ');
          break; }
        case 'dust': {
          var dx = 84 + Math.round(22 * Math.sin(at * 0.35)), dy = FY - 48 + Math.round(12 * Math.sin(at * 0.9));
          Duster(dx, dy, fr);
          Elf(ox, oy, dx < ox + 8, false, 15, 7, 3, 14, 0, 2, false, false);
          p = handW(15, 7);
          for (var j = 1; j < 6; j++) if ((j + fr) % 3 === 0) Px(p[0] + Math.trunc((dx - p[0]) * j / 6), p[1] + Math.trunc((dy - p[1]) * j / 6), 0xffe890);
          if (rint(2) === 0) add(dx + R(-2, 2), dy + 2, R(-1, 1), R(4, 8), 1.4, 0xc0b8a8, 0, ' ');
          break; }
        case 'fire':
          if (at % 12 < 1.5 && at > 2) Elf(ox, oy, true, false, 12, 4, 3, 14, 0, 1, false, false);
          else { Elf(ox, oy, true, false, 14, 12, 13, 13, 0, blink ? 1 : 0, false, false); p = handW(14, 12); Line(p[0], p[1], 30 + Math.round(2 * Math.sin(t * 3)), FY - 7, 0x505058); }
          break;
        case 'sleep': if (!asleep) Elf(ox, oy, faceLeft, false, 12, 14, 3, 14, 0, 1, false, false); break;
        case 'dance': {
          var kk = Math.floor(at / 0.3) % 4;
          if (kk === 0) Elf(ox, oy, false, false, 13, 5, 2, 5, 3, 0, true, false);
          else if (kk === 1) Elf(ox, oy - 2, false, false, 12, 14, 3, 14, 0, 1, true, false);
          else if (kk === 2) Elf(ox, oy, true, false, 13, 5, 2, 5, 3, 0, true, false);
          else Elf(ox, oy - 2, true, false, 15, 10, 0, 10, 0, 0, true, false);
          break; }
        case 'chandelier':
          if (still) Elf(Math.round(rx) - 9, Math.round(ry) - 5, sw < 0, false, 13, 5, 2, 5, Math.floor(fr / 3) % 2 === 0 ? 3 : 0, 0, true, false);
          break;
        case 'handstand':
          Elf(ox + Math.round(Math.sin(at * 3)), oy, false, true, 12, 0, 3, 0, Math.floor(at / 1.2) % 2 === 0 ? 0 : 4, blink ? 1 : 0, true, false);
          break;
        case 'sign': case 'wait': {
          var drew = act === 'sign', hop = drew ? Math.floor(fr / 3) % 2 : Math.floor(fr / 8) % 2;
          Elf(ox, oy - hop, false, false, 13, 4, 2, 4, 0, drew ? 0 : (Math.floor(fr / 15) % 3 === 0 ? 0 : 1), drew, false);
          var h1 = handW(13, 4), h2 = handW(2, 4);
          Line(h1[0], h1[1], h1[0], h1[1] - 3, 0x8a5a2b); Line(h2[0], h2[1], h2[0], h2[1] - 3, 0x8a5a2b);
          Sign(ox + 9, h1[1] - 3, drew ? 'MASTER!' : 'WAIT', drew ? 0xc01818 : 0x8a5a10);
          break; }
      }
      grp(G.none);
      for (var n = 0; n < parts.length; n++) {
        var pp = parts[n], x = Math.round(pp.x), y = Math.round(pp.y);
        if (pp.kind === 0) Px(x, y, pp.c); else if (pp.kind === 3) Glyph(pp.age < pp.life * 0.4 ? 'z' : 'Z', x, y, pp.c); else Glyph(pp.ch, x, y, pp.c);
      }
      ctx.putImageData(img, 0, 0);
    }
    return {
      size: function (h) { h = Math.max(HMIN, Math.min(HMAX, h | 0)); if (h === H && img) return false; H = h; plan(); canvas.width = W; canvas.height = H; build(); return true; },
      height: function () { return H; },
      floor: function () { return FY; },
      talk: function (s) { talkUntil = now() + s; },
      setMode: function (m) { mode = m; },
      mode: function () { return mode; },
      frame: function (snap) { step(snap); render(); },
      anchor: function () { return [anchor[0], anchor[1]]; }
    };
  }

  // ---------- styles (injected once) ----------
  var CSS = '.elc{display:flex;flex-direction:column;height:100%;min-height:0;width:100%;position:relative;background:#140f1c;color:#e7eaf0;overflow:hidden}' +
    '.elc-scene{flex:1 1 auto;min-height:90px;position:relative;overflow:hidden;overflow:clip;background:#140f1c}' +
    '.elc-scene canvas{position:absolute;image-rendering:pixelated;image-rendering:crisp-edges;display:block}' +
    '.elc-ctl{position:absolute;top:8px;right:8px;z-index:3;display:flex;gap:6px}' +
    '.elc-ctl button{font:600 13px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;border:0;border-radius:16px;padding:8px 12px;background:#000a;color:#fff;box-shadow:0 1px 4px #0006;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '.elc-ctl button.hot{background:#c0392b}.elc-ctl button:active{transform:scale(.95)}' +
    '.elc-bub{position:absolute;left:0;top:0;z-index:2;display:flex;flex-direction:column;background:#fbf6e6;color:#20180f;border:2px solid #3a2416;border-radius:14px;box-shadow:0 3px 0 #0005,0 6px 18px #0006;transition:transform .1s linear;will-change:transform;font:15px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '.elc-bub.pop{animation:elc-pop .22s cubic-bezier(.2,.9,.3,1.2)}@keyframes elc-pop{from{opacity:0;scale:.9}to{opacity:1;scale:1}}' +
    '.elc-txt{overflow-y:auto;overscroll-behavior:contain;padding:9px 12px;white-space:pre-wrap;overflow-wrap:anywhere;min-height:0}' +
    '.elc-txt .elc-card{margin:8px 0 2px;padding:8px;border-radius:10px;background:#efe4c4;border:1px solid #c9b48a;white-space:normal}.elc-txt .elc-card b{display:block;margin-bottom:3px}' +
    '.elc-txt button{font:inherit;font-size:14px;border:0;border-radius:9px;padding:7px 12px;margin:6px 6px 0 0;background:#2f7d5b;color:#fff;cursor:pointer}.elc-txt button.sec{background:#6b5a3e}.elc-txt button:disabled{opacity:.5}' +
    '.elc-txt .small{font-size:13px;color:#6b5a3e}.elc-txt .elc-note{font-size:13px;color:#6b5a3e;margin-top:6px}' +
    '.elc-tail{position:absolute;width:14px;height:14px;background:#fbf6e6;border:2px solid #3a2416;border-top:0;border-left:0;transform:rotate(45deg);bottom:-8px;left:0}' +
    '.elc-bub.below .elc-tail{bottom:auto;top:-8px;transform:rotate(225deg)}.elc-bub.notail .elc-tail{display:none}' +
    '.elc-dots i{display:inline-block;width:7px;height:7px;margin:0 3px;border-radius:50%;background:#6b5a3e;animation:elc-d 1.2s infinite}.elc-dots i:nth-child(2){animation-delay:.15s}.elc-dots i:nth-child(3){animation-delay:.3s}@keyframes elc-d{0%,80%,100%{opacity:.25}40%{opacity:1}}' +
    '.elc-last{flex:0 0 auto;height:34px;display:flex;align-items:center;gap:8px;padding:0 14px;background:#2a2038;border-top:1px solid #3d3150;font-size:14px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.elc-last span{flex:1;min-width:0;color:#b8aed0}.elc-last b{font-size:13px;color:#c9b8e8;font-weight:600;flex:none}.elc-last:focus-visible{outline:2px solid #8a6fc0;outline-offset:-2px}' +
    '.elc-bar{flex:0 0 auto;display:flex;align-items:flex-end;gap:10px;padding:19px 12px calc(19px + env(safe-area-inset-bottom,0px));background:#1d1728;border-top:1px solid #3d3150}' +
    '.elc.kb .elc-bar{padding-top:10px;padding-bottom:10px}.elc.kb .elc-scene{min-height:70px}' +
    '.elc-bar textarea{flex:1;min-width:0;height:48px;max-height:132px;box-sizing:border-box;resize:none;border-radius:24px;border:1px solid #4a3d60;background:#120d18;color:#fff;padding:13px 18px;font:16px/20px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;overflow-y:auto}' +
    '.elc-bar textarea:focus{outline:none;border-color:#8a6fc0;box-shadow:0 0 0 3px #8a6fc033}' +
    '.elc-bar button{flex:none;width:48px;height:48px;padding:0;display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:#2f7d5b;color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}.elc-bar button:active{transform:scale(.94)}' +
    '.elc-hist{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;background:#f6f1e3;color:#20180f;animation:elc-up .18s ease-out}@keyframes elc-up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}' +
    '.elc-hist[hidden]{display:none}.elc-hh{display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:calc(10px + env(safe-area-inset-top,0px));background:#3a2416;color:#fff}.elc-hh b{flex:1;font-size:16px}' +
    '.elc-hh button{font:600 14px system-ui,sans-serif;border:0;border-radius:10px;padding:8px 14px;background:#fff2;color:#fff;cursor:pointer}' +
    '.elc-hb{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:10px 12px 20px;font:15px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '.elc-hb .m{max-width:85%;margin:6px 0;padding:8px 11px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere}.elc-hb .m.me{margin-left:auto;background:#d9e6f5}.elc-hb .m.dob{background:#fff;border:1px solid #e0d4b4}' +
    '.elc-hb h3{font-size:13px;text-transform:uppercase;letter-spacing:.5px;color:#7a6a4a;margin:14px 0 6px}.elc-hb .empty{color:#8a7a5a;padding:8px 0}' +
    '.elc-hb .elc-card{margin:6px 0;padding:9px;border-radius:10px;background:#fff;border:1px solid #e0d4b4}.elc-hb .elc-card.needs{border-color:#c0392b}.elc-hb .elc-card b{display:block}' +
    '.elc-hb button{font:inherit;font-size:14px;border:0;border-radius:9px;padding:7px 12px;margin:6px 6px 0 0;background:#2f7d5b;color:#fff;cursor:pointer}.elc-hb button.sec{background:#6b5a3e}.elc-hb button:disabled{opacity:.5}' +
    '.elc-hb .small{font-size:13px;color:#6b5a3e}' +
    '@media (prefers-reduced-motion:reduce){.elc-bub{transition:none}.elc-bub.pop,.elc-hist{animation:none}}';
  function style() { if (document.getElementById('elc-css')) return; var s = document.createElement('style'); s.id = 'elc-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ---------- keyboard: track the visible height so the bar and strip stay on screen ----------
  var vv = window.visualViewport, fullH = 0, fullW = 0;
  function viewport() {
    var h = vv ? vv.height : window.innerHeight, w = vv ? vv.width : window.innerWidth;
    if (Math.abs(w - fullW) > 40) { fullW = w; fullH = 0; }
    if (h > fullH) fullH = h;
    var kb = h < fullH - 120;
    document.documentElement.style.setProperty('--vvh', Math.round(h) + 'px');
    document.documentElement.classList.toggle('elc-kb', kb);
    if (kb && (window.scrollY || (vv && vv.offsetTop))) window.scrollTo(0, 0);
    return kb;
  }
  if (vv) { vv.addEventListener('resize', function () { viewport(); live.forEach(function (c) { c.layout(); }); }); vv.addEventListener('scroll', function () { if (document.documentElement.classList.contains('elc-kb')) window.scrollTo(0, 0); }); }
  window.addEventListener('resize', function () { viewport(); live.forEach(function (c) { c.layout(); }); });
  viewport();
  var live = [];

  function mount(el, o) {
    o = o || {}; style();
    el.innerHTML = '<div class="elc"><div class="elc-scene"><canvas aria-hidden="true"></canvas>' +
      '<div class="elc-ctl"></div><div class="elc-bub notail" role="status" aria-live="polite"><div class="elc-txt"></div><div class="elc-tail"></div></div></div>' +
      '<div class="elc-last" data-elc="hist" role="button" tabindex="0"><span>Earlier talk</span><b>Show</b></div>' +
      '<div class="elc-bar"><textarea rows="1" enterkeyhint="send" aria-label="Message"></textarea><button type="button" data-elc="send" aria-label="Send">' +
      '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 12h14M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>' +
      '<div class="elc-hist" hidden><div class="elc-hh"><b>Earlier talk</b><button type="button" data-elc="close">Close</button></div><div class="elc-hb"></div></div></div>';
    var root = el.firstChild, scene = root.querySelector('.elc-scene'), cv = scene.querySelector('canvas'), bub = scene.querySelector('.elc-bub'), txt = bub.firstChild, tail = bub.lastChild;
    var ctl = scene.querySelector('.elc-ctl'), stripEl = root.querySelector('.elc-last'), say = root.querySelector('textarea'), hist = root.querySelector('.elc-hist'), hb = hist.querySelector('.elc-hb');
    say.placeholder = o.placeholder || 'Talk to Dobby';
    var lab = (o.scene || Lab)(cv), scale = 1, offX = 0, timer = 0, dead = false;   // o.scene: another scene with Lab's face (castle.js)
    var rm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    function layout() {
      if (dead) return;
      root.classList.toggle('kb', document.documentElement.classList.contains('elc-kb'));
      var w = scene.clientWidth, h = scene.clientHeight; if (!w || !h) return;
      var changed, top = 0, kb = root.classList.contains('kb');
      if (lab.fixed) {                                        // fixed art (castle): full height, centered, sky color fills the sides
        scale = h / lab.height(); offX = Math.round((w - lab.w * scale) / 2); changed = false;
        scene.style.background = lab.skyTop();
        cv.style.width = (lab.w * scale) + 'px'; cv.style.height = h + 'px'; cv.style.left = offX + 'px'; cv.style.top = '0px';
        if (rm.matches || !timer) lab.frame(rm.matches || !timer);
        place(); return;
      }
      if (kb) {                                               // keyboard up: keep the floor and the elf in view
        scale = w / W; changed = lab.size(Math.ceil(h / scale)); offX = 0;
        top = Math.max(h - lab.height() * scale, -(lab.floor() + 22) * scale);
      } else if (w / h > W / HMIN) {                          // wide screen: full height, room centered
        changed = lab.size(HMIN); scale = h / HMIN; offX = Math.round((w - W * scale) / 2);
      } else {
        scale = w / W; changed = lab.size(Math.ceil(h / scale)); offX = 0;
        if (lab.height() * scale < h) { scale = h / lab.height(); offX = Math.round((w - W * scale) / 2); }   // taller than HMAX: crop the sides
      }
      cv.style.width = (W * scale) + 'px'; cv.style.height = (lab.height() * scale) + 'px'; cv.style.left = offX + 'px'; cv.style.top = Math.round(Math.min(0, top)) + 'px';
      if (changed || rm.matches || !timer) lab.frame(rm.matches || !timer);
      place();
    }
    function place() {
      if (bub.hidden) return;
      if (scene.scrollLeft || scene.scrollTop) { scene.scrollLeft = 0; scene.scrollTop = 0; }   // focus on a bubble button can scroll the clipped scene sideways
      var w = scene.clientWidth, h = scene.clientHeight, a = lab.anchor(), top0 = parseFloat(cv.style.top) || 0;
      var ax = offX + a[0] * scale, ay = top0 + a[1] * scale, kb = root.classList.contains('kb');
      var side = scene.querySelector('.scol') ? Math.min(Math.max(46, w * 0.15), 120) + 10 : 8;   // keep clear of the scroll columns (scrolls.js)
      var TOP = kb ? 6 : 52, bw = Math.min(w - 2 * side, 380), gap = 12;
      bub.style.width = bw + 'px';
      var left = Math.max(side, Math.min(w - bw - side, ax - bw / 2)), avail = ay - gap - TOP, y, cls = '';
      if (avail >= 64) { bub.style.maxHeight = avail + 'px'; y = ay - gap - bub.offsetHeight; }
      else if (h - (ay + 26 * scale) - 8 >= 64) { y = ay + 26 * scale; bub.style.maxHeight = (h - y - 8) + 'px'; cls = 'below'; }
      else { y = TOP; bub.style.maxHeight = (h - TOP - 8) + 'px'; cls = 'notail'; }
      bub.className = 'elc-bub' + (cls ? ' ' + cls : '') + (bub.classList.contains('pop') ? ' pop' : '');
      tail.style.left = (Math.max(14, Math.min(bw - 28, ax - left - 8))) + 'px';
      bub.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(y) + 'px)';
    }
    function loop() {
      timer = 0;
      if (dead) return;
      if (!document.body.contains(root)) { destroy(); return; }
      if (document.hidden || rm.matches) return;          // paused; visibilitychange / still frame takes over
      lab.frame(false); place();
      timer = setTimeout(loop, 100);
    }
    function wake() { if (dead) return; if (!document.body.contains(root)) return destroy(); if (document.hidden) return; if (rm.matches) { lab.frame(true); place(); return; } if (!timer) loop(); }
    function onVis() { if (!document.hidden) wake(); }
    document.addEventListener('visibilitychange', onVis);
    if (rm.addEventListener) rm.addEventListener('change', wake);
    var ro = window.ResizeObserver ? new ResizeObserver(function () { layout(); }) : null;
    if (ro) ro.observe(scene);
    function destroy() { dead = true; clearTimeout(timer); timer = 0; document.removeEventListener('visibilitychange', onVis); if (rm.removeEventListener) rm.removeEventListener('change', wake); if (ro) ro.disconnect(); live.splice(live.indexOf(api), 1); }
    function grow() { say.style.height = ''; say.style.height = Math.min(132, Math.max(48, say.scrollHeight)) + 'px'; }
    function doSend() { var t = say.value.trim(); if (!t || !o.onSend) return; say.value = ''; grow(); o.onSend(t); }
    say.addEventListener('input', grow);
    // Pressing the strip must not blur the typing box first: the keyboard would close, the strip move and the tap miss.
    stripEl.addEventListener('mousedown', function (e) { e.preventDefault(); });
    stripEl.addEventListener('click', function () { say.blur(); });
    stripEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); api.openHistory(); } });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-elc]'); if (!b) return;
      var k = b.getAttribute('data-elc');
      if (k === 'send') doSend();
      if (k === 'hist') api.openHistory();
      if (k === 'close') api.closeHistory();
    });
    say.addEventListener('keydown', function (e) { if (o.enterSends && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); } });
    say.addEventListener('focus', function () { setTimeout(function () { viewport(); layout(); }, 300); });
    var api = {
      root: root, textarea: say, scene: scene, canvas: cv, lab: lab,
      // where a scene point (art pixels) sits on screen, for overlays such as the castle zoom
      toScreen: function (pt) { return [offX + pt[0] * scale, (parseFloat(cv.style.top) || 0) + pt[1] * scale]; },
      layout: layout,
      setMode: function (m) { if (m !== lab.mode()) { lab.setMode(m); if (rm.matches) { lab.frame(true); place(); } } },
      // html is trusted markup built by the app (text already escaped)
      bubble: function (html, opts) {
        txt.innerHTML = html; txt.scrollTop = 0; bub.hidden = false;
        if (!(opts && opts.quiet)) { bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); if (String(html).indexOf('elc-dots') < 0) lab.talk(2.4); }
        place();
      },
      last: function (text) { stripEl.title = text ? 'Last sent: ' + text : ''; },
      controls: function (html) { ctl.innerHTML = html; },
      openHistory: function () { hb.innerHTML = o.history ? o.history() : ''; hist.hidden = false; hb.scrollTop = hb.scrollHeight; },
      refreshHistory: function () { if (!hist.hidden && o.history) { var s = hb.scrollTop; hb.innerHTML = o.history(); hb.scrollTop = s; } },
      historyOpen: function () { return !hist.hidden; },
      closeHistory: function () { hist.hidden = true; },
      destroy: destroy,
      alive: function () { return !dead; }
    };
    live.push(api);
    lab.setMode(o.mode || 'idle');
    layout(); wake();
    requestAnimationFrame(layout);
    return api;
  }
  window.ElfChat = { mount: mount, esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); } };
})();
