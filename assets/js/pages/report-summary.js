/* ==========================================================================
   MSC Workforce — Reports: "Across events" tab (Step 3.8), and the tabs
   1. Choose dates (up to a year) and how to group: worker, department,
      team, ministry or event category.
   2. attendance_summary (database) gives, for each person this viewer may
      report on, how many sessions they attended, missed, were excused from
      or are still to be confirmed, per event category and month. Demo: the
      same rows are worked out here from the fictional data.
   3. This page adds them up: overall rate, trend per month, and one table
      row per group. Filters: department and event category. A group opens
      the people in it. Someone in two departments, teams or ministries is
      counted in each.
   4. CSV and print: each recorded in the export log first (RPRINT).
   Settings: APP.reports.summary; who: APP.permissions.reportAcrossEvents.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, ATT = window.ATT, M = window.MSCW;
  if (!APP || !EV || !WF || !ATT || !M || M.denied) return;
  var esc = M.esc, UI = window.MSCAdmin, P = window.RPRINT, Save = window.MSCSave;
  var CFG = (APP.reports || {}).summary || {};
  var GROUPS = CFG.groups || { worker: 'Worker', department: 'Department', team: 'Team', ministry: 'Ministry', category: 'Event category' };
  var $ = function (id) { return document.getElementById(id); };
  var data = null, rows = [], loaded = false;

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function problem(err) {
    var m = (err && err.message) || '';
    return /fetch|network/i.test(m) ? 'No connection. Check the internet and try again.' : (m || 'Something went wrong. Try again.');
  }
  function catName(c) { return c || CFG.noCategory || 'No category'; }
  function pct(at, ab) { return at + ab ? Math.round(100 * at / (at + ab)) : null; }
  function dayText(d) { return EV.day(d + 'T12:00:00'); }

  /* ---- Tabs -------------------------------------------------------------------- */
  var tabs = [$('tab-event'), $('tab-range'), $('tab-arrive')], HASH = { 'tab-range': '#across', 'tab-arrive': '#arrivals' };
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    history.replaceState(null, '', HASH[tab.id] || location.pathname + location.search);
    if (tab.id === 'tab-range' && !loaded) show();
    if (tab.id === 'tab-arrive') window.ARRIVALS.open();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t, false); });
    t.addEventListener('keydown', function (e) {
      var n = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (e.key === 'Home') n = -i; if (e.key === 'End') n = tabs.length - 1 - i;
      if (n == null) return;
      e.preventDefault();
      select(tabs[(i + n + tabs.length) % tabs.length], true);
    });
  });

  /* ---- Demo copy of public.attendance_summary ---------------------------------- */
  function demoSummary(from, to) {
    var scope = WF.scopeOf(M.role, 'reportAcrossEvents');
    if (!scope) throw new Error('You don’t have permission to see attendance reports.');
    if (!from || !to || to < from || EV.dayDiff(from, to) > 366) throw new Error('Choose dates up to a year apart.');
    var people = WF.allWorkers().filter(function (w) {
      return (!w.registration || w.registration === 'approved') && !w.mergedInto && WF.covers(M.role, 'reportAcrossEvents', w);
    });
    var now = Date.now(), counts = {}, sessions = 0;
    (DEMO.events || []).forEach(function (e) {
      if (e.status !== 'scheduled') return;
      var c = EV.category(e.categoryId), cat = c ? c.name : '';
      (e.sessions || []).forEach(function (s) {
        var d = EV.fromISO(s.startsAt).date;
        if (new Date(s.endsAt).getTime() >= now || d < from || d > to) return;
        sessions++;
        people.forEach(function (w) {
          var st = ATT.statusOf(e, s, w), k = w.id + '|' + cat + '|' + d.slice(0, 7);
          var f = st === 'present' || st === 'late' || st === 'left_early' ? 'at' : st === 'absent' ? 'ab' : st === 'excused' ? 'ex' : st === 'pending_verification' ? 'pe' : '';
          if (!f) return;
          var r = counts[k] || (counts[k] = { w: w.id, c: cat, m: d.slice(0, 7), at: 0, ab: 0, ex: 0, pe: 0 });
          r[f]++;
        });
      });
    });
    var list = Object.keys(counts).map(function (k) { return counts[k]; });
    var used = {}; list.forEach(function (r) { used[r.w] = true; });
    return { from: from, to: to, sessions: sessions, counts: list,
      workers: people.filter(function (w) { return used[w.id]; }).map(function (w) {
        var main = WF.department(w.departmentId);
        var depts = [w.departmentId].concat(w.secondaryDepartments || []).map(function (id) { var d = WF.department(id); return d ? d.name : ''; }).filter(Boolean).sort();
        return { id: w.id, name: WF.displayName(w), regNo: w.regNo || '', department: main ? main.name : '',
          departments: depts, teams: w.team ? [w.team] : [], ministries: (w.ministries || []).slice().sort() };
      }).sort(function (a, b) { return a.name.localeCompare(b.name); }) };
  }
  function load(from, to) {
    var db = Save && Save.client();
    if (!db) { try { return Promise.resolve(demoSummary(from, to)); } catch (e) { return Promise.reject(e); } }
    return db.rpc('attendance_summary', { p_from: from, p_to: to }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      return r.data;
    });
  }

  /* ---- Adding up ------------------------------------------------------------------ */
  function filtered() {
    var dept = $('rx-dept').value, cat = $('rx-cat').value, byId = {};
    data.workers.forEach(function (w) { if (!dept || w.departments.indexOf(dept) !== -1) byId[w.id] = w; });
    return data.counts.filter(function (c) { return byId[c.w] && (cat === '' || c.c === (cat === '-' ? '' : cat)); })
      .map(function (c) { return { w: byId[c.w], c: c.c, m: c.m, at: c.at, ab: c.ab, ex: c.ex, pe: c.pe }; });
  }
  function groupsOf(r, by) {
    if (by === 'worker') return [r.w.id];
    if (by === 'category') return [catName(r.c)];
    // A department chosen in the filter: only that department, not the person's others
    if (by === 'department' && $('rx-dept').value) return [$('rx-dept').value];
    var list = by === 'department' ? r.w.departments : by === 'team' ? r.w.teams : r.w.ministries;
    return list.length ? list : [(CFG.none || {})[by] || 'None'];
  }
  function addUp(list, by) {
    var out = {};
    list.forEach(function (r) {
      groupsOf(r, by).forEach(function (g) {
        var x = out[g] || (out[g] = { key: g, label: by === 'worker' ? r.w.name : g, worker: by === 'worker' ? r.w : null, people: {}, at: 0, ab: 0, ex: 0, pe: 0 });
        x.people[r.w.id] = r.w; x.at += r.at; x.ab += r.ab; x.ex += r.ex; x.pe += r.pe;
      });
    });
    return Object.keys(out).map(function (k) { var x = out[k]; x.n = Object.keys(x.people).length; x.rate = pct(x.at, x.ab); return x; })
      .sort(function (a, b) { return a.label.localeCompare(b.label); });
  }
  function months(from, to) {
    var out = [], y = +from.slice(0, 4), m = +from.slice(5, 7);
    while (y < +to.slice(0, 4) || (y === +to.slice(0, 4) && m <= +to.slice(5, 7))) {
      out.push(y + '-' + (m < 10 ? '0' : '') + m);
      if (++m > 12) { m = 1; y++; }
    }
    return out;
  }
  function monthLabel(ym) { return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(ym + '-15T12:00:00Z')); }

  /* ---- Drawing ----------------------------------------------------------------------- */
  function rateText(x) { return x.rate == null ? '–' : x.rate + '%'; }
  function draw() {
    var by = $('rx-group').value, list = filtered();
    rows = addUp(list, by);
    var all = { at: 0, ab: 0, ex: 0, pe: 0 }, ppl = {};
    list.forEach(function (r) { all.at += r.at; all.ab += r.ab; all.ex += r.ex; all.pe += r.pe; ppl[r.w.id] = 1; });
    var p = pct(all.at, all.ab);
    $('rx-title').textContent = 'Attendance from ' + dayText(data.from) + ' to ' + dayText(data.to);
    $('rx-rate').innerHTML = (p == null ? '<strong>Nothing to count in these dates</strong>'
      : '<strong>Attended ' + all.at + ' of ' + (all.at + all.ab) + ' counted (' + p + '%)</strong>') +
      '<span class="hint">' + esc(plural(Object.keys(ppl).length, 'person', 'people') + ' · ' + plural(data.sessions, 'session', 'sessions') + ' that have ended' +
      (all.ex ? ' · ' + all.ex + ' excused' : '') + (all.pe ? ' · ' + all.pe + ' to be confirmed' : '')) + '</span>';

    $('rx-trend').innerHTML = months(data.from, data.to).map(function (m) {
      var x = { at: 0, ab: 0 };
      list.forEach(function (r) { if (r.m === m) { x.at += r.at; x.ab += r.ab; } });
      var q = pct(x.at, x.ab);
      return '<li class="funnel-step"><div class="funnel-head"><span class="rx-month">' + esc(monthLabel(m)) + '</span>' +
        '<span class="funnel-num">' + (q == null ? '<span class="funnel-pct">Nothing counted</span>' : q + '% <span class="funnel-pct">(' + x.at + ' of ' + (x.at + x.ab) + ')</span>') + '</span></div>' +
        '<div class="funnel-bar" aria-hidden="true"><span style="width:' + (q || 0) + '%"></span></div></li>';
    }).join('');

    var worker = by === 'worker';
    $('rx-table-title').textContent = 'By ' + GROUPS[by].toLowerCase() + ' · ' + plural(rows.length, worker ? 'person' : 'group', worker ? 'people' : 'groups');
    $('rx-table').innerHTML = rows.length
      ? '<table class="data-table rx-table"><caption class="sr-only">Attendance by ' + esc(GROUPS[by].toLowerCase()) + '</caption><thead><tr>' +
        '<th scope="col">' + esc(GROUPS[by]) + '</th>' + (worker ? '<th scope="col">Main department</th>' : '<th scope="col">People</th>') +
        '<th scope="col">Attended</th><th scope="col">Absent</th><th scope="col">Excused</th><th scope="col">To be confirmed</th><th scope="col">Rate</th></tr></thead><tbody>' +
        rows.map(function (x, i) {
          var name = worker ? esc(x.label) + (x.worker.regNo ? '<span class="rp-reg">' + esc(x.worker.regNo) + '</span>' : '')
            : '<button type="button" class="stx-bar-link" data-group="' + i + '">' + esc(x.label) + '<span class="sr-only">: see the people</span></button>';
          return '<tr><th scope="row">' + name + '</th>' +
            '<td data-label="' + (worker ? 'Main department' : 'People') + '">' + (worker ? esc(x.worker.department || '–') : x.n) + '</td>' +
            '<td data-label="Attended">' + x.at + '</td><td data-label="Absent">' + x.ab + '</td><td data-label="Excused">' + x.ex + '</td>' +
            '<td data-label="To be confirmed">' + x.pe + '</td><td data-label="Rate"><strong>' + rateText(x) + '</strong></td></tr>';
        }).join('') + '</tbody></table>'
      : '<div class="empty-state"><p>Nobody to count with these choices.</p></div>';
    $('rx-csv').disabled = $('rx-print').disabled = !rows.length;
  }
  function people(i) {
    var g = rows[i], by = $('rx-group').value;
    var mine = filtered().filter(function (r) { return groupsOf(r, by).indexOf(g.key) !== -1; });
    var each = addUp(mine, 'worker');
    UI.show({ title: g.label + ': ' + plural(each.length, 'person', 'people'), intro: 'Each person’s attendance in this group, in these dates.',
      html: '<ul class="stx-list" role="list">' + each.map(function (x) {
        return '<li><strong>' + esc(x.label) + '</strong><span class="stx-meta">' + esc(x.worker.department) + '</span>' +
          '<span>Attended ' + x.at + ' of ' + (x.at + x.ab) + ' counted' + (x.rate == null ? '' : ' (' + x.rate + '%)') +
          (x.ex ? ' · ' + x.ex + ' excused' : '') + (x.pe ? ' · ' + x.pe + ' to be confirmed' : '') + '</span></li>';
      }).join('') + '</ul>' });
  }

  function options(sel, list, allLabel, keep) {
    sel.innerHTML = '<option value="">' + esc(allLabel) + '</option>' + list.map(function (o) {
      return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>';
    }).join('');
    sel.value = list.some(function (o) { return o[0] === keep; }) ? keep : '';
  }
  function show() {
    var from = $('rx-from').value, to = $('rx-to').value, err = $('rx-error');
    err.hidden = true;
    if (!from || !to || to < from || EV.dayDiff(from, to) > 366) {
      err.textContent = 'Choose a start and end date, up to a year apart.'; err.hidden = false; $('rx-from').focus(); return;
    }
    loaded = true;
    $('rx-report').hidden = false;
    $('rx-rate').textContent = 'Counting…'; $('rx-trend').innerHTML = ''; $('rx-table').innerHTML = '';
    load(from, to).then(function (d) {
      data = d;
      var depts = {}, cats = {};
      d.workers.forEach(function (w) { w.departments.forEach(function (n) { depts[n] = 1; }); });
      d.counts.forEach(function (c) { cats[c.c] = 1; });
      options($('rx-dept'), Object.keys(depts).sort().map(function (n) { return [n, n]; }), 'All departments', $('rx-dept').value);
      options($('rx-cat'), Object.keys(cats).sort().map(function (c) { return [c || '-', catName(c)]; }), 'All categories', $('rx-cat').value);
      draw();
    }, function (e) {
      $('rx-rate').textContent = ''; $('rx-title').textContent = 'Attendance across events';
      $('rx-table').innerHTML = '<div class="empty-state"><p>' + esc(problem(e)) + '</p></div>';
      $('rx-csv').disabled = $('rx-print').disabled = true;
    });
  }

  /* ---- CSV and print -------------------------------------------------------------- */
  function chosen() {
    var dept = $('rx-dept'), cat = $('rx-cat');
    return [['Dates', dayText(data.from) + ' to ' + dayText(data.to)], ['Grouped by', GROUPS[$('rx-group').value]],
      ['Department', dept.options[dept.selectedIndex].text], ['Event category', cat.options[cat.selectedIndex].text]];
  }
  function logFilters() {
    return { from: data.from, to: data.to, group: $('rx-group').value, department: $('rx-dept').value || 'all', category: $('rx-cat').value || 'all' };
  }
  function download() {
    if (!rows.length) return;
    var by = $('rx-group').value, worker = by === 'worker';
    var head = worker ? ['Name', 'Registration no.', 'Main department', 'Attended', 'Absent', 'Excused', 'To be confirmed', 'Rate %']
      : [GROUPS[by], 'People', 'Attended', 'Absent', 'Excused', 'To be confirmed', 'Rate %'];
    var body = rows.map(function (x) {
      var nums = [x.at, x.ab, x.ex, x.pe, x.rate == null ? '' : x.rate];
      return (worker ? [x.label, x.worker.regNo, x.worker.department] : [x.label, x.n]).concat(nums);
    });
    P.log('attendance_summary', 'csv', logFilters(), body.length).then(function (logged) {
      P.csv('attendance-by-' + by + '-' + data.from + '-to-' + data.to + '.csv', head, body);
      UI.toast(logged ? 'CSV saved (' + plural(body.length, 'row', 'rows') + '). The download is recorded in the export log.' : 'CSV saved' + (window.APP.demoMode ? ' (demo only: fictional data, not logged).' : '.'));
    }, function (e) { UI.toast('Couldn’t download: ' + problem(e)); });
  }
  function printIt() {
    if (!rows.length) return;
    P.print({ report: 'attendance_summary', title: 'Attendance across events', filters: chosen(), log: logFilters(), rows: rows.length })
      .catch(function (e) { UI.toast('Couldn’t print: ' + problem(e)); });
  }

  /* ---- Wiring ------------------------------------------------------------------------ */
  var today = EV.fromISO(new Date().toISOString()).date;
  $('rx-to').value = today;
  $('rx-from').value = EV.addDays(today, -(CFG.daysBack || 180));
  $('rx-group').innerHTML = Object.keys(GROUPS).map(function (k) {
    return '<option value="' + esc(k) + '"' + (k === (CFG.defaultGroup || 'department') ? ' selected' : '') + '>' + esc(GROUPS[k]) + '</option>';
  }).join('');
  $('rx-form').addEventListener('submit', function (e) { e.preventDefault(); show(); });
  $('rx-group').addEventListener('change', function () { if (data) draw(); });
  $('rx-dept').addEventListener('change', draw);
  $('rx-cat').addEventListener('change', draw);
  $('rx-table').addEventListener('click', function (e) {
    var b = e.target.closest('[data-group]'); if (!b) return;
    b.focus();
    people(+b.getAttribute('data-group'));
  });
  $('rx-csv').addEventListener('click', download);
  $('rx-print').addEventListener('click', printIt);
  function fromHash() { tabs.forEach(function (t) { if (HASH[t.id] && HASH[t.id] === location.hash) select(t, false); }); }
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
