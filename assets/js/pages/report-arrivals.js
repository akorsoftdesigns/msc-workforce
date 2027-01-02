/* ==========================================================================
   MSC Workforce — Reports: "Arrival times" tab (1 Jan 2027), window.ARRIVALS
   When the members of one department arrive: the average, who was on time, who
   came late, for a month or a year. For departments that used to keep their own
   sign-in form.

   arrival_report (database) gives one row per person and meeting: the status and
   the check-in time. This page adds them up. Who may see it: the same people as
   "Across events" (APP.permissions.reportAcrossEvents); a Head of Department gets
   their own department only. Demo: the same rows from the fictional data.
   CSV and print are recorded in the export log first, like the other reports.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, ATT = window.ATT, M = window.MSCW, CHART = window.CHART;
  if (!APP || !EV || !WF || !ATT || !M || M.denied) return;
  var esc = M.esc, UI = window.MSCAdmin, P = window.RPRINT, Save = window.MSCSave;
  var $ = function (id) { return document.getElementById(id); };
  var data = null, ready = false, asked = 0, shown = { people: [], meets: [] };
  var CAME = { present: 1, late: 1, left_early: 1 };

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function avg(list) { return list.length ? list.reduce(function (a, b) { return a + b; }, 0) / list.length : null; }
  function pct(a, b) { return b ? Math.round(100 * a / b) : null; }
  /** -9 → "9 min early", 12 → "12 min after the start" */
  function gap(mins, short) {
    if (mins == null) return '–';
    var n = Math.round(mins);
    return n === 0 ? 'On the dot' : Math.abs(n) + ' min ' + (n < 0 ? 'early' : short ? 'after start' : 'after the start');
  }
  function monthName(ym, short) { return new Intl.DateTimeFormat('en-US', { month: short ? 'short' : 'long', year: short ? undefined : 'numeric', timeZone: 'UTC' }).format(new Date(ym + '-15T12:00:00Z')); }
  function dayOf(iso) { return EV.fromISO(iso).date; }

  /* ---- Demo copy of public.arrival_report ------------------------------------- */
  function demoReport(from, to, dept) {
    if (!WF.scopeOf(M.role, 'reportAcrossEvents')) throw new Error('You don’t have permission to see attendance reports.');
    var people = WF.allWorkers().filter(function (w) {
      return (!w.registration || w.registration === 'approved') && !w.mergedInto && WF.covers(M.role, 'reportAcrossEvents', w) &&
        (w.departmentId === dept || (w.secondaryDepartments || []).indexOf(dept) !== -1);
    });
    var times = {}, out = { sessions: [], workers: [], rows: [] }, used = {}, now = Date.now();
    (DEMO.attendance || []).forEach(function (r) { times[r.sessionId + '|' + r.workerId] = r.checkInAt; });
    (DEMO.events || []).forEach(function (e) {
      if (e.status !== 'scheduled') return;
      (e.sessions || []).forEach(function (s) {
        var d = dayOf(s.startsAt), any = false;
        if (new Date(s.endsAt).getTime() >= now || d < from || d > to) return;
        people.forEach(function (w) {
          if (w.approvedOn && w.approvedOn > d) return;
          var st = ATT.statusOf(e, s, w);
          if (!CAME[st] && st !== 'absent' && st !== 'excused') return;
          any = used[w.id] = true;
          out.rows.push({ s: s.id, w: w.id, st: st, at: times[s.id + '|' + w.id] || null });
        });
        if (any) out.sessions.push({ id: s.id, title: e.title + (s.title ? ' · ' + s.title : ''), startsAt: s.startsAt, late: ATT.lateOf(e), own: e.departmentId === dept });
      });
    });
    out.sessions.sort(function (a, b) { return a.startsAt < b.startsAt ? -1 : 1; });
    out.workers = people.filter(function (w) { return used[w.id]; }).map(function (w) { return { id: w.id, name: WF.displayName(w), regNo: w.regNo || '' }; })
      .sort(function (a, b) { return a.name.localeCompare(b.name); });
    return out;
  }
  function load(from, to, dept) {
    var db = Save && Save.client();
    if (!db) { try { return Promise.resolve(demoReport(from, to, dept)); } catch (e) { return Promise.reject(e); } }
    return db.rpc('arrival_report', { p_from: from, p_to: to, p_department: dept }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      return r.data;
    });
  }

  /* ---- Adding up --------------------------------------------------------------- */
  function sum(rows) {
    var x = { came: 0, late: 0, missed: 0, excused: 0, gaps: [], clock: [] };
    rows.forEach(function (r) {
      if (CAME[r.st]) x.came++;
      if (r.st === 'late') x.late++;
      if (r.st === 'absent') x.missed++;
      if (r.st === 'excused') x.excused++;
      if (r.gap != null) x.gaps.push(r.gap);
    });
    x.avg = avg(x.gaps); x.onTime = x.came - x.late; x.rate = pct(x.onTime, x.came);
    return x;
  }
  function rowsNow() {
    var own = $('ar-what').value === 'own', s = {}, w = {};
    data.sessions.forEach(function (x) { if (!own || x.own) s[x.id] = x; });
    data.workers.forEach(function (x) { w[x.id] = x; });
    return data.rows.filter(function (r) { return s[r.s] && w[r.w]; }).map(function (r) {
      return { s: s[r.s], w: w[r.w], st: r.st, at: r.at, gap: r.at ? (new Date(r.at) - new Date(s[r.s].startsAt)) / 60000 : null };
    });
  }
  function clock(x, startsAt) { return x.avg == null ? '' : EV.time(new Date(new Date(startsAt).getTime() + x.avg * 60000).toISOString()); }

  /* ---- Drawing ------------------------------------------------------------------ */
  function tile(label, value, note) {
    return '<div class="stat"><span class="stat-label">' + esc(label) + '</span><span class="stat-value">' + esc(value) + '</span><span class="stat-note">' + esc(note) + '</span></div>';
  }
  function draw() {
    var rows = rowsNow(), all = sum(rows), dept = $('ar-dept'), time = $('ar-time');
    var meets = data.sessions.map(function (s) { return { s: s, rows: rows.filter(function (r) { return r.s === s; }) }; }).filter(function (m) { return m.rows.length; });
    meets.forEach(function (m) { m.x = sum(m.rows); });
    $('ar-title').textContent = dept.options[dept.selectedIndex].text + ', ' + time.options[time.selectedIndex].text;
    $('ar-status').textContent = meets.length ? '' : 'No meetings in this time.';
    $('ar-body').hidden = !meets.length;
    if (!meets.length) return;

    // One usual start time? Then the average can be said as a time of day too
    var starts = {}; meets.forEach(function (m) { starts[EV.time(m.s.startsAt)] = m.s.startsAt; });
    var one = Object.keys(starts).length === 1 ? clock(all, starts[Object.keys(starts)[0]]) : '';
    $('ar-stats').innerHTML =
      tile('Average arrival', gap(all.avg, true), one ? 'About ' + one : 'Compared with the start') +
      tile('On time', all.rate == null ? '–' : all.rate + '%', all.onTime + ' of ' + all.came + ' arrivals') +
      tile('Came late', String(all.late), all.late === 1 ? 'time' : 'times') +
      tile('Missed', String(all.missed), 'Over ' + plural(meets.length, 'meeting', 'meetings'));

    // Month by month, when it's a year
    var year = time.value.length === 4;
    $('ar-months-card').hidden = !year;
    if (year) {
      var list = []; for (var i = 1; i <= 12; i++) list.push(time.value + '-' + (i < 10 ? '0' : '') + i);
      $('ar-months').innerHTML = CHART.columns('cols-ar', list.map(function (m) {
        var got = rows.filter(function (r) { return dayOf(r.s.startsAt).slice(0, 7) === m; }), x = sum(got);
        return { label: monthName(m, true), long: monthName(m), value: x.rate, shown: String(x.rate), list: got.length ? m : '',
          note: x.rate == null ? 'Nothing to count' : x.rate + '% on time, average ' + gap(x.avg) };
      }), { top: 100 });
    }

    // Each person, latest on average first
    shown.people = data.workers.map(function (w) { var mine = rows.filter(function (r) { return r.w === w; }); return { w: w, rows: mine, x: sum(mine) }; })
      .filter(function (p) { return p.rows.length; })
      .sort(function (a, b) { return (b.x.avg == null ? -1e9 : b.x.avg) - (a.x.avg == null ? -1e9 : a.x.avg) || a.w.name.localeCompare(b.w.name); });
    $('ar-people').innerHTML = '<ul class="ar-list" role="list">' + shown.people.map(function (p, n) {
      return row('person', n, p.w.name, 'Came to ' + p.x.came + ' of ' + (p.x.came + p.x.missed), p.x);
    }).join('') + '</ul>';
    shown.meets = meets.slice().reverse();
    $('ar-meet').innerHTML = '<ul class="ar-list" role="list">' + shown.meets.map(function (m, n) {
      return row('meet', n, m.s.title, EV.day(m.s.startsAt) + ', ' + EV.time(m.s.startsAt) + ' · ' + m.x.came + ' came', m.x);
    }).join('') + '</ul>';
  }
  function row(kind, n, name, meta, x) {
    return '<li><button type="button" class="ar-row" data-ar-' + kind + '="' + n + '"><span class="ar-name">' + esc(name) + '</span><span class="ar-big">' + esc(gap(x.avg, true)) + '</span>' +
      '<span class="stx-meta">' + esc(meta) + '</span><span class="stx-meta ar-late' + (x.late ? ' is-late' : '') + '">' + (x.late ? x.late + ' late' : x.came ? 'Never late' : '') + '</span></button></li>';
  }
  function said(r) {
    return r.st === 'absent' ? 'Missed' : r.st === 'excused' ? 'Excused' : r.at ? EV.time(r.at) + ', ' + gap(r.gap) + (r.st === 'late' ? ' (late)' : '') : 'Came';
  }
  function popup(title, intro, items) {
    UI.show({ title: title, intro: intro, html: '<ul class="stx-list" role="list">' + items.map(function (i) {
      return '<li><strong>' + esc(i[0]) + '</strong><span class="stx-meta">' + esc(i[1]) + '</span>' + (i[2] ? '<span>' + esc(i[2]) + '</span>' : '') + '</li>';
    }).join('') + '</ul>' });
  }
  function person(p) {
    popup(p.w.name, p.x.avg == null ? 'No arrival times yet.' : 'Average arrival: ' + gap(p.x.avg) + '. On time ' + p.x.onTime + ' of ' + p.x.came + '.',
      p.rows.slice().reverse().map(function (r) { return [r.s.title, EV.day(r.s.startsAt) + ', starts ' + EV.time(r.s.startsAt), said(r)]; }));
  }
  function meeting(m) {
    popup(m.s.title, EV.day(m.s.startsAt) + ', starts ' + EV.time(m.s.startsAt) + '. Average arrival: ' + (clock(m.x, m.s.startsAt) || '–') + '.',
      m.rows.slice().sort(function (a, b) { return (a.at || '9') < (b.at || '9') ? -1 : 1; }).map(function (r) { return [r.w.name, said(r), '']; }));
  }

  /* ---- Choosing ------------------------------------------------------------------ */
  function span() {
    var v = $('ar-time').value;
    if (v.length === 4) return [v + '-01-01', v + '-12-31'];
    return [v + '-01', new Date(Date.UTC(+v.slice(0, 4), +v.slice(5, 7), 0)).toISOString().slice(0, 10)];
  }
  function show(first) {
    var s = span(), turn = ++asked;
    $('ar-status').textContent = 'Counting…';
    load(s[0], s[1], $('ar-dept').value).then(function (d) {
      if (turn !== asked) return;
      data = d;
      // The department's own meetings first, when it has some
      if (first || !d.sessions.some(function (x) { return x.own; })) $('ar-what').value = d.sessions.some(function (x) { return x.own; }) ? 'own' : 'all';
      draw();
    }, function (e) {
      if (turn !== asked) return;
      $('ar-body').hidden = true;
      $('ar-status').textContent = /fetch|network/i.test(e.message) ? 'No connection. Check the internet and try again.' : e.message;
    });
  }
  function open() {
    if (ready) return;
    ready = true;
    var whole = WF.scopeOf(M.role, 'reportAcrossEvents') === 'all';
    var depts = (whole ? DEMO.departments || [] : WF.scopeDepartments(M.role)).slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    $('ar-dept').innerHTML = depts.map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('');
    if (depts.some(function (d) { return d.id === WF.ledDepartment(); })) $('ar-dept').value = WF.ledDepartment();
    $('ar-dept-field').hidden = depts.length < 2;
    var today = EV.fromISO(new Date().toISOString()).date, y = +today.slice(0, 4), m = +today.slice(5, 7), opts = '';
    for (var i = 0; i < 12; i++) {
      var ym = y + '-' + (m < 10 ? '0' : '') + m;
      opts += '<option value="' + ym + '">' + esc(monthName(ym)) + '</option>';
      if (--m < 1) { m = 12; y--; }
    }
    y = +today.slice(0, 4);
    $('ar-time').innerHTML = '<optgroup label="Whole year"><option value="' + y + '">' + y + '</option><option value="' + (y - 1) + '">' + (y - 1) + '</option></optgroup><optgroup label="Month">' + opts + '</optgroup>';
    // In the first days of a month there is little to see yet: last month instead
    $('ar-time').value = +today.slice(8, 10) > 7 ? today.slice(0, 7) : new Date(Date.UTC(y, +today.slice(5, 7) - 2, 15)).toISOString().slice(0, 7);
    $('ar-what').innerHTML = '<option value="all">All meetings</option><option value="own">Only this department’s</option>';
    $('ar-dept').addEventListener('change', function () { show(true); });
    $('ar-time').addEventListener('change', function () { show(false); });
    $('ar-what').addEventListener('change', function () { if (data) draw(); });
    $('panel-arrive').addEventListener('click', function (e) {
      var b = e.target.closest('[data-ar-person], [data-ar-meet], .col[data-list]');
      if (!b) return;
      b.focus();
      if (b.hasAttribute('data-ar-person')) person(shown.people[+b.getAttribute('data-ar-person')]);
      else if (b.hasAttribute('data-ar-meet')) meeting(shown.meets[+b.getAttribute('data-ar-meet')]);
      else {
        var ym = b.getAttribute('data-list');
        popup(monthName(ym), 'Each meeting’s average arrival.', shown.meets.filter(function (x) { return dayOf(x.s.startsAt).slice(0, 7) === ym; })
          .map(function (x) { return [x.s.title, EV.day(x.s.startsAt) + ' · ' + x.x.came + ' came, ' + x.x.late + ' late', gap(x.x.avg)]; }));
      }
    });
    $('ar-csv').addEventListener('click', csv);
    $('ar-print').addEventListener('click', function () {
      P.print({ report: 'attendance_summary', title: 'Arrival times', filters: chosen(), log: logged(), rows: shown.people.length })
        .catch(function (e) { UI.toast('Couldn’t print: ' + e.message); });
    });
    show(true);
  }
  function text(id) { var s = $(id); return s.options[s.selectedIndex].text; }
  function chosen() { return [['Department', text('ar-dept')], ['Time', text('ar-time')], ['Meetings', text('ar-what')]]; }
  function logged() { var s = span(); return { from: s[0], to: s[1], department: text('ar-dept'), view: 'arrivals' }; }
  function csv() {
    var body = shown.people.map(function (p) {
      return [p.w.name, p.w.regNo, p.x.came, p.x.missed, p.x.excused, p.x.onTime, p.x.late, p.x.rate == null ? '' : p.x.rate, p.x.avg == null ? '' : gap(p.x.avg)];
    });
    P.log('attendance_summary', 'csv', logged(), body.length).then(function () {
      P.csv('arrival-times-' + P.slug(text('ar-dept')) + '-' + $('ar-time').value + '.csv',
        ['Name', 'Registration no.', 'Came', 'Missed', 'Excused', 'On time', 'Late', 'On time %', 'Average arrival'], body);
      UI.toast('File saved');
    }, function (e) { UI.toast('Couldn’t download: ' + e.message); });
  }
  window.ARRIVALS = { open: open };
})();
