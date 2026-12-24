/* ==========================================================================
   MSC Workforce — Calendar (calendar.html), Step 2.7
   The meetings and events the signed-in person can see (those they're
   invited to, and those they organise), by month, week, day or as an agenda.
   Filters: department, team, ministry, category, "only events I'm invited
   to", and cancelled events. Each event opens its details, with "Add to my
   calendar" (assets/js/ics.js).
   Connected: the database already sends only the events this person may see
   (Step 2.2); this page only arranges them. Demo: the same rule from the
   fictional data. Dates and times are in the church's time zone (APP.timeZone).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, WF = window.WF, UI = window.MSCAdmin, ICS = window.ICS;
  if (!M || !EV || !WF || !UI || !ICS || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, esc = M.esc, icon = window.icon;
  var T = APP.events || {}, S = T.statuses || {}, F = T.formats || {};
  var CAL = APP.calendar || {};
  var AGENDA_DAYS = CAL.agendaDays || 31, PER_CELL = CAL.monthItemsPerDay || 3;
  var $ = function (id) { return document.getElementById(id); };
  var body = $('cal-body'), title = $('cal-title'), count = $('cal-count');
  var sel = { dept: $('cal-dept'), team: $('cal-team'), ministry: $('cal-ministry'), cat: $('cal-cat') };
  var mine = $('cal-mine'), showCancelled = $('cal-cancelled');
  var me = DEMO.currentWorker || {}, role = M.role;

  function today() { return EV.fromISO(new Date().toISOString()).date; }
  var state = { view: window.innerWidth < 640 ? 'agenda' : 'month', date: today() };

  /* ---- Which events ------------------------------------------------------------ */
  function manages(e) { return EV.canManage(role, e.departmentId, e.teamId) || (!!e.organiserId && e.organiserId === me.id); }
  function visible(e) { return e.status === 'draft' ? manages(e) : (EV.invitedToMe(e) || manages(e)); }
  function inAudience(e, kind, id) { return EV.audience(e).some(function (p) { return p.kind === kind && p.refId === id; }); }
  function deptOf(e) { if (e.teamId) { var t = EV.team(e.teamId); return t ? t.department.id : ''; } return e.departmentId || ''; }
  function passes(e) {
    if (!visible(e)) return false;
    if (e.status === 'cancelled' && !showCancelled.checked) return false;
    if (mine.checked && !EV.invitedToMe(e)) return false;
    var d = sel.dept.value, t = sel.team.value, m = sel.ministry.value, c = sel.cat.value;
    if (d && deptOf(e) !== d && !inAudience(e, 'department', d)) return false;
    if (t && e.teamId !== t && !inAudience(e, 'team', t)) return false;
    if (m && !inAudience(e, 'ministry', m)) return false;
    if (c && e.categoryId !== c) return false;
    return true;
  }
  /** One item per session: { e, s, date: 'YYYY-MM-DD' } (by its start, in the church's zone) */
  function items() {
    var out = [];
    (DEMO.events || []).filter(passes).forEach(function (e) {
      EV.sessions(e).forEach(function (s) { out.push({ e: e, s: s, date: EV.fromISO(s.startsAt).date }); });
    });
    return out.sort(function (a, b) { return new Date(a.s.startsAt) - new Date(b.s.startsAt); });
  }
  function byDate(list) { var m = {}; list.forEach(function (it) { (m[it.date] = m[it.date] || []).push(it); }); return m; }

  /* ---- Dates ---------------------------------------------------------------------- */
  var shortDay = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function monday(d) { return EV.addDays(d, 1 - EV.isoDowOf(d)); }
  function monthStart(d) { return d.slice(0, 8) + '01'; }
  function addMonths(d, n) {
    var y = +d.slice(0, 4), m = +d.slice(5, 7) - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + '-' + (m < 9 ? '0' : '') + (m + 1) + '-01';
  }
  function longDay(d) { return EV.day(d + 'T12:00:00Z'); }
  function shortDate(d) { return (+d.slice(8)) + ' ' + EV.MONTHS[+d.slice(5, 7) - 1].slice(0, 3); }
  function range() {
    var v = state.view, d = state.date;
    if (v === 'month') { var a = monthStart(d); return { from: a, to: EV.addDays(addMonths(a, 1), -1) }; }
    if (v === 'week') { var w = monday(d); return { from: w, to: EV.addDays(w, 6) }; }
    if (v === 'day') return { from: d, to: d };
    return { from: d, to: EV.addDays(d, AGENDA_DAYS - 1) };
  }
  function heading() {
    var v = state.view, r = range(), d = state.date;
    if (v === 'month') return EV.MONTHS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4);
    if (v === 'day') return longDay(d);
    var y1 = r.from.slice(0, 4), y2 = r.to.slice(0, 4);
    return shortDate(r.from) + (y1 !== y2 ? ' ' + y1 : '') + ' to ' + shortDate(r.to) + ' ' + y2;
  }
  function move(n) {
    var v = state.view;
    state.date = v === 'month' ? addMonths(state.date, n) : EV.addDays(state.date, n * (v === 'week' ? 7 : v === 'day' ? 1 : AGENDA_DAYS));
    draw();
  }

  /* ---- Pieces ----------------------------------------------------------------------- */
  function label(it) {
    var st = EV.status(it.e);
    return (st === 'cancelled' ? (S.cancelled || 'Cancelled') + ': ' : st === 'draft' ? (S.draft || 'Draft') + ': ' : '') +
      it.e.title + (it.s.title ? ' · ' + it.s.title : '');
  }
  function chip(it) {
    var st = EV.status(it.e);
    return '<button type="button" class="cal-chip' + (st === 'cancelled' ? ' is-cancelled' : st === 'draft' ? ' is-draft' : '') + '" title="' + esc(EV.time(it.s.startsAt) + ' ' + label(it)) + '" data-act="open|' + esc(it.s.id) + '">' +
      '<span class="cal-chip-time">' + esc(EV.time(it.s.startsAt)) + '</span> <span class="cal-chip-title">' + esc(label(it)) + '</span></button>';
  }
  function place(e) { return e.format === 'virtual' ? (F.virtual || 'Online') : (e.location || '') + (e.format === 'hybrid' ? ', or online' : ''); }
  function row(it) {
    var st = EV.status(it.e);
    return '<li class="cal-item' + (st === 'cancelled' ? ' is-cancelled' : '') + '">' +
      '<span class="cal-item-time">' + esc(EV.time(it.s.startsAt)) + '–' + esc(EV.time(it.s.endsAt)) + '</span>' +
      '<div class="cal-item-main"><button type="button" class="cal-link" data-act="open|' + esc(it.s.id) + '">' + esc(label(it)) + '</button>' +
      '<p class="cal-item-meta">' + icon(it.e.format === 'virtual' ? 'video' : 'map-pin') + ' ' + esc(place(it.e)) + ' · ' + esc(EV.groupName(it.e)) + '</p></div></li>';
  }
  function dayList(list, emptyText) {
    return list.length ? '<ul class="cal-items" role="list">' + list.map(row).join('') + '</ul>' : '<p class="cal-empty">' + esc(emptyText) + '</p>';
  }

  /* ---- Views -------------------------------------------------------------------------- */
  function monthView(map) {
    var start = monthStart(state.date), month = start.slice(0, 7), first = monday(start), t = today();
    var last = EV.addDays(addMonths(start, 1), -1), weeks = Math.ceil((EV.dayDiff(first, last) + 1) / 7);
    var html = '<table class="cal-month"><caption class="sr-only">' + esc(heading()) + '</caption><thead><tr>' +
      shortDay.map(function (d, i) { return '<th scope="col"><abbr title="' + EV.DAYS[i] + '">' + d + '</abbr></th>'; }).join('') + '</tr></thead><tbody>';
    for (var w = 0; w < weeks; w++) {
      html += '<tr>';
      for (var i = 0; i < 7; i++) {
        var d = EV.addDays(first, w * 7 + i), list = map[d] || [], cls = [];
        if (d.slice(0, 7) !== month) cls.push('is-other');
        if (d === t) cls.push('is-today');
        html += '<td class="' + cls.join(' ') + '"><button type="button" class="cal-daynum" data-act="day|' + d + '" aria-label="' +
            esc(longDay(d) + (d === t ? ', today' : '') + ': ' + (list.length ? list.length + (list.length === 1 ? ' session' : ' sessions') : 'nothing')) + '">' + (+d.slice(8)) + '</button>' +
          (list.length ? '<span class="cal-dots" aria-hidden="true">' + list.slice(0, 4).map(function () { return '<i></i>'; }).join('') + '</span>' : '') +
          '<div class="cal-chips">' + list.slice(0, PER_CELL).map(chip).join('') +
          (list.length > PER_CELL ? '<button type="button" class="cal-more" data-act="day|' + d + '">+' + (list.length - PER_CELL) + ' more</button>' : '') + '</div></td>';
      }
      html += '</tr>';
    }
    return html + '</tbody></table><p class="hint cal-month-hint">On a phone, tap a date to see what’s on.</p>';
  }
  function weekView(map) {
    var first = monday(state.date), t = today(), html = '<div class="cal-week">';
    for (var i = 0; i < 7; i++) {
      var d = EV.addDays(first, i);
      html += '<section class="cal-weekday' + (d === t ? ' is-today' : '') + '" aria-label="' + esc(longDay(d)) + '">' +
        '<h3 class="cal-day-head"><button type="button" class="cal-link" data-act="day|' + d + '">' + esc(longDay(d)) + '</button>' + (d === t ? ' <span class="pill">Today</span>' : '') + '</h3>' +
        dayList(map[d] || [], 'Nothing on.') + '</section>';
    }
    return html + '</div>';
  }
  function dayView(map) {
    return (state.date === today() ? '<p class="pill">Today</p>' : '') + dayList(map[state.date] || [], 'Nothing on this day.');
  }
  function agendaView(map) {
    var r = range(), days = Object.keys(map).filter(function (d) { return d >= r.from && d <= r.to; }).sort();
    if (!days.length) return '<p class="cal-empty">Nothing on in these ' + AGENDA_DAYS + ' days.</p>';
    return days.map(function (d) {
      return '<section class="cal-agenda-day"><h3 class="cal-day-head">' + esc(longDay(d)) + (d === today() ? ' <span class="pill">Today</span>' : '') + '</h3>' + dayList(map[d], '') + '</section>';
    }).join('');
  }

  function draw() {
    var r = range(), all = items(), shown = all.filter(function (it) { return it.date >= r.from && it.date <= r.to; });
    var map = byDate(shown);
    title.textContent = heading();
    document.querySelectorAll('[data-view]').forEach(function (b) {
      var on = b.getAttribute('data-view') === state.view;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.className = 'btn btn-sm ' + (on ? 'btn-primary' : 'btn-outline');
    });
    var unit = { month: 'month', week: 'week', day: 'day', agenda: AGENDA_DAYS + ' days' }[state.view];
    $('cal-prev-label').textContent = 'Previous ' + unit;
    $('cal-next-label').textContent = 'Next ' + unit;
    count.textContent = shown.length + (shown.length === 1 ? ' session' : ' sessions') + ' in this ' + (state.view === 'agenda' ? 'period' : unit) + '.';
    body.innerHTML = { month: monthView, week: weekView, day: dayView, agenda: agendaView }[state.view](map);
    var n = ['dept', 'team', 'ministry', 'cat'].filter(function (k) { return sel[k].value; }).length + (mine.checked ? 1 : 0) + (showCancelled.checked ? 1 : 0);
    $('cal-filter-count').textContent = n ? '(' + n + ' on)' : '';
  }

  /* ---- Event details ------------------------------------------------------------------- */
  function openEvent(sessionId) {
    var e = (DEMO.events || []).filter(function (x) { return (x.sessions || []).some(function (s) { return s.id === sessionId; }); })[0];
    if (!e) return;
    var st = EV.status(e), cat = EV.category(e.categoryId), list = EV.sessions(e);
    var pills = st === 'cancelled' ? '<span class="pill status-pill status-suspended">' + esc(S.cancelled || 'Cancelled') + '</span>'
      : st === 'in_progress' ? '<span class="pill status-pill status-active">' + esc(S.in_progress || 'In progress') + '</span>'
      : st === 'draft' ? '<span class="pill status-pill status-pending">' + esc(S.draft || 'Draft') + '</span>' : '';
    var live = st === 'upcoming' || st === 'in_progress';
    var html = (pills ? '<p>' + pills + '</p>' : '') +
      '<p class="meeting-meta">' + icon('calendar') + ' ' + esc(EV.when(e)) + '</p>' +
      (list.length > 1 ? '<ul class="cal-sessions">' + list.map(function (s) {
        return '<li>' + (s.title ? '<strong>' + esc(s.title) + '</strong>: ' : '') + esc(EV.day(s.startsAt) + ', ' + EV.time(s.startsAt) + '–' + EV.time(s.endsAt)) + '</li>';
      }).join('') + '</ul>' : '') +
      '<p class="meeting-meta">' + icon(e.format === 'virtual' ? 'video' : 'map-pin') + ' ' + esc(place(e)) + '</p>' +
      '<p class="meeting-meta">' + icon('users') + ' ' + esc(EV.groupName(e)) + (cat ? ' · ' + esc(cat.name) : '') + '</p>' +
      (e.seriesId ? '<p class="meeting-meta">' + icon('calendar-check') + ' ' + esc(EV.repeatsText(e)) + '</p>' : '') +
      (e.description ? '<p class="meeting-desc">' + esc(e.description) + '</p>' : '') +
      (st === 'cancelled' && e.cancelReason ? '<p class="meeting-meta">Reason: ' + esc(e.cancelReason) + '</p>' : '') +
      '<div class="cal-detail-actions">' +
        (st !== 'cancelled' && st !== 'draft' ? '<button class="btn btn-outline btn-sm" type="button" data-ics="' + esc(e.id) + '">' + icon('calendar') + ' Add to my calendar</button>' : '') +
        (live && e.format !== 'in_person' && /^https:\/\//.test(e.virtualLink || '')
          ? '<a class="btn btn-outline btn-sm" href="' + esc(e.virtualLink) + '" target="_blank" rel="noopener noreferrer">' + icon('video') + ' Join online<span class="sr-only"> (opens in a new tab)</span></a>' : '') +
        (EV.invitedToMe(e) && EV.canReply(e) ? '<a class="btn btn-outline btn-sm" href="meetings.html">' + icon('calendar-check') + ' Reply on Meetings</a>' : '') +
        (EV.canManage(role, e.departmentId, e.teamId) ? '<a class="btn btn-outline btn-sm" href="events.html">' + icon('ticket') + ' Manage on Events</a>' : '') +
      '</div>' +
      (st !== 'cancelled' && st !== 'draft' ? '<p class="hint">“Add to my calendar” saves a calendar file (.ics) with this event’s details. Open it to add the event to your phone or computer calendar. Nothing about you is in it. If the event changes, add it again.</p>' : '');
    var box = UI.show({ title: e.title, html: html });
    var b = box && box.querySelector('[data-ics]');
    if (b) b.addEventListener('click', function () { ICS.download(e); UI.toast('Calendar file saved: open it to add the event.'); });
  }

  /* ---- Filters ------------------------------------------------------------------------- */
  function options(selEl, list, allText) {
    var keep = selEl.value;
    selEl.innerHTML = '<option value="">' + esc(allText) + '</option>' + list.map(function (o) {
      return '<option value="' + esc(o.value) + '">' + esc(o.label) + '</option>';
    }).join('');
    if (list.some(function (o) { return o.value === keep; })) selEl.value = keep;
  }
  function active(x) { return x.active !== false; }
  function fillTeams() {
    var d = sel.dept.value, out = [];
    (DEMO.departments || []).filter(active).forEach(function (dep) {
      if (d && dep.id !== d) return;
      (dep.teams || []).filter(active).forEach(function (t) { out.push({ value: t.id, label: t.name + (d ? '' : ' (' + dep.name + ')') }); });
    });
    options(sel.team, out, 'All teams');
  }
  function fillFilters() {
    options(sel.dept, (DEMO.departments || []).filter(active).map(function (d) { return { value: d.id, label: d.name }; }), 'All departments');
    fillTeams();
    options(sel.ministry, (DEMO.ministries || []).filter(active).map(function (m) { return { value: m.id, label: m.name }; }), 'All ministries');
    options(sel.cat, (DEMO.eventCategories || []).filter(active).map(function (c) { return { value: c.id, label: c.name }; }), 'All categories');
  }

  /* ---- Wiring ---------------------------------------------------------------------------- */
  body.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    var p = b.getAttribute('data-act').split('|');
    if (p[0] === 'open') openEvent(p[1]);
    if (p[0] === 'day') { state.view = 'day'; state.date = p[1]; draw(); title.focus(); }
  });
  document.querySelectorAll('[data-view]').forEach(function (b) {
    b.addEventListener('click', function () { state.view = b.getAttribute('data-view'); draw(); });
  });
  $('cal-prev').addEventListener('click', function () { move(-1); });
  $('cal-next').addEventListener('click', function () { move(1); });
  $('cal-today').addEventListener('click', function () { state.date = today(); draw(); });
  sel.dept.addEventListener('change', function () { fillTeams(); draw(); });
  [sel.team, sel.ministry, sel.cat, mine, showCancelled].forEach(function (x) { x.addEventListener('change', draw); });
  $('cal-clear').addEventListener('click', function () {
    ['dept', 'ministry', 'cat'].forEach(function (k) { sel[k].value = ''; });
    fillTeams(); sel.team.value = ''; mine.checked = false; showCancelled.checked = false; draw();
  });
  title.setAttribute('tabindex', '-1');

  fillFilters();
  draw();
})();
