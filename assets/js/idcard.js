/* ==========================================================================
   MSC Workforce — the Worker ID card (30 Dec 2026)
   A standard portrait ID: photo, name, department, team, ID number, QR code.
   IDCARD.html(o)   the card, used on My Worker ID (id.html) and on
                    Registrations, where the Directorate checks it before release.
                    o = { name, photo, position, department, team, number, status,
                          statusText, foot } ; foot = the QR code or a message.
   IDCARD.hanging(o) the same card on its lanyard (My Worker ID).
   IDCARD.tilt(el)  drops it in from the top, then it swings and leans in 3D with
                    the phone's gravity sensor, or the mouse on a computer. Still when the device asks for
                    less motion. An iPhone asks the person first, on a tap.
   Look: "The ID card" in app.css.
   ========================================================================== */
(function () {
  'use strict';
  var esc = window.MSC.esc;
  var MAX = 14;              // the most the card leans, in degrees

  function html(o) {
    return '<article class="worker-card is-' + esc(o.status) + '" aria-label="Worker ID of ' + esc(o.name) + '">' +
      '<div class="worker-card-head">' +
        '<span class="worker-card-church">' + esc(window.APP.church.name) + '</span>' +
        '<span class="worker-card-type">' + esc((window.APP.workerId || {}).cardTitle || 'Worker ID') + '</span></div>' +
      '<div class="worker-card-photo" data-pic>' + (o.photo ? '<img src="' + esc(o.photo) + '" alt="">' : window.icon('user')) + '</div>' +
      '<h2 class="worker-card-name">' + esc(o.name) + '</h2>' +
      (o.position ? '<p class="worker-card-position"><span class="sr-only">Position: </span>' + esc(o.position) + '</p>' : '') +
      '<p class="worker-card-dept"><span class="sr-only">Department: </span>' + esc(o.department || '—') + '</p>' +
      (o.team ? '<p class="worker-card-team"><span class="sr-only">Team: </span>' + esc(o.team) + '</p>' : '') +
      '<p class="worker-card-regno"><span class="sr-only">ID number: </span><span data-number>' + esc(o.number) + '</span></p>' +
      '<div class="worker-card-code">' + o.foot + '</div>' +
      '<p class="worker-card-foot"><span class="worker-card-dot" aria-hidden="true"></span>' + esc(o.statusText) + '</p>' +
      '<span class="worker-card-shine" aria-hidden="true"></span><span class="worker-card-slot" aria-hidden="true"></span></article>';
  }

  /** The card on its lanyard. The slot is a real hole in the card: the holder's strap comes
      down in front of the card's top edge, goes in through the hole and back up behind. */
  function hanging(o) {
    var metal = '<linearGradient id="id-metal" x1="0" x2="1"><stop offset="0" stop-color="#7C879C"/><stop offset=".22" stop-color="#E9EEF5"/><stop offset=".42" stop-color="#FFFFFF"/><stop offset=".68" stop-color="#A3AEC2"/><stop offset="1" stop-color="#667189"/></linearGradient>';
    return '<div class="id-hang"><div class="id-strap" aria-hidden="true"><i></i><i></i></div>' +
      // Behind the card
      '<svg class="id-holder" viewBox="0 0 60 100" aria-hidden="true"><defs><linearGradient id="id-back" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#97A2B7"/><stop offset=".45" stop-color="#6E7A92"/><stop offset="1" stop-color="#333E56"/></linearGradient></defs><path d="M19 33h28.500v46a3 3 0 0 1-3 3H19z" fill="url(#id-back)" stroke="#5E6980" stroke-width=".6"/></svg>' +
      html(o) +
      // In front of it, ending inside the hole
      '<svg class="id-holder is-front" viewBox="0 0 60 100" aria-hidden="true"><defs>' + metal +
        '<linearGradient id="id-band" x1="0" x2="1"><stop offset="0" stop-color="#B9C3D4"/><stop offset=".16" stop-color="#F3F6FA"/><stop offset=".6" stop-color="#E3E9F2"/><stop offset="1" stop-color="#A7B2C6"/></linearGradient>' +
        '<linearGradient id="id-bend" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#101C33" stop-opacity="0"/><stop offset=".55" stop-color="#101C33" stop-opacity=".12"/><stop offset="1" stop-color="#101C33" stop-opacity=".78"/></linearGradient></defs>' +
        // the strap: over the bar, down the front, into the hole
        '<path d="M20 62h28v14H20z" fill="#080F26" opacity=".32" style="filter:blur(1.600px)"/>' +
        '<path d="M16 35a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v44.500a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3z" fill="url(#id-band)" stroke="#8E9AB0" stroke-width=".7"/>' +
        '<path d="M19 38v36M41 38v36" stroke="#7F8BA2" stroke-width=".8" stroke-dasharray="2.200 1.800" fill="none"/>' +
        '<path d="M16 31h28v7H16z" fill="url(#id-bend)" opacity=".35"/>' +
        '<path d="M16 64h28v15.500a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3z" fill="url(#id-bend)"/>' +
        // the press stud
        '<circle cx="30" cy="50" r="6.500" fill="#5E6980"/><circle cx="30" cy="49.500" r="6" fill="url(#id-metal)"/><circle cx="30" cy="49.500" r="3.400" fill="none" stroke="#7A859B" stroke-width=".9"/>' +
        // the metal end, the swivel and the bar the strap folds over
        '<path d="M14 26h32a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z" fill="url(#id-metal)" stroke="#6B768C" stroke-width=".5"/>' +
        '<rect x="25" y="16" width="10" height="11" rx="2" fill="url(#id-metal)" stroke="#6B768C" stroke-width=".5"/>' +
        '<rect x="13" y="0" width="34" height="18" rx="3.500" fill="url(#id-metal)" stroke="#6B768C" stroke-width=".5"/><path d="M16 5.500h28M16 12.500h28" stroke="#5E6980" stroke-opacity=".45"/>' +
      '</svg></div>';
  }

  /* The movement. Three springs: the drop (y), the swing (left and right, like a
     pendulum) and the 3D lean. SWING = the most it hangs to one side, in degrees. */
  var SWING = 5;
  /* STRETCH = the furthest the holder stretches when the card is pulled down, in pixels. */
  var STRETCH = 190;
  function spring(pull, damp) { return { at: 0, to: 0, v: 0, pull: pull, damp: damp, step: function (t) {
    this.v += ((this.to - this.at) * this.pull * this.pull - 2 * this.damp * this.pull * this.v) * t; this.at += this.v * t;
    return Math.abs(this.v) + Math.abs(this.to - this.at) > 0.03; } }; }
  function tilt(stage) {
    var hang = stage && stage.querySelector('.id-hang'), card = stage && stage.querySelector('.worker-card');
    if (!hang || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var drop = spring(9, 0.42), swing = spring(5.2, 0.13), leanX = spring(11, 0.9), leanY = spring(11, 0.9);
    var rest = null, frame = 0, last = 0, held = false;
    function within(n, most) { return Math.max(-most, Math.min(most, n)); }
    function paint() {
      hang.style.setProperty('--drop', drop.at.toFixed(1) + 'px');
      hang.style.setProperty('--thin', (1 - Math.max(0, Math.min(1, drop.at / STRETCH)) * 0.3).toFixed(3));   // a stretched strap gets narrower
      hang.style.setProperty('--swing', (9 * Math.tanh(swing.at / 9)).toFixed(2) + 'deg');
      card.style.setProperty('--rx', leanX.at.toFixed(2) + 'deg');
      card.style.setProperty('--ry', leanY.at.toFixed(2) + 'deg');
      card.style.setProperty('--sx', (-leanY.at * 1.4).toFixed(1) + 'px');
      card.style.setProperty('--sy', (leanX.at * 1.4).toFixed(1) + 'px');
      card.style.setProperty('--light', (50 + leanY.at * 3.2).toFixed(1) + '%');
    }
    function draw(now) {
      frame = 0;
      var time = Math.min(0.05, last ? (now - last) / 1000 : 0.016), moving = false;
      last = now;
      for (var n = 0; n < 4; n++) [drop, swing, leanX, leanY].forEach(function (s) { moving = s.step(time / 4) || moving; });
      paint();
      if (moving) next(); else last = 0;
    }
    function next() { if (!frame && !document.hidden) frame = requestAnimationFrame(draw); }
    function lean(x, y) { leanX.to = within(x, MAX); leanY.to = within(y, MAX); next(); }

    // It drops in from the top, bounces and swings to a stop
    drop.at = -Math.max(700, hang.offsetHeight + 200); swing.v = 34;
    paint(); next();

    // The phone: which way gravity pulls. The card hangs to the lower side.
    function onMove(e) {
      if (e.beta === null || e.gamma === null) return;
      var r = Math.PI / 180, b = e.beta * r, g = e.gamma * r;
      var x = Math.cos(b) * Math.sin(g), y = Math.sin(b), z = Math.cos(b) * Math.cos(g);
      var turn = (screen.orientation && screen.orientation.angle) || 0;
      if (turn === 90) { var a = x; x = -y; y = a; } else if (turn === 270) { var c = x; x = y; y = -c; } else if (turn === 180) { x = -x; y = -y; }
      var side = Math.asin(within(x, 1)) / r, front = Math.atan2(y, Math.sqrt(x * x + z * z)) / r;
      if (!rest) rest = { side: side, front: front };
      // The way it's held slowly becomes the new "straight" for the lean
      rest.side += (side - rest.side) * 0.006; rest.front += (front - rest.front) * 0.006;
      if (held) return;                                      // the finger decides
      swing.to = within(-side * 0.3, SWING);
      lean(-(front - rest.front) * 0.7, (side - rest.side) * 0.6);
    }
    // Phones that need no permission start at once; the others ask on the first tap of the card
    var D = window.DeviceOrientationEvent;
    if (D) window.addEventListener('deviceorientation', onMove);
    if (D && typeof D.requestPermission === 'function') {
      card.addEventListener('click', function () { D.requestPermission().catch(function () {}); }, { once: true });
    }
    document.addEventListener('visibilitychange', function () { rest = null; last = 0; next(); });

    /* Pull it down (or sideways) and let go: the strap stretches, then fires the card
       back up. Swiping up still scrolls the page, and so does any swipe once the page is
       scrolled. preventDefault keeps the phone from refreshing the page meanwhile. */
    var from = null, moved = false;
    function grab(x, y) { from = { x: x, y: y }; moved = false; }
    function pull(x, y) {
      var dx = x - from.x, dy = Math.max(0, y - from.y);
      if (!held) { held = moved = true; hang.classList.add('is-held'); drop.v = 0; }
      drop.at = drop.to = STRETCH * (1 - Math.exp(-dy / (STRETCH * 1.25)));   // harder the further it goes
      swing.to = Math.atan2(-dx, 420 + drop.at) * 180 / Math.PI;
      leanX.to = -within(dy / 30, 6);
      next();
    }
    function letGo() {
      from = null;
      if (!held) return;
      held = false; hang.classList.remove('is-held');
      if (drop.at > 60 && navigator.vibrate) navigator.vibrate(12);
      drop.pull = 15; drop.damp = 0.2; drop.to = 0; drop.v = 0;               // quick, with a few bounces
      swing.to = 0; leanX.to = 0; next();
    }
    card.addEventListener('touchstart', function (e) { if (e.touches.length === 1) grab(e.touches[0].clientX, e.touches[0].clientY); else letGo(); }, { passive: true });
    card.addEventListener('touchmove', function (e) {
      if (!from) return;
      var x = e.touches[0].clientX, y = e.touches[0].clientY, dx = Math.abs(x - from.x), dy = y - from.y;
      if (!held) {
        if (dx < 3 && Math.abs(dy) < 3) return;
        if (!e.cancelable || (dy <= 0 && dx < -dy) || (window.scrollY > 0 && dx < Math.abs(dy))) { from = null; return; }   // it's a scroll
      }
      e.preventDefault(); pull(x, y);
    }, { passive: false });
    card.addEventListener('touchend', letGo); card.addEventListener('touchcancel', letGo);
    // The mouse does the same on a computer
    card.addEventListener('mousedown', function (e) { if (!e.button) grab(e.clientX, e.clientY); });
    window.addEventListener('mousemove', function (e) {
      if (from && e.buttons === 1 && (held || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 4)) { e.preventDefault(); pull(e.clientX, e.clientY); }
    });
    window.addEventListener('mouseup', letGo);
    card.addEventListener('dragstart', function (e) { e.preventDefault(); });
    card.addEventListener('click', function (e) {
      if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); return; }   // it was a pull, not a tap on the QR code
      var b = card.getBoundingClientRect();                                            // a tap gives it a push
      swing.v += e.clientX < b.left + b.width / 2 ? -26 : 26; next();
    }, true);
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      stage.addEventListener('pointermove', function (e) {
        if (held) return;
        var b = stage.getBoundingClientRect();
        lean(-((e.clientY - b.top) / b.height - 0.5) * 2 * MAX, ((e.clientX - b.left) / b.width - 0.5) * 2 * MAX);
      });
      stage.addEventListener('pointerleave', function () { if (!held) lean(0, 0); });
    }
  }

  window.IDCARD = { html: html, hanging: hanging, tilt: tilt };
})();
