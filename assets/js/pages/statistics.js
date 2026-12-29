/* ==========================================================================
   MSC Workforce — Statistics (statistics.html), Step 3.7
   Counts the rows from STX.load() (assets/js/statistics.js) and shows:
     Workers         active (each person once), serving in more than one
                     department, and each other status
     Attendance      rate per month (attended of counted), as My Attendance
     New workers     per month (approved, or joined the department)
     Duty coverage   places needed, filled and empty in the coming days
     Action items    open and overdue
     Professions     active workers by profession category
   Every figure is a button that opens the list it counts (MSCAdmin.show).
   statistics.html?d=<id> opens one department; ?d=all the whole church.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, STX = window.STX, UI = window.MSCAdmin;
  if (!M || !STX || !UI || M.denied) return;
  var APP = window.APP, esc = M.esc;
  var CFG = APP.statistics || {}, STATUS = APP.workerStatus || {};
  var $ = function (id) { return document.getElementById(id); };
  var lists = {}, data = null, lastButton = '';
  var qs = new URLSearchParams(location.search);
  var wanted = qs.get('d') || '';
  var months = CFG.months || 6;

  /* ---- Small helpers --------------------------------------------------------- */
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function problem(err) {
    var m = (err && err.message) || '';
    return /fetch|network/i.test(m) ? 'No connection. Check the internet and try again.' : (m || 'Something went wrong. Try again.');
  }
  function when(ts) {
    return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: APP.timeZone || undefined })
      .format(new Date(ts));
  }
  function day(d) {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
  }
  /** Keep a list for a figure; the figure's button opens it */
  function keep(key, title, intro, html) { lists[key] = { title: title, intro: intro, html: html }; return key; }
  function tile(key, label, value, note) {
    return '<button type="button" class="stat stat-link stx-tile" data-list="' + esc(key) + '">' +
      '<span class="stat-label">' + esc(label) + '</span><span class="stat-value">' + value + '</span>' +
      (note ? '<span class="stat-note">' + esc(note) + '</span>' : '') + '</button>';
  }
  function bar(key, label, numHTML, width, srLabel) {
    return '<li class="funnel-step"><div class="funnel-head">' +
      '<button type="button" class="stx-bar-link" data-list="' + esc(key) + '">' + esc(label) +
      (srLabel ? '<span class="sr-only"> ' + esc(srLabel) + '</span>' : '') + '</button>' +
      '<span class="funnel-num">' + numHTML + '</span></div>' +
      '<div class="funnel-bar" aria-hidden="true"><span style="width:' + Math.max(0, Math.min(100, width)) + '%"></span></div></li>';
  }
  function empty(text) { return '<p class="hint">' + esc(text) + '</p>'; }

  /* ---- Lists ------------------------------------------------------------------- */
  function people(rows) {
    if (!rows.length) return empty('Nobody.');
    return '<ul class="stx-list" role="list">' + rows.map(function (w) {
      var bits = [w.department, STATUS[w.status] || w.status];
      if (w.places > 1) bits.push(plural(w.places, 'department', 'departments'));
      return '<li><a href="directory.html?w=' + encodeURIComponent(w.id) + '">' + esc(w.name) + '</a>' +
        '<span class="stx-meta">' + esc(bits.filter(Boolean).join(' · ')) + '</span></li>';
    }).join('') + '</ul>';
  }
  function sessions(rows) {
    if (!rows.length) return empty('No sessions were counted in this month.');
    return '<ul class="stx-list" role="list">' + rows.map(function (s) {
      var r = STX.rate([s]), extra = [];
      if (s.excused) extra.push(s.excused + ' excused');
      if (s.pending) extra.push(s.pending + ' to be confirmed');
      return '<li><strong>' + esc(s.title) + '</strong><span class="stx-meta">' + esc(when(s.startsAt)) + '</span>' +
        '<span>Attended ' + r.attended + ' of ' + r.counted + ' counted' + (r.percent == null ? '' : ' (' + r.percent + '%)') +
        (extra.length ? ' · ' + esc(extra.join(', ')) : '') + '</span></li>';
    }).join('') + '</ul><p class="hint">Each person’s status is on the <a href="reports.html">Reports</a> page.</p>';
  }
  function positions(rows) {
    if (!rows.length) return empty('No duty places in this period.');
    return '<ul class="stx-list" role="list">' + rows.map(function (p) {
      var gap = Math.max(0, p.needed - p.filled);
      return '<li><strong>' + esc(p.position) + '</strong>' +
        '<span class="stx-meta">' + esc(p.event + ', ' + when(p.startsAt)) + ' · ' + esc(p.department + (p.team ? ', ' + p.team : '')) +
        (p.published ? '' : ' · draft') + '</span>' +
        '<span>' + Math.min(p.filled, p.needed) + ' of ' + p.needed + ' filled' + (gap ? ' · <span class="is-warn">' + plural(gap, 'empty place', 'empty places') + '</span>' : '') +
        ' · <a href="duties.html?r=' + encodeURIComponent(p.rosterId) + '">Open the roster<span class="sr-only"> for ' + esc(p.position) + '</span></a></span></li>';
    }).join('') + '</ul>';
  }
  function actions(rows) {
    if (!rows.length) return empty('No open action items.');
    return '<ul class="stx-list" role="list">' + rows.map(function (a) {
      return '<li><strong>' + esc(a.description || 'An action item from a meeting you can’t open') + '</strong>' +
        '<span class="stx-meta">' + esc(a.assignee) + ' · ' + esc(a.event) + '</span>' +
        '<span>' + (a.dueOn ? (a.overdue ? '<span class="is-warn">Overdue: was due ' + esc(day(a.dueOn)) + '</span>' : 'Due ' + esc(day(a.dueOn))) : 'No due date') +
        (a.description ? ' · <a href="meeting-notes.html?e=' + encodeURIComponent(a.eventId) + '#actions">Open the meeting notes</a>' : '') + '</span></li>';
    }).join('') + '</ul>';
  }

  /* ---- Drawing ----------------------------------------------------------------- */
  function draw() {
    lists = {};
    var whole = !data.department;
    var deptName = whole ? 'the whole church' : ((data.departments.filter(function (d) { return d.id === data.department; })[0] || {}).name || 'this department');
    var where = whole ? '' : ' in ' + deptName;

    // Workers
    var W = data.workers, active = W.filter(function (w) { return w.status === 'active'; });
    var multi = active.filter(function (w) { return w.places > 1; });
    var html = tile(keep('active', 'Active workers' + where, 'Each approved, active person once.', people(active)),
      'Active workers', active.length, 'Each person counted once') +
      tile(keep('multi', 'Serving in more than one department' + where, 'Active workers who belong to two or more departments.', people(multi)),
        'Serving in more than one department', multi.length, active.length ? Math.round(100 * multi.length / active.length) + '% of active workers' : '');
    ['on_leave', 'suspended', 'inactive', 'former'].forEach(function (s) {
      var rows = W.filter(function (w) { return w.status === s; });
      html += tile(keep('status-' + s, (STATUS[s] || s) + where, '', people(rows)), STATUS[s] || s, rows.length);
    });
    $('stx-people').innerHTML = html;

    // Attendance over time
    var all = STX.rate(data.attendance);
    $('stx-att-hint').textContent = data.attendance.length
      ? 'Overall: ' + (all.percent == null ? 'nothing counted yet' : all.percent + '% attended') + ' (' + all.attended + ' of ' + all.counted + ' counted) across ' + plural(data.attendance.length, 'session', 'sessions') + '.'
      : 'No sessions have been counted in these months yet.';
    $('stx-att').innerHTML = data.months.map(function (m) {
      var rows = data.attendance.filter(function (s) { return s.month === m; }), r = STX.rate(rows), label = STX.monthLabel(m);
      var num = r.percent == null ? '<span class="funnel-pct">No sessions counted</span>'
        : r.percent + '% <span class="funnel-pct">(' + r.attended + ' of ' + r.counted + ')</span>';
      return bar(keep('att-' + m, 'Attendance in ' + label + where, plural(rows.length, 'session', 'sessions') + ' counted.', sessions(rows)),
        label, num, r.percent || 0, 'attendance, ' + plural(rows.length, 'session', 'sessions'));
    }).join('');

    // New workers per month
    $('stx-new-hint').textContent = whole ? 'Counted in the month each worker was approved.' : 'Counted in the month each person joined ' + deptName + '.';
    var perMonth = data.months.map(function (m) { return W.filter(function (w) { return String(w.joined || '').slice(0, 7) === m; }); });
    var top = Math.max.apply(null, perMonth.map(function (r) { return r.length; }).concat([1]));
    $('stx-new').innerHTML = data.months.map(function (m, i) {
      var label = STX.monthLabel(m), rows = perMonth[i];
      return bar(keep('new-' + m, 'New in ' + label + where, '', people(rows)), label, String(rows.length), Math.round(100 * rows.length / top), 'new workers');
    }).join('');

    // Duty coverage
    var D = data.duties, needed = 0, filled = 0;
    D.forEach(function (p) { needed += p.needed; filled += Math.min(p.filled, p.needed); });
    var gaps = D.filter(function (p) { return p.filled < p.needed; });
    var rosters = {}; D.forEach(function (p) { rosters[p.rosterId] = true; });
    $('stx-duty-hint').textContent = 'Duty rosters for sessions in the next ' + (CFG.dutyDaysAhead || 28) + ' days: ' + plural(Object.keys(rosters).length, 'roster', 'rosters') + ', draft and published.';
    $('stx-duty').innerHTML =
      tile(keep('duty-all', 'Duty places' + where, 'Every position on the coming rosters.', positions(D)), 'Places needed', needed, plural(D.length, 'position', 'positions')) +
      tile(keep('duty-filled', 'Filled duty places' + where, '', positions(D.filter(function (p) { return p.filled > 0; }))), 'Places filled', filled,
        needed ? Math.round(100 * filled / needed) + '% covered' : '') +
      tile(keep('duty-gaps', 'Empty duty places' + where, 'Positions that still need someone.', positions(gaps)), 'Empty places', needed - filled,
        plural(gaps.length, 'position needs', 'positions need') + ' someone');

    // Action items
    var A = data.actions, late = A.filter(function (a) { return a.overdue; });
    $('stx-act').innerHTML =
      tile(keep('act-open', 'Open action items' + where, 'Held by the people counted here.', actions(A)), 'Open action items', A.length) +
      tile(keep('act-late', 'Overdue action items' + where, 'The due date has passed.', actions(late)), 'Overdue', late.length, late.length ? 'Need a reminder' : '');

    // Profession categories (active workers)
    var cats = {};
    active.forEach(function (w) { var c = w.professionCategory || CFG.noCategory || 'Not given'; (cats[c] = cats[c] || []).push(w); });
    var names = Object.keys(cats).sort(function (a, b) { return cats[b].length - cats[a].length || a.localeCompare(b); });
    var most = names.length ? cats[names[0]].length : 1;
    $('stx-prof').innerHTML = names.length ? names.map(function (c, i) {
      var n = cats[c].length;
      return bar(keep('prof-' + i, c + where, 'Active workers in this category.', people(cats[c])), c,
        n + ' <span class="funnel-pct">(' + Math.round(100 * n / active.length) + '%)</span>', Math.round(100 * n / most), 'workers');
    }).join('') : '<li>' + empty('No active workers to count.') + '</li>';

    // The year they finished training or became a worker (active workers), newest first
    var years = {}, none = [];
    active.forEach(function (w) { if (w.trainedYear) (years[w.trainedYear] = years[w.trainedYear] || []).push(w); else none.push(w); });
    var steps = Object.keys(years).sort(function (a, b) { return b - a; }).map(function (y) { return [y, years[y], 'Active workers who became workers in ' + y + '.']; });
    if (none.length) steps.push(['Not given', none, 'Active workers whose year we don’t have yet.']);
    var mostYear = Math.max.apply(null, steps.map(function (s) { return s[1].length; }).concat([1]));
    $('stx-train').innerHTML = steps.length ? steps.map(function (s) {
      var n = s[1].length;
      return bar(keep('train-' + s[0], (s[0] === 'Not given' ? 'Year not given' : 'Became workers in ' + s[0]) + where, s[2], people(s[1])), s[0],
        n + ' <span class="funnel-pct">(' + Math.round(100 * n / active.length) + '%)</span>', Math.round(100 * n / mostYear), 'workers');
    }).join('') : '<li>' + empty('No active workers to count.') + '</li>';

    $('stx-status').textContent = 'Showing ' + deptName + '. Counted ' + day(data.today) + '.';
    $('stx-body').hidden = false;
  }

  /* ---- Choosing ---------------------------------------------------------------- */
  function fillToolbar() {
    var opts = (data.churchWide ? '<option value="all">Whole church</option>' : '') +
      data.departments.map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('');
    $('stx-dept').innerHTML = opts;
    $('stx-dept').value = data.department || 'all';
    $('stx-months').innerHTML = (CFG.monthChoices || [3, 6, 12]).map(function (n) {
      return '<option value="' + n + '"' + (n === months ? ' selected' : '') + '>The last ' + n + ' months</option>';
    }).join('');
    $('stx-toolbar').hidden = false;
  }
  function load() {
    $('stx-status').textContent = 'Counting…';
    $('stx-problem').hidden = true;
    var dept = wanted && wanted !== 'all' ? wanted : null;
    return STX.load(dept, months).then(function (d) {
      data = d;
      fillToolbar();
      draw();
      if (lastButton) {
        var b = document.querySelector('[data-list="' + lastButton + '"]');
        if (b) b.focus();
      }
    }).catch(function (err) {
      $('stx-status').textContent = '';
      $('stx-body').hidden = true;
      $('stx-problem').innerHTML = esc(problem(err)) +
        (wanted ? ' <a href="statistics.html">Show the figures you can see</a>' : '');
      $('stx-problem').hidden = false;
    });
  }

  $('stx-dept').addEventListener('change', function () {
    wanted = this.value;
    var url = new URL(location.href);
    url.searchParams.set('d', wanted);
    history.replaceState(null, '', url);
    lastButton = '';
    load();
  });
  $('stx-months').addEventListener('change', function () { months = +this.value; lastButton = ''; load(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-list]');
    if (!b || !lists[b.getAttribute('data-list')]) return;
    var L = lists[b.getAttribute('data-list')];
    b.focus();   // so focus comes back here when the list closes (Safari doesn't focus on click)
    UI.show({ title: L.title, intro: L.intro, html: L.html });
  });

  load();
})();
