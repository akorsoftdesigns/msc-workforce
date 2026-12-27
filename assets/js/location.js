/* ==========================================================================
   MSC Workforce — location check-in (Step 5.3), window.LC
   Shared by Home, Meetings and My Profile.
   - An event's organiser (or anyone who may edit it) can switch on location
     check-in and set the venue point and a distance (Events page).
   - A worker who opted in (privacy choice "Allow location check-in", asked
     separately at registration and changeable on My Profile) sees an
     "I'm here" button for each session open for check-in. One tap asks the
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
      if (!w.id || !optedIn() || (w.status && w.status !== 'active')) return out;
      (DEMO.events || []).forEach(function (e) {
        var l = locOf(e);
        if (!l || e.status !== 'scheduled' || !EV.invitedToMe(e)) return;
        EV.sessions(e).forEach(function (s) {
          if (now < opensAt(e, s) || now > new Date(s.endsAt)) return;
          var r = recordOf(s.id);
          out.push({ sessionId: s.id, eventId: e.id, eventTitle: e.title, sessionTitle: s.title || '', startsAt: s.startsAt,
            endsAt: s.endsAt, location: e.location || '', radius: l.radius, checkedIn: !!r, checkInAt: r ? r.checkInAt : null });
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
  function checkIn(sessionId, far) {
    return position(sessionId, far).then(function (p) {
      return call('check_in_by_location', { p_session: sessionId, p_lat: p.lat, p_lng: p.lng, p_accuracy: Math.round(p.accuracy) });
    });
  }

  /* ---- The "Check in by location" card (Home and Meetings) ----------------- */
  /**
   * LC.card(el): fills a <section data-location-card> with the sessions open
   * for location check-in now, or hides it when there are none.
   */
  function card(el) {
    if (!el) return;
    var list = el.querySelector('[data-location-list]'), esc = window.MSC.esc, icon = window.icon;
    function rowHTML(x) {
      var title = x.eventTitle + (x.sessionTitle ? ', ' + x.sessionTitle : '');
      var when = EV.time(x.startsAt) + '–' + EV.time(x.endsAt) + (x.location ? ' · ' + x.location : '');
      var action = x.checkedIn
        ? '<p class="lc-done">' + icon('check-circle') + ' ' + esc((T.checkedIn || '').replace('{time}', EV.time(x.checkInAt))) + '</p>'
        : '<div class="lc-actions"><button class="btn btn-primary btn-sm" type="button" data-lc-go="' + esc(x.sessionId) + '">' +
            icon('map-pin') + ' ' + esc(T.button) + '<span class="sr-only">: ' + esc(title) + '</span></button>' +
          (!window.APP.demoMode ? '' : '<button class="btn-link" type="button" data-lc-go="' + esc(x.sessionId) + '" data-lc-far>' + esc(T.demoFar) + '</button>') + '</div>';
      return '<li class="lc-row"><div class="lc-what"><p class="lc-title">' + esc(title) + '</p>' +
        '<p class="lc-when">' + icon('clock') + ' ' + esc(when) + ' · ' + esc((T.within || '').replace('{m}', x.radius)) + '</p></div>' +
        action + '<p class="lc-msg" role="status" aria-live="polite" data-lc-msg="' + esc(x.sessionId) + '"></p></li>';
    }
    function load() {
      return call('my_location_checkins').then(function (rows) {
        rows = rows || [];
        el.hidden = !rows.length;
        list.innerHTML = rows.map(rowHTML).join('');
      }, function () { el.hidden = true; });
    }
    el.addEventListener('click', function (e) {
      var go = e.target.closest('[data-lc-go]');
      if (!go) return;
      var id = go.getAttribute('data-lc-go'), msg = el.querySelector('[data-lc-msg="' + id + '"]');
      el.querySelectorAll('[data-lc-go="' + id + '"]').forEach(function (b) { b.disabled = true; });
      msg.className = 'lc-msg';
      msg.textContent = T.finding;
      checkIn(id, go.hasAttribute('data-lc-far')).then(function (r) {
        return load().then(function () {
          var m = el.querySelector('[data-lc-msg="' + id + '"]');
          if (m) { m.className = 'lc-msg is-ok'; m.textContent = r && r.result === 'already' ? T.already : T.done; }
        });
      }, function (err) {
        msg.className = 'lc-msg is-error';
        msg.textContent = err.message;
        el.querySelectorAll('[data-lc-go="' + id + '"]').forEach(function (b) { b.disabled = false; });
      });
    });
    load();
  }

  window.LC = { call: call, card: card, checkIn: checkIn, metres: metres, optedIn: optedIn };
})();
