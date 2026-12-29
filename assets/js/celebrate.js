/* ==========================================================================
   MSC Workforce — the celebration on the registration's Congratulations page.
   Party poppers shoot a few ribbons and some coloured paper from both bottom corners,
   now and then, while a little more drifts down over the whole screen, behind the words.
   For more or less of it, change the numbers marked HOW MUCH. Everything keeps
   falling until it has left the screen; nothing stops in mid-air.
     MSCCelebrate(seconds)  start (about 10 seconds when left out)
     MSCCelebrate.stop()    clear it away (used when the page changes)
   It never covers the words or the button, and people who ask their device for less
   movement don't see it.
   ========================================================================== */
(function () {
  'use strict';

  var COLOURS = ['#FF485E', '#FFC53D', '#2F6BFF', '#1FB97A', '#FF8FB1', '#8B5CF6', '#FF8A3D', '#35C9F0'];
  var DARK = ['#C92A40', '#D99A12', '#1C49BE', '#128455', '#DD5F87', '#6538CC', '#D9661B', '#1698BD'];   // the back of each colour
  var canvas = null, g, W, H, bits, t, last, length, nextShot, owed, frame, small;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function size() {
    var k = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight; small = Math.min(W, 1100) / 1100;
    canvas.width = W * k; canvas.height = H * k;
    g.setTransform(k, 0, 0, k, 0, 0);
  }
  /** One piece: paper, a round dot, or a long ribbon. */
  function piece(x, y, vx, vy, ribbon) {
    var c = Math.floor(Math.random() * COLOURS.length);
    bits.push({ x: x, y: y, vx: vx, vy: vy, c: c, ribbon: ribbon, round: !ribbon && Math.random() < .2,
      fall: H * rnd(.3, .46), sway: rnd(14, 46), swing: rnd(1.4, 3), at: rnd(0, 6.3), spin: rnd(-7, 7), turn: rnd(0, 6.3),
      w: ribbon ? rnd(3, 5) : rnd(6, 10), h: ribbon ? rnd(90, 170) * (.7 + .3 * small) : rnd(9, 15) });
  }
  /** Both poppers at once: up and inwards, high enough to reach the top. */
  function shoot(papers, ribbons) {
    [0, 1].forEach(function (right) {
      for (var i = 0; i < papers + ribbons; i++) {
        var up = H * rnd(.95, 2.05), across = W * rnd(.08, 1.15) * (right ? -1 : 1);
        piece(right ? W + 8 : -8, H * rnd(.86, 1), across, -up, i >= papers);
      }
    });
  }
  function rain(ribbon) { piece(rnd(-10, W + 10), ribbon ? -20 : -24, rnd(-20, 20), H * rnd(.2, .35), ribbon); }

  function drawPaper(b) {
    var flip = Math.cos(b.turn + t * b.spin);       // turning over as it falls: narrow, then its darker back
    g.save();
    g.translate(b.x, b.y); g.rotate(b.turn + t * b.spin * .35); g.scale(1, Math.max(.12, Math.abs(flip)));
    g.fillStyle = (flip < 0 ? DARK : COLOURS)[b.c];
    if (b.round) { g.beginPath(); g.arc(0, 0, b.w / 2, 0, 6.3); g.fill(); } else g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    g.restore();
  }
  /** A long curly ribbon trailing behind the way it is moving, front and back in two shades. */
  function drawRibbon(b) {
    var speed = Math.hypot(b.vx, b.vy) || 1, dx = -b.vx / speed, dy = -b.vy / speed, n = 26, wave = b.w * 1.9, i, x, y, px, py, a, s;
    g.lineWidth = b.w; g.lineCap = 'round';
    for (i = 0; i <= n; i++) {
      s = i / n; a = s * 15 + b.at + t * 5;
      x = b.x + dx * s * b.h + -dy * Math.sin(a) * wave * (.35 + s); y = b.y + dy * s * b.h + dx * Math.sin(a) * wave * (.35 + s);
      if (i) { g.strokeStyle = (Math.cos(a) < 0 ? DARK : COLOURS)[b.c]; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); }
      px = x; py = y;
    }
  }

  function tick(now) {
    if (!canvas) return;
    var dt = Math.min((now - last) / 1000, .05); last = now; t += dt;    // a hidden tab waits instead of jumping
    var until = length - 2.8;                        // the last pieces need this long to reach the bottom
    if (t < until) {
      // HOW MUCH: papers and ribbons per popper, seconds between shots, pieces drifting down each second
      if (t >= nextShot) { shoot(Math.round(12 + 18 * small), Math.round(2 + 3 * small)); nextShot += 2.4; }
      owed += dt * (13 + 30 * small);
      while (owed >= 1) { owed--; rain(Math.random() < .08); }
    }
    g.clearRect(0, 0, W, H);
    bits = bits.filter(function (b) {
      var drag = Math.pow(.2, dt);
      b.vx *= drag;
      b.vy += (b.vy < 0 ? H * 1.75 : H * .9) * dt;   // up slows, then down to a steady fall
      if (b.vy > b.fall) b.vy = b.fall;
      b.x += (b.vx + Math.sin(t * b.swing + b.at) * b.sway) * dt; b.y += b.vy * dt;
      (b.ribbon ? drawRibbon : drawPaper)(b);
      return b.y - (b.ribbon ? b.h : 20) < H;
    });
    if (t < until || bits.length) frame = requestAnimationFrame(tick); else stop();
  }

  function stop() {
    if (!canvas) return;
    cancelAnimationFrame(frame); window.removeEventListener('resize', size);
    canvas.remove(); canvas = null; bits = [];
  }
  function start(seconds) {
    stop();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    canvas = document.createElement('canvas');
    canvas.className = 'celebrate'; canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    g = canvas.getContext('2d'); bits = []; t = 0; owed = 0; nextShot = .15; length = seconds || 10; last = performance.now();
    size(); window.addEventListener('resize', size);
    frame = requestAnimationFrame(tick);
  }

  window.MSCCelebrate = start;
  start.stop = stop;
  start.pieces = function () { return canvas ? bits.length : 0; };
})();
