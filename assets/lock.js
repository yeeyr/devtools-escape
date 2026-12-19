/* 여백빌딩 자물쇠
 * 방마다 다음 방은 앞 방의 답으로 잠겨 있음. 답 없이는 못 엶.
 * 여기 있는 건 자물쇠 구조뿐이고, 답은 어디에도 안 적혀 있음.
 */
(function (root) {
  'use strict';

  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function utf8(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    return new Uint8Array(Buffer.from(str, 'utf8'));
  }

  function fromUtf8(bytes) {
    if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(bytes);
    return Buffer.from(bytes).toString('utf8');
  }

  function sha256(bytes) {
    if (typeof bytes === 'string') bytes = utf8(bytes);
    var len = bytes.length;
    var bitLenHi = Math.floor(len / 0x20000000);
    var bitLenLo = (len * 8) >>> 0;
    var padded = new Uint8Array(((len + 9 + 63) >> 6) << 6);
    padded.set(bytes);
    padded[len] = 0x80;
    var p = padded.length;
    padded[p - 8] = (bitLenHi >>> 24) & 255;
    padded[p - 7] = (bitLenHi >>> 16) & 255;
    padded[p - 6] = (bitLenHi >>> 8) & 255;
    padded[p - 5] = bitLenHi & 255;
    padded[p - 4] = (bitLenLo >>> 24) & 255;
    padded[p - 3] = (bitLenLo >>> 16) & 255;
    padded[p - 2] = (bitLenLo >>> 8) & 255;
    padded[p - 1] = bitLenLo & 255;

    var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    var h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    var w = new Int32Array(64);

    for (var off = 0; off < p; off += 64) {
      for (var i = 0; i < 16; i++) {
        var j = off + i * 4;
        w[i] = (padded[j] << 24) | (padded[j + 1] << 16) | (padded[j + 2] << 8) | padded[j + 3];
      }
      for (i = 16; i < 64; i++) {
        var x = w[i - 15], y = w[i - 2];
        var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (i = 0; i < 64; i++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
      h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
    }
    var out = new Uint8Array(32);
    [h0, h1, h2, h3, h4, h5, h6, h7].forEach(function (v, k) {
      out[k * 4] = (v >>> 24) & 255;
      out[k * 4 + 1] = (v >>> 16) & 255;
      out[k * 4 + 2] = (v >>> 8) & 255;
      out[k * 4 + 3] = v & 255;
    });
    return out;
  }

  function hex(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
    return s;
  }

  function b64encode(bytes) {
    if (typeof btoa === 'undefined') return Buffer.from(bytes).toString('base64');
    var s = '';
    for (var i = 0; i < bytes.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(s);
  }

  function b64decode(str) {
    if (typeof atob === 'undefined') return new Uint8Array(Buffer.from(str, 'base64'));
    var s = atob(str);
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  // 답 고르기: 띄어쓰기, 문장부호, 대소문자는 안 따짐
  function normalize(answer) {
    return String(answer == null ? '' : answer)
      .normalize('NFC')
      .toLowerCase()
      .replace(/[\s.,!?'"`“”‘’·~\-_()[\]{}<>:;\/\\|]+/g, '');
  }

  function keyOf(salt, answer) {
    return hex(sha256('여백빌딩|' + salt + '|' + normalize(answer)));
  }

  function tagOf(key) {
    return hex(sha256('확인|' + key)).slice(0, 20);
  }

  function xorStream(key, data) {
    var out = new Uint8Array(data.length);
    var block = null;
    for (var i = 0; i < data.length; i++) {
      if ((i & 31) === 0) block = sha256(key + '#' + (i >> 5));
      out[i] = data[i] ^ block[i & 31];
    }
    return out;
  }

  function seal(salt, answer, text) {
    var key = keyOf(salt, answer);
    return { tag: tagOf(key), box: b64encode(xorStream(key, utf8(text))) };
  }

  // 맞으면 내용, 틀리면 null
  function open(salt, answer, sealed) {
    var key = keyOf(salt, answer);
    if (tagOf(key) !== sealed.tag) return null;
    return fromUtf8(xorStream(key, b64decode(sealed.box)));
  }

  function fingerprint(salt, answer) {
    return hex(sha256('근접|' + salt + '|' + normalize(answer))).slice(0, 16);
  }

  var api = {
    sha256: sha256, hex: hex, normalize: normalize,
    seal: seal, open: open, fingerprint: fingerprint
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.여백자물쇠 = api;
})(this);
