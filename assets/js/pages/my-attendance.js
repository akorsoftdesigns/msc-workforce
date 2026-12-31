/* ==========================================================================
   MSC Workforce — My Attendance (my-attendance.html), Step 2.6
   The signed-in worker's own attendance: a summary for the chosen period,
   anything they've been excused from in advance, and each session with its
   status. Connected: public.my_attendance() (the database works out each
   status and returns only this worker's own rows). Demo: the same rules,
   worked out in assets/js/attendance.js.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, ATT = window.ATT, CHART = window.CHART, Save = window.MSCSave;
  if (!M || !EV || !ATT || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, esc = M.esc, icon = window.icon;
  var MONTHS = (APP.attendance && APP.attendance.historyMonths) || 12;
  var $ = function (id) { return document.getElementById(id); };
  var period = $('ma-period'), statusSel = $('ma-status'), summary = $('ma-summary');
  var list = $('ma-list'), count = $('ma-count'), ahead = $('ma-ahead'), aheadCard = $('ma-ahead-card');
  var rows = [];

  function db() { return Save && Save.client ? Save.client() : null; }

  /* Rows: { sessionId, eventTitle, sessionTitle, startsAt, endsAt, format, location, status, checkInAt, checkOutAt, reason } */
  function demoRows() {
    var me = DEMO.currentWorker || {}, now = Date.now(), from = new Date(); from.setMonth(from.getMonth() - MONTHS);
    var out = [];
    (DEMO.events || []).forEach(function (e) {
      if (e.status !== 'scheduled') return;
      (e.sessions || []).forEach(function (s) {
        var start = new Date(s.startsAt).getTime(), r = ATT.record(s.id, me.id), m = ATT.markOf(s.id, me.id);
        var past = start <= now && start > from.getTime() && (r || m || ATT.expected(e, s, me));
        if (!past && !(start > now && m)) return;
        out.push({ sessionId: s.id, eventTitle: e.title, sessionTitle: s.title || '', startsAt: s.startsAt, endsAt: s.endsAt,
          format: e.format, location: e.location || '', status: ATT.statusOf(e, s, me),
          checkInAt: r ? r.checkInAt : '', checkOutAt: r ? r.checkOutAt || '' : '', reason: m ? m.reason : '' });
      });
    });
    return out.sort(function (a, b) { return new Date(b.startsAt) - new Date(a.startsAt); });
  }
  function load() {
    var client = db();
    if (!client) return Promise.resolve(demoRows());
    return client.rpc('my_attendance').then(function (r) {
      if (r.error) throw new Error(/fetch|network/i.test(r.error.message || '') ? 'No connection. Check the internet and try again.' : r.error.message);
      return (r.data || []).map(function (x) {
        return { sessionId: x.session_id, eventTitle: x.event_title, sessionTitle: x.session_title || '', startsAt: x.starts_at, endsAt: x.ends_at,
          format: x.format, location: x.location || '', status: x.status, checkInAt: x.check_in_at || '', checkOutAt: x.check_out_at || '', reason: x.reason || '' };
      });
    });
  }

  /* ---- Drawing --------------------------------------------------------------- */
  function itemHTML(r) {
    var title = r.eventTitle + (r.sessionTitle ? ' · ' + r.sessionTitle : '');
    var place = r.format === 'virtual' ? 'Online' : (r.location || '') + (r.format === 'hybrid' ? ' and online' : '');
    var detail = [];
    if (r.checkInAt) detail.push('Checked in at ' + EV.time(r.checkInAt));
    if (r.checkOutAt) detail.push('checked out at ' + EV.time(r.checkOutAt));
    if (r.status === 'pending_verification') detail.push('The organiser will confirm whether you joined');
    return '<li class="att-item"><div class="att-main">' +
        '<p class="att-title">' + esc(title) + '</p>' +
        '<p class="att-sub">' + icon('calendar') + ' ' + esc(EV.day(r.startsAt) + ' · ' + EV.time(r.startsAt) + '–' + EV.time(r.endsAt) + (place ? ' · ' + place : '')) + '</p>' +
        (detail.length ? '<p class="att-sub">' + esc(detail.join(', ')) + '.</p>' : '') +
        (r.reason ? '<p class="att-reason"><span class="sr-only">Reason: </span>“' + esc(r.reason) + '”</p>' : '') +
      '</div>' + ATT.pill(r.status) + '</li>';
  }
  function inPeriod() {
    var from = new Date(); from.setMonth(from.getMonth() - (+period.value || MONTHS));
    var now = Date.now();
    return rows.filter(function (r) { var t = new Date(r.startsAt).getTime(); return t <= now && t > from.getTime(); });
  }
  function drawSummary(past) {
    if (!past.length) { summary.innerHTML = '<p class="att-rate">No sessions to count yet.</p>'; return; }
    var rate = ATT.rate(past), months = [], now = new Date();
    for (var i = Math.min(+period.value, 12) - 1; i >= 0; i--) months.push(new Date(now.getFullYear(), now.getMonth() - i, 1));
    summary.innerHTML = CHART.donut('ma-pie', { big: rate.percent == null ? '–' : rate.percent + '%', small: rate.attended + ' of ' + rate.counted, parts: CHART.attendanceParts(past) }) +
      '<h3 class="card-title page-section">Each month</h3>' + CHART.columns('ma-cols', months.map(function (d) {
        var r = ATT.rate(past.filter(function (x) { var t = new Date(x.startsAt); return t.getMonth() === d.getMonth() && t.getFullYear() === d.getFullYear(); }));
        return { label: d.toLocaleDateString('en-US', { month: 'short' }), long: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), value: r.percent, shown: r.percent + '%', note: r.percent == null ? 'Nothing counted' : r.attended + ' of ' + r.counted + ' (' + r.percent + '%)' };
      }), { top: 100 });
  }
  function draw() {
    var past = inPeriod(), want = statusSel.value;
    drawSummary(past);
    var shown = want ? past.filter(function (r) { return r.status === want; }) : past;
    count.textContent = shown.length + ' session' + (shown.length === 1 ? '' : 's') + (want ? ' marked ' + ATT.info(want).label.toLowerCase() : '') + '.';
    list.innerHTML = shown.length ? shown.map(itemHTML).join('')
      : '<li class="empty-state">' + icon('calendar-check') + '<p>No sessions to show for this period.</p></li>';
    var future = rows.filter(function (r) { return new Date(r.startsAt).getTime() > Date.now(); }).reverse();
    aheadCard.hidden = !future.length;
    ahead.innerHTML = future.map(itemHTML).join('');
  }
  function fillStatusFilter() {
    var st = APP.attendance.statuses;
    statusSel.innerHTML = '<option value="">All statuses</option>' + Object.keys(st).filter(function (k) { return k !== 'awaiting'; })
      .map(function (k) { return '<option value="' + esc(k) + '">' + esc(st[k].label) + '</option>'; }).join('');
  }

  fillStatusFilter();
  period.addEventListener('change', draw);
  statusSel.addEventListener('change', draw);
  summary.innerHTML = '<p class="hint">Loading…</p>';
  load().then(function (r) { rows = r; draw(); }).catch(function (err) {
    summary.innerHTML = '<p class="field-error" role="alert">' + esc(err.message) + '</p>';
    list.innerHTML = '';
  });
})();
