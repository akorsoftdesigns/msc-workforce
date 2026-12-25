/* ==========================================================================
   MSC Workforce — Check In (checkin.html), Step 2.5
   Attendance officers and organisers check people in (and out, where the
   event uses it) by scanning the QR on a Worker ID or by searching.
   Connected: every check-in goes through the database (check_in, check_out,
   correct_attendance), which applies all the rules; the list of who is in
   updates live when several people record the same session.
   Demo: the same rules, worked out here from the fictional data.
   Step 4.4: in a session with breakout groups, a group can be chosen: the
   "who is in" list shows only its people, each person's group is shown, and
   a scan warns (doesn't refuse) when someone is in another group. Check-in
   itself stays per session.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, WF = window.WF, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !EV || !WF || !UI || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, esc = M.esc, icon = window.icon;
  var SET = (APP.events && APP.events.checkin) || {};
  var OPENS = SET.opensMinutes == null ? 60 : SET.opensMinutes;
  var GRACE = SET.checkoutGraceMinutes == null ? 120 : SET.checkoutGraceMinutes;
  var PAUSE = SET.scanPauseMs || 3000;
  var PREFIX = (APP.workerId && APP.workerId.qrPrefix) || '';
  function db() { return Save.client ? Save.client() : null; }   // null in demo mode
  var $ = function (id) { return document.getElementById(id); };

  var sessionSel = $('ci-session'), info = $('ci-session-info'), modeBox = $('ci-mode');
  var result = $('ci-result'), inList = $('ci-in'), inCount = $('ci-in-count');
  var found = $('ci-found'), findCount = $('ci-find-count'), q = $('ci-q');
  var video = $('ci-video'), camBox = $('ci-camera'), startBtn = $('ci-scan-start'), stopBtn = $('ci-scan-stop'), scanHint = $('ci-scan-hint');

  var sessions = [], current = null, people = [], channel = null, busy = false, lastScan = { text: '', at: 0 };
  var groupSel = $('ci-group'), groupSession = null, groupOf = {};

  /* ---- Small helpers ------------------------------------------------------- */
  function now() { return new Date(); }
  function mins(n) { return n * 60000; }
  /** 'early' | 'open' | 'after' (check-in closed; check-out and corrections still open) | 'closed' */
  function windowOf(s, at) {
    at = (at || now()).getTime();
    var start = new Date(s.startsAt).getTime(), end = new Date(s.endsAt).getTime();
    if (at < start - mins(s.opensMinutes)) return 'early';
    if (at <= end) return 'open';
    if (at <= end + mins(GRACE)) return 'after';
    return 'closed';
  }
  function mode() { var r = document.querySelector('input[name="ci-mode"]:checked'); return current && current.checkout && r ? r.value : 'in'; }
  function call(name, args, demoFn) {
    var client = db();
    if (!client) {
      try { return Promise.resolve(demoFn()); } catch (err) { return Promise.reject(err); }
    }
    return client.rpc(name, args).then(function (r) {
      if (r.error) {
        var msg = r.error.message || '';
        throw new Error(/fetch|network/i.test(msg) || !msg ? 'No connection. Check the internet and try again.' : msg);
      }
      return r.data;
    });
  }

  /* ---- Demo: the database's rules, repeated for the fictional data ---------- */
  var role = M.role, me = DEMO.currentWorker || {};
  function demoCanRecord(e) {
    if (role === 'attendance_officer' || role === 'directorate') return true;
    return EV.canManage(role, e.departmentId, e.teamId) || (!!e.organiserId && e.organiserId === me.id);
  }
  function eventOf(sessionId) {
    return (DEMO.events || []).filter(function (e) { return (e.sessions || []).some(function (s) { return s.id === sessionId; }); })[0] || null;
  }
  function workerCard(w) {
    var d = WF.department(w.departmentId);
    return { workerId: w.id, name: WF.displayName(w), department: d ? d.name : '', regNo: w.regNo || '' };
  }
  function expectedWorkers(e) { return WF.allWorkers().filter(function (w) { return EV.isInvited(e, w); }); }
  function demoSessions() {
    var out = [], t = now().getTime();
    (DEMO.events || []).forEach(function (e) {
      if (e.status !== 'scheduled' || !demoCanRecord(e)) return;
      (e.sessions || []).forEach(function (s) {
        var start = new Date(s.startsAt).getTime(), end = new Date(s.endsAt).getTime();
        if (start >= t + mins(7 * 24 * 60) || end + mins(GRACE) <= t) return;
        var rows = (DEMO.attendance || []).filter(function (a) { return a.sessionId === s.id; });
        out.push({ sessionId: s.id, eventId: e.id, eventTitle: e.title, sessionTitle: s.title || '', startsAt: s.startsAt, endsAt: s.endsAt,
          location: e.location || '', checkout: !!(e.checkin && e.checkin.checkout),
          opensMinutes: e.checkin && e.checkin.opensMinutes != null ? e.checkin.opensMinutes : OPENS,
          expected: expectedWorkers(e).length, checkedIn: rows.length, checkedOut: rows.filter(function (a) { return a.checkOutAt; }).length });
      });
    });
    return out.sort(function (a, b) { return new Date(a.startsAt) - new Date(b.startsAt); });
  }
  function demoToken(code) {
    if (me.idToken && code === me.idToken) return { workerId: me.id };
    var m = /^demo-old-(.+)$/.exec(code); if (m) return { replaced: true };
    m = /^demo-(.+)$/.exec(code);
    return m && WF.allWorkers().some(function (w) { return w.id === m[1]; }) ? { workerId: m[1] } : null;
  }
  function demoWorker(e, code, workerId) {
    if (code != null) {
      var t = demoToken(code);
      if (!t) throw new Error('This Worker ID isn’t recognised. Ask the person to open their Worker ID in the app, or search for them by name.');
      if (t.replaced) throw new Error('This Worker ID has been replaced by a newer one. Ask the person to open their current Worker ID in the app.');
      workerId = t.workerId;
    }
    var w = WF.allWorkers().filter(function (x) { return x.id === workerId; })[0];
    if (!w) throw new Error('This person wasn’t found.');
    if (w.status !== 'active' || (w.registration && w.registration !== 'approved')) {
      throw new Error(WF.displayName(w) + ' isn’t an active worker at the moment, so they can’t be checked in. Please refer them to the Workers’ Directorate.');
    }
    if (!EV.isInvited(e, w)) throw new Error(WF.displayName(w) + ' isn’t expected at this event.');
    return w;
  }
  function demoRecord(sid, wid) { return (DEMO.attendance || []).filter(function (a) { return a.sessionId === sid && a.workerId === wid; })[0] || null; }
  function demoCheckIn(s, code, workerId) {
    var w = s.windowNow;
    if (w === 'early') throw new Error('Check-in for this session opens at ' + EV.time(new Date(new Date(s.startsAt).getTime() - mins(s.opensMinutes)).toISOString()) + '.');
    if (w !== 'open') throw new Error('This session has ended, so check-in is closed. Add the person as a correction instead.');
    var person = demoWorker(eventOf(s.sessionId), code, workerId), r = demoRecord(s.sessionId, person.id);
    if (r) return { result: 'already', checkInAt: r.checkInAt, checkOutAt: r.checkOutAt, worker: workerCard(person) };
    r = { sessionId: s.sessionId, workerId: person.id, checkInAt: now().toISOString(), checkOutAt: '', method: code != null ? 'qr' : 'search' };
    DEMO.attendance.push(r);
    return { result: 'checked_in', checkInAt: r.checkInAt, worker: workerCard(person) };
  }
  function demoCheckOut(s, code, workerId) {
    if (!s.checkout) throw new Error('This event doesn’t use check-out.');
    if (s.windowNow === 'closed') throw new Error('Check-out for this session has closed.');
    var person = demoWorker(eventOf(s.sessionId), code, workerId), r = demoRecord(s.sessionId, person.id);
    if (!r) throw new Error(WF.displayName(person) + ' hasn’t been checked in to this session.');
    if (r.checkOutAt) return { result: 'already', checkInAt: r.checkInAt, checkOutAt: r.checkOutAt, worker: workerCard(person) };
    r.checkOutAt = now().toISOString();
    return { result: 'checked_out', checkInAt: r.checkInAt, checkOutAt: r.checkOutAt, worker: workerCard(person) };
  }
  function demoCorrect(s, workerId, action, checkIn, checkOut, reason) {
    if ((reason || '').trim().length < 3 || reason.trim().length > 300) throw new Error('Give a reason for the correction (3 to 300 characters).');
    var lo = new Date(s.startsAt).getTime() - mins(s.opensMinutes), end = new Date(s.endsAt).getTime(), hi = end + mins(GRACE), t = now().getTime();
    if (t < lo) throw new Error('This session hasn’t opened for check-in yet.');
    if (!s.checkout) checkOut = '';
    var r = demoRecord(s.sessionId, workerId), w = WF.allWorkers().filter(function (x) { return x.id === workerId; })[0];
    var name = w ? WF.displayName(w) : 'This person';
    if (action === 'add') {
      if (r) throw new Error(name + ' is already checked in to this session.');
      demoWorker(eventOf(s.sessionId), null, workerId);
    } else if (!r) throw new Error(name + ' isn’t checked in to this session.');
    var before = r ? { checkInAt: r.checkInAt, checkOutAt: r.checkOutAt || '' } : null;
    if (action !== 'remove') {
      var ci = new Date(checkIn).getTime(), co = checkOut ? new Date(checkOut).getTime() : null;
      if (!checkIn || isNaN(ci)) throw new Error('Give the check-in time.');
      if (ci < lo || ci > Math.min(end, t)) throw new Error('The check-in time must be between ' + EV.time(new Date(lo).toISOString()) + ' and the end of the session.');
      if (co !== null && (co < ci || co > Math.min(hi, t))) throw new Error('The check-out time must be after the check-in time and no later than ' + EV.time(new Date(hi).toISOString()) + '.');
      if (action === 'change' && before && new Date(before.checkInAt).getTime() === ci &&
          (before.checkOutAt ? new Date(before.checkOutAt).getTime() : null) === co) throw new Error('Nothing was changed.');
    }
    if (action === 'add') DEMO.attendance.push({ sessionId: s.sessionId, workerId: workerId, checkInAt: checkIn, checkOutAt: checkOut || '', method: 'correction' });
    else if (action === 'change') { r.checkInAt = checkIn; r.checkOutAt = checkOut || ''; }
    else DEMO.attendance.splice(DEMO.attendance.indexOf(r), 1);
    DEMO.attendanceCorrections.push({ sessionId: s.sessionId, workerId: workerId, action: action, before: before,
      after: action === 'remove' ? null : { checkInAt: checkIn, checkOutAt: checkOut || '' }, reason: reason.trim(), at: now().toISOString() });
    return { result: action };
  }
  function demoPeople(s, query) {
    var e = eventOf(s.sessionId), qq = (query || '').trim().toLowerCase();
    var rows = qq
      ? expectedWorkers(e).filter(function (w) {
          var c = workerCard(w);
          return [w.firstName, w.lastName, w.preferredName || '', w.firstName + ' ' + w.lastName, c.department, c.regNo]
            .some(function (x) { return String(x || '').toLowerCase().indexOf(qq) !== -1; });
        })
      : (DEMO.attendance || []).filter(function (a) { return a.sessionId === s.sessionId; })
          .map(function (a) { return WF.allWorkers().filter(function (w) { return w.id === a.workerId; })[0]; }).filter(Boolean);
    return rows.map(function (w) {
      var c = workerCard(w), r = demoRecord(s.sessionId, w.id);
      return { workerId: w.id, name: c.name, department: c.department, regNo: c.regNo,
        checkInAt: r ? r.checkInAt : '', checkOutAt: r ? r.checkOutAt || '' : '', method: r ? r.method : '', distance: r ? r.distance : null };
    });
  }

  /* ---- Sessions -------------------------------------------------------------- */
  function sessionLabel(s) {
    return s.eventTitle + (s.sessionTitle ? ': ' + s.sessionTitle : '') + ' · ' + EV.day(s.startsAt) + ', ' + EV.time(s.startsAt);
  }
  function loadSessions() {
    var p = db()
      ? call('my_checkin_sessions', {}).then(function (rows) {
          return (rows || []).map(function (x) {
            return { sessionId: x.session_id, eventId: x.event_id, eventTitle: x.event_title, sessionTitle: x.session_title || '', startsAt: x.starts_at,
              endsAt: x.ends_at, location: x.location || '', checkout: !!x.checkout, opensMinutes: x.opens_minutes,
              expected: x.expected, checkedIn: x.checked_in, checkedOut: x.checked_out };
          });
        })
      : Promise.resolve(demoSessions());
    return p.then(function (list) {
      sessions = list;
      if (!list.length) {
        sessionSel.innerHTML = '<option value="">No sessions to record</option>';
        sessionSel.disabled = true;
        info.innerHTML = '<p class="ci-window">There’s nothing for you to record from now to a week ahead. Sessions appear here from a week before until two hours after they end.</p>';
        $('ci-tools').hidden = true; inList.innerHTML = ''; inCount.textContent = '';
        return;
      }
      var keep = current && list.filter(function (s) { return s.sessionId === current.sessionId; })[0];
      // Default: the first session open for check-in now, or the next one
      var pick = keep || list.filter(function (s) { return windowOf(s) === 'open'; })[0] || list[0];
      sessionSel.innerHTML = list.map(function (s) {
        return '<option value="' + esc(s.sessionId) + '"' + (s === pick ? ' selected' : '') + '>' + esc(sessionLabel(s)) + '</option>';
      }).join('');
      choose(pick);
    }, function (err) { info.innerHTML = '<p class="ci-window is-problem">' + esc(err.message) + '</p>'; });
  }
  function infoHTML(s) {
    var w = windowOf(s), opensAt = new Date(new Date(s.startsAt).getTime() - mins(s.opensMinutes)).toISOString(), text;
    if (w === 'early') text = 'Check-in opens at ' + EV.time(opensAt) + (EV.day(opensAt) !== EV.day(new Date().toISOString()) ? ' on ' + EV.day(opensAt) : '') + '.';
    else if (w === 'open') text = 'Check-in is open until ' + EV.time(s.endsAt) + '.';
    else text = 'Check-in closed at ' + EV.time(s.endsAt) + (s.checkout ? '. Check-out is still open.' : '.') + ' You can still add someone who was missed.';
    var place = s.location ? ' · ' + s.location : '';
    return '<p class="meeting-meta">' + icon('calendar') + ' ' + esc(EV.day(s.startsAt) + ' · ' + EV.time(s.startsAt) + '–' + EV.time(s.endsAt) + place) + '</p>' +
      '<p class="ci-window' + (w === 'open' ? ' is-open' : '') + '">' + icon(w === 'open' ? 'check-circle' : 'clock') + ' <span>' + esc(text) + '</span></p>' +
      '<p class="ci-counts"><strong>' + s.checkedIn + '</strong> of ' + s.expected + ' expected checked in' +
        (s.checkout ? ' · <strong>' + s.checkedOut + '</strong> checked out' : '') + '</p>';
  }
  function choose(s) {
    current = s;
    current.windowNow = windowOf(s);
    info.innerHTML = infoHTML(s);
    modeBox.hidden = !s.checkout;
    if (!s.checkout) document.querySelector('input[name="ci-mode"][value="in"]').checked = true;
    else if (current.windowNow === 'after') document.querySelector('input[name="ci-mode"][value="out"]').checked = true;
    result.hidden = true;
    found.innerHTML = ''; findCount.textContent = '';
    listen();
    loadPeople();
    loadGroups(s);
  }
  /* ---- Breakout groups (Step 4.4) ------------------------------------------------ */
  function loadGroups(s) {
    groupSession = null; groupOf = {};
    $('ci-group-field').hidden = true;
    if (!window.BK) return;
    window.BK.call('event_breakouts', { p_event: s.eventId }).then(function (e) {
      if (!current || current.sessionId !== s.sessionId) return;
      var ss = (e.sessions || []).filter(function (x) { return x.id === s.sessionId; })[0];
      if (!ss || !ss.groups.length) return;
      groupSession = ss; groupOf = window.BK.groupMap(ss);
      groupSel.innerHTML = '<option value="">Everyone in the session</option>' + ss.groups.map(function (g) {
        return '<option value="' + esc(g.id) + '">' + esc(window.BK.groupText(g) + ' (' + g.taken + ')') + '</option>';
      }).join('') + '<option value="none">Not in a group</option>';
      $('ci-group-field').hidden = false;
      drawIn();
    }, function () { /* no groups shown if this person can't see them */ });
  }
  function groupNameOf(workerId) { var g = groupOf[workerId]; return g ? window.BK.groupText(g) : 'Not in a breakout group'; }
  /** A warning when the person scanned isn't in the group being checked in */
  function groupNote(card) {
    if (!groupSession || !card) return '';
    var want = groupSel.value, g = groupOf[card.workerId];
    if (!want) return 'Group: ' + groupNameOf(card.workerId);
    if (want === 'none' ? !g : g && g.id === want) return 'Group: ' + groupNameOf(card.workerId);
    return 'Note: ' + (g ? 'they’re in ' + window.BK.groupText(g) : 'they aren’t in a breakout group') + ', not the group you’re checking in.';
  }
  groupSel.addEventListener('change', drawIn);
  sessionSel.addEventListener('change', function () {
    choose(sessions.filter(function (s) { return s.sessionId === sessionSel.value; })[0]);
  });

  /* ---- Who is in --------------------------------------------------------------- */
  function rowsFromDb(rows) {
    return (rows || []).map(function (x) {
      return { workerId: x.worker_id, name: x.name, department: x.department, regNo: x.reg_no,
        checkInAt: x.check_in_at || '', checkOutAt: x.check_out_at || '', method: x.method || '', distance: x.distance_m };
    });
  }
  function people$(query) {
    return db()
      ? call('session_attendance', { p_session: current.sessionId, p_query: query || '' }).then(rowsFromDb)
      : Promise.resolve(demoPeople(current, query));
  }
  function loadPeople() {
    if (!current) return Promise.resolve();
    var sid = current.sessionId;
    return people$('').then(function (rows) {
      if (!current || current.sessionId !== sid) return;
      people = rows;
      current.checkedIn = rows.length;
      current.checkedOut = rows.filter(function (r) { return r.checkOutAt; }).length;
      current.windowNow = windowOf(current);
      info.innerHTML = infoHTML(current);
      drawIn();
    }, function (err) { inCount.textContent = err.message; });
  }
  var METHOD = { qr: 'QR', search: 'search', correction: 'correction', location: 'location' };   // location: Step 5.3
  function timesText(p) {
    return 'In ' + EV.time(p.checkInAt) + (p.checkOutAt ? ' · out ' + EV.time(p.checkOutAt) : '') + (p.method ? ' · ' + (METHOD[p.method] || p.method) : '') +
      (p.method === 'location' && p.distance != null ? ', about ' + p.distance + ' m away' : '');
  }
  function drawIn() {
    var want = groupSession ? groupSel.value : '';
    var list = people.filter(function (p) {
      if (!want) return true;
      var g = groupOf[p.workerId];
      return want === 'none' ? !g : !!g && g.id === want;
    }).sort(function (a, b) { return new Date(b.checkInAt) - new Date(a.checkInAt); });
    inCount.textContent = list.length ? list.length + (list.length === 1 ? ' person' : ' people') + ', latest first.' : '';
    inList.innerHTML = list.length ? list.map(function (p) {
      return '<li class="ci-person"><div class="ci-person-main"><span class="ci-name">' + esc(p.name) + '</span>' +
        '<span class="ci-sub">' + esc([p.department, p.regNo].filter(Boolean).join(' · ')) + '</span>' +
        '<span class="ci-sub">' + esc(timesText(p)) + '</span>' +
        (groupSession ? '<span class="ci-sub">' + esc('Group: ' + groupNameOf(p.workerId)) + '</span>' : '') + '</div>' +
        '<button class="btn btn-outline btn-sm" type="button" data-act="correct|' + esc(p.workerId) + '">' + icon('pencil') +
          ' Correct<span class="sr-only"> ' + esc(p.name) + '</span></button></li>';
    }).join('') : '<li class="empty-state">' + icon('users') + '<p>' + (want ? 'Nobody from this group has been checked in yet.' : 'Nobody has been checked in to this session yet.') + '</p></li>';
  }
  // Live: other officers' check-ins appear here too (connected mode)
  var channelClient = null;
  function listen() {
    var client = db();
    if (channel && channelClient) { channelClient.removeChannel(channel); channel = null; }
    if (!client || !client.channel) return;
    channelClient = client;
    var sid = current.sessionId;
    channel = client.channel('attendance-' + sid)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_records', filter: 'session_id=eq.' + sid }, function () { loadPeople(); })
      .subscribe();
  }
  window.addEventListener('pagehide', function () { if (channel && channelClient) channelClient.removeChannel(channel); });

  /* ---- The result panel --------------------------------------------------------- */
  // kind: 'ok' | 'already' | 'refused'
  function show(kind, title, card, detail, undo) {
    result.className = 'ci-result is-' + kind;
    result.innerHTML = '<span class="ci-result-icon" aria-hidden="true">' + icon(kind === 'ok' ? 'check-circle' : kind === 'already' ? 'clock' : 'alert') + '</span>' +
      '<div class="ci-result-body"><p class="ci-result-title">' + esc(title) + '</p>' +
      (card ? '<p class="ci-name">' + esc(card.name) + '</p><p class="ci-sub">' + esc([card.department, card.regNo].filter(Boolean).join(' · ')) + '</p>' : '') +
      (detail ? '<p class="ci-sub">' + esc(detail) + '</p>' : '') +
      (groupNote(card) ? '<p class="ci-sub ci-group-note' + (/^Note/.test(groupNote(card)) ? ' is-warning' : '') + '">' + esc(groupNote(card)) + '</p>' : '') +
      (undo ? '<button class="btn-link" type="button" data-undo="' + esc(card.workerId) + '">Undo this check-in</button>' : '') + '</div>';
    result.hidden = false;
    // On a phone the result can be above the screen while the camera is in view: bring it into sight
    var box = result.getBoundingClientRect();
    if (box.top < 70 || box.bottom > window.innerHeight) result.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    // A short buzz on phones (only allowed once the person has tapped the page)
    var tapped = !navigator.userActivation || navigator.userActivation.hasBeenActive;
    if (kind === 'ok' && navigator.vibrate && tapped) navigator.vibrate(80);
  }
  function record(code, workerId) {
    if (!current || busy) return Promise.resolve();
    busy = true;
    current.windowNow = windowOf(current);
    var out = mode() === 'out', s = current;
    var args = { p_session: s.sessionId };
    if (code != null) args.p_code = code; else args.p_worker = workerId;
    return call(out ? 'check_out' : 'check_in', args, function () {
      return out ? demoCheckOut(s, code, workerId) : demoCheckIn(s, code, workerId);
    }).then(function (r) {
      if (r.result === 'checked_in') show('ok', 'Checked in', r.worker, 'At ' + EV.time(r.checkInAt) + '.', true);
      else if (r.result === 'checked_out') show('ok', 'Checked out', r.worker, 'In at ' + EV.time(r.checkInAt) + ', out at ' + EV.time(r.checkOutAt) + '.');
      else if (out) show('already', 'Already checked out', r.worker, 'Checked out at ' + EV.time(r.checkOutAt) + '. Nothing was changed.');
      else show('already', 'Already checked in', r.worker, 'Checked in at ' + EV.time(r.checkInAt) + '. Nothing was changed.');
      loadPeople();
      if (q.value.trim().length >= 2) search(true);
    }, function (err) {
      show('refused', out ? 'Not checked out' : 'Not checked in', null, err.message);
    }).then(function () { busy = false; });
  }
  result.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-undo]');
    if (!b) return;
    var wid = b.getAttribute('data-undo'), s = current;
    call('correct_attendance', { p_session: s.sessionId, p_worker: wid, p_action: 'remove', p_reason: 'Checked in by mistake (undone straight away)' },
      function () { return demoCorrect(s, wid, 'remove', '', '', 'Checked in by mistake (undone straight away)'); })
      .then(function () {
        show('already', 'Check-in undone', null, 'The check-in was removed. The correction is kept with your name.');
        loadPeople();
        if (q.value.trim().length >= 2) search(true);
        q.focus();
      }, function (err) { UI.toast(err.message); });
  });

  /* ---- Scanning ------------------------------------------------------------------- */
  function onScan(text) {
    var t = Date.now();
    if (busy || (text === lastScan.text && t - lastScan.at < PAUSE)) return;
    lastScan = { text: text, at: t };
    if (!PREFIX || text.indexOf(PREFIX) !== 0) {
      show('refused', 'Not checked in', null, 'This QR code isn’t an MSC Worker ID.');
      return;
    }
    record(text.slice(PREFIX.length), null);
  }
  function setScanning(on) {
    camBox.hidden = !on; startBtn.hidden = on; stopBtn.hidden = !on;
    scanHint.textContent = on ? 'Hold the Worker ID’s QR code inside the frame. Each result shows above.' : 'Ask the worker to open My Worker ID on their phone and show the QR code.';
  }
  var why = window.Scanner ? window.Scanner.available() : 'The QR reader isn’t available. Search by name instead.';
  if (why) { startBtn.disabled = true; scanHint.textContent = why; }
  startBtn.addEventListener('click', function () {
    setScanning(true);
    window.Scanner.start(video, onScan).then(function () { stopBtn.focus(); }, function (err) {
      setScanning(false); scanHint.textContent = err.message; startBtn.focus();
    });
  });
  stopBtn.addEventListener('click', function () { window.Scanner.stop(); setScanning(false); startBtn.focus(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) setScanning(false); });

  // Demo: pretend to scan a fictional Worker ID (no camera needed)
  var demoSel = $('ci-demo-code');
  if (!db() && demoSel) {
    var byId = function (id) { return WF.allWorkers().filter(function (w) { return w.id === id; })[0]; };
    var opt = function (code, label) { return '<option value="' + esc(code) + '">' + esc(label) + '</option>'; };
    var wopt = function (id, note) { var w = byId(id); return w ? opt(PREFIX + 'demo-' + id, WF.displayName(w) + (note ? ' (' + note + ')' : '')) : ''; };
    demoSel.innerHTML = wopt('w04') + wopt('w06') + wopt('w16') + wopt('w02', 'already checked in') +
      (me.idToken ? opt(PREFIX + me.idToken, WF.displayName(me) + ' (your own ID)') : '') +
      wopt('w17', 'should be refused') + wopt('w13', 'should be refused') +
      opt(PREFIX + 'demo-old-w04', 'An old, replaced Worker ID') + opt('https://example.org/menu', 'A QR code that isn’t a Worker ID');
    $('ci-demo-go').addEventListener('click', function () { lastScan = { text: '', at: 0 }; onScan(demoSel.value); });
  }

  /* ---- Search ---------------------------------------------------------------------- */
  function search(quiet) {
    var text = q.value.trim();
    if (!current) return;
    if (text.length < 2) { findCount.textContent = 'Type at least 2 letters or numbers.'; found.innerHTML = ''; if (!quiet) q.focus(); return; }
    people$(text).then(function (rows) {
      var w = windowOf(current), out = mode() === 'out';
      findCount.textContent = rows.length ? rows.length + (rows.length === 1 ? ' person found.' : ' people found.') + (rows.length >= 25 ? ' Only the first 25 are shown: type more to narrow it down.' : '') : 'Nobody expected at this session matches “' + text + '”.';
      found.innerHTML = rows.map(function (p) {
        var action;
        if (out) action = !p.checkInAt ? '<span class="ci-sub">Not checked in</span>' : p.checkOutAt ? '<span class="pill status-pill">Out ' + esc(EV.time(p.checkOutAt)) + '</span>'
          : '<button class="btn btn-primary btn-sm" type="button" data-pick="' + esc(p.workerId) + '">Check out<span class="sr-only"> ' + esc(p.name) + '</span></button>';
        else if (p.checkInAt) action = '<span class="pill status-pill status-active">In ' + esc(EV.time(p.checkInAt)) + '</span>';
        else if (w === 'open') action = '<button class="btn btn-primary btn-sm" type="button" data-pick="' + esc(p.workerId) + '">Check in<span class="sr-only"> ' + esc(p.name) + '</span></button>';
        else if (w === 'after') action = '<button class="btn btn-outline btn-sm" type="button" data-add="' + esc(p.workerId) + '">' + icon('plus') + ' Add<span class="sr-only"> ' + esc(p.name) + '</span></button>';
        else action = '<span class="ci-sub">Check-in not open yet</span>';
        return '<li class="ci-person"><div class="ci-person-main"><span class="ci-name">' + esc(p.name) + '</span>' +
          '<span class="ci-sub">' + esc([p.department, p.regNo].filter(Boolean).join(' · ')) + '</span></div>' + action + '</li>';
      }).join('');
    }, function (err) { findCount.textContent = err.message; });
  }
  $('ci-find').addEventListener('submit', function (ev) { ev.preventDefault(); search(false); });
  found.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-pick]'), a = ev.target.closest('[data-add]');
    if (b) record(null, b.getAttribute('data-pick')).then(function () { q.focus(); });
    if (a) {
      var wid = a.getAttribute('data-add');
      var p = { workerId: wid, name: a.closest('.ci-person').querySelector('.ci-name').textContent, checkInAt: '', checkOutAt: '' };
      openCorrection(p, 'add');
    }
  });

  /* ---- Corrections ------------------------------------------------------------------ */
  // add: someone who was missed; change: times; remove: checked in by mistake
  function openCorrection(p, action) {
    var s = current, date = EV.fromISO(s.startsAt).date;
    var fields = [
      { name: 'checkIn', label: 'Check-in time', type: 'time', required: true, value: p.checkInAt ? EV.fromISO(p.checkInAt).time : EV.fromISO(s.startsAt).time }
    ];
    if (s.checkout) fields.push({ name: 'checkOut', label: 'Check-out time', type: 'time', value: p.checkOutAt ? EV.fromISO(p.checkOutAt).time : '', hint: 'Leave empty if they haven’t checked out.' });
    if (action !== 'add') fields.push({ name: 'remove', label: 'Remove this check-in', type: 'checkbox', hint: 'For a check-in made by mistake: the person wasn’t there.' });
    fields.push({ name: 'reason', label: 'Reason', type: 'textarea', required: true, maxlength: 300,
      hint: 'Kept with your name, for example “Phone battery was flat”. Don’t add private details.' });
    UI.openForm({
      title: (action === 'add' ? 'Add ' : 'Correct ') + p.name,
      intro: sessionLabel(s) + '. Times are on ' + EV.day(s.startsAt) + '.',
      submitLabel: action === 'add' ? 'Add' : 'Save correction',
      fields: fields,
      onReady: function (form) {
        var rm = form.elements.remove;
        if (!rm) return;
        rm.addEventListener('change', function () {
          ['checkIn', 'checkOut'].forEach(function (n) { var f = form.querySelector('[data-name="' + n + '"]'); if (f) f.hidden = rm.checked; });
        });
      },
      validate: function (v) {
        var err = {};
        if (v.reason.length < 3) err.reason = 'Give a reason for the correction (at least 3 characters).';
        if (!v.remove && !v.checkIn) err.checkIn = 'Give the check-in time.';
        return err;
      },
      onSave: function (v) {
        var act = v.remove ? 'remove' : action;
        var ci = act === 'remove' ? '' : EV.toISO(date, v.checkIn), co = act !== 'remove' && v.checkOut ? EV.toISO(date, v.checkOut) : '';
        var done = call('correct_attendance', { p_session: s.sessionId, p_worker: p.workerId, p_action: act,
          p_check_in: ci || null, p_check_out: co || null, p_reason: v.reason },
          function () { return demoCorrect(s, p.workerId, act, ci, co, v.reason); });
        // Redraw the list before the pop-up closes, so focus can go back to the same row
        return done.then(loadPeople).then(function () {
          if (q.value.trim().length >= 2) search(true);
          UI.toast({ add: p.name + ' added', change: 'Correction saved', remove: 'Check-in removed' }[act] + Save.note + '.');
        });
      }
    });
  }
  inList.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act^="correct|"]');
    if (!b) return;
    var wid = b.getAttribute('data-act').split('|')[1];
    var p = people.filter(function (x) { return x.workerId === wid; })[0];
    if (p) openCorrection(p, 'change');
  });
  document.querySelectorAll('input[name="ci-mode"]').forEach(function (r) {
    r.addEventListener('change', function () { result.hidden = true; if (q.value.trim().length >= 2) search(true); });
  });

  // Keep the window and counts current while the page stays open
  setInterval(function () { if (current && windowOf(current) !== current.windowNow) loadPeople(); }, 30000);

  loadSessions();
})();
