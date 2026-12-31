/* ==========================================================================
   MSC Workforce — department statistics (Step 3.7), window.STX
   Used by the Statistics page (statistics.html).

   Connected: STX.load() asks the database (workforce_statistics), which
   decides who may see which department, and returns the rows behind every
   figure: the people in scope, past sessions with their attendance counts,
   duty positions coming up, and open action items.
   Demo: the same rows are worked out here from the fictional DEMO data, with
   the same rules and messages.
   The page only counts these rows, so every figure opens exactly its list.

   Who: APP.permissions.viewStatistics ('all' = any department and the whole
   church, 'dept' = their own department). Same rule as analytics.view.
   Demo simplifications: a department's "joined" date is the worker's
   approval date, and action item descriptions are always shown.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, WF = window.WF, EV = window.EV, ATT = window.ATT, M = window.MSCW;
  if (!WF || !EV || !ATT || !M) return;
  var CFG = APP.statistics || {};
  var TZ = APP.timeZone || undefined;

  function client() { return window.MSCSave && window.MSCSave.client(); }
  /** 'YYYY-MM-DD' in church time */
  function churchDate(d) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(d || new Date()).forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }
  /** The last n months, oldest first, as 'YYYY-MM' */
  function monthsBack(today, n) {
    var y = +today.slice(0, 4), m = +today.slice(5, 7) - 1, out = [];
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date(Date.UTC(y, m - i, 1));
      out.push(d.toISOString().slice(0, 7));
    }
    return out;
  }
  function deny(msg) { throw new Error(msg || 'You don’t have permission to see statistics.'); }

  /* ---- Demo copy of public.workforce_statistics --------------------------- */
  function demoStatistics(a) {
    var me = DEMO.currentWorker || {}, scope = WF.scopeOf(M.role, 'viewStatistics');
    var months = a.p_months == null ? 6 : a.p_months, days = a.p_days == null ? 28 : a.p_days;
    if (!scope || scope === 'own' || scope === 'team') deny();
    if (!(months >= 1 && months <= 24)) throw new Error('Choose 1 to 24 months.');
    if (!(days >= 7 && days <= 90)) throw new Error('Choose 7 to 90 days ahead.');
    var whole = scope === 'all';
    var active = (DEMO.departments || []).filter(function (d) { return d.active !== false; })
      .sort(function (x, y) { return x.name.localeCompare(y.name); });
    var allowed = whole ? active : active.filter(function (d) { return d.id === (me.leads || me.departmentId); });
    var dept = a.p_department || null;
    if (!dept && !whole) { if (!allowed.length) deny(); dept = allowed[0].id; }
    if (dept) {
      if (!WF.department(dept)) throw new Error('This department wasn’t found.');
      if (!whole && dept !== (me.leads || me.departmentId)) deny('You can’t see statistics for this department.');
    }
    var today = churchDate(), list = monthsBack(today, months), first = list[0] + '-01';
    var people = WF.allWorkers().filter(function (w) {
      if (w.registration && w.registration !== 'approved') return false;
      if (w.mergedInto) return false;
      return !dept || w.departmentId === dept || (w.secondaryDepartments || []).indexOf(dept) !== -1;
    });
    var workers = people.map(function (w) {
      var d = WF.department(w.departmentId);
      return { id: w.id, name: WF.displayName(w), department: d ? d.name : '', status: w.status || 'active',
        places: 1 + (w.secondaryDepartments || []).length, professionCategory: w.professionCategory || '', trainedYear: w.trainedYear || null,
        joined: w.approvedOn || '' };
    }).sort(function (x, y) { return x.name.localeCompare(y.name); });

    var now = Date.now(), attendance = [], statuses = {};
    (DEMO.events || []).forEach(function (e) {
      if (e.status !== 'scheduled') return;
      (e.sessions || []).forEach(function (s) {
        if (new Date(s.endsAt).getTime() >= now || churchDate(new Date(s.startsAt)) < first) return;
        var row = { sessionId: s.id, eventId: e.id, title: e.title + (s.title ? ' · ' + s.title : ''), startsAt: s.startsAt,
          month: churchDate(new Date(s.startsAt)).slice(0, 7), attended: 0, absent: 0, excused: 0, pending: 0 }, any = false, map = {};
        people.forEach(function (w) {
          if (w.approvedOn && w.approvedOn > churchDate(new Date(s.startsAt))) return;     // joined after it
          var st = ATT.statusOf(e, s, w);
          if (st === 'present' || st === 'late' || st === 'left_early') row.attended++;
          else if (st === 'absent') row.absent++;
          else if (st === 'excused') row.excused++;
          else if (st === 'pending_verification') row.pending++;
          if (st !== 'not_applicable' && st !== 'awaiting') { any = true; map[w.id] = st; }
        });
        if (any) { attendance.push(row); statuses[s.id] = map; }
      });
    });
    attendance.sort(function (x, y) { return x.startsAt < y.startsAt ? -1 : 1; });

    var last = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10) + days)).toISOString().slice(0, 10);
    var duties = [];
    (DEMO.dutyRosters || []).forEach(function (r) {
      var hit = ATT.sessionById(r.sessionId);
      if (!hit || hit.event.status === 'cancelled' || (dept && r.departmentId !== dept)) return;
      var start = hit.session.startsAt;
      if (new Date(start).getTime() < now || churchDate(new Date(start)) > last) return;
      var d = WF.department(r.departmentId) || {};
      var team = ((d.teams || []).filter(function (t) { return t.id === r.teamId; })[0] || {}).name || '';
      (r.positions || []).slice().sort(function (x, y) { return x.sort - y.sort; }).forEach(function (p) {
        duties.push({ rosterId: r.id, positionId: p.id, position: p.name, needed: p.needed,
          filled: p.people.filter(function (b) { return b.status !== 'swapped'; }).length,
          startsAt: start, event: hit.event.title, department: d.name || '', team: team, published: r.status === 'published' });
      });
    });
    duties.sort(function (x, y) { return x.startsAt < y.startsAt ? -1 : x.startsAt > y.startsAt ? 1 : x.department.localeCompare(y.department); });

    var inScope = {};
    people.forEach(function (w) { inScope[w.id] = w; });
    var actions = (DEMO.actionItems || []).filter(function (x) { return x.status === 'open' && inScope[x.assigneeId]; })
      .map(function (x) {
        var e = (DEMO.events || []).filter(function (ev) { return ev.id === x.eventId; })[0] || {};
        return { id: x.id, eventId: x.eventId, event: e.title || '', description: x.description,
          assignee: WF.displayName(inScope[x.assigneeId]), dueOn: x.dueOn || null, overdue: !!x.dueOn && x.dueOn < today };
      })
      .sort(function (x, y) { return (x.dueOn || '9999') < (y.dueOn || '9999') ? -1 : 1; });

    return { department: dept, today: today, months: list, churchWide: whole,
      departments: allowed.map(function (d) { return { id: d.id, name: d.name }; }),
      workers: workers, attendance: attendance, statuses: statuses, duties: duties, actions: actions, more: demoMore(inScope, first) };
  }

  /** Demo copy of public.workforce_more: kinds of program, comments, Noted, suspensions and leave, and
      each person's gender and age (only for those who may see dates of birth) */
  function demoMore(inScope, first) {
    var names = {}, kinds = {}, talk = {}, noted = {}, one = function (o, k) { o[k] = (o[k] || 0) + 1; };
    (DEMO.eventCategories || []).forEach(function (c) { names[c.id] = c.name; });
    (DEMO.events || []).forEach(function (e) { (e.sessions || []).forEach(function (s) { kinds[s.id] = names[e.categoryId] || 'Other'; }); });
    Object.keys(DEMO.talk || {}).forEach(function (k) {
      if (k.indexOf('announcement|') !== 0) return;
      var a = (DEMO.announcements || []).filter(function (x) { return x.id === k.split('|')[1]; })[0];
      DEMO.talk[k].comments.forEach(function (c) { if (inScope[c.authorId]) one(talk, c.authorId + '|' + churchDate(new Date(c.at)).slice(0, 7)); });
      if (a) DEMO.talk[k].noted.forEach(function (id) { if (inScope[id]) one(noted, churchDate(new Date(a.startsAt)).slice(0, 7)); });
    });
    var year = +churchDate().slice(0, 4);
    return { kinds: kinds,
      people: [DEMO.currentWorker].concat(DEMO.workers).filter(function (w) { return inScope[w.id] && (APP.permissions.viewPrivate || []).indexOf(window.MSCW.role) !== -1; }).map(function (w) {
        return { worker: w.id, gender: w.gender || (/^(Sis|Dcns|Mrs|Miss)/.test(w.title) ? 'Female' : 'Male'), age: w.birthYear ? year - w.birthYear : null }; }),
      talk: Object.keys(talk).map(function (k) { return { worker: k.split('|')[0], month: k.split('|')[1], n: talk[k] }; }),
      noted: Object.keys(noted).map(function (m) { return { month: m, n: noted[m] }; }),
      breaks: (DEMO.statusBreaks || []).filter(function (b) { return inScope[b.worker] && (!b.to || b.to >= first); }) };
  }

  /** "2026" as a period: how many months back it starts. Other periods are a number of months. */
  function monthsFor(period, today) {
    if (String(period).length !== 4) return +period;
    return Math.min(24, (+today.slice(0, 4) - period) * 12 + +today.slice(5, 7));
  }
  /** Only that year's months, when the period is a year */
  function onlyYear(d, year) {
    var is = function (m) { return String(m).slice(0, 4) === year; };
    d.months = d.months.filter(is);
    d.attendance = d.attendance.filter(function (s) { return is(s.month); });
    d.more.talk = d.more.talk.filter(function (x) { return is(x.month); });
    d.more.noted = d.more.noted.filter(function (x) { return is(x.month); });
    d.more.breaks = d.more.breaks.filter(function (b) { return b.from.slice(0, 4) <= year && (!b.to || b.to.slice(0, 4) >= year); });
    return d;
  }

  /** The statistics for one department (or null: the whole church, or the
      viewer's own department when they can't see the whole church). */
  function load(department, period) {
    period = String(period || 12);
    var trim = function (d) { return period.length === 4 ? onlyYear(d, period) : d; };
    var args = { p_department: department || null, p_months: monthsFor(period, churchDate()), p_days: CFG.dutyDaysAhead || 28 };
    var db = client();
    if (!db) {
      try { return Promise.resolve(trim(demoStatistics(args))); } catch (err) { return Promise.reject(err); }
    }
    // statuses = { session: { worker: status } }, for the charts and the list of workers
    return Promise.all([db.rpc('workforce_statistics', args), db.rpc('workforce_attendance', { p_department: args.p_department, p_months: args.p_months }),
      db.rpc('workforce_more', { p_department: args.p_department, p_months: args.p_months })]).then(function (both) {
      both.forEach(function (r) { if (r.error) throw new Error(r.error.message || 'That didn’t work. Please try again.'); });
      both[0].data.statuses = both[1].data || {};
      both[0].data.more = both[2].data;
      return trim(both[0].data);
    });
  }

  /** Attended out of counted (attended + absent), as in My Attendance */
  function rate(rows) {
    var yes = 0, counted = 0;
    rows.forEach(function (r) { yes += r.attended; counted += r.attended + r.absent; });
    return { attended: yes, counted: counted, percent: counted ? Math.round(100 * yes / counted) : null };
  }
  /** "Dec 2026" from '2026-12' */
  function monthLabel(ym) {
    return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(ym + '-15T12:00:00Z'));
  }

  window.STX = { load: load, rate: rate, monthLabel: monthLabel, churchDate: churchDate };
})();
