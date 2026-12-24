/* ==========================================================================
   MSC Workforce — Attendance (attendance.html), Step 2.6
   For organisers, attendance officers and heads of department: each person's
   status at a session, with "Change status" to
     - excuse someone (their head of department, the organiser, the Directorate),
     - confirm someone was there, for example who joined online (people who
       record the event), or
     - mark it not applicable,
   always with a reason, and to remove such a mark again.
   Connected: attendance_sessions, session_statuses, mark_attendance and
   clear_attendance_mark; the database applies every rule and decides whom
   each person sees. Demo: the same rules in assets/js/attendance.js.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, WF = window.WF, ATT = window.ATT, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !EV || !WF || !ATT || !UI || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, esc = M.esc, icon = window.icon;
  var CFG = APP.attendance || {}, BACK = CFG.leaderDaysBack || 90;
  var $ = function (id) { return document.getElementById(id); };
  var sessionSel = $('at-session'), info = $('at-session-info'), q = $('at-q'), statusSel = $('at-status');
  var list = $('at-people'), count = $('at-count');
  var sessions = [], current = null, people = [];

  function db() { return Save && Save.client ? Save.client() : null; }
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

  /* ---- Demo data in the database's shape ------------------------------------ */
  function demoSessions() {
    var now = Date.now(), from = now - BACK * 864e5, to = now + 30 * 864e5, out = [];
    (DEMO.events || []).forEach(function (e) {
      if (e.status !== 'scheduled') return;
      (e.sessions || []).forEach(function (s) {
        var t = new Date(s.startsAt).getTime();
        if (t <= from || t >= to) return;
        var rec = ATT.canRecord(e);
        if (!rec && !WF.allWorkers().some(function (w) { return ATT.canExcuse(e, w) && EV.isInvited(e, w); })) return;
        out.push({ sessionId: s.id, eventTitle: e.title, sessionTitle: s.title || '', startsAt: s.startsAt, endsAt: s.endsAt,
          format: e.format, location: e.location || '', lateMinutes: ATT.lateOf(e), canRecord: rec });
      });
    });
    return out.sort(function (a, b) { return new Date(b.startsAt) - new Date(a.startsAt); });
  }
  function demoPeople(sid) {
    var hit = ATT.sessionById(sid), e = hit.event, s = hit.session;
    return WF.allWorkers().filter(function (w) {
      return (ATT.record(sid, w.id) || ATT.markOf(sid, w.id) || ATT.expected(e, s, w)) && ATT.canView(e, w);
    }).map(function (w) {
      var c = ATT.card(w), r = ATT.record(sid, w.id), m = ATT.markOf(sid, w.id);
      return { workerId: w.id, name: c.name, department: c.department, regNo: c.regNo, status: ATT.statusOf(e, s, w),
        checkInAt: r ? r.checkInAt : '', checkOutAt: r ? r.checkOutAt || '' : '', reason: m ? m.reason : '',
        markedBy: m ? ATT.nameOf(m.markedBy) : '', canExcuse: ATT.canExcuse(e, w), canMark: ATT.canRecord(e) };
    }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  }

  /* ---- Loading ----------------------------------------------------------------- */
  function loadSessions() {
    return call('attendance_sessions', {}, demoSessions).then(function (rows) {
      sessions = (rows || []).map(function (x) {
        return x.sessionId ? x : { sessionId: x.session_id, eventTitle: x.event_title, sessionTitle: x.session_title || '', startsAt: x.starts_at,
          endsAt: x.ends_at, format: x.format, location: x.location || '', lateMinutes: x.late_minutes, canRecord: x.can_record };
      });
      if (!sessions.length) {
        sessionSel.innerHTML = '<option value="">No sessions</option>';
        sessionSel.disabled = true;
        info.innerHTML = '<p class="hint">There are no sessions from the last ' + BACK + ' days or the next 30 days that you record or where you may excuse people.</p>';
        list.innerHTML = '';
        return;
      }
      // Pick the most recent session that has started
      var now = Date.now(), pick = sessions.filter(function (s) { return new Date(s.startsAt).getTime() <= now; })[0] || sessions[sessions.length - 1];
      sessionSel.innerHTML = sessions.map(function (s) {
        return '<option value="' + esc(s.sessionId) + '"' + (s === pick ? ' selected' : '') + '>' +
          esc(s.eventTitle + (s.sessionTitle ? ' · ' + s.sessionTitle : '') + ' · ' + EV.day(s.startsAt) + ', ' + EV.time(s.startsAt)) + '</option>';
      }).join('');
      choose(pick);
    });
  }
  function loadPeople() {
    if (!current) return Promise.resolve();
    var sid = current.sessionId;
    return call('session_statuses', { p_session: sid }, function () { return demoPeople(sid); }).then(function (rows) {
      if (!current || current.sessionId !== sid) return;
      people = (rows || []).map(function (x) {
        return x.workerId ? x : { workerId: x.worker_id, name: x.name, department: x.department || '', regNo: x.reg_no || '', status: x.status,
          checkInAt: x.check_in_at || '', checkOutAt: x.check_out_at || '', reason: x.reason || '', markedBy: x.marked_by || '',
          canExcuse: !!x.can_excuse, canMark: !!x.can_mark };
      });
      draw();
    }).catch(function (err) {
      list.innerHTML = '<li><p class="field-error" role="alert">' + esc(err.message) + '</p></li>';
    });
  }
  function choose(s) {
    current = s;
    var ended = new Date(s.endsAt).getTime() < Date.now(), started = new Date(s.startsAt).getTime() <= Date.now();
    var place = s.format === 'virtual' ? 'Online' : (s.location || '') + (s.format === 'hybrid' ? ' and online' : '');
    info.innerHTML = '<p class="meeting-meta">' + icon('calendar') + ' ' + esc(EV.day(s.startsAt) + ' · ' + EV.time(s.startsAt) + '–' + EV.time(s.endsAt) + (place ? ' · ' + place : '')) + '</p>' +
      '<p class="hint">Late after ' + esc(String(s.lateMinutes)) + ' minutes. ' +
      (ended ? (s.format === 'in_person' ? 'Expected people who didn’t check in are absent.' : 'Online: people who didn’t check in are “to be confirmed” until someone confirms them.')
        : started ? 'This session is happening now.' : 'This session hasn’t started yet: you can excuse people in advance.') + '</p>' +
      '<div id="at-counts"></div>';
    people = [];
    list.innerHTML = '<li class="hint">Loading…</li>';
    return loadPeople();
  }

  /* ---- Drawing ------------------------------------------------------------------ */
  function choices(p) {
    if (p.checkInAt) return [];
    var started = current && new Date(current.startsAt).getTime() <= Date.now(), out = [];
    var marked = !!p.reason;
    if (p.canExcuse && p.status !== 'excused') out.push({ value: 'excused', label: 'Excused' });
    if (p.canMark && started && p.status !== 'present') out.push({ value: 'present', label: 'Present (confirmed by hand)' });
    if ((p.canMark || p.canExcuse) && p.status !== 'not_applicable') out.push({ value: 'not_applicable', label: 'Not applicable' });
    if (marked) {
      var mayClear = p.status === 'excused' ? p.canExcuse : p.status === 'present' ? p.canMark : (p.canMark || p.canExcuse);
      if (mayClear) out.push({ value: 'clear', label: 'Remove this mark' });
    }
    return out;
  }
  function personHTML(p) {
    var sub = [p.department, p.regNo].filter(Boolean).join(' · ');
    var times = [];
    if (p.checkInAt) times.push('In ' + EV.time(p.checkInAt));
    if (p.checkOutAt) times.push('out ' + EV.time(p.checkOutAt));
    var opts = choices(p);
    return '<li class="att-item"><div class="att-main">' +
        '<p class="att-title">' + esc(p.name) + '</p>' +
        (sub ? '<p class="att-sub">' + esc(sub) + '</p>' : '') +
        (times.length ? '<p class="att-sub">' + esc(times.join(', ')) + '</p>' : '') +
        (p.reason ? '<p class="att-reason">“' + esc(p.reason) + '”' + (p.markedBy ? ' <span>(' + esc(p.markedBy) + ')</span>' : '') + '</p>' : '') +
      '</div><div class="att-side">' + ATT.pill(p.status) +
        (opts.length ? '<button class="btn btn-outline btn-sm" type="button" data-act="change|' + esc(p.workerId) + '">' + icon('pencil') +
          ' Change status<span class="sr-only"> for ' + esc(p.name) + '</span></button>' : '') +
      '</div></li>';
  }
  function draw() {
    var c = ATT.counts(people), order = Object.keys(CFG.statuses || {});
    var box = $('at-counts');
    if (box) box.innerHTML = '<ul class="att-counts" role="list">' + order.filter(function (k) { return c[k]; }).map(function (k) {
      return '<li>' + ATT.pill(k) + ' <span class="att-num">' + c[k] + '</span></li>';
    }).join('') + '</ul>';
    var qq = q.value.trim().toLowerCase(), want = statusSel.value;
    var shown = people.filter(function (p) {
      if (want && p.status !== want) return false;
      return !qq || [p.name, p.department, p.regNo].some(function (x) { return String(x || '').toLowerCase().indexOf(qq) !== -1; });
    });
    count.textContent = shown.length + ' of ' + people.length + ' ' + (people.length === 1 ? 'person' : 'people') + ' shown.';
    list.innerHTML = shown.length ? shown.map(personHTML).join('')
      : '<li class="empty-state">' + icon('users') + '<p>' + (people.length ? 'Nobody matches.' : 'Nobody you may see was expected at this session.') + '</p></li>';
  }

  /* ---- Changing a status ---------------------------------------------------------- */
  function openChange(p) {
    var opts = choices(p);
    if (!opts.length) return;
    UI.openForm({
      title: 'Change status: ' + p.name,
      intro: 'Now: ' + ATT.info(p.status).label + '. ' + (current.eventTitle + (current.sessionTitle ? ' · ' + current.sessionTitle : '')) + ', ' + EV.day(current.startsAt) + '.',
      submitLabel: 'Save',
      fields: [
        { name: 'status', label: 'New status', type: 'select', required: true, value: opts[0].value, options: opts },
        { name: 'reason', label: 'Reason', type: 'textarea', required: true, maxlength: 300,
          hint: 'For example “Away for work” or “Seen on the online call”. The person can see this reason on My Attendance.' }
      ],
      validate: function (v) {
        var r = String(v.reason || '').trim();
        return r.length < 3 || r.length > 300 ? { reason: 'Give a reason (3 to 300 characters).' } : {};
      },
      onSave: function (v) {
        var sid = current.sessionId, reason = String(v.reason).trim();
        var done = v.status === 'clear'
          ? call('clear_attendance_mark', { p_session: sid, p_worker: p.workerId, p_reason: reason }, function () { return ATT.clearMark(sid, p.workerId, reason); })
          : call('mark_attendance', { p_session: sid, p_worker: p.workerId, p_status: v.status, p_reason: reason }, function () { return ATT.mark(sid, p.workerId, v.status, reason); });
        return done.then(function (now) {
          return loadPeople().then(function () { UI.toast(p.name + ': ' + ATT.info(now).label + (db() ? '' : Save.note)); });
        });
      }
    });
  }

  list.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act^="change|"]');
    if (!b) return;
    var id = b.getAttribute('data-act').split('|')[1];
    var p = people.filter(function (x) { return x.workerId === id; })[0];
    if (p) openChange(p);
  });
  sessionSel.addEventListener('change', function () {
    var s = sessions.filter(function (x) { return x.sessionId === sessionSel.value; })[0];
    if (s) choose(s);
  });
  q.addEventListener('input', draw);
  statusSel.addEventListener('change', draw);
  statusSel.innerHTML = '<option value="">Everyone</option>' + Object.keys(CFG.statuses || {}).map(function (k) {
    return '<option value="' + esc(k) + '">' + esc(CFG.statuses[k].label) + '</option>';
  }).join('');

  loadSessions().catch(function (err) {
    info.innerHTML = '<p class="field-error" role="alert">' + esc(err.message) + '</p>';
  });
})();
