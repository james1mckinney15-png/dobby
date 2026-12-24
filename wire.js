// Dobby wire: the signed, encrypted envelope used between the Dobby app, Misty's Health and the Lenovo listener (tools/dobby-listen.js).
// One copy of this file lives in each app repo (dobby/wire.js, workouts/wire.js); keep them the same as this one.
// Each person has a 32-byte secret key. From it come: the two ntfy topic names (in: app -> Lenovo, out: Lenovo -> app), an AES-GCM key, an HMAC key
// and the relay key (the Dobby relay refuses any post without a known relay key).
// Envelope (the ntfy message body): {"v":1,"ts":<ms>,"iv":"..","ct":"..","sig":".."}; sig = HMAC-SHA256(mac key, ts + "." + iv + "." + ct).
// unseal() returns null for anything unsigned, wrong-key, tampered or older than maxAge. No secrets in this file; topic names come from the key.
(function (root) {
  'use strict';
  var C = root.crypto, enc = new TextEncoder(), dec = new TextDecoder();
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function hex(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += (u8[i] < 16 ? '0' : '') + u8[i].toString(16); return s; }
  function hmacKey(raw, use) { return C.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, use); }
  async function derive(K, label) { return new Uint8Array(await C.subtle.sign('HMAC', await hmacKey(K, ['sign']), enc.encode(label))); }
  async function open(secret) {
    var K = unb64(secret);
    if (K.length < 32) throw new Error('key too short');
    var ek = await derive(K, 'dobby-enc'), mk = await derive(K, 'dobby-mac');
    return {
      inTopic: 'dby-' + hex(await derive(K, 'dobby-topic-in')).slice(0, 24),
      outTopic: 'dby-' + hex(await derive(K, 'dobby-topic-out')).slice(0, 24),
      relayKey: hex(await derive(K, 'dobby-relay')),   // shown to the relay only; it can't open or sign messages with it
      aes: await C.subtle.importKey('raw', ek, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']),
      mac: await hmacKey(mk, ['sign', 'verify'])
    };
  }
  async function seal(w, obj) {
    var iv = C.getRandomValues(new Uint8Array(12)), ts = Date.now();
    var ct = new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv: iv }, w.aes, enc.encode(JSON.stringify(obj))));
    var e = { v: 1, ts: ts, iv: b64(iv), ct: b64(ct) };
    e.sig = b64(new Uint8Array(await C.subtle.sign('HMAC', w.mac, enc.encode(ts + '.' + e.iv + '.' + e.ct))));
    return JSON.stringify(e);
  }
  async function unseal(w, text, maxAge) {
    try {
      var e = JSON.parse(text);
      if (!e || e.v !== 1 || typeof e.ts !== 'number' || !e.iv || !e.ct || !e.sig) return null;
      if (Math.abs(Date.now() - e.ts) > (maxAge || 3e5)) return null;
      var ok = await C.subtle.verify('HMAC', w.mac, unb64(e.sig), enc.encode(e.ts + '.' + e.iv + '.' + e.ct));
      if (!ok) return null;
      var pt = await C.subtle.decrypt({ name: 'AES-GCM', iv: unb64(e.iv) }, w.aes, unb64(e.ct));
      var o = JSON.parse(dec.decode(pt)); o._ts = e.ts; o._sig = e.sig; return o;
    } catch (x) { return null; }
  }
  function newKey() { return b64(C.getRandomValues(new Uint8Array(32))); }
  var api = { open: open, seal: seal, unseal: unseal, newKey: newKey };
  root.DobbyWire = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
