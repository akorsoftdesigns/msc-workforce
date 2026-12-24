/* ==========================================================================
   MSC Workforce — Events (events.html), Steps 2.1 to 2.5
   Organisers see the events they may manage and can create, change, publish
   and cancel them, choose who is invited (2.2) and make an event repeat (2.3:
   one event per date; change or cancel one date, or it and those after it),
   and set registration and see who has replied (2.4), and the check-in settings (2.5). Each event has one or
   more sessions. The Directorate also
   keeps the list of event categories.
   Who may manage which events: APP.permissions.manageEvents (the database
   applies the same rule in save_event / cancel_event).
   Demo: changes stay in memory until the page is reloaded.
   Connected: every change goes through the database first (MSCSave).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, EV = window.EV, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !WF || !EV || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO;
  var esc = M.esc, icon = window.icon;
  var role = M.role;
  var TEXT = APP.events || {};
  var FORMATS = TEXT.formats || {}, STATUSES = TEXT.statuses || {};
  var MAX_SESSIONS = TEXT.maxSessions || 30;

  DEMO.events = DEMO.events || [];
  DEMO.eventCategories = DEMO.eventCategories || [];
  var canCategories = WF.can(role, 'manageEventCategories');
  var list = document.getElementById('event-list');
  var showSel = document.getElementById('f-show');
  var catSel = document.getElementById('f-category');

  /* ---- Which events this person sees -------------------------------------- */
  function mine() {
    return DEMO.events.filter(function (e) { return EV.canManage(role, e.departmentId, e.teamId); });
  }
  function byId(id) { return DEMO.events.filter(function (e) { return e.id === id; })[0]; }
  function categoryName(id) { var c = EV.category(id); return c ? c.name : 'No category'; }

  var PILL = { upcoming: 'status-active', in_progress: 'status-pending', draft: 'status-pending', cancelled: 'status-suspended', completed: '' };

  function fillCategoryFilter() {
    var keep = catSel.value;
    catSel.innerHTML = '<option value="">All categories</option>' + DEMO.eventCategories.map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.name) + (c.active ? '' : ' (not in use)') + '</option>';
    }).join('');
    catSel.value = keep;
  }

  /** fold: for the first date of a series in the list, { n: its other dates listed, open } */
  function rowHTML(e, fold) {
    var st = EV.status(e);
    var pills = '<span class="pill status-pill ' + (PILL[st] || '') + '">' + esc(STATUSES[st] || st) + '</span>';
    if (e.rescheduled && (st === 'upcoming' || st === 'in_progress')) {
      pills += ' <span class="pill status-pill status-pending">' + esc(STATUSES.rescheduled || 'Rescheduled') + '</span>';
    }
    var place = e.format === 'virtual' ? FORMATS.virtual : (FORMATS[e.format] || '') + (e.location ? ': ' + e.location : '');
    var sessions = EV.sessions(e);
    var sessionList = sessions.length > 1
      ? '<details class="event-sessions"><summary>' + sessions.length + ' sessions</summary><ul>' + sessions.map(function (s) {
          return '<li>' + (s.title ? '<strong>' + esc(s.title) + '</strong>: ' : '') + esc(EV.day(s.startsAt)) + ', ' +
            esc(EV.time(s.startsAt)) + '–' + esc(EV.time(s.endsAt)) + '</li>';
        }).join('') + '</ul></details>'
      : '';
    var actions = st === 'cancelled' ? '' :
      '<div class="row-actions"><button class="btn btn-outline btn-sm" type="button" data-act="edit|' + esc(e.id) + '">' + icon('pencil') +
        (st === 'draft' ? 'Edit or publish' : 'Edit') + '<span class="sr-only"> ' + esc(e.title) + '</span></button>' +
      (st === 'draft' ? '' : '<button class="btn btn-outline btn-sm" type="button" data-act="replies|' + esc(e.id) + '">' + icon('users') +
        'Replies<span class="sr-only"> to ' + esc(e.title) + '</span></button>') +
      (st === 'completed' ? '' : '<button class="btn-link" type="button" data-act="cancel|' + esc(e.id) + '">Cancel event' +
        '<span class="sr-only"> ' + esc(e.title) + '</span></button>') + '</div>';
    return '<li class="unit-row event-row' + (st === 'cancelled' ? ' is-inactive' : '') + '"><div class="unit-row-main">' +
      '<span class="unit-row-name">' + esc(e.title) + '</span> ' + pills +
      '<span class="unit-row-meta">' + icon('calendar') + ' ' + esc(EV.when(e)) + '</span>' +
      '<span class="unit-row-meta">' + esc(categoryName(e.categoryId)) + ' · ' + esc(EV.groupName(e)) + ' · ' + esc(place) + '</span>' +
      '<span class="unit-row-meta">Invited: ' + esc(EV.audienceText(EV.audience(e))) + '</span>' +
      (e.seriesId ? '<span class="unit-row-meta">' + icon('calendar-check') + ' ' + esc(EV.repeatsText(e)) +
        (e.changedAlone ? ' · this date changed on its own' : '') + '</span>' : '') +
      (st !== 'draft' ? '<span class="unit-row-meta">' + icon('users') + ' ' + esc(repliesText(e)) + '</span>' : '') +
      (fold && fold.n ? '<button class="btn-link series-toggle" type="button" aria-expanded="' + fold.open + '" data-act="fold|' + esc(e.seriesId) + '">' +
        (fold.open ? 'Show only the next date' : 'Show the other ' + fold.n + ' date' + (fold.n === 1 ? '' : 's')) +
        '<span class="sr-only"> of ' + esc(e.title) + '</span></button>' : '') +
      (st === 'cancelled' && e.cancelReason ? '<span class="unit-row-meta">Reason: ' + esc(e.cancelReason) + '</span>' : '') +
      sessionList + '</div>' + actions + '</li>';
  }

  var opened = {};   // series whose other dates are shown
  function render() {
    fillCategoryFilter();
    var show = showSel.value, cat = catSel.value;
    var events = mine().filter(function (e) {
      var st = EV.status(e);
      if (cat && e.categoryId !== cat) return false;
      if (show === 'upcoming') return st === 'upcoming' || st === 'in_progress';
      if (show === 'draft') return st === 'draft';
      if (show === 'past') return st === 'completed';
      if (show === 'cancelled') return st === 'cancelled';
      return true;
    });
    // Coming events soonest first; completed ones most recent first
    events.sort(function (a, b) {
      var x = EV.firstStart(a) || 0, y = EV.firstStart(b) || 0;
      return show === 'past' ? y - x : x - y;
    });
    // A repeating event shows as its next date, unless opened (Upcoming and Drafts)
    var folding = show === 'upcoming' || show === 'draft', total = {}, folds = {};
    events.forEach(function (x) { if (x.seriesId) total[x.seriesId] = (total[x.seriesId] || 0) + 1; });
    events = events.filter(function (x) {
      if (!x.seriesId || !folding) return true;
      if (folds[x.id] === undefined && !folds['s:' + x.seriesId]) {
        folds['s:' + x.seriesId] = true;
        folds[x.id] = { n: total[x.seriesId] - 1, open: !!opened[x.seriesId] };
        return true;
      }
      return !!opened[x.seriesId];
    });
    document.getElementById('event-count').textContent =
      events.length === 0 ? '' : events.length + ' event' + (events.length === 1 ? '' : 's');
    list.innerHTML = events.length ? events.map(function (x) { return rowHTML(x, folds[x.id]); }).join('')
      : '<li class="empty-state">' + esc(emptyText(show)) + '</li>';
    renderCategories();
  }
  function emptyText(show) {
    return {
      upcoming: 'No upcoming events. Use “New event” to add one.',
      draft: 'No drafts. A draft is an event that only organisers can see until it is published.',
      past: 'No completed events yet.',
      cancelled: 'No cancelled events.',
      all: 'No events yet. Use “New event” to add one.'
    }[show];
  }

  /* ---- Replies (Step 2.4) ---------------------------------------------------- */
  var REPLIES = TEXT.replies || {};
  function attendingWord(e) { return e.registration ? REPLIES.registered : REPLIES.attending; }
  /** "Registration: 6 of 8 places taken, closes Wed, 20 Jan 2027, 18:00 · 1 maybe · 1 not attending" */
  function repliesText(e) {
    var c = EV.replyCounts(e), r = e.registration, first;
    if (r) {
      first = 'Registration: ' + EV.placesTaken(e) + (r.capacity ? ' of ' + r.capacity + ' places taken' : ' registered') +
        (r.closesAt ? (EV.registrationClosed(e) ? ', closed ' : ', closes ') + EV.day(r.closesAt) + ', ' + EV.time(r.closesAt) : '');
    } else {
      first = 'Replies: ' + c.attending + ' ' + REPLIES.attending.toLowerCase();
    }
    return first + ' · ' + c.maybe + ' ' + REPLIES.maybe.toLowerCase() + ' · ' + c.not_attending + ' ' + REPLIES.not_attending.toLowerCase();
  }

  /** Everyone invited and their reply. Connected: from the database
      (event_replies, organisers only), updated live while open. */
  function openReplies(e) {
    var client = Save.client && Save.client(), channel = null, rows = [], body;
    function demoRows() {
      return WF.officialWorkers().filter(function (w) { return EV.isInvited(e, w); }).map(function (w) {
        var d = WF.department(w.departmentId);
        return { workerId: w.id, name: WF.displayName(w), department: d ? d.name : '', response: EV.replyOf(e, w.id) };
      }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    }
    function label(k) { return k === 'attending' ? attendingWord(e) : REPLIES[k || 'none']; }
    function draw() {
      var n = { attending: 0, maybe: 0, not_attending: 0, none: 0 };
      rows.forEach(function (x) { n[x.response || 'none']++; });
      var show = body.querySelector('#replies-show').value;
      var list = rows.filter(function (x) { return show === 'all' || (x.response || 'none') === show; });
      body.querySelector('[data-replies-summary]').textContent = rows.length + ' invited: ' + n.attending + ' ' + label('attending').toLowerCase() +
        ', ' + n.maybe + ' ' + REPLIES.maybe.toLowerCase() + ', ' + n.not_attending + ' ' + REPLIES.not_attending.toLowerCase() +
        ', ' + n.none + ' ' + REPLIES.none.toLowerCase() + (e.registration && e.registration.capacity ? '. ' + EV.placesText(e) : '') + '.';
      body.querySelector('[data-replies-list]').innerHTML = list.length ? list.map(function (x) {
        var k = x.response || 'none';
        return '<li class="reply-row"><span class="reply-name">' + esc(x.name) + '</span><span class="reply-dept">' + esc(x.department) + '</span>' +
          '<span class="pill status-pill ' + ({ attending: 'status-active', maybe: 'status-pending' }[k] || '') + '">' + esc(label(x.response)) + '</span></li>';
      }).join('') : '<li class="empty-state">Nobody here yet.</li>';
    }
    // Keep the counts on the Events list in step with what was loaded
    function remember() {
      DEMO.eventResponses = (DEMO.eventResponses || []).filter(function (x) { return x.eventId !== e.id; }).concat(
        rows.filter(function (x) { return x.response; }).map(function (x) { return { eventId: e.id, workerId: x.workerId, response: x.response }; }));
      if (client && e.registration) e.taken = rows.filter(function (x) { return x.response === 'attending'; }).length;
    }
    function load() {
      if (!client) { rows = demoRows(); draw(); return; }
      client.rpc('event_replies', { p_event: e.id }).then(function (r) {
        if (r.error) { body.querySelector('[data-replies-summary]').textContent = 'The replies couldn’t be loaded. Please try again.'; return; }
        rows = (r.data || []).map(function (x) { return { workerId: x.worker_id, name: x.name, department: x.department, response: x.response }; });
        remember(); draw();
      });
    }
    var opts = ['all', 'attending', 'maybe', 'not_attending', 'none'].map(function (k) {
      return '<option value="' + k + '">' + esc(k === 'all' ? 'Everyone invited' : label(k === 'none' ? '' : k)) + '</option>';
    }).join('');
    body = UI.show({
      title: 'Replies: ' + e.title,
      intro: EV.when(e) + (client ? '. This list updates as people reply.' : '. In the live app this list updates as people reply.'),
      html: '<p class="replies-summary" data-replies-summary aria-live="polite">Loading…</p>' +
        '<div class="field"><label class="label" for="replies-show">Show</label><select class="select" id="replies-show">' + opts + '</select></div>' +
        '<ul class="replies-list" data-replies-list role="list"></ul>',
      onClose: function () {
        if (channel && client) client.removeChannel(channel);
        render();
      }
    });
    body.querySelector('#replies-show').addEventListener('change', draw);
    load();
    if (client && client.channel) {
      channel = client.channel('replies-' + e.id)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'event_responses', filter: 'event_id=eq.' + e.id }, load)
        .subscribe();
    }
  }

  /* ---- Creating and changing events ----------------------------------------- */
  function groupValue(e) { return e.teamId ? 't:' + e.teamId : e.departmentId ? 'd:' + e.departmentId : 'church'; }

  function sessionRowHTML(s, i) {
    var start = EV.fromISO(s.startsAt), end = EV.fromISO(s.endsAt);
    var n = i + 1, p = 'ses-' + i;
    return '<fieldset class="session-row" data-session="' + esc(s.id || '') + '">' +
      '<legend class="session-num">Session ' + n + '</legend>' +
      '<div class="session-fields">' +
        '<div class="field session-name"><label class="label" for="' + p + '-title">Name <span class="optional">Optional</span></label>' +
          '<input class="input" id="' + p + '-title" data-k="title" maxlength="120" autocomplete="off" value="' + esc(s.title || '') + '"></div>' +
        '<div class="field"><label class="label" for="' + p + '-date">Date</label>' +
          '<input class="input" type="date" id="' + p + '-date" data-k="date" value="' + esc(start.date) + '"></div>' +
        '<div class="field"><label class="label" for="' + p + '-start">Starts</label>' +
          '<input class="input" type="time" id="' + p + '-start" data-k="start" value="' + esc(start.time) + '"></div>' +
        '<div class="field"><label class="label" for="' + p + '-end">Ends</label>' +
          '<input class="input" type="time" id="' + p + '-end" data-k="end" value="' + esc(end.time) + '"></div>' +
      '</div>' +
      '<button class="btn-link session-remove" type="button" data-remove>' + 'Remove session ' + n + '</button>' +
    '</fieldset>';
  }

  /** The sessions as typed: [{ id, title, date, start, end }] */
  function readSessions(form) {
    return Array.prototype.map.call(form.querySelectorAll('.session-row'), function (row) {
      var v = function (k) { return row.querySelector('[data-k="' + k + '"]').value.trim(); };
      // index: the number in the fields' ids (ses-<index>-date), for pointing at a problem
      var index = row.querySelector('[data-k="date"]').id.split('-')[1];
      return { id: row.getAttribute('data-session'), title: v('title'), date: v('date'), start: v('start'), end: v('end'), index: index };
    });
  }
  function renumber(box) {
    var rows = box.querySelectorAll('.session-row');
    rows.forEach(function (row, i) {
      row.querySelector('.session-num').textContent = 'Session ' + (i + 1);
      row.querySelector('[data-remove]').textContent = 'Remove session ' + (i + 1);
      row.querySelector('[data-remove]').hidden = rows.length === 1;
    });
    box.parentNode.querySelector('[data-add-session]').hidden = rows.length >= MAX_SESSIONS;
  }

  /* ---- Who is invited (Step 2.2) ----------------------------------------------
     The choices follow the database's rule (private.set_event_audience):
     the Directorate may invite anyone; anyone else only within the event's
     own department or team. Parts already chosen by someone with wider reach
     are listed under "Also invited" and can be kept or removed. */
  function partKey(p) { return p.kind + '|' + (p.refId || ''); }
  function parseGroup(g) {
    if (g.indexOf('t:') === 0) { var t = EV.team(g.slice(2)); return { dept: t ? t.department.id : '', team: g.slice(2) }; }
    if (g.indexOf('d:') === 0) return { dept: g.slice(2), team: '' };
    return { dept: '', team: '' };
  }
  function byName(a, b) { return WF.displayName(a).localeCompare(WF.displayName(b)); }
  function active(x) { return x.active !== false; }

  /** [{ title, parts: [{ kind, refId, label }], people: bool }] for this group */
  function audienceSections(g) {
    var grp = parseGroup(g), out = [];
    var part = function (kind, refId, label) { return { kind: kind, refId: refId || '', label: label || EV.partLabel({ kind: kind, refId: refId || '' }) }; };
    if (EV.scope(role) === 'all') {
      out.push({ title: 'Everyone', parts: [part('all', '', 'Every worker')] });
      out.push({ title: 'Departments', parts: DEMO.departments.filter(active).map(function (d) { return part('department', d.id, d.name); }) });
      var teams = [];
      DEMO.departments.filter(active).forEach(function (d) {
        (d.teams || []).filter(active).forEach(function (t) { teams.push(part('team', t.id)); });
      });
      out.push({ title: 'Teams', parts: teams });
      out.push({ title: 'Ministries', parts: (DEMO.ministries || []).filter(active).map(function (m) { return part('ministry', m.id, m.name); }) });
      out.push({ title: 'Department leaders', parts: [part('leaders', '')].concat(DEMO.departments.filter(active).map(function (d) { return part('leaders', d.id); })) });
      out.push({ title: 'People', people: true, parts: WF.officialWorkers().slice().sort(byName).map(function (w) { return part('worker', w.id, WF.displayName(w)); }) });
    } else if (grp.team) {
      var t = EV.team(grp.team);
      out.push({ title: 'Team', parts: [part('team', grp.team, t ? 'The whole ' + t.team.name : 'The whole team')] });
      out.push({ title: 'People in the team', people: true, parts: WF.officialWorkers().filter(function (w) {
        return t && w.team === t.team.name && [w.departmentId].concat(w.secondaryDepartments || []).indexOf(t.department.id) >= 0;
      }).sort(byName).map(function (w) { return part('worker', w.id, WF.displayName(w)); }) });
    } else if (grp.dept) {
      var d = WF.department(grp.dept);
      out.push({ title: 'Department', parts: [part('department', grp.dept, d ? 'The whole of ' + d.name : 'The whole department'),
        part('leaders', grp.dept, d ? 'The leaders of ' + d.name : 'The department’s leaders')] });
      out.push({ title: 'Teams', parts: (d && d.teams || []).filter(active).map(function (x) { return part('team', x.id, x.name); }) });
      out.push({ title: 'People in the department', people: true, parts: WF.officialWorkers().filter(function (w) {
        return [w.departmentId].concat(w.secondaryDepartments || []).indexOf(grp.dept) >= 0;
      }).sort(byName).map(function (w) { return part('worker', w.id, WF.displayName(w)); }) });
    }
    return out.filter(function (s) { return s.parts.length; });
  }

  function checkHTML(p, checked, idx) {
    return '<li><label class="check"><input type="checkbox" name="aud" id="aud-' + idx + '" value="' + esc(partKey(p)) + '"' + (checked ? ' checked' : '') + '>' +
      '<span><span class="check-title">' + esc(p.label) + '</span></span></label></li>';
  }
  /** The whole "Who is invited" box; chosen = [{ kind, refId }] */
  function audienceHTML(g, chosen) {
    var keys = chosen.map(partKey), offered = {}, idx = 0;
    var html = audienceSections(g).map(function (s) {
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
      html += '<fieldset class="aud-section"><legend class="aud-title">Also invited</legend>' +
        '<p class="hint">Chosen by someone else. You can keep or remove these, but not add more like them.</p>' +
        '<ul class="check-list" role="list">' + extra.map(function (p) {
          return checkHTML({ kind: p.kind, refId: p.refId, label: EV.partLabel(p) }, true, idx++);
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
  function syncAudience(form) {
    var box = form.querySelector('.aud-box'), chosen = readAudience(form);
    var everyone = chosen.some(function (p) { return p.kind === 'all'; });
    box.querySelectorAll('input[name="aud"]').forEach(function (x) { if (x.value !== 'all|') x.disabled = everyone; });
    box.querySelectorAll('details.aud-section').forEach(function (d) {
      var n = d.querySelectorAll('input[name="aud"]:checked').length;
      d.querySelector('[data-aud-count]').textContent = n ? '(' + n + ' chosen)' : '';
    });
    form.querySelector('[data-aud-summary]').textContent = 'Invited: ' + (everyone ? 'every worker' : EV.audienceText(chosen));
  }

  /* ---- Repeats (Step 2.3) ------------------------------------------------------
     Only when creating an event. Each date becomes its own event (the database
     makes them all in save_event_series); the rule can't be changed afterwards.
     The dates follow from the first session's date; EV.seriesDates gives the
     same dates as the database. */
  var REPEATS = [
    { value: 'none', label: 'Does not repeat' },
    { value: 'w1', label: 'Every week', freq: 'weekly', n: 1 },
    { value: 'w2', label: 'Every 2 weeks', freq: 'weekly', n: 2 },
    { value: 'm1', label: 'Every month', freq: 'monthly', n: 1 },
    { value: 'm3', label: 'Every 3 months (quarterly)', freq: 'monthly', n: 3 },
    { value: 'y1', label: 'Every year', freq: 'yearly', n: 1 },
    { value: 'custom', label: 'Custom' }
  ];
  function repeatHTML() {
    return '<div class="rep-box">' +
      '<div class="field"><label class="label" for="rep-freq">How often</label><select class="select" id="rep-freq">' +
        REPEATS.map(function (r) { return '<option value="' + r.value + '">' + esc(r.label) + '</option>'; }).join('') + '</select></div>' +
      '<div class="rep-row" data-rep-custom hidden>' +
        '<div class="field"><label class="label" for="rep-n">Every</label><input class="input rep-num" type="number" id="rep-n" min="1" max="12" value="2" inputmode="numeric"></div>' +
        '<div class="field"><label class="label" for="rep-unit">Weeks, months or years</label><select class="select" id="rep-unit">' +
          '<option value="weekly">weeks</option><option value="monthly">months</option><option value="yearly">years</option></select></div></div>' +
      '<div class="field" data-rep-on hidden><label class="label" for="rep-by">On</label><select class="select" id="rep-by"></select></div>' +
      '<fieldset class="rep-ends" data-rep-ends hidden><legend class="label">Ends</legend>' +
        '<ul class="check-list cols-2" role="list">' +
          '<li><label class="check"><input type="radio" name="rep-end" value="count" checked><span><span class="check-title">After a number of times</span></span></label></li>' +
          '<li><label class="check"><input type="radio" name="rep-end" value="until"><span><span class="check-title">On a date</span></span></label></li></ul>' +
        '<div class="field" data-rep-count><label class="label" for="rep-count">Number of times (2 to 60)</label><input class="input rep-num" type="number" id="rep-count" min="2" max="60" value="12" inputmode="numeric"></div>' +
        '<div class="field" data-rep-until hidden><label class="label" for="rep-until">Last date (within two years)</label><input class="input" type="date" id="rep-until"></div>' +
      '</fieldset>' +
      '<div class="rep-preview" data-rep-preview aria-live="polite"></div>' +
    '</div>';
  }
  /** The first session's date as typed ('' if none yet) */
  function firstDate(form) {
    return readSessions(form).map(function (s) { return s.date; }).filter(Boolean).sort()[0] || '';
  }
  /** The rule as chosen, or null for "Does not repeat" */
  function readRule(form) {
    var f = form.querySelector('#rep-freq');
    if (!f || f.value === 'none') return null;
    var r = REPEATS.filter(function (x) { return x.value === f.value; })[0];
    var freq = r.freq || form.querySelector('#rep-unit').value;
    var n = r.freq ? r.n : parseInt(form.querySelector('#rep-n').value, 10);
    var rule = { freq: freq, interval: n };
    if (freq === 'monthly') rule.monthlyBy = form.querySelector('#rep-by').value || 'date';
    var end = form.querySelector('input[name="rep-end"]:checked').value;
    if (end === 'count') rule.count = parseInt(form.querySelector('#rep-count').value, 10);
    else rule.until = form.querySelector('#rep-until').value || '';
    return rule;
  }
  /** Shows the parts that apply and a preview of the dates. */
  function syncRepeat(form) {
    var box = form.querySelector('.rep-box');
    if (!box) return;
    var f = box.querySelector('#rep-freq').value, on = f !== 'none';
    var custom = f === 'custom', unit = box.querySelector('#rep-unit').value;
    var monthly = f === 'm1' || f === 'm3' || (custom && unit === 'monthly');
    box.querySelector('[data-rep-custom]').hidden = !custom;
    box.querySelector('[data-rep-ends]').hidden = !on;
    var end = box.querySelector('input[name="rep-end"]:checked').value;
    box.querySelector('[data-rep-count]').hidden = end !== 'count';
    box.querySelector('[data-rep-until]').hidden = end !== 'until';
    // "On": the choices that fit the first date, keeping the one picked if it still fits
    var d = firstDate(form), by = box.querySelector('#rep-by'), keep = by.value;
    box.querySelector('[data-rep-on]').hidden = !monthly || !d;
    if (d) {
      var day = EV.DAYS[EV.isoDowOf(d) - 1], opts = [{ v: 'date', t: 'The ' + EV.nth(+d.slice(8)) + ' of the month' }];
      if (EV.weekOf(d) <= 4) opts.push({ v: 'weekday', t: 'The ' + EV.ORD[EV.weekOf(d) - 1] + ' ' + day });
      if (EV.isLastWeek(d)) opts.push({ v: 'last_weekday', t: 'The last ' + day });
      by.innerHTML = opts.map(function (o) { return '<option value="' + o.v + '">' + esc(o.t) + '</option>'; }).join('');
      if (opts.some(function (o) { return o.v === keep; })) by.value = keep;
    }
    var out = box.querySelector('[data-rep-preview]');
    if (!on) { out.innerHTML = ''; return; }
    if (!d) { out.innerHTML = '<p class="hint">Add the first session’s date to see the dates.</p>'; return; }
    try {
      var rule = readRule(form), dates = EV.seriesDates(d, rule);
      var show = dates.length > 8 ? dates.slice(0, 6) : dates;
      var label = function (x) { return EV.day(EV.toISO(x, '12:00')); };
      out.innerHTML = '<p class="rep-summary"><strong>' + dates.length + ' dates</strong>, ' + esc(EV.ruleText(rule, d)) + '.</p>' +
        '<ul class="rep-dates">' + show.map(function (x) { return '<li>' + esc(label(x)) + '</li>'; }).join('') +
        (show.length < dates.length ? '<li>… and ' + (dates.length - show.length - 1) + ' more, the last on ' + esc(label(dates[dates.length - 1])) + '</li>' : '') +
        '</ul><p class="hint">Each date becomes its own event: you can change or cancel one date, or one date and those after it.</p>';
    } catch (err) {
      out.innerHTML = '<p class="rep-problem">' + icon('alert') + ' ' + esc(err.message) + '</p>';
    }
  }

  /* ---- One date of a series, or this date and the following ones ------------ */
  /** The dates of e's series from e on that aren't cancelled (e first) */
  function following(e) {
    return DEMO.events.filter(function (o) {
      return o.seriesId && o.seriesId === e.seriesId && o.occurrenceOn >= e.occurrenceOn && o.status !== 'cancelled';
    }).sort(function (a, b) { return a.occurrenceOn < b.occurrenceOn ? -1 : 1; });
  }
  function scopeField(e, verb) {
    var n = following(e).length - 1;
    if (!e.seriesId || n < 1) return null;
    return { name: 'applyTo', label: verb === 'cancel' ? 'Cancel' : 'Apply the changes to', type: 'custom', required: true,
      hint: 'This event repeats ' + (EV.ruleText((EV.series(e.seriesId) || {}).rule, (EV.series(e.seriesId) || {}).startsOn) || 'as a series') + '.',
      html: '<ul class="check-list" role="list">' +
        '<li><label class="check"><input type="radio" name="applyTo" value="one" checked><span><span class="check-title">Only this date</span>' +
          '<span class="check-desc">' + esc(EV.day(EV.toISO(e.occurrenceOn, '12:00'))) + '</span></span></label></li>' +
        '<li><label class="check"><input type="radio" name="applyTo" value="following"><span><span class="check-title">This date and the following ones</span>' +
          '<span class="check-desc">' + (n + 1) + ' dates, to ' + esc(EV.day(EV.toISO(following(e)[n].occurrenceOn, '12:00'))) + '</span></span></label></li></ul>' };
  }
  function readScope(form) { var x = form.querySelector('input[name="applyTo"]:checked'); return x ? x.value : 'one'; }

  /* ---- Registration (Step 2.4) ------------------------------------------------
     Optional: people register instead of just saying "attending", with an
     optional number of places and closing time. The database checks the same
     (set_event_features, respond_to_event). */
  var MAX_PLACES = TEXT.maxPlaces || 10000;
  function registrationHTML(r) {
    var c = r && r.closesAt ? EV.fromISO(r.closesAt) : { date: '', time: '' };
    return '<label class="check"><input type="checkbox" id="reg-on"' + (r ? ' checked' : '') + '><span><span class="check-title">People must register</span>' +
        '<span class="check-desc">The “Attending” button becomes “Register”. Use it when places are limited or you need numbers by a date.</span></span></label>' +
      '<div class="reg-fields" data-reg-fields' + (r ? '' : ' hidden') + '>' +
        '<div class="field"><label class="label" for="reg-cap">Number of places <span class="optional">Optional</span></label>' +
          '<p class="hint" id="reg-cap-hint">Leave empty for no limit.</p>' +
          '<input class="input rep-num" type="number" id="reg-cap" min="1" max="' + MAX_PLACES + '" inputmode="numeric" aria-describedby="reg-cap-hint" value="' + esc(r && r.capacity ? String(r.capacity) : '') + '"></div>' +
        '<div class="rep-row reg-closes"><div class="field"><label class="label" for="reg-date">Registration closes <span class="optional">Optional</span></label>' +
          '<input class="input" type="date" id="reg-date" value="' + esc(c.date) + '"></div>' +
        '<div class="field"><label class="label" for="reg-time">Time</label><input class="input" type="time" id="reg-time" value="' + esc(c.time) + '"></div></div>' +
      '</div>';
  }
  function readRegistration(form) {
    var on = form.querySelector('#reg-on');
    var v = function (id) { return form.querySelector(id).value.trim(); };
    return on ? { on: on.checked, cap: v('#reg-cap'), date: v('#reg-date'), time: v('#reg-time') } : null;
  }
  /** What the database is sent */
  function registrationKeys(r) {
    return { registration: !!r.on, capacity: r.on ? r.cap : '', registrationClosesAt: r.on && r.date ? EV.toISO(r.date, r.time) : '' };
  }
  /** What the screen keeps: { capacity, closesAt } or null */
  function registrationOf(keys) {
    return keys.registration ? { capacity: keys.capacity ? +keys.capacity : null, closesAt: keys.registrationClosesAt || '' } : null;
  }
  /** The same, for another date of a repeating event (the deadline moves with it) */
  function shiftRegistration(r, from, to) {
    if (!r || !r.closesAt) return r ? { capacity: r.capacity, closesAt: '' } : null;
    var c = EV.fromISO(r.closesAt);
    return { capacity: r.capacity, closesAt: EV.toISO(EV.addDays(c.date, EV.dayDiff(from, to)), c.time) };
  }
  function shiftKeys(keys, from, to) {
    var r = shiftRegistration(registrationOf(keys), from, to);
    return Object.assign({}, keys, { registrationClosesAt: r && r.closesAt ? r.closesAt : '' });
  }

  /* ---- Check-in settings (Step 2.5) --------------------------------------------
     checkout: people also check out (optional); opensMinutes: how long before
     each session check-in opens. The database checks the same. */
  var CHECKIN = (TEXT.checkin) || {};
  function checkinHTML(c) {
    var opens = c && c.opensMinutes != null ? c.opensMinutes : (CHECKIN.opensMinutes == null ? 60 : CHECKIN.opensMinutes);
    var late = c && c.lateMinutes != null ? c.lateMinutes : (CHECKIN.lateMinutes == null ? 15 : CHECKIN.lateMinutes);
    return '<div class="field"><label class="label" for="chk-opens">Opens</label>' +
        '<p class="hint" id="chk-opens-hint">Minutes before each session starts (0 to 1,440). Check-in closes when the session ends.</p>' +
        '<div class="rep-row"><input class="input rep-num" type="number" id="chk-opens" min="0" max="1440" inputmode="numeric" aria-describedby="chk-opens-hint" value="' + esc(String(opens)) + '">' +
        '<span>minutes before</span></div></div>' +
      '<div class="field"><label class="label" for="chk-late">Late after</label>' +
        '<p class="hint" id="chk-late-hint">Someone who checks in more than this many minutes after the start is marked late (0 to 240). With check-out, leaving this early before the end counts as leaving early.</p>' +
        '<div class="rep-row"><input class="input rep-num" type="number" id="chk-late" min="0" max="240" inputmode="numeric" aria-describedby="chk-late-hint" value="' + esc(String(late)) + '">' +
        '<span>minutes</span></div></div>' +
      '<label class="check"><input type="checkbox" id="chk-out"' + (c && c.checkout ? ' checked' : '') + '><span><span class="check-title">People also check out</span>' +
        '<span class="check-desc">For events where it matters when people leave, such as a training day.</span></span></label>';
  }
  function readCheckin(form) {
    var o = form.querySelector('#chk-opens');
    return o ? { opens: o.value.trim(), late: form.querySelector('#chk-late').value.trim(), checkout: form.querySelector('#chk-out').checked } : null;
  }
  function checkinOf(keys) {
    return { checkout: !!keys.checkout, opensMinutes: keys.checkinOpensMinutes === '' ? 60 : +keys.checkinOpensMinutes,
      lateMinutes: keys.lateMinutes === '' ? 15 : +keys.lateMinutes };
  }

  function openEditor(e) {
    var isNew = !e;
    var choices = EV.groupChoices(role);
    if (!isNew && !choices.some(function (c) { return c.value === groupValue(e); })) {
      choices.unshift({ value: groupValue(e), label: EV.groupName(e) });
    }
    if (!choices.length) { UI.toast('Your role can’t create events.'); return; }
    var cats = DEMO.eventCategories.filter(function (c) { return c.active || (e && c.id === e.categoryId); });
    var people = WF.officialWorkers().slice().sort(function (a, b) { return WF.displayName(a).localeCompare(WF.displayName(b)); });
    var me = DEMO.currentWorker || {};
    var defaults = { date: '', start: '18:00', end: '19:30' };
    var sessions = isNew ? [{ id: '', title: '', startsAt: '', endsAt: '' }] : EV.sessions(e);
    var stored = isNew ? 'draft' : e.status;
    var startGroup = e ? groupValue(e) : choices[0].value;
    var startAudience = e ? EV.audience(e) : (function (g) { return EV.defaultAudience(g.dept, g.team); })(parseGroup(startGroup));

    var fields = [
      { name: 'title', label: 'Title', required: true, maxlength: 120, value: e ? e.title : '' },
      { name: 'categoryId', label: 'Category', type: 'select', required: true, value: e ? e.categoryId : '',
        options: [{ value: '', label: 'Choose a category' }].concat(cats.map(function (c) { return { value: c.id, label: c.name }; })) },
      { name: 'group', label: 'Whose event is it?', type: 'select', required: true, value: startGroup, options: choices,
        hint: 'Decides who can manage it.' },
      { name: 'audience', label: 'Who is invited', type: 'custom', required: true,
        hint: 'Only the people invited see the event, its place and its online link. Drafts stay hidden until published.',
        html: '<p class="aud-summary" data-aud-summary aria-live="polite"></p><div class="aud-box">' + audienceHTML(startGroup, startAudience) + '</div>' },
      { name: 'format', label: 'Format', type: 'select', required: true, value: e ? e.format : 'in_person',
        options: ['in_person', 'virtual', 'hybrid'].map(function (k) { return { value: k, label: FORMATS[k] || k }; }) },
      { name: 'location', label: 'Where', required: true, maxlength: 200, value: e ? e.location : '', hint: 'For example: Main Auditorium' },
      { name: 'virtualLink', label: 'Online meeting link', type: 'url', required: true, maxlength: 500, value: e ? e.virtualLink : '',
        hint: 'Starts with https://. Only people invited will see it.' },
      { name: 'organiserId', label: 'Organiser', type: 'select', value: e ? e.organiserId : (me.id || ''),
        options: [{ value: '', label: 'Not set' }].concat(people.map(function (w) { return { value: w.id, label: WF.displayName(w) }; })) },
      { name: 'description', label: 'Description', type: 'textarea', maxlength: 2000, value: e ? e.description : '' },
      { name: 'sessions', label: 'Sessions', type: 'custom', required: true,
        hint: 'One session for a meeting. For an event over several days, add a session for each day or part of a day.',
        html: '<div class="session-list">' + sessions.map(sessionRowHTML).join('') + '</div>' +
          '<button class="btn btn-outline btn-sm" type="button" data-add-session>' + icon('plus') + ' Add a session</button>' }
    ];
    if (isNew) {
      fields.push({ name: 'repeat', label: 'Repeats', type: 'custom',
        hint: 'For a meeting held regularly, for example every first Sunday. The dates follow the first session’s date.', html: repeatHTML() });
    }
    fields.push({ name: 'registration', label: 'Registration', type: 'custom', html: registrationHTML(e ? e.registration : null) });
    fields.push({ name: 'checkin', label: 'Check-in', type: 'custom', html: checkinHTML(e ? e.checkin : null) });
    var scope = isNew ? null : scopeField(e, 'edit');
    if (scope) fields.unshift(scope);
    if (stored === 'draft') {
      fields.push({ name: 'publish', label: 'Publish now', type: 'checkbox', value: false,
        hint: 'Leave unticked to save it as a draft that only organisers can see.' });
    }

    UI.openForm({
      title: isNew ? 'New event' : 'Edit ' + e.title,
      intro: !isNew && e.seriesId ? 'One date of a repeating event. ' + (e.changedAlone ? 'This date has been changed on its own.' : '') : '',
      submitLabel: isNew ? 'Save event' : 'Save changes',
      fields: fields,
      onReady: function (form) {
        var box = form.querySelector('.session-list');
        var counter = sessions.length;
        // Show the place or the link to match the format
        function syncFormat() {
          var f = form.elements.format.value;
          form.querySelector('[data-name="location"]').hidden = f === 'virtual';
          form.querySelector('[data-name="virtualLink"]').hidden = f === 'in_person';
        }
        form.elements.format.addEventListener('change', syncFormat);
        syncFormat();
        if (isNew) {
          var first = box.querySelector('.session-row');
          first.querySelector('[data-k="start"]').value = defaults.start;
          first.querySelector('[data-k="end"]').value = defaults.end;
        }
        form.querySelector('[data-add-session]').addEventListener('click', function () {
          var typed = readSessions(form), last = typed[typed.length - 1] || defaults;
          // A new session starts the day after the last one, at the same times
          var next = '';
          if (last.date) {
            var d = new Date(last.date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1);
            next = d.toISOString().slice(0, 10);
          }
          box.insertAdjacentHTML('beforeend', sessionRowHTML({ id: '', title: '' }, counter++));
          var row = box.lastElementChild;
          row.querySelector('[data-k="date"]').value = next;
          row.querySelector('[data-k="start"]').value = last.start || defaults.start;
          row.querySelector('[data-k="end"]').value = last.end || defaults.end;
          renumber(box);
          row.querySelector('[data-k="title"]').focus();
        });
        box.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-remove]');
          if (!b) return;
          var row = b.closest('.session-row'), focusTo = row.previousElementSibling || row.nextElementSibling;
          row.remove();
          renumber(box);
          if (focusTo) focusTo.querySelector('[data-k="title"]').focus();
        });
        renumber(box);

        // Repeats: the preview follows the choices and the first session's date
        if (isNew) {
          var rep = form.querySelector('.rep-box');
          rep.addEventListener('change', function () { syncRepeat(form); });
          rep.addEventListener('input', function () { syncRepeat(form); });
          box.addEventListener('change', function () { syncRepeat(form); });
          syncRepeat(form);
        }

        // Registration: the places and closing time only when it is on
        var regOn = form.querySelector('#reg-on');
        regOn.addEventListener('change', function () { form.querySelector('[data-reg-fields]').hidden = !regOn.checked; });

        // Who is invited
        var audBox = form.querySelector('.aud-box'), group = form.elements.group, touched = false;
        audBox.addEventListener('change', function (ev) {
          if (ev.target.name === 'aud') { touched = true; syncAudience(form); }
        });
        audBox.addEventListener('input', function (ev) {
          if (!ev.target.hasAttribute('data-aud-find')) return;
          var q = ev.target.value.trim().toLowerCase();
          ev.target.closest('.aud-section').querySelectorAll('.aud-list li').forEach(function (li) {
            li.hidden = !!q && li.textContent.toLowerCase().indexOf(q) < 0;
          });
        });
        // A different group: offer its choices, keeping the ticks that still apply
        group.addEventListener('change', function () {
          var g = parseGroup(group.value), keep = readAudience(form);
          audBox.innerHTML = audienceHTML(group.value, []);
          var offered = Array.prototype.map.call(audBox.querySelectorAll('input[name="aud"]'), function (x) { return x.value; });
          keep = touched ? keep.filter(function (p) { return offered.indexOf(partKey(p)) >= 0; }) : [];
          if (!keep.length) keep = EV.defaultAudience(g.dept, g.team);
          audBox.innerHTML = audienceHTML(group.value, keep);
          syncAudience(form);
        });
        syncAudience(form);
      },
      collect: function (form) {
        return { sessions: readSessions(form), audience: readAudience(form), rule: isNew ? readRule(form) : null, applyTo: readScope(form), reg: readRegistration(form), chk: readCheckin(form) };
      },
      validate: function (v) {
        var err = {};
        if (v.title.length < 3) err.title = 'Give the event a title (3 to 120 characters).';
        if (!v.categoryId) err.categoryId = 'Choose a category.';
        if (v.format !== 'virtual' && v.location.length < 2) err.location = 'Say where the event takes place.';
        if (v.format !== 'in_person' && !/^https:\/\/\S+$/.test(v.virtualLink)) err.virtualLink = 'Add the online meeting link. It starts with https://';
        if (!v.audience.length) err.audience = { text: 'Choose who is invited.', focus: 'input[name="aud"]' };
        // The first problem in the sessions; its field is marked and focused
        for (var i = 0; i < v.sessions.length; i++) {
          var s = v.sessions[i], n = 'Session ' + (i + 1) + ': ', at = '#ses-' + s.index + '-';
          var missing = !s.date ? 'date' : !s.start ? 'start' : !s.end ? 'end' : '';
          if (missing) { err.sessions = { text: n + 'add the date, start and end time.', focus: at + missing }; break; }
          if (s.end <= s.start) {
            err.sessions = { text: n + 'the end time must be after the start time. For an event past midnight, add a second session.', focus: at + 'end' };
            break;
          }
        }
        if (v.chk && !(/^[0-9]+$/.test(v.chk.opens) && +v.chk.opens <= 1440)) {
          err.checkin = { text: 'Check-in can open from 0 to 1,440 minutes (24 hours) before a session.', focus: '#chk-opens' };
        } else if (v.chk && !(/^[0-9]+$/.test(v.chk.late) && +v.chk.late <= 240)) {
          err.checkin = { text: '“Late after” must be from 0 to 240 minutes.', focus: '#chk-late' };
        }
        var r = v.reg;
        if (r && r.on) {
          if (r.cap !== '' && !(/^[0-9]+$/.test(r.cap) && +r.cap >= 1 && +r.cap <= MAX_PLACES)) {
            err.registration = { text: 'The number of places must be a whole number from 1 to ' + MAX_PLACES.toLocaleString('en-GB') + '.', focus: '#reg-cap' };
          } else if (!!r.date !== !!r.time) {
            err.registration = { text: 'Give both the date and the time registration closes, or neither.', focus: r.date ? '#reg-time' : '#reg-date' };
          } else if (r.date && !err.sessions) {
            var starts = Math.min.apply(null, v.sessions.map(function (s) { return new Date(EV.toISO(s.date, s.start)).getTime(); }));
            if (new Date(EV.toISO(r.date, r.time)).getTime() > starts) {
              err.registration = { text: 'Registration must close before the event starts.', focus: '#reg-date' };
            }
          }
        }
        if (v.rule && !err.sessions) {
          var d = v.sessions.map(function (s) { return s.date; }).sort()[0];
          try { EV.seriesDates(d, v.rule); } catch (x) {
            // Point at the setting the problem is about
            var at = /week of its month|fifth week/.test(x.message) ? '#rep-by' : /last date|end date|60 dates|two dates/.test(x.message)
              ? ('until' in v.rule ? '#rep-until' : '#rep-count') : /2 to 60/.test(x.message) ? '#rep-count' : /1 to 12/.test(x.message) ? '#rep-n' : '#rep-freq';
            err.repeat = { text: x.message, focus: at };
          }
        }
        return err;
      },
      onSave: function (v) {
        var g = v.group, dept = '', teamId = '';
        if (g.indexOf('t:') === 0) { teamId = g.slice(2); var t = EV.team(teamId); dept = t ? t.department.id : ''; }
        else if (g.indexOf('d:') === 0) dept = g.slice(2);
        var status = stored === 'draft' ? (v.publish ? 'scheduled' : 'draft') : stored;
        var details = {
          title: v.title, description: v.description, categoryId: v.categoryId, format: v.format,
          location: v.format === 'virtual' ? '' : v.location, virtualLink: v.format === 'in_person' ? '' : v.virtualLink,
          organiserId: v.organiserId, departmentId: dept, teamId: teamId, status: status
        };
        var sess = v.sessions.map(function (s) {
          return { id: s.id, title: s.title, startsAt: EV.toISO(s.date, s.start), endsAt: EV.toISO(s.date, s.end) };
        });
        // "Every worker" stands alone (the database does the same)
        var aud = v.audience.some(function (p) { return p.kind === 'all'; }) ? [{ kind: 'all', refId: '' }] : v.audience;
        var keys = Object.assign(registrationKeys(v.reg), { checkout: v.chk.checkout, checkinOpensMinutes: v.chk.opens, lateMinutes: v.chk.late });
        if (v.rule) return saveSeries(details, sess, aud, v.rule, keys);
        if (v.applyTo === 'following') return saveFollowing(e, details, sess, aud, keys);
        return Save.save(function (db) {
          return db.rpc('save_event', { p_id: isNew ? null : e.id, p_event: Object.assign({}, details, keys), p_sessions: sess, p_audience: aud }).then(function (r) {
            if (r.error) return r;
            // Read it back, so new sessions have the ids the database gave them
            return db.from('events').select('id, rescheduled_at, event_sessions(id, title, starts_at, ends_at)').eq('id', r.data).single();
          });
        }, function (data) {
          // Demo: a published event whose times change is marked "rescheduled" (the database does this itself)
          var times = function (list) {
            return list.map(function (s) { return new Date(s.startsAt).getTime() + '/' + new Date(s.endsAt).getTime(); }).sort().join(',');
          };
          var target = e || { id: 'e' + Date.now(), rescheduled: false };
          var moved = !isNew && e.status === 'scheduled' && times(EV.sessions(e)) !== times(sess);
          Object.assign(target, details, {
            sessions: data
              ? data.event_sessions.map(function (x) { return { id: x.id, title: x.title, startsAt: x.starts_at, endsAt: x.ends_at }; })
              : sess.map(function (s, i) { return Object.assign({}, s, { id: s.id || target.id + '-s' + Date.now() + i }); }),
            rescheduled: data ? !!data.rescheduled_at : (target.rescheduled || moved),
            audience: aud, registration: registrationOf(keys), checkin: checkinOf(keys)
          });
          // Connected: whether the organiser is invited is the database's call; read it again next visit
          if (data) delete target.invited;
          if (data) target.id = data.id;
          if (target.seriesId) target.changedAlone = true;
          if (isNew) DEMO.events.push(target);
          // Show the list the event now belongs to
          var st = EV.status(target);
          showSel.value = st === 'draft' ? 'draft' : st === 'completed' ? 'past' : 'upcoming';
          render();
          UI.toast((isNew ? 'Event created' : 'Changes saved') + (status === 'draft' ? ' as a draft' : '') + Save.note + '.');
        });
      }
    });
  }

  /* ---- Saving a series (Step 2.3) --------------------------------------------- */
  function sessionsFromDb(list) {
    return (list || []).map(function (x) { return { id: x.id, title: x.title, startsAt: x.starts_at, endsAt: x.ends_at }; });
  }
  function timesKey(list) {
    return list.map(function (s) { return new Date(s.startsAt).getTime() + '/' + new Date(s.endsAt).getTime(); }).sort().join(',');
  }
  /** A new repeating event: one event per date, all made by the database at once */
  function saveSeries(details, sess, aud, rule, keys) {
    var base = sess.map(function (s) { return EV.fromISO(s.startsAt).date; }).sort()[0];
    var dates = EV.seriesDates(base, rule);
    return Save.save(function (db) {
      return db.rpc('save_event_series', { p_event: Object.assign({}, details, keys), p_sessions: sess, p_audience: aud, p_rule: rule }).then(function (r) {
        if (r.error) return r;
        // Read the new events back, for the ids the database gave them
        return db.from('events').select('id, occurrence_on, event_sessions(id, title, starts_at, ends_at)').eq('series_id', r.data)
          .then(function (q) { return q.error ? q : { data: { id: r.data, events: q.data } }; });
      });
    }, function (data) {
      var sid = data ? data.id : 's' + Date.now();
      DEMO.eventSeries = DEMO.eventSeries || [];
      DEMO.eventSeries.push({ id: sid, startsOn: base, rule: rule });
      dates.forEach(function (d, i) {
        var row = data ? data.events.filter(function (x) { return x.occurrence_on === d; })[0] : null;
        var id = row ? row.id : sid + '-' + (i + 1);
        DEMO.events.push(Object.assign({}, details, {
          id: id, seriesId: sid, occurrenceOn: d, changedAlone: false, cancelReason: '', rescheduled: false, audience: aud,
          registration: registrationOf(shiftKeys(keys, base, d)), checkin: checkinOf(keys),
          sessions: row ? sessionsFromDb(row.event_sessions)
            : EV.shiftSessions(sess, base, d).map(function (s, j) { return Object.assign(s, { id: id + '-s' + (j + 1) }); })
        }));
      });
      showSel.value = details.status === 'draft' ? 'draft' : 'upcoming';
      render();
      UI.toast(dates.length + ' dates created' + (details.status === 'draft' ? ' as drafts' : '') + Save.note + '.');
    });
  }
  /** This date and the following ones: same details and audience; the sessions
      move with their dates (a session moved a day later moves every later one a day too) */
  function saveFollowing(e, details, sess, aud, keys) {
    var list = following(e);
    return Save.save(function (db) {
      return db.rpc('save_event_following', { p_id: e.id, p_event: Object.assign({}, details, keys), p_sessions: sess, p_audience: aud }).then(function (r) {
        if (r.error) return r;
        return db.from('events').select('id, status, rescheduled_at, event_sessions(id, title, starts_at, ends_at)')
          .in('id', list.map(function (o) { return o.id; }));
      });
    }, function (data) {
      list.forEach(function (o, k) {
        var row = data ? data.filter(function (x) { return x.id === o.id; })[0] : null;
        var old = EV.sessions(o);
        var mine = (o === e ? sess : EV.shiftSessions(sess, e.occurrenceOn, o.occurrenceOn)).map(function (s, i) {
          return Object.assign({}, s, { id: s.id || (old[i] && old[i].id) || o.id + '-s' + Date.now() + k + i });
        });
        var moved = o.status === 'scheduled' && timesKey(old) !== timesKey(mine);
        Object.assign(o, details, {
          sessions: row ? sessionsFromDb(row.event_sessions) : mine,
          rescheduled: row ? !!row.rescheduled_at : (o.rescheduled || moved),
          status: row ? row.status : details.status, audience: aud, changedAlone: false,
          registration: registrationOf(shiftKeys(keys, e.occurrenceOn, o.occurrenceOn)), checkin: checkinOf(keys)
        });
        if (data) delete o.invited;
      });
      render();
      UI.toast(list.length + ' dates changed' + Save.note + '.');
    });
  }

  function cancelEvent(e) {
    var scope = scopeField(e, 'cancel');
    var fields = [{ name: 'reason', label: 'Reason', type: 'textarea', required: true, maxlength: 300,
      hint: 'For example: moved to March, new date to follow.' }];
    if (scope) fields.unshift(scope);
    UI.openForm({
      title: 'Cancel ' + e.title + '?',
      intro: 'The event stays in the list, marked cancelled, with your reason. This can’t be undone: to hold it later, create a new event.',
      submitLabel: 'Cancel event',
      fields: fields,
      collect: function (form) { return { applyTo: readScope(form) }; },
      validate: function (v) { return v.reason.length < 3 ? { reason: 'Give a reason for cancelling.' } : {}; },
      onSave: function (v) {
        var all = v.applyTo === 'following', list = all ? following(e) : [e];
        return Save.save(function (db) {
          return all ? db.rpc('cancel_event_following', { p_id: e.id, p_reason: v.reason })
            : db.rpc('cancel_event', { p_id: e.id, p_reason: v.reason });
        }, function () {
          list.forEach(function (o) { o.status = 'cancelled'; o.cancelReason = v.reason; });
          render();
          UI.toast((all ? list.length + ' dates of ' + e.title + ' cancelled' : e.title + ' cancelled') + Save.note + '.');
        });
      }
    });
  }

  /* ---- Categories (Directorate) ---------------------------------------------- */
  var catList = document.getElementById('category-list');
  function renderCategories() {
    var section = document.getElementById('category-section');
    section.hidden = !canCategories;
    if (!canCategories) return;
    catList.innerHTML = DEMO.eventCategories.map(function (c) {
      var used = DEMO.events.filter(function (e) { return e.categoryId === c.id; }).length;
      return '<li class="unit-row' + (c.active ? '' : ' is-inactive') + '"><div class="unit-row-main">' +
        '<span class="unit-row-name">' + esc(c.name) + '</span>' +
        (c.active ? '' : ' <span class="pill status-pill status-suspended">Not in use</span>') +
        '<span class="unit-row-meta">' + used + ' event' + (used === 1 ? '' : 's') + '</span></div>' +
        '<div class="row-actions"><button class="btn btn-outline btn-sm" type="button" data-edit="' + esc(c.id) + '">' + icon('pencil') +
          'Rename<span class="sr-only"> ' + esc(c.name) + '</span></button>' +
        '<button class="btn-link" type="button" data-toggle="' + esc(c.id) + '">' + (c.active ? 'Deactivate' : 'Reactivate') +
          '<span class="sr-only"> ' + esc(c.name) + '</span></button></div></li>';
    }).join('');
  }
  function catById(id) { return DEMO.eventCategories.filter(function (c) { return c.id === id; })[0]; }

  function editCategory(c) {
    var isNew = !c;
    UI.openForm({
      title: isNew ? 'Add a category' : 'Rename ' + c.name,
      submitLabel: isNew ? 'Add category' : 'Save changes',
      fields: [{ name: 'name', label: 'Category name', required: true, maxlength: 60, value: c ? c.name : '' }],
      validate: function (v) {
        if (v.name.length < 2) return { name: 'Enter the category name.' };
        if (DEMO.eventCategories.some(function (x) { return x !== c && x.name.toLowerCase() === v.name.toLowerCase(); })) {
          return { name: 'There is already a category with this name.' };
        }
        return {};
      },
      onSave: function (v) {
        return Save.save(function (db) {
          return isNew
            ? db.from('event_categories').insert({ name: v.name }).select('id').single()
            : db.from('event_categories').update({ name: v.name }).eq('id', c.id).select('id');
        }, function (data) {
          if (isNew) DEMO.eventCategories.push({ id: data ? data.id : 'cat-' + Date.now(), name: v.name, active: true });
          else c.name = v.name;
          render();
          UI.toast((isNew ? v.name + ' added' : 'Renamed to ' + v.name) + Save.note + '.');
        });
      }
    });
  }
  function toggleCategory(c) {
    UI.confirm({
      title: (c.active ? 'Deactivate ' : 'Reactivate ') + c.name + '?',
      message: c.active
        ? 'Organisers won’t be able to choose it for new events. Events already using it keep it. You can reactivate it at any time.'
        : 'Organisers will be able to choose it again.',
      confirmLabel: c.active ? 'Deactivate' : 'Reactivate',
      onConfirm: function () {
        return Save.save(function (db) {
          return db.from('event_categories').update({ active: !c.active }).eq('id', c.id).select('id');
        }, function () {
          c.active = !c.active;
          render();
          UI.toast(c.name + (c.active ? ' reactivated' : ' deactivated') + Save.note + '.');
        });
      }
    });
  }

  /* ---- Wiring ------------------------------------------------------------------ */
  list.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    var parts = b.getAttribute('data-act').split('|');
    if (parts[0] === 'fold') {
      opened[parts[1]] = !opened[parts[1]];
      render();
      var again = list.querySelector('[data-act="fold|' + parts[1] + '"]');
      if (again) again.focus();
      return;
    }
    var e = byId(parts[1]);
    if (!e) return;
    if (parts[0] === 'edit') openEditor(e); else if (parts[0] === 'replies') openReplies(e); else cancelEvent(e);
  });
  catList.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-edit], [data-toggle]');
    if (!b) return;
    if (b.hasAttribute('data-edit')) editCategory(catById(b.getAttribute('data-edit')));
    else toggleCategory(catById(b.getAttribute('data-toggle')));
  });
  document.getElementById('add-event').addEventListener('click', function () { openEditor(null); });
  document.getElementById('add-category').addEventListener('click', function () { editCategory(null); });
  showSel.addEventListener('change', render);
  catSel.addEventListener('change', render);

  var lead = { all: 'Meetings, workshops and conferences across the church. An event can have several sessions, for example one per day of a conference.',
    dept: 'Your department’s meetings and events, including its teams’. An event can have several sessions.',
    team: 'Your team’s meetings. An event can have several sessions.' }[EV.scope(role)];
  if (lead) document.getElementById('events-lead').textContent = lead;

  render();
})();
