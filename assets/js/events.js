/* ==========================================================================
   MSC Workforce — events helpers (Steps 2.1 to 2.4), shared by the event screens
   - Times: every date and time is shown and typed on the clock of the phone
     or computer being used (APP.timeZone).
   - Status: 'draft', 'scheduled' and 'cancelled' are stored; "upcoming",
     "in progress" and "completed" follow from the session times.
   - Scope: which events the current role may manage (APP.permissions.manageEvents).
     The database applies the same rule; this only decides what to show.
   Load after demo data (data.js) and workforce.js.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO || {}, WF = window.WF;
  var TZ = APP.timeZone || undefined;

  /* ---- Time zone --------------------------------------------------------- */
  var partsFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  function parts(date) {
    var p = {};
    partsFmt.formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
    return p;
  }
  /** Minutes this device's zone is ahead of UTC at this moment. */
  function offsetAt(date) {
    var p = parts(date);
    var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return Math.round((asUTC - Math.floor(date.getTime() / 1000) * 1000) / 60000);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /** 'YYYY-MM-DD' + 'HH:MM' typed on this device's clock → ISO time with offset. */
  function toISO(dateStr, timeStr) {
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || ''), t = /^(\d{1,2}):(\d{2})$/.exec(timeStr || '');
    if (!d || !t) return '';
    var guess = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2]);
    var off = offsetAt(new Date(guess));
    off = offsetAt(new Date(guess - off * 60000));        // right side of a clock change
    var sign = off < 0 ? '-' : '+', a = Math.abs(off);
    return d[1] + '-' + d[2] + '-' + d[3] + 'T' + pad(+t[1]) + ':' + t[2] + ':00' + sign + pad(Math.floor(a / 60)) + ':' + pad(a % 60);
  }
  /** ISO time → { date: 'YYYY-MM-DD', time: 'HH:MM' } on this device's clock. */
  function fromISO(iso) {
    if (!iso) return { date: '', time: '' };
    var p = parts(new Date(iso));
    return { date: p.year + '-' + p.month + '-' + p.day, time: pad(+p.hour % 24) + ':' + p.minute };
  }
  var dayFmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  var timeFmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
  function day(iso) { return dayFmt.format(new Date(iso)); }
  function time(iso) { return timeFmt.format(new Date(iso)); }

  /* ---- An event's times and status --------------------------------------- */
  function sessions(e) {
    return (e.sessions || []).slice().sort(function (a, b) { return new Date(a.startsAt) - new Date(b.startsAt); });
  }
  function firstStart(e) { var s = sessions(e)[0]; return s ? new Date(s.startsAt) : null; }
  function lastEnd(e) {
    var end = null;
    (e.sessions || []).forEach(function (s) { var x = new Date(s.endsAt); if (!end || x > end) end = x; });
    return end;
  }
  /** 'draft' | 'cancelled' | 'upcoming' | 'in_progress' | 'completed' */
  function status(e, now) {
    if (e.status === 'draft' || e.status === 'cancelled') return e.status;
    now = now || new Date();
    var start = firstStart(e), end = lastEnd(e);
    if (start && now < start) return 'upcoming';
    if (end && now <= end) return 'in_progress';
    return 'completed';
  }
  /** "Sun, Jan 10, 2027 · 3:00 PM–5:00 PM", or a range for events over several days. */
  function when(e) {
    var list = sessions(e);
    if (!list.length) return 'No sessions yet';
    var a = list[0], b = list[list.length - 1];
    var sameDay = fromISO(a.startsAt).date === fromISO(b.endsAt).date;
    if (list.length === 1 && sameDay) return day(a.startsAt) + ' · ' + time(a.startsAt) + '–' + time(a.endsAt);
    var span = sameDay ? day(a.startsAt) : day(a.startsAt) + ' to ' + day(b.endsAt);
    return span + ' · ' + list.length + ' session' + (list.length === 1 ? '' : 's');
  }

  /* ---- Lookups ----------------------------------------------------------- */
  function category(id) { return (DEMO.eventCategories || []).filter(function (c) { return c.id === id; })[0] || null; }
  function team(id) {
    var found = null;
    (DEMO.departments || []).forEach(function (d) {
      (d.teams || []).forEach(function (t) { if (t.id === id) found = { team: t, department: d }; });
    });
    return found;
  }
  /** "Church-wide", "Media and Communication", or "Audiovisual Team (Media and Communication)". */
  function groupName(e) {
    if (e.teamId) { var t = team(e.teamId); return t ? t.team.name + ' (' + t.department.name + ')' : 'A team'; }
    if (e.departmentId) { var d = WF.department(e.departmentId); return d ? d.name : 'A department'; }
    return 'Church-wide';
  }

  /* ---- What the current role may manage ---------------------------------- */
  /** The team the signed-in team leader leads (or, in the demo, their own team). */
  function myTeam() {
    var me = DEMO.currentWorker || {}, found = null;
    (DEMO.departments || []).forEach(function (d) {
      (d.teams || []).forEach(function (t) { if (me.id && t.leaderId === me.id) found = found || t; });
    });
    if (found) return found;
    var dept = WF.department((me.leads || me.departmentId));
    return dept ? (dept.teams || []).filter(function (t) { return t.name === (me.leadsTeam || me.team); })[0] || null : null;
  }
  /* perm: the permission in APP.permissions; events by default. Announcements
     (Step 3.2) use the same reach rules with 'postAnnouncements'. */
  function scope(role, perm) { return WF.scopeOf(role, perm || 'manageEvents'); }
  /** May this role manage an event (or announcement) for this department / team? */
  function canManage(role, deptId, teamId, perm) {
    var sc = scope(role, perm), me = DEMO.currentWorker || {};
    if (sc === 'all') return true;
    if (sc === 'dept') {
      if (teamId) { var t = team(teamId); return !!t && t.department.id === (me.leads || me.departmentId); }
      return !!deptId && deptId === (me.leads || me.departmentId);
    }
    if (sc === 'team') { var mine = myTeam(); return !!teamId && !!mine && mine.id === teamId; }
    return false;
  }
  /** The groups this role may create events for: [{ value: 'church' | 'd:<id>' | 't:<id>', label }] */
  function groupChoices(role, perm) {
    var sc = scope(role, perm), me = DEMO.currentWorker || {}, out = [];
    var active = function (x) { return x.active !== false; };
    if (sc === 'all') out.push({ value: 'church', label: 'Church-wide (all workers)' });
    (DEMO.departments || []).filter(active).forEach(function (d) {
      var deptOk = sc === 'all' || (sc === 'dept' && d.id === (me.leads || me.departmentId));
      if (deptOk) out.push({ value: 'd:' + d.id, label: d.name });
      (d.teams || []).filter(active).forEach(function (t) {
        if (canManage(role, d.id, t.id, perm)) out.push({ value: 't:' + t.id, label: 'Team: ' + t.name + ' (' + d.name + ')' });
      });
    });
    return out;
  }

  /* ---- Who is invited (Step 2.2) -------------------------------------------
     An event's audience is a list of parts: { kind, refId }, kind being
     'all' | 'department' | 'team' | 'ministry' | 'leaders' (refId = a
     department, or '' for every department's leaders) | 'heads' (every
     Head of Department, whoever holds it at the time) | 'worker'.
     The database decides who sees an event; isInvited() below only repeats
     that rule for the demo data. */
  function workerById(id) {
    var me = DEMO.currentWorker || {};
    if (me.id === id) return me;
    return (DEMO.workers || []).filter(function (w) { return w.id === id; })[0] || null;
  }
  function ministry(id) { return (DEMO.ministries || []).filter(function (m) { return m.id === id; })[0] || null; }
  /** The audience a new event gets: its own group. */
  function defaultAudience(deptId, teamId) {
    if (teamId) return [{ kind: 'team', refId: teamId }];
    if (deptId) return [{ kind: 'department', refId: deptId }];
    return [{ kind: 'all', refId: '' }];
  }
  function audience(e) { return e.audience && e.audience.length ? e.audience : defaultAudience(e.departmentId, e.teamId); }
  /** One part in words, e.g. "Youth Ministry" or "Leaders of Choir". */
  function partLabel(p) {
    var d, t, m, w;
    switch (p.kind) {
      case 'all': return 'Every worker';
      case 'department': d = WF.department(p.refId); return d ? d.name : 'A department';
      case 'team': t = team(p.refId); return t ? t.team.name + ' (' + t.department.name + ')' : 'A team';
      case 'ministry': m = ministry(p.refId); return m ? m.name : 'A ministry';
      case 'leaders': d = p.refId && WF.department(p.refId); return d ? 'Leaders of ' + d.name : 'Leaders of every department';
      case 'heads': return 'All Heads of Department';
      case 'worker': w = workerById(p.refId); return w ? WF.displayName(w) : 'One person';
    }
    return '';
  }
  /** "Every worker", or "Youth Ministry, Leaders of Choir and 2 people". */
  function audienceText(list) {
    var people = list.filter(function (p) { return p.kind === 'worker'; }).length;
    var names = list.filter(function (p) { return p.kind !== 'worker'; }).map(partLabel);
    if (people) names.push(people === 1 && !names.length ? partLabel(list.filter(function (p) { return p.kind === 'worker'; })[0])
      : people + (people === 1 ? ' person' : ' people'));
    if (names.length <= 1) return names[0] || 'Nobody yet';
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }
  /** Demo only: is this worker (demo shape) among the people invited? */
  function isInvited(e, w) {
    if (!w || w.status !== 'active' || (w.registration && w.registration !== 'approved')) return false;
    var depts = [w.departmentId].concat(w.secondaryDepartments || []);
    var leads = (DEMO.departments || []).filter(function (d) {
      return Object.keys(d.leaders || {}).some(function (k) { return d.leaders[k] === w.id; });
    }).map(function (d) { return d.id; });
    return audience(e).some(function (p) {
      var t, m;
      switch (p.kind) {
        case 'all': return true;
        case 'worker': return p.refId === w.id;
        case 'department': return depts.indexOf(p.refId) >= 0;
        case 'team': t = team(p.refId); return !!t && t.team.name === w.team && depts.indexOf(t.department.id) >= 0;
        case 'ministry': m = ministry(p.refId); return !!m && (w.ministries || []).indexOf(m.name) >= 0;
        case 'leaders': return p.refId ? leads.indexOf(p.refId) >= 0 : leads.length > 0;
        case 'heads': return (DEMO.departments || []).some(function (d) { return (d.leaders || {}).hod === w.id; });
      }
      return false;
    });
  }
  /** Is the signed-in person invited? Connected: the database said so (e.invited). */
  function invitedToMe(e) {
    if (e.status === 'draft') return false;
    return typeof e.invited === 'boolean' ? e.invited : isInvited(e, DEMO.currentWorker);
  }

  /* ---- Repeating events (Step 2.3) -----------------------------------------
     A rule: { freq: 'weekly' | 'monthly' | 'yearly', interval: 1-12,
     monthlyBy: 'date' | 'weekday' | 'last_weekday', count: 2-60 | until: 'YYYY-MM-DD' }.
     seriesDates() gives the same dates as the database (private.series_dates);
     keep the two in step. Dates are 'YYYY-MM-DD' in the church's time zone. */
  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var ORD = ['first', 'second', 'third', 'fourth'];
  function d0(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; }
  function ymd(d) { return d.toISOString().slice(0, 10); }
  function isoDow(d) { return (d.getUTCDay() + 6) % 7 + 1; }          // Monday 1 … Sunday 7
  function daysIn(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
  /** Months later, keeping the day (or the last day of a shorter month) */
  function addMonths(d, n) {
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + n;
    var ty = y + Math.floor(m / 12), tm = ((m % 12) + 12) % 12;
    return new Date(Date.UTC(ty, tm, Math.min(d.getUTCDate(), daysIn(ty, tm))));
  }
  function addDays(s, n) { var d = d0(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); }
  function dayDiff(a, b) { return Math.round((d0(b) - d0(a)) / 86400000); }
  function isLastWeek(s) { var d = d0(s); return d.getUTCDate() + 7 > daysIn(d.getUTCFullYear(), d.getUTCMonth()); }
  function weekOf(s) { return Math.ceil(d0(s).getUTCDate() / 7); }
  /** The dates of a series starting on `start`, or throws an Error with the reason. */
  function seriesDates(start, rule) {
    var first = d0(start), r = rule || {};
    var n = +r.interval || 1, by = r.monthlyBy || 'date', cnt = r.count ? +r.count : null, until = r.until || null;
    if (!first) throw new Error('Choose the date of the first session first.');
    if ('until' in r && !r.until && !r.count) throw new Error('Choose the last date.');
    if (['weekly', 'monthly', 'yearly'].indexOf(r.freq) < 0) throw new Error('Choose how often it repeats.');
    if (!(n >= 1 && n <= 12)) throw new Error('Repeat every 1 to 12 weeks, months or years.');
    if ((cnt === null) === (until === null)) throw new Error('Say when the repeats end: after a number of times, or on a date.');
    if (cnt !== null && !(cnt >= 2 && cnt <= 60)) throw new Error('A series can have 2 to 60 dates.');
    if (until !== null && (!d0(until) || until <= start || until > ymd(addMonths(first, 24)))) {
      throw new Error('The end date must be after the first date and within two years of it.');
    }
    var wd = isoDow(first), ord = weekOf(start);
    if (r.freq === 'monthly' && by === 'weekday' && ord > 4) throw new Error('That date is in the fifth week of its month: choose “last” instead.');
    if (r.freq === 'monthly' && by === 'last_weekday' && !isLastWeek(start)) throw new Error('That date isn’t in the last week of its month.');
    var out = [];
    for (var k = 0; ; k++) {
      var d;
      if (r.freq === 'weekly') { d = new Date(first); d.setUTCDate(d.getUTCDate() + 7 * n * k); }
      else if (r.freq === 'yearly') d = addMonths(first, 12 * n * k);
      else if (by === 'date') d = addMonths(first, n * k);
      else {
        var m = addMonths(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1)), n * k);
        if (by === 'weekday') { d = new Date(m); d.setUTCDate(1 + (wd - isoDow(m) + 7) % 7 + 7 * (ord - 1)); }
        else { d = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), daysIn(m.getUTCFullYear(), m.getUTCMonth()))); d.setUTCDate(d.getUTCDate() - (isoDow(d) - wd + 7) % 7); }
      }
      if (until && ymd(d) > until) break;
      out.push(ymd(d));
      if (cnt !== null && out.length >= cnt) break;
      if (out.length > 60) throw new Error('That makes more than 60 dates. Choose an earlier end date or repeat less often.');
    }
    if (out.length < 2) throw new Error('A series needs at least two dates. Choose a later end date.');
    return out;
  }
  function nth(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  /** "every month on the first Sunday", "every 2 weeks on Tuesday", … */
  function ruleText(rule, start) {
    var d = d0(start); if (!d || !rule) return '';
    var n = +rule.interval || 1, unit = { weekly: 'week', monthly: 'month', yearly: 'year' }[rule.freq];
    var every = n === 1 ? 'every ' + unit : 'every ' + n + ' ' + unit + 's';
    var day = DAYS[isoDow(d) - 1], on;
    if (rule.freq === 'weekly') on = 'on ' + day;
    else if (rule.freq === 'yearly') on = 'on ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();
    else if (rule.monthlyBy === 'weekday') on = 'on the ' + ORD[weekOf(start) - 1] + ' ' + day;
    else if (rule.monthlyBy === 'last_weekday') on = 'on the last ' + day;
    else on = 'on the ' + nth(d.getUTCDate());
    return every + ' ' + on;
  }
  function series(id) { return (DEMO.eventSeries || []).filter(function (s) { return s.id === id; })[0] || null; }
  /** "Repeats every month on the first Sunday" for an event of a series, or '' */
  function repeatsText(e) {
    var s = e.seriesId && series(e.seriesId);
    return s ? 'Repeats ' + ruleText(s.rule, s.startsOn) : (e.seriesId ? 'Part of a repeating series' : '');
  }
  /** Sessions moved from one date to another, same times (church's zone). */
  function shiftSessions(list, fromDate, toDate) {
    var n = dayDiff(fromDate, toDate);
    return list.map(function (s) {
      var a = fromISO(s.startsAt), b = fromISO(s.endsAt);
      return { id: '', title: s.title, startsAt: toISO(addDays(a.date, n), a.time), endsAt: toISO(addDays(b.date, n), b.time) };
    });
  }

  /* ---- Replies and registration (Step 2.4) ---------------------------------
     DEMO.eventResponses: [{ eventId, workerId, response }] (in connected mode,
     the replies the database lets this person read: their own, and those of
     the events they organise). e.registration: { capacity, closesAt } or null.
     e.taken: places taken, from the database (connected); worked out here in
     demo mode. The database (respond_to_event) applies the same rules. */
  function replyOf(e, workerId) {
    var r = (DEMO.eventResponses || []).filter(function (x) { return x.eventId === e.id && x.workerId === workerId; })[0];
    return r ? r.response : '';
  }
  function myReply(e) { return replyOf(e, (DEMO.currentWorker || {}).id); }
  /** Counts of replies the screen knows of: { attending, maybe, not_attending } */
  function replyCounts(e) {
    var c = { attending: 0, maybe: 0, not_attending: 0 };
    (DEMO.eventResponses || []).forEach(function (x) { if (x.eventId === e.id && c[x.response] !== undefined) c[x.response]++; });
    return c;
  }
  function placesTaken(e) {
    if (typeof e.taken === 'number') return e.taken;
    return (DEMO.eventResponses || []).filter(function (x) {
      return x.eventId === e.id && x.response === 'attending' && isInvited(e, workerById(x.workerId));
    }).length;
  }
  function registrationClosed(e, now) {
    var r = e.registration;
    return !!(r && r.closesAt && new Date(r.closesAt) <= (now || new Date()));
  }
  function isFull(e) { var r = e.registration; return !!(r && r.capacity && placesTaken(e) >= r.capacity); }
  /** Replies are open on a published, invited event that hasn't started */
  function canReply(e) { return e.status === 'scheduled' && status(e) === 'upcoming' && invitedToMe(e); }
  /** Why this reply can't be given now ('' = it can) */
  function replyProblem(e, response) {
    if (!canReply(e)) return e.status === 'scheduled' && status(e) !== 'upcoming' ? 'This event has already started, so replies are closed.' : 'You aren’t invited to this event.';
    if (response !== 'attending' || !e.registration || myReply(e) === 'attending') return '';
    if (registrationClosed(e)) return 'Registration for this event has closed.';
    if (isFull(e)) return 'Sorry, this event is full.';
    return '';
  }
  /** "2 of 8 places left · Registration closes Wed, 20 Jan 2027, 18:00" */
  function placesText(e) {
    var r = e.registration; if (!r) return '';
    var parts = [];
    if (r.capacity) {
      var left = Math.max(0, r.capacity - placesTaken(e));
      parts.push(left ? left + ' of ' + r.capacity + ' place' + (r.capacity === 1 ? '' : 's') + ' left' : 'Full: all ' + r.capacity + ' places taken');
    }
    if (r.closesAt) parts.push((registrationClosed(e) ? 'Registration closed ' : 'Registration closes ') + day(r.closesAt) + ', ' + time(r.closesAt));
    return parts.join(' · ') || 'Registration needed';
  }
  /** The reply buttons on the Meetings page */
  function replyHTML(e) {
    var esc = window.MSC.esc, R = (APP.events || {}).replies || {}, mine = myReply(e), reg = !!e.registration, id = 'rsvp-' + e.id;
    var label = function (k) { return k === 'attending' && reg ? (mine === 'attending' ? R.registered : R.register) : R[k]; };
    var blocked = reg && mine !== 'attending' && (registrationClosed(e) || isFull(e));
    return '<div class="rsvp">' +
      '<p class="rsvp-q" id="' + esc(id) + '">' + (reg ? 'Registration needed' : 'Will you attend?') + '</p>' +
      (reg ? '<p class="meeting-meta rsvp-places">' + esc(placesText(e)) + '</p>' : '') +
      '<div class="rsvp-buttons" role="group" aria-labelledby="' + esc(id) + '">' +
      ['attending', 'maybe', 'not_attending'].map(function (k) {
        var on = mine === k, off = k === 'attending' && blocked;
        return '<button class="btn btn-sm rsvp-btn' + (on ? ' is-on' : '') + '" type="button" aria-pressed="' + on + '"' + (off ? ' disabled' : '') +
          ' data-reply="' + k + '|' + esc(e.id) + '">' + (on ? window.icon('check') + ' ' : '') + esc(label(k)) + '</button>';
      }).join('') + '</div>' +
      '<p class="rsvp-status" aria-live="polite">' + (mine ? 'Your reply: ' + esc(label(mine)) : esc(R.none)) +
        (reg && e.registration && mine === 'maybe' ? '. “Maybe” doesn’t hold a place.' : '') + '</p>' +
    '</div>';
  }
  /** A small pill with this person's reply, for lists */
  function replyPill(e) {
    var esc = window.MSC.esc, R = (APP.events || {}).replies || {}, mine = myReply(e);
    if (!canReply(e) && !mine) return '';
    if (!mine) return '<span class="pill status-pill status-pending">Reply needed</span>';
    var text = mine === 'attending' && e.registration ? R.registered : R[mine];
    return '<span class="pill status-pill ' + (mine === 'attending' ? 'status-active' : mine === 'maybe' ? 'status-pending' : '') + '">' + esc(text) + '</span>';
  }

  /* ---- "My meetings and events" (Meetings page and the Home card) --------- */
  /** Events the signed-in person is invited to: 'upcoming' (with those in
      progress, soonest first), 'past' (most recent first) or 'cancelled'. */
  /** The Directorate sees every meeting and event, invited or not, drafts too */
  function seesAll() { return !!window.MSCW && window.MSCW.role === 'directorate'; }
  function myEvents(which) {
    var all = seesAll();
    var list = (DEMO.events || []).filter(function (e) { return all || invitedToMe(e); }).filter(function (e) {
      var st = status(e);
      if (st === 'draft') return all && which === 'upcoming';
      if (which === 'past') return st === 'completed';
      if (which === 'cancelled') return st === 'cancelled';
      return st === 'upcoming' || st === 'in_progress';
    });
    return list.sort(function (a, b) {
      var x = firstStart(a) || 0, y = firstStart(b) || 0;
      return which === 'past' ? y - x : x - y;
    });
  }
  var monthFmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, month: 'short' });
  /** One event for a worker. full: with category, sessions, description and link. */
  function meetingHTML(e, full) {
    var esc = window.MSC.esc, icon = window.icon, T = APP.events || {}, F = T.formats || {}, S = T.statuses || {};
    var st = status(e), first = firstStart(e);
    var pills = st === 'in_progress' ? '<span class="pill status-pill status-active">' + esc(S.in_progress || 'In progress') + '</span>'
      : st === 'cancelled' ? '<span class="pill status-pill status-suspended">' + esc(S.cancelled || 'Cancelled') + '</span>'
      : st === 'draft' ? '<span class="pill status-pill status-pending">' + esc(S.draft || 'Draft') + '</span>' : '';
    if (e.rescheduled && st !== 'cancelled' && st !== 'completed') pills += ' <span class="pill status-pill status-pending">' + esc(S.rescheduled || 'Rescheduled') + '</span>';
    var place = e.format === 'virtual' ? (F.virtual || 'Online')
      : e.location + (e.format === 'hybrid' ? ', or online' : '');
    var live = st === 'upcoming' || st === 'in_progress';
    var list = sessions(e), cat = category(e.categoryId);
    var more = !full ? '' :
      (cat ? '<p class="meeting-meta">' + esc(cat.name) + '</p>' : '') +
      (e.seriesId ? '<p class="meeting-meta">' + icon('calendar-check') + ' ' + esc(repeatsText(e)) + '</p>' : '') +
      (e.description ? '<p class="meeting-desc">' + esc(e.description) + '</p>' : '') +
      (list.length > 1 ? '<details class="event-sessions"><summary>' + list.length + ' sessions</summary><ul>' + list.map(function (s) {
        return '<li>' + (s.title ? '<strong>' + esc(s.title) + '</strong>: ' : '') + esc(day(s.startsAt)) + ', ' +
          esc(time(s.startsAt)) + '–' + esc(time(s.endsAt)) + '</li>';
      }).join('') + '</ul></details>' : '') +
      (st === 'cancelled' && e.cancelReason ? '<p class="meeting-meta">Reason: ' + esc(e.cancelReason) + '</p>' : '') +
      (canReply(e) ? replyHTML(e) : '') +
      (live && e.format !== 'in_person' && /^https:\/\//.test(e.virtualLink || '')
        ? '<a class="btn btn-outline btn-sm meeting-join" href="' + esc(e.virtualLink) + '" target="_blank" rel="noopener noreferrer">' +
          icon('video') + ' Join online<span class="sr-only">: ' + esc(e.title) + ' (opens in a new tab)</span></a>' : '') +
      // Step 3.4: the meeting's agenda, minutes and action items
      (st === 'cancelled' ? '' : '<a class="btn-link meeting-notes-link" href="meeting-notes.html?e=' + encodeURIComponent(e.id) + '">' +
        icon('clipboard') + ' Agenda and minutes<span class="sr-only">: ' + esc(e.title) + '</span></a>');
    var date = first ? fromISO(first.toISOString()) : null;
    return '<li class="meeting' + (st === 'cancelled' ? ' is-inactive' : '') + '" data-event="' + esc(e.id) + '">' +
      (date ? '<span class="meeting-date" aria-hidden="true"><span class="meeting-day">' + (+date.date.slice(8)) + '</span>' +
        '<span class="meeting-month">' + esc(monthFmt.format(first)) + '</span></span>' : '') +
      '<div class="meeting-body"><h3 class="meeting-title">' + esc(e.title) + '</h3>' + (pills ? ' ' + pills : '') + (full ? '' : ' ' + replyPill(e)) +
      (seesAll() ? '<p class="meeting-meta">' + icon('building') + ' ' + esc(groupName(e)) + '</p>' : '') +
      '<p class="meeting-meta">' + icon('calendar') + ' ' + esc(when(e)) + '</p>' +
      '<p class="meeting-meta">' + icon(e.format === 'virtual' ? 'video' : 'map-pin') + ' ' + esc(place) + '</p>' +
      more + '</div></li>';
  }

  /* ---- The "who is it for" picker (Steps 2.2 and 3.2) ------------------------
     Used by the Events and Announcements forms. opts = { role, perm, prefix }:
     perm decides the reach (anyone, own department or own team), prefix starts
     the summary line ("Invited: ", "For: "). The choices follow the database's
     rule: with reach 'all' anyone may be chosen; otherwise only within the
     item's own department or team. Parts already chosen by someone with wider
     reach are listed under "Also chosen" and can be kept or removed. */
  function partKey(p) { return p.kind + '|' + (p.refId || ''); }
  /** 'church' | 'd:<id>' | 't:<id>' -> { dept, team } */
  function parseGroup(g) {
    if (g.indexOf('t:') === 0) { var t = team(g.slice(2)); return { dept: t ? t.department.id : '', team: g.slice(2) }; }
    if (g.indexOf('d:') === 0) return { dept: g.slice(2), team: '' };
    return { dept: '', team: '' };
  }
  function pickName(a, b) { return WF.displayName(a).localeCompare(WF.displayName(b)); }
  function isActive(x) { return x.active !== false; }
  /** [{ title, parts: [{ kind, refId, label }], people: bool }] for this group */
  function audienceSections(g, opts) {
    var grp = parseGroup(g), out = [], DEMO = window.DEMO;
    var part = function (kind, refId, label) { return { kind: kind, refId: refId || '', label: label || partLabel({ kind: kind, refId: refId || '' }) }; };
    var people = function (keep) {
      return WF.officialWorkers().filter(keep).sort(pickName).map(function (w) { return part('worker', w.id, WF.displayName(w)); });
    };
    if (scope(opts.role, opts.perm) === 'all') {
      out.push({ title: 'The whole church', parts: [part('all', '', 'Every worker'), part('heads', '')] });
      out.push({ title: 'Departments', parts: DEMO.departments.filter(isActive).map(function (d) { return part('department', d.id, d.name); }) });
      var teams = [];
      DEMO.departments.filter(isActive).forEach(function (d) {
        (d.teams || []).filter(isActive).forEach(function (t) { teams.push(part('team', t.id)); });
      });
      out.push({ title: 'Teams', parts: teams });
      out.push({ title: 'Ministries', parts: (DEMO.ministries || []).filter(isActive).map(function (m) { return part('ministry', m.id, m.name); }) });
      out.push({ title: 'Department leaders', parts: [part('leaders', '')].concat(DEMO.departments.filter(isActive).map(function (d) { return part('leaders', d.id); })) });
      out.push({ title: 'People', people: true, parts: people(function () { return true; }) });
    } else if (grp.team) {
      var t = team(grp.team);
      out.push({ title: 'Team', parts: [part('team', grp.team, t ? 'The whole ' + t.team.name : 'The whole team')] });
      out.push({ title: 'People in the team', people: true, parts: people(function (w) {
        return t && w.team === t.team.name && [w.departmentId].concat(w.secondaryDepartments || []).indexOf(t.department.id) >= 0;
      }) });
    } else if (grp.dept) {
      var d = WF.department(grp.dept);
      out.push({ title: 'Department', parts: [part('department', grp.dept, d ? 'The whole of ' + d.name : 'The whole department'),
        part('leaders', grp.dept, d ? 'The leaders of ' + d.name : 'The department’s leaders')] });
      out.push({ title: 'Teams', parts: (d && d.teams || []).filter(isActive).map(function (x) { return part('team', x.id, x.name); }) });
      out.push({ title: 'People in the department', people: true, parts: people(function (w) {
        return [w.departmentId].concat(w.secondaryDepartments || []).indexOf(grp.dept) >= 0;
      }) });
    }
    return out.filter(function (s) { return s.parts.length; });
  }
  function checkHTML(p, checked, idx) {
    return '<li><label class="check"><input type="checkbox" name="aud" id="aud-' + idx + '" value="' + MSC.esc(partKey(p)) + '"' + (checked ? ' checked' : '') + '>' +
      '<span><span class="check-title">' + window.MSC.esc(p.label) + '</span></span></label></li>';
  }
  /** The whole picker box for group g; chosen = [{ kind, refId }] */
  function audienceHTML(g, chosen, opts) {
    var esc = window.MSC.esc, keys = chosen.map(partKey), offered = {}, idx = 0;
    var html = audienceSections(g, opts).map(function (s) {
      var picked = s.parts.filter(function (p) { offered[partKey(p)] = true; return keys.indexOf(partKey(p)) >= 0; }).length;
      var items = s.parts.map(function (p) { return checkHTML(p, keys.indexOf(partKey(p)) >= 0, idx++); }).join('');
      var body = (s.people
        ? '<div class="field aud-find"><label class="label" for="aud-find-' + idx + '">Find a person</label>' +
          '<input class="input" type="search" id="aud-find-' + idx + '" data-aud-find autocomplete="off"></div>' : '') +
        '<ul class="check-list aud-list' + (s.parts.length > 6 ? ' is-long' : '') + '" role="list">' + items + '</ul>';
      // Short sections stay open; long ones open when something in them is chosen
      return s.parts.length <= 2
        ? '<fieldset class="aud-section"><legend class="aud-title">' + esc(s.title) + '</legend>' + body + '</fieldset>'
        : '<details class="aud-section"' + (picked ? ' open' : '') + '><summary class="aud-title">' + esc(s.title) +
          ' <span class="aud-count" data-aud-count>' + (picked ? '(' + picked + ' chosen)' : '') + '</span></summary>' + body + '</details>';
    }).join('');
    var extra = chosen.filter(function (p) { return !offered[partKey(p)]; });
    if (extra.length) {
      html += '<fieldset class="aud-section"><legend class="aud-title">Also chosen</legend>' +
        '<p class="hint">Chosen by someone else. You can keep or remove these, but not add more like them.</p>' +
        '<ul class="check-list" role="list">' + extra.map(function (p) {
          return checkHTML({ kind: p.kind, refId: p.refId, label: partLabel(p) }, true, idx++);
        }).join('') + '</ul></fieldset>';
    }
    return html;
  }
  function readAudience(form) {
    return Array.prototype.map.call(form.querySelectorAll('input[name="aud"]:checked'), function (x) {
      var p = x.value.split('|'); return { kind: p[0], refId: p[1] || '' };
    });
  }
  /** Keep the summary, the counts and "Every worker" in step with the ticks. */
  function syncAudience(form, opts) {
    var box = form.querySelector('.aud-box'), chosen = readAudience(form);
    var everyone = chosen.some(function (p) { return p.kind === 'all'; });
    box.querySelectorAll('input[name="aud"]').forEach(function (x) { if (x.value !== 'all|' && x.value !== 'heads|') x.disabled = everyone; });
    box.querySelectorAll('details.aud-section').forEach(function (d) {
      var n = d.querySelectorAll('input[name="aud"]:checked').length;
      d.querySelector('[data-aud-count]').textContent = n ? '(' + n + ' chosen)' : '';
    });
    form.querySelector('[data-aud-summary]').textContent = opts.prefix + (everyone ? 'every worker' : audienceText(chosen));
  }
  /** The picker's field HTML for MSCAdmin.openForm (type 'custom'). */
  function audienceField(g, chosen, opts) {
    return '<p class="aud-summary" data-aud-summary aria-live="polite"></p><div class="aud-box">' + audienceHTML(g, chosen, opts) + '</div>';
  }
  /** Wire up the picker in an open form: ticks, the person search, and a change
      of group (form.elements.group) offering that group's choices. */
  function wireAudience(form, opts) {
    var audBox = form.querySelector('.aud-box'), group = form.elements.group, touched = false;
    audBox.addEventListener('change', function (ev) {
      if (ev.target.name === 'aud') {
        touched = true;
        // Every worker or All Heads of Department: one tap switches from one to the other
        var swap = { 'all|': 'heads|', 'heads|': 'all|' }[ev.target.value], other = swap && form.querySelector('input[name="aud"][value="' + swap + '"]');
        if (other && ev.target.checked) other.checked = false;
        syncAudience(form, opts);
      }
    });
    audBox.addEventListener('input', function (ev) {
      if (!ev.target.hasAttribute('data-aud-find')) return;
      var q = ev.target.value.trim().toLowerCase();
      ev.target.closest('.aud-section').querySelectorAll('.aud-list li').forEach(function (li) {
        li.hidden = !!q && li.textContent.toLowerCase().indexOf(q) < 0;
      });
    });
    // A different group: offer its choices, keeping the ticks that still apply
    if (group) group.addEventListener('change', function () {
      var g = parseGroup(group.value), keep = readAudience(form);
      audBox.innerHTML = audienceHTML(group.value, [], opts);
      var offered = Array.prototype.map.call(audBox.querySelectorAll('input[name="aud"]'), function (x) { return x.value; });
      keep = touched ? keep.filter(function (p) { return offered.indexOf(partKey(p)) >= 0; }) : [];
      if (!keep.length) keep = defaultAudience(g.dept, g.team);
      audBox.innerHTML = audienceHTML(group.value, keep, opts);
      syncAudience(form, opts);
    });
    syncAudience(form, opts);
  }

  window.EV = {
    myEvents: myEvents, seesAll: seesAll, meetingHTML: meetingHTML,
    replyOf: replyOf, myReply: myReply, replyCounts: replyCounts, placesTaken: placesTaken, placesText: placesText,
    registrationClosed: registrationClosed, isFull: isFull, canReply: canReply, replyProblem: replyProblem,
    seriesDates: seriesDates, ruleText: ruleText, series: series, repeatsText: repeatsText, shiftSessions: shiftSessions,
    addDays: addDays, dayDiff: dayDiff, weekOf: weekOf, isLastWeek: isLastWeek, nth: nth, isoDowOf: function (s) { return isoDow(d0(s)); },
    DAYS: DAYS, MONTHS: MONTHS, ORD: ORD,
    toISO: toISO, fromISO: fromISO, day: day, time: time,
    sessions: sessions, firstStart: firstStart, lastEnd: lastEnd, status: status, when: when,
    category: category, team: team, groupName: groupName,
    myTeam: myTeam, scope: scope, canManage: canManage, groupChoices: groupChoices,
    ministry: ministry, workerById: workerById, defaultAudience: defaultAudience, audience: audience,
    partLabel: partLabel, audienceText: audienceText, isInvited: isInvited, invitedToMe: invitedToMe,
    partKey: partKey, parseGroup: parseGroup, audienceField: audienceField, readAudience: readAudience, wireAudience: wireAudience
  };
})();
