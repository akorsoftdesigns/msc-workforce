/* ==========================================================================
   MSC Workforce — Volunteer (volunteer.html), Step 4.1
   volunteer.html       * Help needed: open slots on events I'm invited to,
                          with how full each is and any clash (on duty, or on
                          another slot, at the same time). "Offer to help"
                          sends an application, with an optional note.
                        * My volunteering: my applications and their answers;
                          withdraw before the slot starts (once accepted, only
                          if Settings allows: volunteer_withdraw).
                        * Events you organise: for the people who manage
                          volunteers (APP.permissions.manageVolunteers, or the
                          event's organiser).
   volunteer.html?e=ID  One event: add, edit, close or delete slots; accept or
                        decline each application, with an optional note; add
                        or remove helpers from outside the church (Step 4.2):
                        a name and one contact, only with their agreement,
                        deleted automatically some days after the event.
   volunteer.html?report=ID  The event's Volunteers report (Step 4.3): per
                        slot, needed, accepted and present, and hours served;
                        each figure opens its list. Outside helpers are marked
                        present here; workers count from their check-in. The
                        CSV download (no contacts) is logged when connected.
   Every change goes through VO.call (volunteers.js): the database checks it
   in the live app; the demo applies the same rules in memory.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, VO = window.VO, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !EV || !VO || M.denied) return;
  var APP = window.APP, esc = M.esc, icon = window.icon, T = APP.volunteers || {};
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var eventId = params.get('e') || '', reportId = params.get('report') || '';
  var board = [], mine = [], event = null, report = null, lists = {}, lastList = '';
  var note = function () { return (Save && Save.note) || ''; };

  function problem(text) {
    $('vo-problem').hidden = !text;
    $('vo-problem').textContent = text || '';
  }
  function people(n) { return n + (n === 1 ? ' person' : ' people'); }
  function warningsHTML(list) {
    return (list || []).map(function (w) { return '<span class="unit-row-meta du-warning">' + icon('alert') + ' ' + esc(w) + '</span>'; }).join('');
  }
  /** Put focus on a redrawn element after a pop-up has closed */
  function refocus(selector, fallback) {
    setTimeout(function () { (document.querySelector(selector) || $(fallback) || $('main')).focus(); }, 60);
  }

  /* ---- Every worker ---------------------------------------------------------- */
  function boardHTML(x) {
    var full = x.accepted >= x.needed, what = '<span class="sr-only">: ' + esc(x.title) + ', ' + esc(x.eventTitle) + '</span>';
    return '<li class="unit-row sc-duty" id="s-' + esc(x.id) + '" tabindex="-1"><div class="unit-row-main">' +
        '<span class="unit-row-name">' + esc(x.title) + '</span> ' + VO.slotStatusHTML(x) +
        '<span class="unit-row-meta">' + icon('calendar') + ' ' + esc(VO.timeText(x)) + '</span>' +
        '<span class="unit-row-meta">' + icon('ticket') + ' ' + esc(VO.eventText(x)) + (x.location ? ' · ' + esc(x.location) : '') + '</span>' +
        '<span class="unit-row-meta">' + icon('users') + ' ' + esc(VO.placesText(x)) + '</span>' +
        (x.description ? '<span class="unit-row-meta">' + esc(x.description) + '</span>' : '') +
        warningsHTML(x.warnings) +
      '</div>' + (x.open && !full ? '<div class="row-actions"><button class="btn btn-primary btn-sm" type="button" data-act="apply|' + esc(x.id) + '">' +
        icon('heart') + ' Offer to help' + what + '</button></div>' : '') + '</li>';
  }
  function mineHTML(v) {
    var what = '<span class="sr-only">: ' + esc(v.title) + ', ' + esc(v.eventTitle) + '</span>';
    var canWithdraw = v.open && (v.status === 'applied' || (v.status === 'accepted' && VO.withdrawAllowed()));
    var extra = '';
    if (v.eventCancelled) extra = 'This event was cancelled.';
    else if (v.status === 'applied') extra = 'Waiting for the organiser to decide. You’ll get a notification.';
    else if (v.status === 'accepted' && v.open && !VO.withdrawAllowed()) extra = 'To step down, speak to the organiser.';
    return '<li class="unit-row sc-duty' + (v.open ? '' : ' is-inactive') + '" id="v-' + esc(v.id) + '" tabindex="-1"><div class="unit-row-main">' +
        '<span class="unit-row-name">' + esc(v.title) + '</span> ' + VO.statusHTML(v.status) +
        '<span class="unit-row-meta">' + icon('calendar') + ' ' + esc(VO.timeText(v)) + '</span>' +
        '<span class="unit-row-meta">' + icon('ticket') + ' ' + esc(VO.eventText(v)) + (v.location ? ' · ' + esc(v.location) : '') + '</span>' +
        (v.note ? '<span class="unit-row-meta">Your note: ' + esc(v.note) + '</span>' : '') +
        (v.decisionNote ? '<span class="unit-row-meta">From the organiser: ' + esc(v.decisionNote) + '</span>' : '') +
        (extra ? '<span class="unit-row-meta">' + esc(extra) + '</span>' : '') +
      '</div>' + (canWithdraw ? '<div class="row-actions"><button class="btn btn-outline btn-sm" type="button" data-act="withdraw|' + esc(v.id) + '">' +
        icon('x') + ' Withdraw' + what + '</button></div>' : '') + '</li>';
  }
  function manageHTML(e) {
    var parts = [e.slots === 1 ? '1 slot' : e.slots + ' slots'];
    if (e.slots) parts.push(e.accepted + ' of ' + e.needed + ' places filled');
    if (e.waiting) parts.push(e.waiting + ' waiting for a decision');
    return '<li class="unit-row du-row"><div class="unit-row-main">' +
      '<a class="unit-row-name" href="volunteer.html?e=' + encodeURIComponent(e.id) + '">' + esc(e.title) + '</a> ' +
      (e.published ? '' : '<span class="status-pill status-pending">Draft</span>') +
      (e.waiting ? ' <span class="status-pill status-suspended">' + esc(e.waiting === 1 ? '1 to decide' : e.waiting + ' to decide') + '</span>' : '') +
      '<span class="unit-row-meta">' + icon('calendar') + ' ' + esc(EV.day(e.startsAt)) + '</span>' +
      '<span class="unit-row-meta">' + icon('users') + ' ' + esc(parts.join(' · ')) + '</span>' +
      '</div></li>';
  }
  function renderList() {
    var open = board.filter(function (x) { return !x.mine; });
    $('vo-board').innerHTML = open.length ? open.map(boardHTML).join('')
      : '<li class="empty-state">' + icon('heart') + '<p>No help needed right now. When an event you’re invited to needs volunteers, it shows here.</p></li>';
    var next = mine.filter(function (v) { return v.open; });
    var past = mine.filter(function (v) { return !v.open; }).reverse().slice(0, T.pastShown || 10);
    var accepted = next.filter(function (v) { return v.status === 'accepted' && !v.eventCancelled; }).length;
    $('vo-mine-hint').hidden = !accepted;
    $('vo-mine-hint').textContent = accepted ? 'Your accepted places are on My Schedule too.' : '';
    $('vo-mine').innerHTML = (next.length || past.length) ? next.concat(past).map(mineHTML).join('')
      : '<li class="empty-state"><p>You haven’t offered to help yet.</p></li>';
  }
  function loadList() {
    $('vo-list-view').hidden = false;
    if (VO.noWorker()) {
      [].forEach.call(document.querySelectorAll('#vo-list-view section.card'), function (el) { el.hidden = el.id !== 'vo-manage-section'; });
      problem('Your account has no worker record, so there’s no volunteering to show.');
    }
    // Events with slots are listed; the others (still to come) are offered in a list
    var jobs = [VO.call('manage_volunteer_events').then(function (list) {
      list = list || [];
      var withSlots = list.filter(function (e) { return e.slots > 0; });
      var others = list.filter(function (e) { return !e.slots && new Date(e.startsAt) > new Date(); });
      $('vo-manage-section').hidden = !list.length;
      $('vo-manage').innerHTML = withSlots.length ? withSlots.map(manageHTML).join('')
        : '<li class="empty-state"><p>None of your events has volunteer slots yet.</p></li>';
      $('vo-other-form').hidden = !others.length;
      $('vo-other').innerHTML = others.map(function (e) {
        return '<option value="' + esc(e.id) + '">' + esc(e.title + ', ' + EV.day(e.startsAt) + (e.published ? '' : ' (draft)')) + '</option>';
      }).join('');
    })];
    if (!VO.noWorker()) {
      jobs.push(Promise.all([VO.call('volunteer_board'), VO.call('my_volunteering')]).then(function (r) {
        board = r[0] || []; mine = r[1] || []; renderList();
      }));
    }
    return Promise.all(jobs).catch(function (err) { problem(err.message); });
  }

  function offer(x) {
    UI.openForm({
      title: 'Offer to help: ' + x.title,
      intro: VO.eventText(x) + ', ' + VO.timeText(x) + '. The organiser decides and you’ll get a notification either way.' +
        (x.warnings && x.warnings.length ? ' Note: ' + x.warnings.join('; ') + '.' : ''),
      submitLabel: 'Offer to help',
      fields: [{ name: 'note', label: 'A note for the organiser', type: 'textarea', maxlength: 300, value: '',
        hint: 'For example if you can only stay part of the time. Only the organiser sees it. Up to 300 characters.' }],
      onSave: function (v) {
        return VO.call('apply_to_volunteer', { p_opportunity: x.id, p_note: v.note }).then(function (res) {
          return loadList().then(function () {
            refocus('#v-' + (res && res.id), 'vo-mine-title');
            UI.toast('Thank you. The organiser will let you know' + note() + '.');
          });
        });
      }
    });
  }
  function withdraw(v) {
    UI.confirm({
      title: 'Withdraw from ' + v.title + '?',
      message: v.status === 'accepted' ? 'Your place goes back to the organiser, who is told. You can offer again later if there’s still room.'
        : 'Your offer is taken back. You can offer again later if there’s still room.',
      confirmLabel: 'Withdraw',
      onConfirm: function () {
        return VO.call('withdraw_volunteer', { p_application: v.id }).then(loadList).then(function () {
          refocus('#vo-mine-title', 'main');
          UI.toast('Withdrawn' + note() + '.');
        });
      }
    });
  }
  $('vo-other-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    if ($('vo-other').value) location.href = 'volunteer.html?e=' + encodeURIComponent($('vo-other').value);
  });
  $('vo-board').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    var x = board.filter(function (o) { return o.id === b.getAttribute('data-act').split('|')[1]; })[0];
    if (x) offer(x);
  });
  $('vo-mine').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    var v = mine.filter(function (o) { return o.id === b.getAttribute('data-act').split('|')[1]; })[0];
    if (v) withdraw(v);
  });

  /* ---- One event --------------------------------------------------------------- */
  function applicationHTML(o, a) {
    var label = '<span class="sr-only">: ' + esc(a.name) + ', ' + esc(o.title) + '</span>', buttons = '';
    if (o.open && a.status !== 'accepted' && o.accepted < o.needed) {
      buttons += '<button class="btn btn-primary btn-sm" type="button" data-act="accept|' + esc(a.id) + '">' + icon('check') + ' Accept' + label + '</button>';
    }
    if (o.open && a.status !== 'declined') {
      buttons += '<button class="btn btn-outline btn-sm" type="button" data-act="decline|' + esc(a.id) + '">' +
        (a.status === 'accepted' ? 'Withdraw their place' : 'Decline') + label + '</button>';
    }
    return '<li class="unit-row du-person' + (a.status === 'declined' ? ' is-inactive' : '') + '"><div class="unit-row-main">' +
        '<span class="unit-row-name">' + esc(a.name) + '</span> ' + VO.statusHTML(a.status) +
        (a.note ? '<span class="unit-row-meta">Their note: ' + esc(a.note) + '</span>' : '') +
        (a.decisionNote ? '<span class="unit-row-meta">Your note: ' + esc(a.decisionNote) + '</span>' : '') +
        (a.status !== 'declined' ? warningsHTML(a.warnings) : '') +
      '</div>' + (buttons ? '<div class="row-actions">' + buttons + '</div>' : '') + '</li>';
  }
  /** A helper from outside the church (Step 4.2): name, contact, when the details go */
  function externalHTML(o, h) {
    if (h.detailsRemoved) {
      return '<li class="unit-row du-person"><div class="unit-row-main"><span class="unit-row-name">' + esc(T.outsideLabel || 'From outside the church') + '</span>' +
        (h.present ? ' <span class="status-pill status-active">' + icon('check') + ' Present</span>' : '') +
        '<span class="unit-row-meta">Their name and contact have been deleted.</span></div></li>';
    }
    var label = '<span class="sr-only">: ' + esc(h.name) + ', ' + esc(o.title) + '</span>';
    var href = h.contactKind === 'email' ? 'mailto:' + h.contact : 'tel:' + h.contact.replace(/[^0-9+]/g, '');
    return '<li class="unit-row du-person"><div class="unit-row-main">' +
        '<span class="unit-row-name">' + esc(h.name) + '</span> <span class="status-pill status-active">' + esc(T.outsideLabel || 'From outside the church') + '</span>' +
        (h.present ? ' <span class="status-pill status-active">' + icon('check') + ' Present</span>' : '') +
        '<span class="unit-row-meta">' + icon(h.contactKind === 'email' ? 'mail' : 'phone') + ' <a href="' + esc(href) + '">' + esc(h.contact) + '</a></span>' +
        '<span class="unit-row-meta">' + esc('Agreement confirmed by ' + (h.consentBy || 'a leader') + '. Details deleted on ' + EV.day(h.removeOn + 'T12:00:00Z') + '.') + '</span>' +
      '</div>' + (o.open ? '<div class="row-actions"><button class="btn btn-outline btn-sm" type="button" data-act="unhelp|' + esc(h.id) + '">' +
        icon('x') + ' Remove' + label + '</button></div>' : '') + '</li>';
  }
  function slotHTML(o) {
    var name = '<span class="sr-only">: ' + esc(o.title) + '</span>';
    var waiting = o.applications.some(function (a) { return a.status === 'applied' || a.status === 'accepted'; }) || (o.externals || []).length > 0;
    var left = Math.max(o.needed - o.accepted, 0);
    var buttons = !o.open ? '' :
      (left ? '<button class="btn btn-outline btn-sm" type="button" data-act="help|' + esc(o.id) + '">' + icon('plus') + ' Add someone from outside' + name + '</button>' : '') +
      '<button class="btn btn-outline btn-sm" type="button" data-act="edit|' + esc(o.id) + '">' + icon('pencil') + ' Edit' + name + '</button>' +
      '<button class="btn btn-outline btn-sm" type="button" data-act="' + (o.status === 'open' ? 'close' : 'reopen') + '|' + esc(o.id) + '">' +
        (o.status === 'open' ? 'Close' : 'Reopen') + name + '</button>' +
      (waiting ? '' : '<button class="btn btn-outline btn-sm" type="button" data-act="delete|' + esc(o.id) + '">' + icon('x') + ' Delete' + name + '</button>') +
      // Step 5.5: ask for help on WhatsApp while places are left
      (left && o.status === 'open' && window.SHARE ? window.SHARE.button('volunteer', {
        title: o.title, event: o.eventTitle + (o.sessionTitle ? ', ' + o.sessionTitle : ''), when: VO.timeText(o),
        link: window.SHARE.appLink('volunteer.html')
      }, o.title) : '');
    return '<section class="card page-section du-position" aria-labelledby="o-' + esc(o.id) + '">' +
      '<div class="card-head"><h2 class="card-title" id="o-' + esc(o.id) + '" tabindex="-1">' + esc(o.title) +
        '<span class="card-title-sub">' + esc(VO.placesText(o) + (left ? ' · ' + people(left) + ' still needed' : ' · full')) + '</span></h2>' +
        (buttons ? '<div class="row-actions">' + buttons + '</div>' : '') + '</div>' +
      '<p class="hint">' + icon('calendar') + ' ' + esc(VO.timeText(o)) + (o.sessionTitle ? ' · ' + esc(o.sessionTitle) : '') + ' ' + VO.slotStatusHTML(o) + '</p>' +
      (o.description ? '<p class="du-slot-text">' + esc(o.description) + '</p>' : '') +
      '<ul class="unit-rows du-people" role="list">' + (o.applications.length || (o.externals || []).length
        ? o.applications.map(function (a) { return applicationHTML(o, a); }).join('') + (o.externals || []).map(function (h) { return externalHTML(o, h); }).join('')
        : '<li class="empty-state"><p>Nobody has offered yet.</p></li>') + '</ul></section>';
  }
  function renderEvent() {
    var e = event, needed = 0, filled = 0, waiting = 0;
    e.opportunities.forEach(function (o) {
      needed += o.needed; filled += o.accepted;
      waiting += o.applications.filter(function (a) { return a.status === 'applied'; }).length;
    });
    var s = EV.sessions({ sessions: e.sessions });
    document.title = e.eventTitle + ' · Volunteers · MSC Workforce';
    $('vo-title').textContent = e.eventTitle;
    $('vo-when').textContent = s.length ? EV.day(s[0].startsAt) + (s.length > 1 ? ' to ' + EV.day(s[s.length - 1].startsAt) : '') : '';
    $('vo-draft').hidden = e.published;
    $('vo-draft').textContent = e.published ? '' : 'This event is a draft. Workers can’t see its volunteer slots until it’s published.';
    $('vo-summary').textContent = e.opportunities.length
      ? (e.opportunities.length === 1 ? '1 slot' : e.opportunities.length + ' slots') + ' · ' + filled + ' of ' + needed + ' places filled' +
        (waiting ? ' · ' + waiting + ' waiting for your decision' : '') + '.'
      : 'No volunteer slots yet. Add one for each kind of help the event needs.';
    $('vo-add').hidden = !openSessions().length;
    $('vo-report-link').href = 'volunteer.html?report=' + encodeURIComponent(e.eventId);
    $('vo-report-link').hidden = !e.opportunities.length;
    $('vo-slots').innerHTML = e.opportunities.map(slotHTML).join('');
  }
  function loadEvent() {
    $('vo-event-view').hidden = false;
    return VO.call('event_volunteers', { p_event: eventId }).then(function (e) { event = e; renderEvent(); }, function (err) {
      $('vo-event-view').hidden = true;
      problem(err.message);
    });
  }
  function openSessions() {
    return (event ? event.sessions : []).filter(function (s) { return new Date(s.endsAt) > new Date(); });
  }
  function slotById(id) { return event.opportunities.filter(function (o) { return o.id === id; })[0]; }
  function appById(id) {
    var out = null;
    event.opportunities.forEach(function (o) { o.applications.forEach(function (a) { if (a.id === id) out = out || { slot: o, app: a }; }); });
    return out;
  }
  function editSlot(o) {
    var sessions = openSessions(), session = o ? event.sessions.filter(function (s) { return s.id === o.sessionId; })[0] : null;
    var label = function (s) { return (s.title ? s.title + ' · ' : '') + EV.day(s.startsAt) + ', ' + EV.time(s.startsAt) + '–' + EV.time(s.endsAt); };
    var fields = [];
    if (!o) {
      fields.push({ name: 'session', label: 'Which session', type: 'select', required: true, value: sessions.length === 1 ? sessions[0].id : '',
        options: (sessions.length === 1 ? [] : [{ value: '', label: 'Choose a session' }]).concat(sessions.map(function (s) { return { value: s.id, label: label(s) }; })) });
    }
    fields.push(
      { name: 'title', label: 'What help is needed', type: 'text', required: true, maxlength: 80, value: o ? o.title : '',
        hint: 'For example “Registration desk” or “Car park marshals”. 2 to 80 characters.' },
      { name: 'description', label: 'What volunteers will do', type: 'textarea', maxlength: 500, value: o ? o.description : '' },
      { name: 'needed', label: 'People needed', type: 'text', required: true, maxlength: 3, value: o ? String(o.needed) : '2',
        hint: 'From 1 to ' + (T.maxPeople || 50) + '.' },
      { name: 'from', label: 'From', type: 'time', required: true, value: o ? EV.fromISO(o.startsAt).time : '',
        hint: 'On the day of the session. Leave the times as they are to match the session.' },
      { name: 'to', label: 'Until', type: 'time', required: true, value: o ? EV.fromISO(o.endsAt).time : '' });
    UI.openForm({
      title: o ? 'Edit: ' + o.title : 'Add a volunteer slot',
      intro: o ? (session ? label(session) : '') : 'Workers invited to this event can offer to help once it’s published. You decide who is accepted.',
      submitLabel: o ? 'Save' : 'Add slot',
      fields: fields,
      onReady: function (form) {
        // A new slot starts with its session's times
        var pick = form.elements.session;
        var fill = function () {
          var s = sessions.filter(function (x) { return x.id === pick.value; })[0];
          if (!s) return;
          form.elements.from.value = EV.fromISO(s.startsAt).time;
          form.elements.to.value = EV.fromISO(s.endsAt).time;
        };
        if (pick) { pick.addEventListener('change', fill); fill(); }
      },
      validate: function (v) {
        var err = {}, n = Number(v.needed);
        if (!o && !v.session) err.session = 'Choose the session.';
        if (v.title.length < 2) err.title = 'Name the slot in 2 to 80 characters.';
        if (!/^\d+$/.test(v.needed) || n < 1 || n > (T.maxPeople || 50)) err.needed = 'Choose between 1 and ' + (T.maxPeople || 50) + ' people.';
        else if (o && n < o.accepted) err.needed = 'Already ' + o.accepted + ' people are accepted. Decline some first.';
        if (!v.from) err.from = 'Choose a start time.';
        if (!v.to) err.to = 'Choose an end time.';
        else if (v.from && v.to <= v.from) err.to = 'The slot must end after it starts.';
        return err;
      },
      onSave: function (v) {
        var s = o ? session : sessions.filter(function (x) { return x.id === v.session; })[0];
        var date = EV.fromISO(s.startsAt).date;
        return VO.call('save_volunteer_opportunity', { p_id: o ? o.id : null, p: { sessionId: s.id, title: v.title, description: v.description,
          needed: Number(v.needed), startsAt: EV.toISO(date, v.from), endsAt: EV.toISO(date, v.to), status: o ? o.status : 'open' } }).then(function (id) {
          return loadEvent().then(function () { refocus('#o-' + id, 'vo-title'); UI.toast((o ? 'Slot saved' : 'Slot added') + note() + '.'); });
        });
      }
    });
  }
  function setStatus(o, status) {
    return VO.call('save_volunteer_opportunity', { p_id: o.id, p: { title: o.title, description: o.description, needed: o.needed,
      startsAt: o.startsAt, endsAt: o.endsAt, status: status } }).then(loadEvent).then(function () {
      refocus('[data-act="' + (status === 'open' ? 'close' : 'reopen') + '|' + o.id + '"]', 'o-' + o.id);
      UI.toast((status === 'open' ? 'Slot reopened' : 'Slot closed: no new offers') + note() + '.');
    });
  }
  /** Add a helper from outside the church: a name, one contact, and their agreement */
  function addHelper(o) {
    UI.openForm({
      title: 'Add someone from outside the church',
      intro: o.title + ', ' + VO.timeText(o) + '. For a helper who isn’t a church worker, such as a visiting minister’s team. ' +
        'They get no account and aren’t added to the workforce. Only the people who manage this event see their details, ' +
        'which are deleted ' + (event.externalDays || T.externalDays || 30) + ' days after the event.',
      submitLabel: 'Add helper',
      fields: [
        { name: 'name', label: 'Their name', type: 'text', required: true, maxlength: 80, value: '' },
        { name: 'contact', label: 'One phone number or email address', type: 'text', required: true, maxlength: 120, value: '',
          hint: 'Just one way to reach them about this event.' },
        { name: 'consent', label: 'They agreed to their name and contact being kept for this event', type: 'checkbox', value: false,
          hint: 'Ask them first. You’re recorded as the person who confirmed it.' }
      ],
      validate: function (v) {
        var err = {};
        if (v.name.replace(/\s+/g, ' ').length < 2) err.name = 'Enter their name in 2 to 80 characters.';
        if (!VO.contactKind(v.contact)) err.contact = 'Enter one phone number or one email address.';
        if (!v.consent) err.consent = 'Ask them first, then tick this box.';
        return err;
      },
      onSave: function (v) {
        return VO.call('add_external_volunteer', { p_opportunity: o.id, p: { name: v.name, contact: v.contact, consent: v.consent } }).then(loadEvent).then(function () {
          refocus('#o-' + o.id, 'vo-title');
          UI.toast(v.name.trim() + ' added' + note() + '.');
        });
      }
    });
  }
  function decline(f) {
    var accepted = f.app.status === 'accepted';
    UI.openForm({
      title: (accepted ? 'Withdraw the place of ' : 'Decline ') + f.app.name,
      intro: f.slot.title + '. They’ll get a notification, with your note if you add one.',
      submitLabel: accepted ? 'Withdraw their place' : 'Decline',
      fields: [{ name: 'note', label: 'A note for them', type: 'textarea', maxlength: 300, value: '',
        hint: 'For example “Thank you, we have enough people.” Up to 300 characters.' }],
      onSave: function (v) {
        return VO.call('decide_volunteer', { p_application: f.app.id, p_accept: false, p_note: v.note }).then(loadEvent).then(function () {
          refocus('#o-' + f.slot.id, 'vo-title');
          UI.toast((accepted ? 'Place withdrawn' : 'Declined') + note() + '.');
        });
      }
    });
  }
  $('vo-add').addEventListener('click', function () { editSlot(null); });
  $('vo-slots').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b || !event) return;
    var p = b.getAttribute('data-act').split('|'), o = slotById(p[1]), f = appById(p[1]);
    var fail = function (err) { UI.toast(err.message); };
    if (p[0] === 'edit') editSlot(o);
    else if (p[0] === 'close') setStatus(o, 'closed').catch(fail);
    else if (p[0] === 'reopen') setStatus(o, 'open').catch(fail);
    else if (p[0] === 'delete') {
      UI.confirm({ title: 'Delete ' + o.title + '?', message: 'Nobody has offered for it, so nobody is affected.', confirmLabel: 'Delete',
        onConfirm: function () {
          return VO.call('delete_volunteer_opportunity', { p_id: o.id }).then(loadEvent).then(function () {
            refocus('#vo-add', 'vo-title'); UI.toast('Slot deleted' + note() + '.');
          });
        } });
    } else if (p[0] === 'accept') {
      VO.call('decide_volunteer', { p_application: f.app.id, p_accept: true, p_note: '' }).then(loadEvent).then(function () {
        refocus('#o-' + f.slot.id, 'vo-title');
        UI.toast(f.app.name + ' accepted. They’ve been told' + note() + '.');
      }).catch(fail);
    } else if (p[0] === 'decline') decline(f);
    else if (p[0] === 'help') addHelper(o);
    else if (p[0] === 'unhelp') {
      var slot = event.opportunities.filter(function (s) { return (s.externals || []).some(function (h) { return h.id === p[1]; }); })[0];
      var h = slot.externals.filter(function (x) { return x.id === p[1]; })[0];
      UI.confirm({ title: 'Remove ' + h.name + '?', message: 'Their name and contact are deleted now, and the place is free again.', confirmLabel: 'Remove',
        onConfirm: function () {
          return VO.call('remove_external_volunteer', { p_id: h.id }).then(loadEvent).then(function () {
            refocus('#o-' + slot.id, 'vo-title'); UI.toast(h.name + ' removed' + note() + '.');
          });
        } });
    }
  });

  /* ---- The Volunteers report (Step 4.3) ------------------------------------------ */
  var ATTENDED = (APP.attendance || {}).attended || ['present', 'late', 'left_early'];
  /** "1.5 hours" */
  function hoursText(n) { var v = Math.round(n * 100) / 100; return v + (v === 1 ? ' hour' : ' hours'); }
  function outsideName(p) {
    return p.name || (p.detailsRemoved ? (T.outsideLabel || 'From outside the church') + ' (details deleted)' : 'Helper from outside the church');
  }
  // A volunteer the event didn't expect (not on its invited list) and who
  // didn't check in is "not applicable" to attendance: here, "Not checked in"
  function attLabel(p) { return p.attendance === 'not_applicable' ? 'Not checked in' : (window.ATT ? window.ATT.info(p.attendance).label : p.attendance); }
  function figures(slots) {
    var f = { needed: 0, accepted: [], present: [], absent: [], hours: 0 };
    slots.forEach(function (s) {
      f.needed += s.needed;
      s.people.forEach(function (p) {
        var row = { slot: s, p: p };
        f.accepted.push(row);
        if (p.present) { f.present.push(row); f.hours += s.hours; } else f.absent.push(row);
      });
    });
    return f;
  }
  /** One person in a list: name, kind, and how they count */
  function personHTML(row, withSlot) {
    var p = row.p, s = row.slot;
    var how = p.kind === 'worker'
      ? (p.attendance !== 'not_applicable' && window.ATT ? window.ATT.pill(p.attendance) : '<span class="status-pill">' + esc(attLabel(p)) + '</span>')
      : '<span class="status-pill' + (p.present ? ' status-active' : '') + '">' + (p.present ? icon('check') + ' Marked present' : 'Not marked present') + '</span>';
    return '<li class="unit-row du-person"><div class="unit-row-main"><span class="unit-row-name">' +
      esc(p.kind === 'worker' ? p.name : outsideName(p)) + '</span> ' + how +
      (p.kind === 'outside' ? '<span class="unit-row-meta">' + esc(T.outsideLabel || 'From outside the church') + '</span>' : '') +
      (withSlot ? '<span class="unit-row-meta">' + esc(s.title + ' · ' + VO.timeText(s)) + '</span>' : '') + '</div></li>';
  }
  function keepList(key, title, intro, rows, withSlot) {
    lists[key] = { title: title, intro: intro, html: rows.length
      ? '<ul class="unit-rows du-people" role="list">' + rows.map(function (r) { return personHTML(r, withSlot); }).join('') + '</ul>'
      : '<p class="hint">Nobody.</p>' };
    return key;
  }
  function tile(key, label, value, note) {
    var inner = '<span class="stat-label">' + esc(label) + '</span><span class="stat-value">' + esc(value) + '</span>' +
      (note ? '<span class="stat-note">' + esc(note) + '</span>' : '');
    return '<div class="vr-fig">' + (key
      ? '<button type="button" class="stat stat-link stx-tile" data-list="' + esc(key) + '">' + inner + '</button>'
      : '<div class="stat">' + inner + '</div>') + '</div>';
  }
  function tilesHTML(prefix, f, what, withSlot) {
    return tile('', 'Needed', String(f.needed)) +
      tile(keepList(prefix + 'acc', 'Accepted: ' + what, 'Everyone with a place, from the church or outside it.', f.accepted, withSlot),
        'Accepted', String(f.accepted.length), f.accepted.length >= f.needed ? 'All places filled' : (f.needed - f.accepted.length) + ' not filled') +
      tile(keepList(prefix + 'pre', 'Present: ' + what, 'Checked in, or marked present by hand.', f.present, withSlot),
        'Present', String(f.present.length), f.absent.length ? f.absent.length + ' not present' : '') +
      tile(keepList(prefix + 'hrs', 'Hours served: ' + what, hoursText(f.hours) + ' in all: each slot’s planned length for each person present.', f.present, withSlot),
        'Hours served', String(Math.round(f.hours * 100) / 100));
  }
  /** Outside helpers on a slot, with "Mark present" for the people who may */
  function markRowsHTML(s) {
    var out = s.people.filter(function (p) { return p.kind === 'outside'; });
    if (!report.canMark || !out.length) return '';
    var early = (T.presentEarlyHours || 2) * 3600e3, canNow = Date.now() >= new Date(s.startsAt).getTime() - early && report.status !== 'cancelled';
    return '<h3 class="vr-sub">Helpers from outside the church</h3>' +
      (canNow ? '' : '<p class="hint">You can mark them present from ' + (T.presentEarlyHours || 2) + ' hours before the slot starts.</p>') +
      '<ul class="unit-rows du-people" role="list">' + out.map(function (p) {
        var label = '<span class="sr-only">: ' + esc(outsideName(p)) + ', ' + esc(s.title) + '</span>';
        var btn = canNow && !p.detailsRemoved
          ? '<div class="row-actions"><button class="btn ' + (p.present ? 'btn-outline' : 'btn-primary') + ' btn-sm" type="button" data-mark="' +
            esc(p.id) + '|' + (p.present ? '0' : '1') + '">' + (p.present ? 'Undo present' : icon('check') + ' Mark present') + label + '</button></div>'
          : '';
        return '<li class="unit-row du-person"><div class="unit-row-main"><span class="unit-row-name">' + esc(outsideName(p)) + '</span> ' +
          '<span class="status-pill' + (p.present ? ' status-active' : '') + '">' + (p.present ? icon('check') + ' Present' : 'Not marked present') + '</span></div>' + btn + '</li>';
      }).join('') + '</ul>';
  }
  function renderReport() {
    lists = {};
    var r = report, all = figures(r.slots);
    document.title = r.eventTitle + ' · Volunteers report · MSC Workforce';
    $('vr-title').textContent = r.eventTitle;
    var first = r.slots[0], last = r.slots[r.slots.length - 1];
    $('vr-when').textContent = !first ? '' : (EV.day(first.startsAt) === EV.day(last.endsAt)
      ? VO.timeText({ startsAt: first.startsAt, endsAt: last.endsAt })
      : EV.day(first.startsAt) + ' to ' + EV.day(last.endsAt)) + (r.status === 'cancelled' ? ' · Cancelled' : '');
    $('vr-csv').disabled = !all.accepted.length;
    // With one slot the event's figures are the slot's, so they're shown once (on the slot)
    $('vr-totals').innerHTML = r.slots.length > 1 ? tilesHTML('all-', all, r.eventTitle, true) : '';
    $('vr-totals').hidden = r.slots.length < 2;
    $('vr-explain').hidden = !r.slots.length;
    $('vr-slots').innerHTML = r.slots.length ? r.slots.map(function (s) {
      var f = figures([s]);
      return '<section class="card page-section" aria-labelledby="vr-' + esc(s.id) + '">' +
        '<div class="card-head"><h2 class="card-title" id="vr-' + esc(s.id) + '" tabindex="-1">' + esc(s.title) +
          '<span class="card-title-sub">' + esc(VO.timeText(s) + (s.sessionTitle ? ' · ' + s.sessionTitle : '') + ' · ' + hoursText(s.hours) + ' each') + '</span></h2></div>' +
        '<div class="stat-grid vr-figs">' + tilesHTML(s.id + '-', f, s.title, false) + '</div>' + markRowsHTML(s) + '</section>';
    }).join('') : '<section class="card page-section"><div class="empty-state"><p>This event has no volunteer slots.</p></div></section>';
  }
  function loadReport() {
    $('vr-view').hidden = false;
    return VO.call('volunteer_report', { p_event: reportId }).then(function (r) {
      report = r; renderReport();
      if (lastList) { var b = document.querySelector('[data-list="' + lastList + '"]'); if (b) b.focus(); }
    }, function (err) {
      $('vr-view').hidden = true;
      problem(err.message);
    });
  }
  $('vr-view').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-list]');
    if (b && lists[b.getAttribute('data-list')]) {
      var L = lists[b.getAttribute('data-list')];
      lastList = b.getAttribute('data-list');
      b.focus();   // so focus comes back here when the list closes
      UI.show({ title: L.title, intro: L.intro, html: L.html });
      return;
    }
    var m = ev.target.closest('[data-mark]');
    if (!m) return;
    var p = m.getAttribute('data-mark').split('|'), yes = p[1] === '1';
    m.disabled = true;
    VO.call('mark_external_present', { p_id: p[0], p_present: yes }).then(loadReport).then(function () {
      var again = document.querySelector('[data-mark^="' + p[0] + '|"]');
      if (again) again.focus();
      UI.toast((yes ? 'Marked present' : 'No longer marked present') + note() + '.');
    }, function (err) { m.disabled = false; UI.toast(err.message); });
  });

  /* CSV: one row per person with a place; no contacts. Logged first when connected. */
  function cell(v) {
    var s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = '\'' + s;   // a leading = + - @ is made harmless so spreadsheets don't run it
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function csvText(rows) {
    var lines = [(T.csvColumns || []).map(cell).join(',')];
    rows.forEach(function (r) {
      var p = r.p, s = r.slot;
      lines.push([s.title, s.sessionTitle || EV.day(s.startsAt), EV.day(s.startsAt) + ' ' + EV.time(s.startsAt), EV.time(s.endsAt),
        p.kind === 'worker' ? p.name : outsideName(p), p.kind === 'worker' ? 'Worker' : (T.outsideLabel || 'From outside the church'),
        p.kind === 'worker' ? attLabel(p) : (p.present ? 'Marked present' : 'Not marked present'),
        p.present ? 'Yes' : 'No', p.present ? s.hours : 0].map(cell).join(','));
    });
    return '\ufeff' + lines.join('\r\n') + '\r\n';
  }
  $('vr-csv').addEventListener('click', function () {
    if (!report) return;
    var rows = figures(report.slots).accepted, db = Save && Save.client();
    if (!rows.length) return;
    var logged = db
      ? db.rpc('log_report_export', { p_report: 'volunteers_event', p_format: 'csv', p_filters: { event: report.eventId }, p_rows: rows.length })
          .then(function (r) { if (r.error) throw new Error(r.error.message); })
      : Promise.resolve();
    logged.then(function () {
      var slug = report.eventTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'event';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csvText(rows)], { type: 'text/csv;charset=utf-8' }));
      a.download = 'volunteers-' + slug + '-' + EV.fromISO(new Date().toISOString()).date + '.csv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      UI.toast(db ? 'CSV saved (' + rows.length + (rows.length === 1 ? ' row' : ' rows') + '). The download is recorded in the export log.'
        : 'CSV saved' + (window.APP.demoMode ? ' (demo only: fictional data, not logged).' : '.'));
    }, function (err) { UI.toast('Couldn’t download: ' + err.message); });
  });

  /* ---- Start ------------------------------------------------------------------- */
  (reportId ? loadReport() : eventId ? loadEvent() : loadList()).then(function () {
    // Opened from a notification (#v-<id> or #o-<id>): bring it into view
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.focus();
  });
})();
