/* ==========================================================================
   MSC Workforce — location check-in (Step 5.3), window.LC
   Shared by Home, Meetings and My Profile.
   - An event's organiser (or anyone who may edit it) can switch on location
     check-in and set the venue point and a distance (Events page).
   - Everyone invited sees the button; the first tap asks to allow location (privacy choice "Allow location check-in", asked
     separately at registration too, and changeable on My Profile): a
     "Check in" button for each session open for check-in. One tap asks the
     phone for its position ONCE; the database works out the distance and
     records "present (location)". It keeps only the distance, rounded to
     10 m, never the position. There is no background tracking.
   Connected: LC.call() asks the database (my_location_checkins,
   check_in_by_location, set_location_checkin), which checks every rule.
   Demo: the same rules here, on the fictional data. The demo never uses the
   device's real position: it pretends to be at the venue, or 2 km away.
   Wording and limits: APP.location in config.js.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV;
  if (!EV) return;
  var T = APP.location || {};

  function client() { return window.MSCSave && window.MSCSave.client(); }
  function worker() { return DEMO.currentWorker || {}; }
  function need(ok, message) { if (!ok) throw new Error(message); }
  function optedIn() { return !!(worker().consents || {}).location; }

  /** Metres between two points (the same sum as the database, private.metres_between). */
  function metres(lat1, lng1, lat2, lng2) {
    var r = function (d) { return d * Math.PI / 180; };
    var a = Math.pow(Math.sin(r(lat2 - lat1) / 2), 2) +
      Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.pow(Math.sin(r(lng2 - lng1) / 2), 2);
    return 2 * 6371000 * Math.asin(Math.sqrt(a));
  }

  /* ---- Demo: the database's rules for the fictional data ------------------ */
  function opensAt(e, s) {
    var mins = e.checkin && e.checkin.opensMinutes != null ? e.checkin.opensMinutes : ((APP.events || {}).checkin || {}).opensMinutes || 60;
    return new Date(new Date(s.startsAt).getTime() - mins * 60000);
  }
  function locOf(e) { var l = e.checkin && e.checkin.location; return l && l.on && l.lat != null ? l : null; }
  function recordOf(sessionId) {
    var me = worker().id;
    return (DEMO.attendance || []).filter(function (r) { return r.sessionId === sessionId && r.workerId === me; })[0] || null;
  }
  function find(sessionId) {
    var hit = null;
    (DEMO.events || []).some(function (e) {
      return (e.sessions || []).some(function (s) { if (s.id === sessionId) { hit = { event: e, session: s }; return true; } return false; });
    });
    return hit;
  }

  var demo = {
    my_location_checkins: function () {
      var w = worker(), now = new Date(), out = [];
      if (!w.id || (w.status && w.status !== 'active')) return out;
      (DEMO.events || []).forEach(function (e) {
        var l = locOf(e);
        if (!l || e.status !== 'scheduled' || !EV.invitedToMe(e)) return;
        EV.sessions(e).forEach(function (s) {
          var r = recordOf(s.id), grace = e.checkin.checkout && r ? 120 * 60000 : 0;
          if (now < opensAt(e, s) || now > new Date(new Date(s.endsAt).getTime() + grace)) return;
          out.push({ sessionId: s.id, eventId: e.id, eventTitle: e.title, sessionTitle: s.title || '', startsAt: s.startsAt,
            endsAt: s.endsAt, location: e.location || '', radius: l.radius, allowed: optedIn(), checkedIn: !!r, checkInAt: r ? r.checkInAt : null,
            checkout: !!e.checkin.checkout, checkOutAt: r ? r.checkOutAt || null : null });
        });
      });
      return out.sort(function (a, b) { return a.startsAt < b.startsAt ? -1 : 1; });
    },
    check_in_by_location: function (a) {
      var w = worker();
      need(w.id, 'Sign in as a worker to check in.');
      need(!w.status || w.status === 'active', 'You can’t check in at the moment. Please speak to the Workers’ Directorate.');
      need(optedIn(), T.notOptedIn);
      var hit = find(a.p_session);
      need(hit, 'This session wasn’t found.');
      var e = hit.event, s = hit.session, l = locOf(e);
      need(e.status !== 'cancelled', 'This event has been cancelled.');
      need(e.status === 'scheduled', 'This event hasn’t been published yet.');
      need(l, 'This event doesn’t use location check-in. Show your Worker ID QR code instead.');
      need(EV.invitedToMe(e), 'You aren’t expected at this event.');
      need(new Date() >= opensAt(e, s), 'Check-in for this session opens at ' + EV.time(opensAt(e, s).toISOString()) + '.');
      need(new Date() <= new Date(s.endsAt), 'This session has ended, so check-in is closed.');
      var r = recordOf(s.id);
      if (r) return { result: 'already', checkInAt: r.checkInAt };
      need(Math.abs(a.p_lat) <= 90 && Math.abs(a.p_lng) <= 180, 'Your phone didn’t give a position we could use. Try again, or show your Worker ID QR code.');
      need(a.p_accuracy == null || a.p_accuracy <= (T.maxAccuracy || 500),
        'Your phone couldn’t find your position accurately enough. Step outside or near a window and try again, or show your Worker ID QR code.');
      var d = metres(l.lat, l.lng, a.p_lat, a.p_lng), rounded = Math.round(d / 10) * 10;
      need(d <= l.radius, 'You seem to be about ' + (d >= 1000 ? (d / 1000).toFixed(1) + ' km' : rounded + ' m') +
        ' from the venue, further than the ' + l.radius + ' m allowed. Move closer and try again, or show your Worker ID QR code.');
      r = { sessionId: s.id, workerId: w.id, checkInAt: new Date().toISOString(), checkOutAt: '', method: 'location', distance: Math.min(rounded, 1000) };
      DEMO.attendance.push(r);
      return { result: 'checked_in', checkInAt: r.checkInAt, distance: r.distance };
    },
    set_location_checkin: function (a) {
      var w = worker();
      need(w.id, 'Sign in as a worker to change this.');
      (w.consents || (w.consents = {})).location = !!a.p_given;
      return null;
    },
    check_out_by_location: function (a) {
      var hit = find(a.p_session), r = recordOf(a.p_session), l = hit && locOf(hit.event);
      need(l && hit.event.checkin.checkout, 'This event doesn’t use check-out.');
      need(r, 'You haven’t checked in to this.');
      if (r.checkOutAt) return { result: 'already', checkOutAt: r.checkOutAt };
      need(metres(l.lat, l.lng, a.p_lat, a.p_lng) <= l.radius, 'You’ve already left. Ask the person who runs the meeting to add the time you left.');
      r.checkOutAt = new Date().toISOString();
      return { result: 'checked_out', checkOutAt: r.checkOutAt };
    }
  };

  /** Ask the database (connected) or the demo: a Promise of the answer, rejected with a plain-English Error */
  function call(name, args) {
    var db = client();
    if (!db) {
      try { return Promise.resolve(demo[name](args || {})); } catch (err) { return Promise.reject(err); }
    }
    return db.rpc(name, args || {}).then(function (r) {
      if (r.error) throw new Error(r.error.message || 'That didn’t work. Please try again.');
      return r.data;
    });
  }

  /* ---- The phone's position (asked once, never kept) ---------------------- */
  /**
   * Resolves { lat, lng, accuracy }. Demo: a pretend position (far = 2 km
   * away), so the demo never asks for the real one. Connected: the browser
   * asks the person's permission the first time.
   */
  function position(sessionId, far) {
    if (!client()) {
      var hit = find(sessionId), l = hit && locOf(hit.event);
      if (!l) return Promise.reject(new Error('This event doesn’t use location check-in.'));
      // About 40 m (or 2 km) north of the venue
      return Promise.resolve({ lat: l.lat + (far ? 0.018 : 0.00036), lng: l.lng, accuracy: 15 });
    }
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation || !window.isSecureContext) { reject(new Error(T.noGeo)); return; }
      navigator.geolocation.getCurrentPosition(function (p) {
        resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy });
      }, function (err) {
        reject(new Error(err && err.code === 1 ? T.denied : err && err.code === 3 ? T.timeout : T.unavailable));
      }, { enableHighAccuracy: true, timeout: (T.waitSeconds || 20) * 1000, maximumAge: 0 });
    });
  }

  /** Position, then check-in: a Promise of check_in_by_location's answer. */
  function checkIn(sessionId, far, out) {
    return position(sessionId, far).then(function (p) {
      return call(out ? 'check_out_by_location' : 'check_in_by_location', { p_session: sessionId, p_lat: p.lat, p_lng: p.lng, p_accuracy: Math.round(p.accuracy) });
    });
  }

  /* ---- The big check-in pop-up, and the strip that opens it ----------------- */
  /**
   * LC.card(el, { pop: true }): fills el with one strip for each meeting open
   * for check-in now, or hides it when there are none. A strip opens the pop-up.
   * With pop (Home), the pop-up also opens by itself when there is something to
   * check in to; "Not yet" keeps it away for T.askAgain minutes.
   *
   * The pop-up: the meeting's name and a round button with the running time.
   * Nothing is recorded until the button is tapped. After check-in, and if the
   * event uses check-out, it shows how long they've been in, and "Check out".
   */
  var LATER = 'mscw.checkin-later';
  function later(id) { try { var v = JSON.parse(localStorage.getItem(LATER) || '{}'); return v.id === id && Date.now() - v.at < (T.askAgain || 10) * 60000; } catch (e) { return false; } }
  function fill(words, o) { return String(words || '').replace(/\{(\w+)\}/g, function (m, k) { return o[k] == null ? '' : o[k]; }); }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  /** 5045 seconds: "1:24:05" */
  function clock(sec) { sec = Math.max(0, Math.floor(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60; return (h ? h + ':' + two(m) : m) + ':' + two(sec % 60); }

  function popup(x, after) {
    var esc = window.MSC.esc, icon = window.icon, me = worker();
    var out = !!x.checkedIn, state = 'ready', tick = 0, closing = 0;
    var title = x.eventTitle + (x.sessionTitle ? ', ' + x.sessionTitle : '');
    var pics = APP.heroPictures || [], pic = pics.length ? pics[Math.floor(Math.random() * pics.length)] : null;
    // Checking in: the circle is the button. Checking out: it only shows the time, and the question below has the buttons
    var round = out ? 'div class="ci-round"' : 'button class="ci-round" type="button" data-ci-go';
    var d = document.createElement('dialog');
    d.className = 'ci' + (out ? ' is-out' : '');
    d.setAttribute('aria-labelledby', 'ci-title');
    if (out) d.setAttribute('aria-describedby', 'ci-sure');
    d.innerHTML = (pic ? '<img class="ci-photo" src="assets/images/hero-' + esc(pic[0]) + '.webp" alt="">' : '') +
      '<button class="ci-x" type="button" data-ci-close aria-label="Close">' + icon('x') + '</button>' +
      '<div class="ci-top"><p class="ci-ask">' + esc(fill(out ? T.popOut : T.popIn, { name: [me.title, me.firstName].filter(Boolean).join(' ') })) + '</p>' +
        '<h2 class="ci-title" id="ci-title">' + esc(title) + '</h2>' +
        '<p class="ci-when">' + esc(EV.time(x.startsAt) + ' to ' + EV.time(x.endsAt) + (x.location ? ' · ' + x.location : '')) + '</p></div>' +
      '<div class="ci-mid"><' + round + '>' +
        '<svg class="ci-ring" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="94"/><circle class="ci-hand" cx="100" cy="100" r="94" pathLength="60"/></svg>' +
        '<span class="ci-face"><span class="ci-time" aria-hidden="true"></span><span class="ci-word"></span></span>' +
        '<svg class="ci-tick" viewBox="0 0 64 64" aria-hidden="true"><path d="M14 34l12 12 24-27"/></svg></' + round.split(' ')[0] + '></div>' +
      '<div class="ci-foot"><p class="ci-line"></p><p class="ci-msg" role="status" aria-live="polite"></p>' +
        '<a class="ci-id" href="id.html" hidden>' + icon('id-card') + ' ' + esc(T.showId) + '</a>' +
        (out ? '<p class="ci-sure" id="ci-sure">' + esc(T.askLeave) + '</p><button class="ci-yes" type="button" data-ci-go>' + icon('log-out') + ' ' + esc(T.leaveYes) + '</button>' : '') +
        '<button class="ci-later" type="button" data-ci-close></button></div>';
    document.body.appendChild(d);
    var q = function (s) { return d.querySelector(s); }, go = q('[data-ci-go]'), word = q('.ci-word'), msg = q('.ci-msg');

    function paint() {
      if (state === 'done') return;
      var now = new Date(), s = now.getSeconds(), hand = q('.ci-hand'), start = new Date(x.startsAt), end = new Date(x.endsAt), t;
      if (out) t = '<b>' + clock((now - new Date(x.checkInAt)) / 1000) + '</b>';
      else { t = EV.time(now.toISOString()).split(' '); t = '<b>' + esc(t[0]) + '<i>:' + two(s) + '</i></b>' + (t[1] ? '<small>' + esc(t[1]) + '</small>' : ''); }
      q('.ci-time').innerHTML = t;
      if (state === 'ready') { hand.style.transition = s ? '' : 'none'; hand.style.strokeDashoffset = 60 - s; }
      var mins = Math.floor((now - start) / 60000);
      q('.ci-line').textContent = out && msg.textContent ? '' : out ? fill(now < end ? T.lineIn : T.lineEnded, { time: EV.time(x.checkInAt), end: EV.time(x.endsAt) })
        : now < start ? fill(T.lineSoon, { left: clock((start - now) / 1000) }) : mins < 1 ? T.lineNow : fill(T.lineLate, { min: mins >= 60 ? Math.floor(mins / 60) + ' hr ' + mins % 60 : mins });
    }
    function set(next, words) {
      state = next;
      d.classList.toggle('is-finding', next === 'finding');
      d.classList.toggle('is-done', next === 'done');
      go.disabled = next !== 'ready';
      if (next !== 'ready') q('.ci-hand').style.cssText = '';            // the styles in app.css take over from the seconds
      word.textContent = next === 'finding' ? T.findingShort : out ? T.timeIn : T.button;
      if (!out) go.setAttribute('aria-label', word.textContent + ': ' + title);
      msg.textContent = words || '';
      q('.ci-later').textContent = next === 'done' ? T.close : out ? T.stay : T.notNow;
    }
    function shut(by) {
      if (!d.isConnected) return;
      clearInterval(tick); clearTimeout(closing);
      if (by === 'later' && !out && state !== 'done') { try { localStorage.setItem(LATER, JSON.stringify({ id: x.sessionId, at: Date.now() })); } catch (e) { /* private window */ } }
      d.close(); d.remove();
      after();
    }
    d.addEventListener('cancel', function (e) { e.preventDefault(); shut('later'); });
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-ci-close]') || (e.target === d && e.clientX && !inside(e))) { shut('later'); return; }
      if (!e.target.closest('[data-ci-go]') || state !== 'ready') return;
      q('.ci-id').hidden = true;
      set('finding');
      // The first tap is the yes to location: the line under the button says so
      (x.allowed ? Promise.resolve() : call('set_location_checkin', { p_given: true }).then(function () { x.allowed = true; worker().consents = Object.assign(worker().consents || {}, { location: true }); }))
        .then(function () { return checkIn(x.sessionId, false, out); })
        .then(function (r) {
          set('done', r && r.result === 'already' && !out ? T.already : out ? T.doneOut : T.done);
          q('.ci-ask').textContent = fill(out ? T.checkedOut : T.checkedIn, { time: EV.time((r && (out ? r.checkOutAt : r.checkInAt)) || new Date().toISOString()) });
          q('.ci-line').textContent = '';
          q('.ci-later').focus();
          if (navigator.vibrate) try { navigator.vibrate(60); } catch (e2) { /* not allowed here */ }
          closing = setTimeout(shut, 5000);
        }, function (err) { set('ready', err.message); d.classList.add('is-no'); setTimeout(function () { d.classList.remove('is-no'); }, 500); q('.ci-id').hidden = out; paint(); });
    });
    function inside(e) { var b = d.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; }
    set('ready', x.allowed ? '' : T.askAllow);
    paint();
    tick = setInterval(paint, 1000);
    d.showModal();
    (out ? q('.ci-later') : go).focus({ preventScroll: true });
  }

  function card(el, o) {
    if (!el) return;
    var esc = window.MSC.esc, icon = window.icon, seen = [], open = false, timer = 0;
    function strip(x) {
      var title = x.eventTitle + (x.sessionTitle ? ', ' + x.sessionTitle : ''), can = !x.checkedIn || (x.checkout && !x.checkOutAt);
      var line = !x.checkedIn ? T.title : x.checkOutAt ? fill(T.checkedOut, { time: EV.time(x.checkOutAt) }) : fill(T.checkedIn, { time: EV.time(x.checkInAt) });
      var body = '<span class="lc-dot">' + icon(x.checkedIn ? 'check' : 'map-pin') + '</span><span class="lc-what"><strong>' + esc(title) + '</strong><span>' + esc(line) + '</span></span>';
      return '<li>' + (can ? '<button type="button" class="lc-strip' + (x.checkedIn ? ' is-in' : '') + '" data-lc-open="' + esc(x.sessionId) + '">' + body + '<span class="lc-go">' + esc(x.checkedIn ? T.outButton : T.button) + '</span></button>'
        : '<div class="lc-strip is-in">' + body + '</div>') + '</li>';
    }
    function show(x) { if (open) return; open = true; popup(x, function () { open = false; load(); }); }
    /** Opens by itself on Home, once nothing else is asking for attention */
    function pop() {
      clearTimeout(timer);
      var x = seen.filter(function (r) { return !r.checkedIn && !later(r.sessionId); })[0];
      if (!o || !o.pop || !x || open || document.hidden) return;
      if (document.querySelector('dialog[open]')) { timer = setTimeout(pop, 1500); return; }
      show(x);
    }
    function load() {
      return call('my_location_checkins').then(function (rows) {
        seen = rows || [];
        el.hidden = !seen.length;
        el.innerHTML = '<ul class="lc-list" role="list">' + seen.map(strip).join('') + '</ul>';
        pop();
      }, function () { el.hidden = true; });
    }
    // Back to the app after doing something else: look again
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !open) load(); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lc-open]');
      var x = b && seen.filter(function (r) { return String(r.sessionId) === b.getAttribute('data-lc-open'); })[0];
      if (x) show(x);
    });
    load();
  }

  window.LC = { call: call, card: card, checkIn: checkIn, metres: metres, optedIn: optedIn };
})();
