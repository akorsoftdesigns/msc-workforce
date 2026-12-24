/* ==========================================================================
   MSC Workforce — small QR code maker (no outside library, works offline)
   Usage:  window.QR.svg('text', { label: 'Worker ID QR code' })  → '<svg …>'
   - Byte mode, error correction level M (about 15% of the code can be
     damaged and still scan), sizes version 1–10 (up to 213 characters).
   - Follows the QR Code standard (ISO/IEC 18004). Only the Worker ID uses it.
   ========================================================================== */
(function () {
  'use strict';

  // Error correction level M, versions 1–10 (index 0 unused)
  var ECC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  var NUM_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  var FORMAT_LEVEL_M = 0;

  /* ---- Arithmetic in GF(256) and Reed–Solomon error correction ---------- */
  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xFF;
  }
  function rsDivisor(degree) {
    var result = [];
    for (var i = 0; i < degree - 1; i++) result.push(0);
    result.push(1);
    var root = 1;
    for (i = 0; i < degree; i++) {
      for (var j = 0; j < degree; j++) {
        result[j] = gfMul(result[j], root);
        if (j + 1 < degree) result[j] ^= result[j + 1];
      }
      root = gfMul(root, 0x02);
    }
    return result;
  }
  function rsRemainder(data, divisor) {
    var result = divisor.map(function () { return 0; });
    data.forEach(function (b) {
      var factor = b ^ result.shift();
      result.push(0);
      divisor.forEach(function (coef, i) { result[i] ^= gfMul(coef, factor); });
    });
    return result;
  }

  /* ---- Sizes ------------------------------------------------------------ */
  function rawDataModules(ver) {
    var result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }
  function dataCodewords(ver) {
    return Math.floor(rawDataModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];
  }
  function alignmentPositions(ver) {
    if (ver === 1) return [];
    var size = ver * 4 + 17;
    var numAlign = Math.floor(ver / 7) + 2;
    var step = Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
    var result = [6];
    for (var pos = size - 7; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
    return result;
  }

  /* ---- Text → data codewords (byte mode) -------------------------------- */
  function utf8Bytes(text) {
    var bytes = [];
    var s = unescape(encodeURIComponent(text));
    for (var i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
    return bytes;
  }
  function encodeData(bytes) {
    var ver;
    for (ver = 1; ver <= 10; ver++) {
      var countBits = ver <= 9 ? 8 : 16;
      if (4 + countBits + bytes.length * 8 <= dataCodewords(ver) * 8) break;
    }
    if (ver > 10) throw new Error('QR: text too long');

    var bits = [];
    function put(value, len) { for (var i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1); }
    put(0x4, 4);                              // byte mode
    put(bytes.length, ver <= 9 ? 8 : 16);     // character count
    bytes.forEach(function (b) { put(b, 8); });

    var capacity = dataCodewords(ver) * 8;
    put(0, Math.min(4, capacity - bits.length));      // terminator
    put(0, (8 - bits.length % 8) % 8);                // byte align
    for (var pad = 0xEC; bits.length < capacity; pad ^= 0xEC ^ 0x11) put(pad, 8);

    var codewords = [];
    for (var i = 0; i < bits.length; i += 8) {
      var b = 0;
      for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords.push(b);
    }
    return { version: ver, data: codewords };
  }

  /* Splits data into blocks, adds error correction, interleaves. */
  function addEccAndInterleave(data, ver) {
    var numBlocks = NUM_BLOCKS[ver];
    var eccLen = ECC_PER_BLOCK[ver];
    var rawCodewords = Math.floor(rawDataModules(ver) / 8);
    var numShort = numBlocks - rawCodewords % numBlocks;
    var shortLen = Math.floor(rawCodewords / numBlocks);
    var divisor = rsDivisor(eccLen);
    var blocks = [];
    for (var i = 0, k = 0; i < numBlocks; i++) {
      var dat = data.slice(k, k + shortLen - eccLen + (i < numShort ? 0 : 1));
      k += dat.length;
      var ecc = rsRemainder(dat, divisor);
      if (i < numShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var result = [];
    for (i = 0; i < blocks[0].length; i++) {
      for (var j = 0; j < blocks.length; j++) {
        if (i !== shortLen - eccLen || j >= numShort) result.push(blocks[j][i]);
      }
    }
    return result;
  }

  /* ---- Building the grid ------------------------------------------------ */
  function makeMatrix(ver, codewords) {
    var size = ver * 4 + 17;
    var modules = [], isFunc = [];
    for (var y = 0; y < size; y++) {
      modules.push(new Array(size).fill(false));
      isFunc.push(new Array(size).fill(false));
    }
    function setFunc(x, y, dark) { modules[y][x] = dark; isFunc[y][x] = true; }

    // Timing lines
    for (var i = 0; i < size; i++) { setFunc(6, i, i % 2 === 0); setFunc(i, 6, i % 2 === 0); }
    // Three finder squares (with their white borders)
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var xx = c[0] + dx, yy = c[1] + dy;
        var dist = Math.max(Math.abs(dx), Math.abs(dy));
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) setFunc(xx, yy, dist !== 2 && dist !== 4);
      }
    });
    // Alignment squares
    var align = alignmentPositions(ver), n = align.length;
    for (i = 0; i < n; i++) for (var j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) {
        setFunc(align[i] + ax, align[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
      }
    }
    // Reserve the format areas (filled in properly once the mask is chosen)
    drawFormat(0);
    // Version information (version 7 and up)
    if (ver >= 7) {
      var rem = ver;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      var vbits = ver << 12 | rem;
      for (i = 0; i < 18; i++) {
        var bit = ((vbits >>> i) & 1) === 1;
        var a = size - 11 + i % 3, b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    function drawFormat(mask) {
      var data = FORMAT_LEVEL_M << 3 | mask;
      var r = data;
      for (var k = 0; k < 10; k++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var bits = (data << 10 | r) ^ 0x5412;
      function bitAt(k) { return ((bits >>> k) & 1) === 1; }
      for (k = 0; k <= 5; k++) setFunc(8, k, bitAt(k));
      setFunc(8, 7, bitAt(6));
      setFunc(8, 8, bitAt(7));
      setFunc(7, 8, bitAt(8));
      for (k = 9; k < 15; k++) setFunc(14 - k, 8, bitAt(k));
      for (k = 0; k < 8; k++) setFunc(size - 1 - k, 8, bitAt(k));
      for (k = 8; k < 15; k++) setFunc(8, size - 15 + k, bitAt(k));
      setFunc(8, size - 8, true);   // always-dark module
    }

    // Data, in the zig-zag order the standard sets
    var bitIndex = 0, totalBits = codewords.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var yy2 = upward ? size - 1 - vert : vert;
          if (!isFunc[yy2][x] && bitIndex < totalBits) {
            modules[yy2][x] = ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) === 1;
            bitIndex++;
          }
        }
      }
    }

    function applyMask(mask) {
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        if (isFunc[y][x]) continue;
        var invert;
        switch (mask) {
          case 0: invert = (x + y) % 2 === 0; break;
          case 1: invert = y % 2 === 0; break;
          case 2: invert = x % 3 === 0; break;
          case 3: invert = (x + y) % 3 === 0; break;
          case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: invert = x * y % 2 + x * y % 3 === 0; break;
          case 6: invert = (x * y % 2 + x * y % 3) % 2 === 0; break;
          default: invert = ((x + y) % 2 + x * y % 3) % 2 === 0;
        }
        if (invert) modules[y][x] = !modules[y][x];
      }
    }

    // Try all 8 masks and keep the one that scans most reliably
    var best = 0, bestScore = Infinity;
    for (var m = 0; m < 8; m++) {
      applyMask(m);
      drawFormat(m);
      var score = penalty(modules, size);
      if (score < bestScore) { best = m; bestScore = score; }
      applyMask(m);   // undo (masks are their own inverse)
    }
    applyMask(best);
    drawFormat(best);
    return modules;
  }

  /* Penalty score from the standard: long runs, 2×2 blocks, finder-like
     patterns, and an uneven dark/light balance all count against a mask. */
  function penalty(mod, size) {
    var score = 0, x, y;
    function lineScore(get) {
      var s = 0;
      for (var a = 0; a < size; a++) {
        var run = 1, line = [];
        for (var b = 0; b < size; b++) {
          line.push(get(a, b) ? 1 : 0);
          if (b > 0) {
            if (get(a, b) === get(a, b - 1)) run++;
            else { if (run >= 5) s += run - 2; run = 1; }
          }
        }
        if (run >= 5) s += run - 2;
        var str = line.join('');
        var re = /(?=(10111010000|00001011101))/g, mt;
        while ((mt = re.exec(str)) !== null) { s += 40; re.lastIndex++; }
      }
      return s;
    }
    score += lineScore(function (a, b) { return mod[a][b]; });   // rows
    score += lineScore(function (a, b) { return mod[b][a]; });   // columns
    for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) {
      var c = mod[y][x];
      if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) score += 3;
    }
    var dark = 0;
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (mod[y][x]) dark++;
    var total = size * size;
    score += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
    return score;
  }

  /* ---- Public ------------------------------------------------------------ */
  /** Returns the grid: an array of rows of true (dark) / false (light). */
  function matrix(text) {
    var enc = encodeData(utf8Bytes(text));
    return makeMatrix(enc.version, addEccAndInterleave(enc.data, enc.version));
  }

  /** Returns an <svg> of the code with the required light border. */
  function svg(text, options) {
    options = options || {};
    var mod = matrix(text), size = mod.length, quiet = 4, full = size + quiet * 2, d = '';
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
      if (mod[y][x]) d += 'M' + (x + quiet) + ' ' + (y + quiet) + 'h1v1h-1z';
    }
    var label = options.label ? ' role="img" aria-label="' + String(options.label).replace(/"/g, '&quot;') + '"' : ' aria-hidden="true"';
    return '<svg class="qr-svg" viewBox="0 0 ' + full + ' ' + full + '" xmlns="http://www.w3.org/2000/svg"' + label +
      ' shape-rendering="crispEdges"><rect width="' + full + '" height="' + full + '" fill="#fff"/>' +
      '<path d="' + d + '" fill="#101C33"/></svg>';
  }

  window.QR = { svg: svg, matrix: matrix };
})();
