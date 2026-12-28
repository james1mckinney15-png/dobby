// A simple 3D body, drawn with plain WebGL (no outside library or model file). Original to this app.
// Each muscle or tendon group is a smooth shape you can tap. Drag to turn, pinch or wheel to zoom.
(function () {
  'use strict';
  // Pieces: g = group id (null = body filler), p = position (x to her left, y up from the floor, z to the front),
  // s = half-size on each axis, r = tilt in radians [x, y, z], m = mirror to the other side, u = upper abs flag.
  var P = [
    { g: null, p: [0, 160, 0.5], s: [9.5, 11.5, 10.5] },                       // head
    { g: null, p: [0, 118, 0], s: [13.5, 22, 8.5] },                            // trunk filler
    { g: null, p: [0, 93, 0], s: [13, 8.5, 8] },                                // pelvis filler
    { g: null, p: [10, 53, 0.5], s: [4.5, 5, 4.5], m: 1 },                      // knee
    { g: null, p: [21.5, 111, 0], s: [3.2, 3.5, 3.2], m: 1 },                   // elbow
    { g: null, p: [23, 85, 0.5], s: [2.6, 6, 1.6], m: 1 },                      // hand
    { g: null, p: [10, 4, 4], s: [4.2, 3, 9.5], m: 1 },                         // foot
    { g: null, p: [10, 11, 0], s: [3, 5, 3], m: 1 },                            // ankle
    { g: 'neck', p: [0, 148, 0.5], s: [5.5, 7, 5.5] },
    { g: 'traps', p: [6.5, 143, -2.5], s: [8.5, 5.5, 4], r: [0, 0, -0.45], m: 1 },
    { g: 'traps', p: [4, 129, -6.8], s: [4.5, 9, 2.6], r: [0, 0, 0.15], m: 1 },
    { g: 'shoulders', p: [18.5, 138, 1.8], s: [5, 6.2, 4.6], m: 1 },
    { g: 'shoulders-rear', p: [18.5, 137.5, -2.6], s: [4.6, 5.8, 3.8], m: 1 },
    { g: 'rotator-cuff', p: [11.5, 133, -7], s: [4.2, 3.6, 2], r: [0, 0, 0.3], m: 1 },
    { g: 'chest', p: [7.8, 131, 6.3], s: [8, 6, 3.4], r: [0, 0.22, -0.1], m: 1 },
    { g: 'abs', p: [3.4, 119, 7.4], s: [3.3, 7, 2.3], m: 1, u: 1 },
    { g: 'abs', p: [3.4, 104, 6.8], s: [3.3, 7.5, 2.3], m: 1, u: 0 },
    { g: 'obliques', p: [10.8, 110, 4.2], s: [3.6, 10, 4], r: [0, 0.4, 0], m: 1 },
    { g: 'lats', p: [10.5, 123, -4.6], s: [5.2, 11.5, 4], r: [0, -0.3, 0.22], m: 1 },
    { g: 'lower-back', p: [3.8, 106, -7], s: [3.5, 8.5, 2.6], m: 1 },
    { g: 'glutes', p: [7.2, 91.5, -5.6], s: [7, 7.5, 5], m: 1 },
    { g: 'hip-flexors', p: [8.2, 93.5, 5.6], s: [3, 4.6, 2], r: [0, 0, -0.45], m: 1 },
    { g: 'quads', p: [9.6, 72, 2.8], s: [5.6, 15.5, 4.8], r: [0, 0, 0.05], m: 1 },
    { g: 'hamstrings', p: [9.4, 72, -3.4], s: [5, 15, 4.4], r: [0, 0, 0.05], m: 1 },
    { g: 'adductors', p: [4.6, 77, 0], s: [3, 12, 4], r: [0, 0, 0.16], m: 1 },
    { g: 'it-band', p: [14.6, 72, 0], s: [1.3, 14.5, 2.6], r: [0, 0, 0.05], m: 1 },
    { g: 'patellar', p: [10, 51, 5], s: [2.2, 3.2, 1.3], m: 1 },
    { g: 'shins', p: [10.3, 34, 3.3], s: [2.4, 13, 2.4], m: 1 },
    { g: 'calves', p: [10.1, 37, -2.4], s: [4, 11.5, 4], m: 1 },
    { g: 'achilles', p: [10, 17.5, -3.2], s: [1.3, 6, 1.3], m: 1 },
    { g: 'biceps', p: [21, 123, 2.4], s: [3.5, 8.5, 3.4], r: [0, 0, 0.06], m: 1 },
    { g: 'triceps', p: [21, 123, -2.4], s: [3.6, 9.5, 3.6], r: [0, 0, 0.06], m: 1 },
    { g: 'forearms', p: [22.4, 99, 0.4], s: [3.1, 10, 3.1], r: [0, 0, 0.04], m: 1 }
  ];
  var TENDON = { 'rotator-cuff': 1, patellar: 1, achilles: 1, 'it-band': 1 };
  var SKIN = [0.91, 0.84, 0.79], MUSCLE = [0.75, 0.38, 0.33], TEND = [0.93, 0.88, 0.76], HIT = [0.98, 0.55, 0.15];
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  // ---- small matrix helpers (column-major, like WebGL) ----
  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function ident() { var o = new Float32Array(16); o[0] = o[5] = o[10] = o[15] = 1; return o; }
  function trans(x, y, z) { var o = ident(); o[12] = x; o[13] = y; o[14] = z; return o; }
  function scale(x, y, z) { var o = ident(); o[0] = x; o[5] = y; o[10] = z; return o; }
  function rotX(a) { var o = ident(), c = Math.cos(a), s = Math.sin(a); o[5] = c; o[6] = s; o[9] = -s; o[10] = c; return o; }
  function rotY(a) { var o = ident(), c = Math.cos(a), s = Math.sin(a); o[0] = c; o[2] = -s; o[8] = s; o[10] = c; return o; }
  function rotZ(a) { var o = ident(), c = Math.cos(a), s = Math.sin(a); o[0] = c; o[1] = s; o[4] = -s; o[5] = c; return o; }
  function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function mat3(m) { return new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]); }

  // Unit sphere mesh.
  function sphere(seg) {
    var v = [], idx = [];
    for (var i = 0; i <= seg; i++) { var th = i * Math.PI / seg; for (var j = 0; j <= seg * 2; j++) { var ph = j * Math.PI / seg; v.push(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)); } }
    var w = seg * 2 + 1;
    for (i = 0; i < seg; i++) for (j = 0; j < seg * 2; j++) { var a = i * w + j, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    return { v: new Float32Array(v), i: new Uint16Array(idx) };
  }

  var VS = 'attribute vec3 p;uniform mat4 M,VP;uniform mat3 N,VR;varying vec3 n;void main(){n=VR*normalize(N*p);gl_Position=VP*M*vec4(p,1.);}';
  var FS = 'precision mediump float;varying vec3 n;uniform vec3 C;uniform float F;void main(){vec3 l=normalize(vec3(.35,.55,1.));vec3 nn=normalize(n);float d=max(dot(nn,l),0.);float h=pow(max(dot(nn,normalize(l+vec3(0,0,1))),0.),24.);vec3 c=C*(.38+.7*d)+vec3(.18*h);gl_FragColor=vec4(mix(c,C,F),1.);}';

  function supported() { try { var c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } }

  function mount(canvas, opt) {
    opt = opt || {};
    var gl = canvas.getContext('webgl', { antialias: true }) || canvas.getContext('experimental-webgl');
    if (!gl) return function () {};
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    var mesh = sphere(22), vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, mesh.v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.i, gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    var U = {}; ['M', 'VP', 'N', 'VR', 'C', 'F'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    gl.enable(gl.DEPTH_TEST);

    // Expand mirrored pieces, build each model matrix once.
    var items = [];
    P.forEach(function (q) {
      [1, -1].forEach(function (side) {
        if (side === -1 && !q.m) return;
        var r = q.r || [0, 0, 0];
        var R = mul(rotZ(r[2] * side), mul(rotY(r[1] * side), rotX(r[0])));
        var M = mul(trans(q.p[0] * side, q.p[1], q.p[2]), mul(R, scale(q.s[0], q.s[1], q.s[2])));
        var N = mat3(mul(R, scale(1 / q.s[0], 1 / q.s[1], 1 / q.s[2])));
        items.push({ g: q.g, u: q.u, M: M, N: N, id: items.length + 1 });
      });
    });
    var yaw = 0, pitch = 0.08, dist = 300, sel = opt.selected || null, selArea = null;
    function color(it) {
      if (!it.g) return SKIN;
      if (opt.quick) { var a = opt.areaOf(it.g, !!it.u); var c = hex(opt.colors[a] || '#cccccc'); return selArea && a !== selArea ? c.map(function (x) { return x * 0.45 + 0.5; }) : c; }
      if (sel === it.g) return HIT;
      return TENDON[it.g] ? TEND : MUSCLE;
    }
    // Offscreen target for tap picking.
    var fb = gl.createFramebuffer(), tex = gl.createTexture(), rb = gl.createRenderbuffer(), fw = 0, fh = 0;
    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (fw !== w || fh !== h) {
        fw = w; fh = h;
        gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
    }
    function draw(pick) {
      size();
      gl.bindFramebuffer(gl.FRAMEBUFFER, pick ? fb : null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, pick ? 1 : 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var VR = mul(rotX(pitch), rotY(yaw));
      var V = mul(trans(0, 0, -dist), mul(VR, trans(0, -88, 0)));
      var VP = mul(persp(0.62, canvas.width / canvas.height, 10, 1000), V);
      gl.uniformMatrix4fv(U.VP, false, VP); gl.uniformMatrix3fv(U.VR, false, mat3(VR)); gl.uniform1f(U.F, pick ? 1 : 0);
      items.forEach(function (it) {
        if (pick) { var id = it.g ? it.id : 0; gl.uniform3f(U.C, id / 255, 0, 0); }
        else gl.uniform3fv(U.C, color(it));
        gl.uniformMatrix4fv(U.M, false, it.M); gl.uniformMatrix3fv(U.N, false, it.N);
        gl.drawElements(gl.TRIANGLES, mesh.i.length, gl.UNSIGNED_SHORT, 0);
      });
      if (pick) gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    var queued = false, alive = true;
    function redraw() { if (queued || !alive) return; queued = true; requestAnimationFrame(function () { queued = false; if (alive) draw(false); }); }
    function pickAt(cx, cy) {
      var b = canvas.getBoundingClientRect(), dpr = canvas.width / b.width;
      draw(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      var px = new Uint8Array(4); gl.readPixels(Math.floor((cx - b.left) * dpr), Math.floor(canvas.height - (cy - b.top) * dpr), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      var it = px[0] ? items[px[0] - 1] : null;
      if (opt.quick) selArea = it && it.g ? opt.areaOf(it.g, !!it.u) : null;
      else sel = it ? it.g : null;
      draw(false);
      if (opt.onPick) opt.onPick(it ? it.g : null, it ? !!it.u : false);
      return it ? it.g : null;
    }
    // Pointer handling: one finger turns, two fingers zoom, a short tap picks.
    var pts = {}, moved = 0, pinch0 = 0, dist0 = dist;
    function onDown(e) { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} pts[e.pointerId] = [e.clientX, e.clientY]; var k = Object.keys(pts); if (k.length === 1) moved = 0; else if (k.length === 2) { var a = pts[k[0]], b = pts[k[1]]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = dist; moved = 99; } }
    function onMove(e) {
      if (!pts[e.pointerId]) return;
      var prev = pts[e.pointerId]; pts[e.pointerId] = [e.clientX, e.clientY];
      var k = Object.keys(pts);
      if (k.length === 1) { var dx = e.clientX - prev[0], dy = e.clientY - prev[1]; moved += Math.abs(dx) + Math.abs(dy); yaw += dx * 0.012; pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * 0.008)); redraw(); }
      else if (k.length === 2 && pinch0) { var a = pts[k[0]], b = pts[k[1]]; dist = Math.max(60, Math.min(380, dist0 * pinch0 / Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])))); redraw(); }
    }
    function onUp(e) { var was = pts[e.pointerId]; delete pts[e.pointerId]; if (!Object.keys(pts).length) { if (was && moved < 8) pickAt(e.clientX, e.clientY); pinch0 = 0; } }
    function onWheel(e) { e.preventDefault(); dist = Math.max(60, Math.min(380, dist * (e.deltaY > 0 ? 1.1 : 0.9))); redraw(); }
    canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', redraw);
    draw(false);
    var api = function () { alive = false; window.removeEventListener('resize', redraw); };
    api.turn = function (y, p) { yaw = y; if (p != null) pitch = p; draw(false); };
    api.zoom = function (d) { dist = d; draw(false); };
    api.pickAt = pickAt;
    canvas._body3d = api;
    return api;
  }
  window.Body3D = { supported: supported, mount: mount, credit: 'The 3D body is a simplified model drawn for this app. Its shapes show roughly where each group is; they are not exact anatomy.' };
})();
