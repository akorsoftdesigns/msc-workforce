/* ============================================================================
   MSC Workforce · Attendance reports (Step 2.9)
   1. Choose dates, then an event (attendance_report_events).
   2. The report (attendance_report): one row per session and person the
      database lets this viewer see. This page only counts the rows:
        - per session, or all sessions together;
        - every status, with the number counted always shown
          ("Attended 12 of 30 counted"), using APP.attendance (same rules
          as My Attendance);
        - all sessions: unique attendees (people) and check-ins (visits):
          one person at two sessions is 1 attendee and 2 check-ins;
        - walk-ins: checked in without being invited.
      Each number opens its list.
   3. Download CSV: recorded first in the export log (log_attendance_export),
      then made in the browser. Demo: the fictional data, nothing logged.
   ============================================================================ */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, ATT = window.ATT, M = window.MSCW;
  if (!APP || !EV || !WF || !ATT || !M || M.denied) return;   // no access: app.js shows the message
  var esc = window.MSC.esc, icon = window.icon, Save = window.MSCSave, UI = window.MSCAdmin;
  var CFG = APP.reports || {}, A = APP.attendance || {};
  var ATTENDED = A.attended || ['present', 'late', 'left_early'];
  var ORDER = ['present', 'late', 'left_early', 'excused', 'absent', 'pending_verification', 'awaiting', 'not_applicable'];
  var $ = function (id) { return document.getElementById(id); };

  var events = [], current = null, rows = [], session = '', filter = '';
  var bkData = null, bgroup = '';   // Step 4.4: the event's breakout groups, and the group chosen ('' all, 'none', or a group id)

  function problem(err) {
    var m = (err && err.message) || '';
    return /fetch|network/i.test(m) ? 'No connection. Check the internet and try again.' : (m || 'Something went wrong. Try again.');
  }
  function attended(r) { return ATTENDED.indexOf(r.status) !== -1; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  /* ---- Reading ---------------------------------------------------------------- */
  function demoEvents(from, to) {
    var role = M.role, me = DEMO.currentWorker || {};
    var mine = function (w) { return w.departmentId === (me.leads || me.departmentId) || (w.secondaryDepartments || []).indexOf((me.leads || me.departmentId)) !== -1; };
    return (DEMO.events || []).filter(function (e) {
      if (e.status !== 'scheduled') return false;
      var inRange = (e.sessions || []).some(function (s) { var d = EV.fromISO(s.startsAt).date; return d >= from && d <= to; });
      if (!inRange) return false;
      if (ATT.canRecord(e) || role === 'directorate' || role === 'pastor') return true;
      return role === 'dept_head' && WF.allWorkers().some(function (w) { return mine(w) && EV.isInvited(e, w); });
    }).map(function (e) {
      var list = EV.sessions(e), c = EV.category(e.categoryId);
      return { id: e.id, title: e.title, category: c ? c.name : '', format: e.format, group: EV.groupName(e),
        firstStart: list[0].startsAt, lastEnd: list[list.length - 1].endsAt, sessions: list.length };
    }).sort(function (a, b) { return a.firstStart < b.firstStart ? 1 : -1; });
  }
  function demoRows(id) {
    var e = (DEMO.events || []).filter(function (x) { return x.id === id; })[0], out = [];
    if (!e) return out;
    EV.sessions(e).forEach(function (s) {
      WF.allWorkers().forEach(function (w) {
        var r = ATT.record(s.id, w.id), exp = ATT.expected(e, s, w);
        if (!r && !ATT.markOf(s.id, w.id) && !exp) return;
        if (!ATT.canView(e, w)) return;
        var c = ATT.card(w);
        out.push({ sessionId: s.id, sessionTitle: s.title || '', startsAt: s.startsAt, endsAt: s.endsAt, workerId: w.id,
          name: c.name, department: c.department, regNo: c.regNo, status: ATT.statusOf(e, s, w), expected: exp,
          checkInAt: r ? r.checkInAt : '', checkOutAt: r && r.checkOutAt ? r.checkOutAt : '' });
      });
    });
    return out.sort(function (a, b) { return a.startsAt === b.startsAt ? a.name.localeCompare(b.name) : (a.startsAt < b.startsAt ? -1 : 1); });
  }

  function loadEvents(from, to) {
    var db = Save.client();
    if (!db) return Promise.resolve(demoEvents(from, to));
    return db.rpc('attendance_report_events', { p_from: from, p_to: to }).then(function (r) {
      if (r.error) throw r.error;
      return (r.data || []).map(function (x) {
        return { id: x.event_id, title: x.title, category: x.category || '', format: x.format, group: x.department || 'Church-wide',
          firstStart: x.first_start, lastEnd: x.last_end, sessions: x.sessions };
      });
    });
  }
  function loadReport(id) {
    var db = Save.client();
    if (!db) return Promise.resolve(demoRows(id));
    return db.rpc('attendance_report', { p_event: id }).then(function (r) {
      if (r.error) throw r.error;
      return (r.data || []).map(function (x) {
        return { sessionId: x.session_id, sessionTitle: x.session_title || '', startsAt: x.starts_at, endsAt: x.ends_at, workerId: x.worker_id,
          name: x.name, department: x.department || '', regNo: x.reg_no || '', status: x.status, expected: !!x.expected,
          checkInAt: x.check_in_at || '', checkOutAt: x.check_out_at || '' };
      });
    });
  }

  /* ---- Step 1: the event list ----------------------------------------------------- */
  function whenText(ev) {
    var a = EV.day(ev.firstStart), b = EV.day(ev.lastEnd);
    return a === b ? a + ', ' + EV.time(ev.firstStart) + '–' + EV.time(ev.lastEnd) : a + ' to ' + b;
  }
  function showEvents() {
    var from = $('rp-from').value, to = $('rp-to').value, err = $('rp-dates-error');
    err.hidden = true;
    if (!from || !to || to < from || EV.dayDiff(from, to) > 366) {
      err.textContent = 'Choose a start and end date, up to a year apart.'; err.hidden = false; $('rp-from').focus(); return;
    }
    $('rp-list').innerHTML = '<p class="hint">Loading…</p>';
    loadEvents(from, to).then(function (list) {
      events = list;
      $('rp-list-count').textContent = list.length ? plural(list.length, 'event', 'events') + ' in these dates.' : '';
      $('rp-list').innerHTML = list.length
        ? '<ul class="rp-events" role="list">' + list.map(function (ev) {
            return '<li class="rp-event"><div><p class="rp-event-title">' + esc(ev.title) + '</p>' +
              '<p class="hint">' + esc(whenText(ev)) + ' · ' + esc(plural(ev.sessions, 'session', 'sessions')) +
              (ev.group ? ' · ' + esc(ev.group) : '') + (ev.category ? ' · ' + esc(ev.category) : '') + '</p></div>' +
              '<button class="btn btn-outline btn-sm" type="button" data-act="open|' + esc(ev.id) + '">Open report<span class="sr-only">: ' + esc(ev.title) + '</span></button></li>';
          }).join('') + '</ul>'
        : '<div class="empty-state"><p>No meetings or events you can report on in these dates.</p></div>';
    }, function (e) { $('rp-list').innerHTML = '<div class="empty-state"><p>' + esc(problem(e)) + '</p></div>'; });
  }

  /* ---- Step 2: the report ------------------------------------------------------------ */
  function shown() {
    return rows.filter(function (r) {
      if (session && r.sessionId !== session) return false;
      if (!bgroup) return true;
      var g = groupOfRow(r);
      return bgroup === 'none' ? !g : !!g && g.id === bgroup;
    });
  }
  /* ---- Breakout groups (Step 4.4) ------------------------------------------------ */
  function bkSession(sid) { return bkData ? (bkData.sessions || []).filter(function (s) { return s.id === sid && s.groups.length; })[0] || null : null; }
  function groupOfRow(r) { var s = bkSession(r.sessionId); return s && window.BK ? window.BK.groupMap(s)[r.workerId] || null : null; }
  /** Does any session in view have groups? Then the list gets a group column. */
  function hasGroups() { return !!bkData && sessionsOf().some(function (r) { return (!session || r.sessionId === session) && bkSession(r.sessionId); }); }
  function groupCell(r) { var s = bkSession(r.sessionId); if (!s) return ''; var g = groupOfRow(r); return g ? window.BK.groupText(g) : 'Not in a group'; }
  function updateGroupField() {
    var s = session && bkSession(session);
    $('rp-group-field').hidden = !s;
    if (!s) { bgroup = ''; return; }
    $('rp-group').innerHTML = '<option value="">All groups</option>' + s.groups.map(function (g) {
      return '<option value="' + esc(g.id) + '"' + (bgroup === g.id ? ' selected' : '') + '>' + esc(window.BK.groupText(g)) + '</option>';
    }).join('') + '<option value="none"' + (bgroup === 'none' ? ' selected' : '') + '>Not in a group</option>';
  }
  function loadGroups(id) {
    if (!window.BK) return;
    window.BK.call('event_breakouts', { p_event: id }).then(function (d) {
      if (!current || current.id !== id) return;
      bkData = d; updateGroupField(); render();
    }, function () { bkData = null; });
  }
  function sessionsOf() {
    var seen = {}, list = [];
    rows.forEach(function (r) { if (!seen[r.sessionId]) { seen[r.sessionId] = 1; list.push(r); } });
    return list;
  }
  function sessionLabel(r) { return (r.sessionTitle ? r.sessionTitle + ' · ' : '') + EV.day(r.startsAt) + ', ' + EV.time(r.startsAt); }

  function tile(key, n, label, extra) {
    return '<button class="rp-tile' + (filter === key ? ' is-on' : '') + '" type="button" data-filter="' + esc(key) + '" aria-pressed="' + (filter === key) + '">' +
      '<span class="rp-tile-n">' + n + '</span><span class="rp-tile-label">' + esc(label) + '</span>' +
      (extra ? '<span class="rp-tile-extra">' + esc(extra) + '</span>' : '') + '</button>';
  }

  function renderSummary() {
    var list = shown(), c = ATT.counts(list), rate = ATT.rate(list.filter(function (r) { return r.expected; }));
    var many = !session && sessionsOf().length > 1;
    var expected = list.filter(function (r) { return r.expected; });
    var walk = list.filter(function (r) { return !r.expected && attended(r); });
    var people = {}; expected.forEach(function (r) { people[r.workerId] = 1; });
    var html = '<p class="rp-rate">' + (rate.counted
      ? '<strong>Attended ' + rate.attended + ' of ' + rate.counted + ' counted' + (rate.percent != null ? ' (' + rate.percent + '%)' : '') + '</strong>'
      : '<strong>Nothing to count yet</strong>') +
      '<span class="hint">Counted: the people expected. Not counted: ' +
      (A.notCounted || []).map(function (s) { return ATT.info(s).label.toLowerCase(); }).join(', ') +
      (walk.length ? ', and walk-ins' : '') + '.</span></p>';
    html += '<div class="rp-tiles">';
    if (many) {
      var uniq = {}; list.forEach(function (r) { if (attended(r)) uniq[r.workerId] = 1; });
      html += tile('unique', Object.keys(uniq).length, 'Unique attendees', 'people') +
              tile('checkins', list.filter(attended).length, 'Check-ins', 'across ' + sessionsOf().length + ' sessions');
    }
    html += tile('expected', many ? Object.keys(people).length : expected.length, 'Expected', many ? 'people' : '');
    ORDER.forEach(function (s) {
      if (!c[s] && ['present', 'absent', 'excused'].indexOf(s) === -1) return;   // show the main three even at 0
      html += tile(s, c[s] || 0, ATT.info(s).label, many ? 'across sessions' : '');
    });
    if (walk.length) html += tile('walkin', walk.length, 'Walk-ins', 'not invited');
    $('rp-summary').innerHTML = html + '</div>';
  }

  function filtered() {
    var list = shown();
    if (!filter) return list;
    if (filter === 'expected') return list.filter(function (r) { return r.expected; });
    if (filter === 'walkin') return list.filter(function (r) { return !r.expected && attended(r); });
    if (filter === 'checkins') return list.filter(attended);
    if (filter === 'unique') {
      var seen = {};
      return list.filter(function (r) { if (!attended(r) || seen[r.workerId]) return false; seen[r.workerId] = 1; return true; });
    }
    return list.filter(function (r) { return r.status === filter; });
  }
  function filterName() {
    if (!filter) return 'Everyone';
    return { expected: 'Expected', walkin: 'Walk-ins', checkins: 'Check-ins', unique: 'Unique attendees' }[filter] || ATT.info(filter).label;
  }

  function renderPeople() {
    var list = filtered(), many = !session && sessionsOf().length > 1;
    // All sessions together: one line per person per session, so say "entries"
    var byPerson = !many || filter === 'unique';
    $('rp-people-title').textContent = filterName() + ' · ' + plural(list.length, byPerson ? 'person' : 'entry', byPerson ? 'people' : 'entries');
    $('rp-show-all').hidden = !filter;
    $('rp-csv').disabled = !list.length;
    $('rp-print').disabled = !list.length;
    $('rp-people').innerHTML = list.length
      ? '<div class="table-wrap"><table class="rp-table"><caption class="sr-only">' + esc(filterName()) + '</caption><thead><tr><th scope="col">Name</th><th scope="col">Department</th>' +
        (many ? '<th scope="col">Session</th>' : '') + (hasGroups() ? '<th scope="col">Breakout group</th>' : '') + '<th scope="col">Status</th><th scope="col">Checked in</th></tr></thead><tbody>' +
        list.map(function (r) {
          return '<tr><th scope="row">' + esc(r.name) + (r.regNo ? '<span class="rp-reg">' + esc(r.regNo) + '</span>' : '') + '</th>' +
            '<td>' + esc(r.department || '–') + '</td>' + (many ? '<td>' + esc(sessionLabel(r)) + '</td>' : '') +
            (hasGroups() ? '<td>' + esc(groupCell(r) || '–') + '</td>' : '') +
            '<td>' + ATT.pill(r.status) + (r.expected ? '' : ' <span class="rp-walkin">Not invited</span>') + '</td>' +
            '<td>' + (r.checkInAt ? esc(EV.time(r.checkInAt)) + (r.checkOutAt ? '–' + esc(EV.time(r.checkOutAt)) : '') : '–') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<div class="empty-state"><p>Nobody in this list.</p></div>';
  }
  function render() { renderSummary(); renderPeople(); }

  function openReport(id) {
    current = events.filter(function (e) { return e.id === id; })[0];
    if (!current) return;
    session = ''; filter = ''; bkData = null; bgroup = ''; $('rp-group-field').hidden = true;
    $('rp-pick').hidden = true; $('rp-report').hidden = false;
    $('rp-title').textContent = current.title;
    $('rp-volunteers').href = 'volunteer.html?report=' + encodeURIComponent(current.id);   // Step 4.3
    $('rp-sub').textContent = whenText(current) + (current.group ? ' · ' + current.group : '');
    $('rp-summary').innerHTML = '<p class="hint">Loading…</p>'; $('rp-people').innerHTML = '';
    $('rp-title').focus();
    loadReport(id).then(function (list) {
      rows = list;
      var ss = sessionsOf();
      $('rp-session').innerHTML = (ss.length > 1 ? '<option value="">All sessions (' + ss.length + ')</option>' : '') +
        ss.map(function (r) { return '<option value="' + esc(r.sessionId) + '">' + esc(sessionLabel(r)) + '</option>'; }).join('');
      session = ss.length > 1 ? '' : (ss[0] ? ss[0].sessionId : '');
      $('rp-session').closest('.field').hidden = ss.length < 2;
      render();
      loadGroups(id);
    }, function (e) { $('rp-summary').innerHTML = '<div class="empty-state"><p>' + esc(problem(e)) + '</p></div>'; });
  }

  /* ---- Step 3: CSV --------------------------------------------------------------------- */
  // Each cell quoted; a leading = + - @ is made harmless so spreadsheets don't run it
  function cell(v) {
    var s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = '\'' + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function csvText(list) {
    var withGroups = hasGroups();   // Step 4.4: a breakout group column when the sessions in view have groups
    var lines = [(CFG.csvColumns || []).concat(withGroups ? [(window.APP.breakouts || {}).csvColumn || 'Breakout group'] : []).map(cell).join(',')];
    list.forEach(function (r) {
      lines.push([r.name, r.regNo, r.department, r.sessionTitle || EV.day(r.startsAt), EV.day(r.startsAt) + ' ' + EV.time(r.startsAt),
        ATT.info(r.status).label, r.checkInAt ? EV.time(r.checkInAt) : '', r.checkOutAt ? EV.time(r.checkOutAt) : '', r.expected ? 'Yes' : 'No']
        .concat(withGroups ? [groupCell(r)] : []).map(cell).join(','));
    });
    return '\ufeff' + lines.join('\r\n') + '\r\n';
  }
  function download() {
    var list = filtered(), db = Save.client();
    if (!list.length) return;
    var logged = db
      ? db.rpc('log_attendance_export', { p_event: current.id, p_session: session || null, p_rows: list.length }).then(function (r) { if (r.error) throw r.error; })
      : Promise.resolve();
    logged.then(function () {
      var slug = current.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'event';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csvText(list)], { type: 'text/csv;charset=utf-8' }));
      a.download = 'attendance-' + slug + '-' + EV.fromISO(new Date().toISOString()).date + '.csv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      UI.toast(db ? 'CSV saved (' + plural(list.length, 'row', 'rows') + '). The download is recorded in the export log.' : 'CSV saved' + (window.APP.demoMode ? ' (demo only: fictional data, not logged).' : '.'));
    }, function (e) { UI.toast('Couldn’t download: ' + problem(e)); });
  }

  /* ---- Print (Step 3.8): logged first, then the branded print layout ------------------ */
  function printReport() {
    var list = filtered();
    if (!list.length || !window.RPRINT) return;
    var ss = sessionsOf(), one = session && ss.filter(function (r) { return r.sessionId === session; })[0];
    window.RPRINT.print({
      report: 'attendance_event', title: 'Attendance: ' + current.title, rows: list.length,
      filters: [['When', whenText(current)], ['Session', one ? sessionLabel(one) : (ss.length > 1 ? 'All sessions (' + ss.length + ')' : 'The only session')],
        ['List', filterName() + ' (' + plural(list.length, 'row', 'rows') + ')']].concat(current.group ? [['Group', current.group]] : [])
        .concat(bgroup ? [['Breakout group', $('rp-group').selectedOptions[0].textContent]] : []),
      log: { event: current.id, session: session || null, view: filter || 'everyone' }
    }).catch(function (e) { UI.toast('Couldn’t print: ' + problem(e)); });
  }

  /* ---- Wiring ---------------------------------------------------------------------------- */
  var today = EV.fromISO(new Date().toISOString()).date;
  $('rp-to').value = today;
  $('rp-from').value = EV.addDays(today, -(CFG.daysBack || 90));
  $('rp-dates').addEventListener('submit', function (e) { e.preventDefault(); showEvents(); });
  $('rp-list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (b) openReport(b.getAttribute('data-act').split('|')[1]);
  });
  $('rp-back').addEventListener('click', function () {
    var id = current && current.id;
    $('rp-report').hidden = true; $('rp-pick').hidden = false;
    var b = $('rp-list').querySelector('[data-act="open|' + id + '"]'); if (b) b.focus();
  });
  $('rp-session').addEventListener('change', function () { session = this.value; filter = ''; bgroup = ''; updateGroupField(); render(); });
  $('rp-group').addEventListener('change', function () { bgroup = this.value; filter = ''; render(); });
  $('rp-summary').addEventListener('click', function (e) {
    var t = e.target.closest('[data-filter]'); if (!t) return;
    var k = t.getAttribute('data-filter');
    filter = filter === k ? '' : k;
    render();
    var again = $('rp-summary').querySelector('[data-filter="' + k + '"]'); if (again) again.focus();
  });
  $('rp-show-all').addEventListener('click', function () { filter = ''; render(); $('rp-people-title').focus(); });
  $('rp-csv').addEventListener('click', download);
  $('rp-print').addEventListener('click', printReport);
  $('rp-people-title').setAttribute('tabindex', '-1');
  showEvents();
})();
