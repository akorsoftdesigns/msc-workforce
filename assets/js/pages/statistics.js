/* ==========================================================================
   MSC Workforce — Statistics (statistics.html), Step 3.7
   Counts the rows from STX.load() (assets/js/statistics.js) and shows:
     At a glance     the period in six numbers
     Programs        by kind, and the best and lowest attended
     Suspended or on leave, and Taking part (comments and Noted): workforce_more
     Workers         active (each person once), serving in more than one
                     department, and each other status
     Attendance      a pie of every status, the rate per month (attended of
                     counted, as My Attendance), the last event, and each worker
                     with their own chart (31 Dec 2026, assets/js/charts.js)
     New workers     per month (approved, or joined the department)
     Duty coverage   places needed, filled and empty in the coming days
     Action items    open and overdue
     Professions     active workers by profession category
   Every figure is a button that opens the list it counts (MSCAdmin.show).
   statistics.html?d=<id> opens one department; ?d=all the whole church.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, STX = window.STX, UI = window.MSCAdmin, CHART = window.CHART, ATT = window.ATT, WF = window.WF;
  if (!M || !STX || !UI || M.denied) return;
  var APP = window.APP, esc = M.esc;
  var CFG = APP.statistics || {}, STATUS = APP.workerStatus || {};
  var $ = function (id) { return document.getElementById(id); };
  var lists = {}, data = null, lastButton = '', folk = [], allShown = false;
  var qs = new URLSearchParams(location.search);
  var wanted = qs.get('d') || '';
  // The whole of this year; in January, the year that has just ended
  var today0 = STX.churchDate(), period = String(+today0.slice(0, 4) - (today0.slice(5, 7) === '01' ? 1 : 0));

  /* ---- Small helpers --------------------------------------------------------- */
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function problem(err) {
    var m = (err && err.message) || '';
    return /fetch|network/i.test(m) ? 'No connection. Check the internet and try again.' : (m || 'Something went wrong. Try again.');
  }
  function when(ts) {
    return new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: APP.timeZone || undefined })
      .format(new Date(ts));
  }
  function day(d) {
    return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
  }
  /** Keep a list for a figure; the figure's button opens it */
  function keep(key, title, intro, html) { lists[key] = { title: title, intro: intro, html: html }; return key; }
  function tile(key, label, value, note) {
    return '<button type="button" class="stat stat-link stx-tile" data-list="' + esc(key) + '">' +
      '<span class="stat-label">' + esc(label) + '</span><span class="stat-value">' + value + '</span>' +
      (note ? '<span class="stat-note">' + esc(note) + '</span>' : '') + '</button>';
  }
  /** Long lists show their first lines (and the lowest, where it has its own color), then "See all (n)" opens the rest in place (31 Dec 2026) */
  var FEW = 5, KEY_FEW = 6;
  function shorten(box, few) {
    if (!box) return;
    var rows = Array.prototype.slice.call(box.children), next = box.nextElementSibling;
    if (next && next.classList.contains('see-all')) next.remove();
    if (rows.length <= few + 1) return;                        // one more line takes no more room than the button
    var b = document.createElement('button'), open = false, ends = box.querySelectorAll('.is-lowest').length ? 1 : 0, name = box.closest('section').querySelector('h2').textContent;
    b.type = 'button'; b.className = 'btn btn-outline see-all';
    function set() {
      rows.forEach(function (r, i) { r.classList.toggle('is-cut', !open && i >= few - ends && i < rows.length - ends); });
      b.innerHTML = (open ? 'See less' : 'See all (' + rows.length + ')') + '<span class="sr-only">: ' + esc(name) + '</span>';
      b.setAttribute('aria-expanded', open);
    }
    b.addEventListener('click', function () { open = !open; set(); if (!open) box.closest('section').scrollIntoView({ block: 'nearest' }); });
    set();
    box.after(b);
  }
  function bar(key, label, numHTML, width, srLabel, tone) {
    return '<li class="funnel-step' + (tone ? ' is-' + tone : '') + '"><div class="funnel-head">' +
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
      return '<li><button type="button" class="stx-bar-link" data-list="' + esc('ses-' + s.sessionId) + '">' + esc(s.title) + '</button><span class="stx-meta">' + esc(when(s.startsAt)) + '</span>' +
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

    drawAttendance(where);
    drawMore(where);
    drawWho(active, where);

    // Workers by main department
    var byDept = {}, C = ['--c1', '--c2', '--c3', '--c4', '--c5', '--c6'];
    active.forEach(function (w) { var d = w.department || 'Not chosen yet'; (byDept[d] = byDept[d] || []).push(w); });
    // A department keeps its colour whatever the numbers; past six, and "not chosen", share the grey
    var order = data.departments.map(function (d) { return d.name; }).concat(['Not chosen yet']);
    $('stx-dept-card').hidden = !whole;
    if (whole) $('stx-deptpie').innerHTML = CHART.donut('pie-dept', { big: active.length, small: 'active workers', none: 'No active workers to count.',
      parts: order.filter(function (d) { return byDept[d]; }).map(function (d) {
        var i = order.indexOf(d);
        return { key: 'd' + i, label: d, value: byDept[d].length, color: d !== 'Not chosen yet' && C[i] || '--c7', list: keep('dept-' + i, d, 'Active workers whose main department this is.', people(byDept[d])) };
      }) });

    // New workers per month
    $('stx-new-hint').textContent = whole ? 'By the month each worker was approved.' : 'By the month each person joined ' + deptName + '.';
    $('stx-new').innerHTML = CHART.columns('cols-new', data.months.map(function (m) {
      var rows = W.filter(function (w) { return String(w.joined || '').slice(0, 7) === m; }), label = STX.monthLabel(m);
      return { label: label.slice(0, 3), long: label, value: rows.length, shown: String(rows.length), note: plural(rows.length, 'new worker', 'new workers'),
        list: keep('new-' + m, 'New in ' + label + where, '', people(rows)) };
    }));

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

    ['stx-kind', 'stx-breaks', 'stx-rank', 'stx-train', 'stx-prof', 'stx-genderrate', 'stx-agerate'].forEach(function (id) { shorten($(id), FEW); });
    shorten(document.querySelector('#stx-deptpie .donut-key'), KEY_FEW);

    $('stx-status').textContent = 'Showing ' + deptName + '. Counted ' + day(data.today) + '.';
    $('stx-body').hidden = false;
  }

  /* ---- Attendance: pie, months, the last event, each worker ------------------ */
  function pct(rows) { return ATT.rate(rows); }
  /** Rows as a list of people: a name each, with how many times */
  function whoList(rows) {
    if (!rows.length) return empty('Nobody.');
    var n = {}; rows.forEach(function (r) { n[r.w.id] = (n[r.w.id] || 0) + 1; });
    return '<ul class="stx-list" role="list">' + Object.keys(n).sort(function (a, b) { return n[b] - n[a]; }).map(function (id) {
      var w = rows.filter(function (r) { return r.w.id === id; })[0].w;
      return '<li><a href="directory.html?w=' + encodeURIComponent(id) + '">' + esc(w.name) + '</a><span class="stx-meta">' + esc([w.department, plural(n[id], 'time', 'times')].filter(Boolean).join(' · ')) + '</span></li>';
    }).join('') + '</ul>';
  }
  function parts(rows, name, where) {
    return CHART.attendanceParts(rows).map(function (p) { p.list = keep(name + '-' + p.key, p.label + where, '', whoList(p.rows)); return p; });
  }
  function drawAttendance(where) {
    var by = {}, rows = [];
    data.workers.forEach(function (w) { by[w.id] = w; });
    data.attendance.forEach(function (s) {
      var m = data.statuses[s.sessionId] || {};
      Object.keys(m).forEach(function (id) { if (by[id]) rows.push({ s: s, w: by[id], status: m[id] }); });
    });
    var all = pct(rows), n = data.attendance.length;
    drawGlance(all, rows, where);
    drawPrograms(rows);
    $('stx-att-hint').textContent = n ? all.attended + ' of ' + all.counted + ' expected check-ins, over ' + plural(n, 'event', 'events') + '. Tap a color.' : 'No events have been counted in these months yet.';
    $('stx-pie').innerHTML = n ? CHART.donut('pie-att', { big: all.percent == null ? '–' : all.percent + '%', small: 'came', parts: parts(rows, 'st', where) }) : '';
    $('stx-att').innerHTML = CHART.columns('cols-att', data.months.map(function (m) {
      var got = data.attendance.filter(function (s) { return s.month === m; }), r = STX.rate(got), label = STX.monthLabel(m);
      return { label: label.slice(0, 3), long: label, value: r.percent, shown: r.percent + '%', note: r.percent == null ? 'No events' : r.percent + '% came (' + r.attended + ' of ' + r.counted + '), ' + plural(got.length, 'event', 'events'),
        list: got.length ? keep('att-' + m, 'Attendance in ' + label + where, plural(got.length, 'event', 'events') + '.', sessions(got.slice().reverse())) : '' };
    }), { top: 100 });

    // The last event
    var last = data.attendance[n - 1], card = $('stx-last-card');
    card.hidden = !last;
    if (last) {
      var mine = rows.filter(function (r) { return r.s === last; });
      $('stx-last').innerHTML = '<p class="att-title">' + esc(last.title) + '</p><p class="stx-meta">' + esc(when(last.startsAt)) + '</p>' +
        CHART.donut('pie-last', { big: STX.rate([last]).percent == null ? '–' : STX.rate([last]).percent + '%', small: 'came', parts: CHART.attendanceParts(mine).map(function (p) {
          p.list = keep('last-' + p.key, p.label + ': ' + last.title, when(last.startsAt), people(p.rows.map(function (r) { return r.w; }))); return p; }) });
    }

    // Each worker still serving, with their own rows, newest first
    folk = data.workers.filter(function (w) { return w.status !== 'former' && w.status !== 'inactive'; }).map(function (w) {
      var own = rows.filter(function (r) { return r.w === w; }).reverse();
      return { w: w, rows: own, rate: pct(own), last: last ? (data.statuses[last.sessionId] || {})[w.id] || '' : '' };
    });
    allShown = false;
    drawKey(rows);
    drawFolk();

    // Departments
    $('stx-rank-card').hidden = !!data.department;
    if (!data.department) $('stx-rank').innerHTML = data.departments.map(function (d, i) {
      var got = rows.filter(function (r) { return r.w.department === d.name; });
      return { d: d, i: i, r: pct(got), got: got };
    }).filter(function (x) { return x.r.counted; }).sort(function (a, b) { return b.r.percent - a.r.percent; }).map(function (x) {
      return bar(keep('rank-' + x.i, x.d.name, x.r.attended + ' of ' + x.r.counted + ' expected check-ins.', whoRates(x.got)), x.d.name, x.r.percent + '%', x.r.percent, 'attendance');
    }).join('') || '<li>' + empty('Nothing to count yet.') + '</li>';
  }
  function drawGlance(all, rows, where) {
    var got = data.attendance, B = data.more.breaks, off = B.filter(function (b) { return b.status === 'suspended'; }), away = B.filter(function (b) { return b.status === 'on_leave'; });
    var said = data.more.talk.reduce(function (t, x) { return t + x.n; }, 0), newOnes = data.workers.filter(function (w) { return data.months.indexOf(String(w.joined || '').slice(0, 7)) !== -1; });
    var early = rows.filter(function (r) { return r.status === 'present'; }).length;
    $('stx-glance').innerHTML =
      tile(keep('g-rate', 'Attendance' + where, 'Everyone, highest first.', whoRates(rows)), 'Attendance rate', all.percent == null ? '–' : all.percent + '%', all.attended + ' of ' + all.counted + ' expected') +
      tile(keep('g-prog', 'Programs' + where, 'Newest first. Tap one to see who came.', programs(got.slice().reverse())), 'Programs held', got.length, data.months.length ? STX.monthLabel(data.months[0]) + ' to ' + STX.monthLabel(data.months[data.months.length - 1]) : '') +
      tile(keep('g-time', 'On time' + where, 'How many times each person came on time.', whoList(rows.filter(function (r) { return r.status === 'present'; }))), 'Came on time', all.attended ? Math.round(100 * early / all.attended) + '%' : '–', early + ' of ' + all.attended + ' check-ins') +
      tile(keep('g-off', 'Suspended' + where, '', breaksHTML(off)), 'Suspended', off.length, plural(off.filter(function (b) { return !b.to; }).length, 'person is', 'people are') + ' suspended now') +
      tile(keep('g-away', 'On leave' + where, '', breaksHTML(away)), 'On leave', away.length, plural(away.filter(function (b) { return !b.to; }).length, 'person is', 'people are') + ' away now') +
      tile(keep('g-new', 'New workers' + where, '', people(newOnes)), 'New workers', newOnes.length, plural(said, 'comment', 'comments') + ' written');
  }
  /** Programs as buttons that open who came */
  function programs(list) {
    if (!list.length) return empty('No programs in this time.');
    return '<ul class="stx-list" role="list">' + list.map(function (s) {
      var r = STX.rate([s]);
      return '<li><button type="button" class="stx-bar-link" data-list="' + esc('ses-' + s.sessionId) + '">' + esc(s.title) + '</button><span class="stx-meta">' + esc(when(s.startsAt)) + '</span><span>' +
        (r.percent == null ? 'Nothing counted' : r.percent + '% came (' + r.attended + ' of ' + r.counted + ')') + '</span></li>';
    }).join('') + '</ul>';
  }
  function drawPrograms(rows) {
    var by = {}, kinds = {};
    rows.forEach(function (r) { (by[r.s.sessionId] = by[r.s.sessionId] || []).push(r); });
    data.attendance.forEach(function (s) {
      var own = by[s.sessionId] || [], r = STX.rate([s]), k = data.more.kinds[s.sessionId] || 'Other';
      keep('ses-' + s.sessionId, s.title, when(s.startsAt) + (r.percent == null ? '' : ' · ' + r.percent + '% came'), CHART.attendanceParts(own).filter(function (p) { return p.value; }).map(function (p) {
        return '<h3 class="card-title break-head"><i class="dot" style="background:var(' + p.color + ')"></i> ' + esc(p.label) + ' (' + p.value + ')</h3><ul class="stx-list" role="list">' + p.rows.map(function (x) {
          return '<li><a href="directory.html?w=' + encodeURIComponent(x.w.id) + '">' + esc(x.w.name) + '</a><span class="stx-meta">' + esc(x.w.department) + '</span></li>'; }).join('') + '</ul>';
      }).join(''));
      (kinds[k] = kinds[k] || []).push(s);
    });
    var kindRows = Object.keys(kinds).map(function (k) { return { k: k, s: kinds[k], r: STX.rate(kinds[k]) }; }).filter(function (x) { return x.r.percent != null; })
      .sort(function (a, b) { return b.r.percent - a.r.percent; });
    // The best and the lowest kind have their own colors; when all are equal there is neither
    var high = kindRows.length && kindRows[0].r.percent, low = kindRows.length && kindRows[kindRows.length - 1].r.percent;
    document.querySelector('.bar-key').hidden = high === low;
    $('stx-kind').innerHTML = kindRows.map(function (x, i) {
        var tone = high === low ? '' : x.r.percent === high ? 'best' : x.r.percent === low ? 'lowest' : '';
        return bar(keep('kind-' + i, x.k, plural(x.s.length, 'program', 'programs') + ', ' + x.r.percent + '% came.', programs(x.s.slice().reverse())), x.k,
          x.r.percent + '% <span class="funnel-pct">(' + x.s.length + ')</span>', x.r.percent, 'attendance' + (tone ? ', ' + tone : ''), tone);
      }).join('') || '<li>' + empty('Nothing to count yet.') + '</li>';
    // Only programs most of the group was expected at, so one small team meeting doesn't lead the list
    var top = Math.max.apply(null, data.attendance.map(function (s) { return s.attended + s.absent + s.excused; }).concat([0]));
    var big = data.attendance.filter(function (s) { return s.attended + s.absent + s.excused >= top / 2 && STX.rate([s]).percent != null; }).sort(function (a, b) { return STX.rate([b]).percent - STX.rate([a]).percent || (a.startsAt < b.startsAt ? 1 : -1); });
    var few = Math.min(3, Math.floor(big.length / 2)), row = function (tone) { return function (s) { var p = STX.rate([s]).percent; return bar('ses-' + s.sessionId, s.title + ', ' + dayShort(s.startsAt), p + '%', p, 'attendance', tone); }; };
    $('stx-best').innerHTML = few ? '<h3 class="mini-title is-best">Best</h3><ol class="funnel">' + big.slice(0, few).map(row('best')).join('') + '</ol><h3 class="mini-title is-lowest">Lowest</h3><ol class="funnel">' + big.slice(-few).reverse().map(row('lowest')).join('') + '</ol>' : empty('Nothing to compare yet.');
  }
  function dayShort(ts) { return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: APP.timeZone || undefined }).format(new Date(ts)); }

  /* ---- Men and women, and ages ------------------------------------------------- */
  var AGES = [['Under 18', 0, 17], ['18–29', 18, 29], ['30–39', 30, 39], ['40–49', 40, 49], ['50–59', 50, 59], ['60+', 60, 200]];
  function drawWho(active, where) {
    var by = {}, P = data.more.people || [];
    P.forEach(function (p) { by[p.worker] = p; });
    var known = active.filter(function (w) { return by[w.id]; });
    $('stx-who').hidden = !known.length;
    if (!known.length) return;
    var mine = {};
    data.attendance.forEach(function (s) { var st = data.statuses[s.sessionId] || {}; Object.keys(st).forEach(function (id) { (mine[id] = mine[id] || []).push({ status: st[id] }); }); });
    var rateOf = function (ws) { return pct([].concat.apply([], ws.map(function (w) { return mine[w.id] || []; }))); };
    var none = function (w) { return by[w.id].age == null; };
    var sexes = [['Men', 'Male', '--c1'], ['Women', 'Female', '--c2'], ['Not given', '', '--c7']].map(function (g) {
      return { label: g[0], color: g[2], ws: known.filter(function (w) { return (by[w.id].gender || '') === g[1]; }) }; });
    var ages = AGES.map(function (a) { return { label: a[0], ws: known.filter(function (w) { return !none(w) && by[w.id].age >= a[1] && by[w.id].age <= a[2]; }) }; });
    var listOf = function (key, g, title) { return keep(key, title + where, 'Active workers.', people(g.ws)); };
    $('stx-gender').innerHTML = CHART.donut('pie-gender', { big: known.length, small: 'active workers', parts: sexes.map(function (g, i) {
      return { key: 'g' + i, label: g.label, value: g.ws.length, color: g.color, list: listOf('sex-' + i, g, g.label) }; }) });
    var told = known.filter(function (w) { return !none(w); }), total = told.reduce(function (t, w) { return t + by[w.id].age; }, 0), missing = known.length - told.length;
    $('stx-age-hint').textContent = (told.length ? 'The average age is ' + Math.round(total / told.length) + '. ' : '') + (missing ? plural(missing, 'person has', 'people have') + ' no date of birth yet. ' : '') + 'Tap a bar to see who.';
    $('stx-age').innerHTML = CHART.columns('cols-age', ages.map(function (g, i) {
      return { label: g.label, long: g.label === 'Under 18' ? g.label : 'Aged ' + g.label, value: g.ws.length, shown: String(g.ws.length), note: plural(g.ws.length, 'worker', 'workers'), list: listOf('age-' + i, g, g.label === 'Under 18' ? g.label : 'Aged ' + g.label) }; }));
    var rates = function (groups, key) {
      return groups.map(function (g, i) { var r = rateOf(g.ws); return !g.ws.length || r.percent == null ? '' : bar(key + i, g.label, r.percent + '% <span class="funnel-pct">(' + g.ws.length + ')</span>', r.percent, 'attendance'); }).join('') || '<li>' + empty('Nothing to count yet.') + '</li>';
    };
    $('stx-genderrate').innerHTML = rates(sexes, 'sex-');
    $('stx-agerate').innerHTML = rates(ages, 'age-');
  }

  /* ---- Suspended or on leave, and taking part --------------------------------- */
  function lasted(b) {
    var from = new Date(b.from + 'T12:00:00Z'), to = new Date((b.to || data.today) + 'T12:00:00Z'), days = Math.round((to - from) / 86400000), m = Math.round(days / 30.4);
    return days < 14 ? plural(Math.max(1, days), 'day', 'days') : days < 25 ? plural(Math.round(days / 7), 'week', 'weeks') : plural(m, 'month', 'months');
  }
  function breaksHTML(list) {
    if (!list.length) return '<p class="hint">Nobody in this time.</p>';
    return '<ul class="break-list" role="list">' + list.map(breakRow).join('') + '</ul>';
  }
  function breakRow(b) {
    var w = data.workers.filter(function (x) { return x.id === b.worker; })[0];
    if (!w) return '';
    var mine = data.attendance.map(function (s) { return { s: s, status: (data.statuses[s.sessionId] || {})[b.worker] }; }).filter(function (r) { return r.status; });
    var before = pct(mine.filter(function (r) { return r.s.startsAt.slice(0, 10) < b.from; })), after = b.to ? pct(mine.filter(function (r) { return r.s.startsAt.slice(0, 10) >= b.to; })) : { percent: null };
    return '<li class="break-row">' + WF.face(WF.byId(w.id) || { id: w.id, firstName: w.name }) + '<div class="break-main"><p class="break-top"><a href="directory.html?w=' + encodeURIComponent(w.id) + '">' + esc(w.name) + '</a>' +
      '<span class="pill status-pill status-' + esc(b.status) + '">' + esc((STATUS[b.status] || b.status)) + (b.to ? '' : ' now') + '</span></p>' +
      '<p class="break-when"><b>' + esc(lasted(b)) + '</b> · ' + esc(day(b.from)) + ' to ' + (b.to ? esc(day(b.to)) : 'now') + '</p>' + (b.reason ? '<p class="stx-meta">' + esc(b.reason) + '</p>' : '') +
      (before.percent != null || after.percent != null ? '<p class="break-rates">' + (before.percent != null ? '<span>Before: <b>' + before.percent + '%</b></span>' : '') + (after.percent != null ? '<span>Since coming back: <b>' + after.percent + '%</b></span>' : '') + '</p>' : '') + '</div></li>';
  }
  function drawMore(where) {
    var T = data.more.talk, N = data.more.noted, B = data.more.breaks, sum = function (l) { return l.reduce(function (t, x) { return t + x.n; }, 0); };
    $('stx-breaks').innerHTML = B.length ? B.map(breakRow).join('') : '<li><p class="hint">Nobody was suspended or on leave in this time.</p></li>';
    var who = {}; T.forEach(function (x) { who[x.worker] = (who[x.worker] || 0) + x.n; });
    $('stx-talk-hint').textContent = plural(sum(T), 'comment', 'comments') + ' from ' + plural(Object.keys(who).length, 'person', 'people') + ', and ' + plural(sum(N), 'tap', 'taps') + ' on Noted. Tap a month.';
    var writers = function (rows) {
      var c = {}; rows.forEach(function (x) { c[x.worker] = (c[x.worker] || 0) + x.n; });
      return Object.keys(c).length ? '<ul class="stx-list" role="list">' + Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).map(function (id) {
        var w = data.workers.filter(function (x) { return x.id === id; })[0] || {};
        return '<li><a href="directory.html?w=' + encodeURIComponent(id) + '">' + esc(w.name || '') + '</a><span class="stx-meta">' + esc([w.department, plural(c[id], 'comment', 'comments')].filter(Boolean).join(' · ')) + '</span></li>'; }).join('') + '</ul>' : empty('Nobody commented.');
    };
    $('stx-talk').innerHTML = CHART.columns('cols-talk', data.months.map(function (m) {
      var t = T.filter(function (x) { return x.month === m; }), k = sum(N.filter(function (x) { return x.month === m; })), label = STX.monthLabel(m), n = sum(t);
      return { label: label.slice(0, 3), long: label, value: n, shown: String(n), note: plural(n, 'comment', 'comments') + ', ' + k + ' noted', list: keep('talk-' + m, 'Comments in ' + label + where, k + ' taps on Noted.', writers(t)) };
    })) + (T.length ? '<button type="button" class="btn btn-outline btn-sm" data-list="' + keep('talk-all', 'Who comments most' + where, '', writers(T)) + '">Who comments most ' + window.icon('arrow-right') + '</button>' : '');
    WF.showFaces();
  }

  function whoRates(rows) {
    var seen = {}; rows.forEach(function (r) { (seen[r.w.id] = seen[r.w.id] || []).push(r); });
    return '<ul class="stx-list" role="list">' + Object.keys(seen).map(function (id) { return { w: seen[id][0].w, r: pct(seen[id]) }; })
      .sort(function (a, b) { return (b.r.percent || 0) - (a.r.percent || 0); }).map(function (x) {
        return '<li><a href="directory.html?w=' + encodeURIComponent(x.w.id) + '">' + esc(x.w.name) + '</a><span class="stx-meta">' + (x.r.percent == null ? 'Nothing counted yet' : x.r.percent + '% (' + x.r.attended + ' of ' + x.r.counted + ')') + '</span></li>';
      }).join('') + '</ul>';
  }
  /** What the small colored bar beside each worker means, before the first one is drawn */
  function drawKey(rows) {
    var said = { present: 'came on time', late: 'came for part of it', excused: 'had a good reason', absent: 'did not come', pending: 'still being checked' };
    var P = CHART.attendanceParts(rows).filter(function (p) { return p.value || p.key !== 'pending'; }), show = { present: 6, late: 2, excused: 1, absent: 2, pending: 1 };
    $('wk-key').innerHTML = !rows.length ? '' : '<div class="wk-key"><h3>What each person’s bar means</h3>' +
      CHART.strip(P.map(function (p) { return { value: show[p.key], color: p.color }; })) +
      '<p>The whole bar is every event they were expected at. The longer a color, the more often it happened.</p>' +
      '<ul role="list">' + P.map(function (p) { return '<li><i style="background:var(' + p.color + ')"></i><span><b>' + esc(p.label) + ':</b> ' + said[p.key] + '</span></li>'; }).join('') +
      '</ul><p><b>The number</b>, such as 85%, is how often they came. Excused events don’t count against them. <b>New</b> means nothing has been counted yet.</p></div>';
  }
  /** again: searched, sorted or opened: the numbers are just there, they count up only the first time */
  function drawFolk(again) {
    var show = $('wk-show').value, find = window.MSC.normName($('wk-find').value);
    var got = folk.filter(function (x) {
      return (!find || window.MSC.normName(x.w.name).indexOf(find) !== -1) && (show !== 'missed' || x.last === 'absent') && (show !== 'none' || !x.rows.length);
    });
    if (show === 'low' || show === 'high') got = got.filter(function (x) { return x.rate.percent != null; }).sort(function (a, b) { return (show === 'low' ? 1 : -1) * (a.rate.percent - b.rate.percent) || a.w.name.localeCompare(b.w.name); });
    else got.sort(function (a, b) { return a.w.name.localeCompare(b.w.name); });
    $('wk-count').textContent = plural(got.length, 'worker', 'workers') + '.';
    var cut = allShown || got.length <= FEW + 1 ? got : got.slice(0, FEW);
    $('wk-list').innerHTML = cut.map(function (x) {
      var w = (WF.byId(x.w.id)) || { id: x.w.id, firstName: x.w.name };
      return '<li><button type="button" class="wk-row' + (again ? ' is-filling' : '') + '" data-person="' + esc(x.w.id) + '">' + WF.face(w) +
        '<span class="wk-name"><b>' + esc(x.w.name) + '</b><span>' + esc([x.w.department, x.w.status === 'active' ? '' : STATUS[x.w.status]].filter(Boolean).join(' · ') || 'New worker') + '</span></span>' +
        '<span class="wk-rate' + (x.rate.percent == null ? ' is-new' : '') + '">' + (x.rate.percent == null ? 'New' : x.rate.percent + '%') + '</span>' +
        '<span class="wk-last">' + (x.rows.length ? CHART.strip(CHART.attendanceParts(x.rows)) + '<span>Last event:</span> ' + (x.last ? ATT.pill(x.last) : 'not expected') : 'No attendance yet' + (x.w.joined ? ', joined ' + esc(day(String(x.w.joined).slice(0, 10))) : '')) + '</span></button></li>';
    }).join('') + (got.length > FEW + 1 ? '<li><button type="button" class="btn btn-outline see-all" id="wk-more" aria-expanded="' + allShown + '">' + (allShown ? 'See less' : 'See all (' + got.length + ')') + '</button></li>' : '') ||
      '<li class="empty-state">' + window.icon('users') + '<p>' + (show === 'missed' ? 'Nobody missed it.' : 'Nobody to show.') + '</p></li>';
    WF.showFaces();
  }
  function openPerson(id) {
    var x = folk.filter(function (y) { return y.w.id === id; })[0], intro = [x.w.department, x.w.joined ? 'Joined ' + day(String(x.w.joined).slice(0, 10)) : ''].filter(Boolean).join(' · ');
    var html = x.rows.length ? '<div class="person-chart">' + CHART.donut('pie-person', { big: x.rate.percent == null ? '–' : x.rate.percent + '%', small: 'came', parts: CHART.attendanceParts(x.rows) }) + '</div>' +
      '<h3 class="card-title">Each month</h3>' + CHART.columns('cols-person', data.months.map(function (m) {
        var r = pct(x.rows.filter(function (y) { return y.s.month === m; })), label = STX.monthLabel(m);
        return { label: label.slice(0, 3), long: label, value: r.percent, shown: r.percent + '%', note: r.percent == null ? 'Nothing counted' : r.attended + ' of ' + r.counted + ' (' + r.percent + '%)' };
      }), { top: 100 }) +
      '<h3 class="card-title page-section">Each event</h3><ul class="att-list" role="list">' + x.rows.map(function (r) {
        return '<li class="att-item"><div class="att-main"><p class="att-title">' + esc(r.s.title) + '</p><p class="att-sub">' + esc(when(r.s.startsAt)) + '</p></div>' + ATT.pill(r.status) + '</li>';
      }).join('') + '</ul>'
      : '<div class="empty-state">' + window.icon('calendar-check') + '<p>No attendance yet. It starts with the next event they’re expected at.</p></div>';
    UI.show({ title: x.w.name, intro: intro, html: html + '<p><a class="btn btn-outline" href="directory.html?w=' + encodeURIComponent(id) + '">' + window.icon('user') + ' Open their page</a></p>' });
  }
  $('wk-show').addEventListener('change', function () { allShown = false; drawFolk(true); });
  $('wk-find').addEventListener('input', function () { drawFolk(true); });
  $('wk-list').addEventListener('click', function (e) {
    if (e.target.closest('#wk-more')) {
      allShown = !allShown; drawFolk(true);
      if ($('wk-more')) $('wk-more').focus({ preventScroll: allShown });      // opened: stay where you were reading
      return;
    }
    var b = e.target.closest('[data-person]');
    if (b) { b.focus(); openPerson(b.getAttribute('data-person')); }
  });

  /* ---- Choosing ---------------------------------------------------------------- */
  function fillToolbar() {
    var opts = (data.churchWide ? '<option value="all">Whole church</option>' : '') +
      data.departments.map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('');
    $('stx-dept').innerHTML = opts;
    $('stx-dept').value = data.department || 'all';
    var y = +data.today.slice(0, 4), jan = 'January to ' + new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(data.today + 'T12:00:00Z'));
    $('stx-months').innerHTML = [[y, y + (data.today.slice(5, 7) === '01' ? '' : ' (' + jan + ')')], [y - 1, y - 1 + ' (the whole year)']].concat((CFG.monthChoices || [3, 6, 12]).map(function (n) { return [n, 'The last ' + n + ' months']; })).map(function (o) {
      return '<option value="' + o[0] + '"' + (String(o[0]) === period ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('');
    $('stx-toolbar').hidden = false;
  }
  function load() {
    $('stx-status').textContent = 'Counting…';
    $('stx-problem').hidden = true;
    var dept = wanted && wanted !== 'all' ? wanted : null;
    return STX.load(dept, period).then(function (d) {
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
  $('stx-months').addEventListener('change', function () { period = this.value; lastButton = ''; load(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-list]');
    if (!b || !lists[b.getAttribute('data-list')]) return;
    var L = lists[b.getAttribute('data-list')];
    if (!b.closest('dialog')) b.focus();   // so focus comes back here when the list closes (Safari doesn't focus on click)
    UI.show({ title: L.title, intro: L.intro, html: L.html });
  });

  load();
})();
