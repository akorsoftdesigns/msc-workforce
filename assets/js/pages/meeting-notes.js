/* ==========================================================================
   MSC Workforce — Agenda and minutes (meeting-notes.html?e=<event>), Step 3.4
   One meeting's agenda, minutes and action items.
   * Organisers (who can manage the event) and the minute-taker they name:
     edit the agenda, write minutes as a draft and publish them, and add,
     change or drop action items. Organisers also choose the minute-taker.
   * Invited people: read the agenda, published minutes and their action
     items. The person responsible can mark their own item done.
   Connected: every change goes through the database first (save_agenda,
   save_minutes, set_minute_taker, save_action_item, set_action_status),
   which checks who may do it, keeps a copy of each minutes save, writes the
   audit log and notifies the person responsible.
   Demo: changes stay in memory until the page is reloaded.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, MN = window.MN, WF = window.WF, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !EV || !MN || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, esc = M.esc, icon = window.icon;
  var T = APP.meetingNotes || {}, MIN = T.minutes || {}, A = T.actions || {};
  var $ = function (id) { return document.getElementById(id); };
  var eventId = new URLSearchParams(location.search).get('e') || '';
  var notes = null;

  // Came from the Events page: go back there
  if (/events\.html/.test(document.referrer)) { $('mn-back').href = 'events.html'; $('mn-back-text').textContent = 'Events'; }

  /* ---- Drawing ----------------------------------------------------------------- */
  function show(problem) {
    $('mn-problem').hidden = !problem;
    $('mn-problem').textContent = problem || '';
    $('mn-content').hidden = !!problem;
  }
  function actionHTML(a) {
    var buttons = '';
    if (notes.canWrite) {
      buttons += '<button class="event-act" type="button" data-act="edit|' + esc(a.id) + '">' + icon('pencil') +
        ' Edit<span class="sr-only">: ' + esc(a.description) + '</span></button>';
    }
    if ((a.mine || notes.canWrite) && a.status !== 'dropped') {
      var done = a.status === 'done';
      buttons += '<button class="event-act" type="button" data-act="' + (done ? 'open' : 'done') + '|' + esc(a.id) + '">' +
        icon(done ? 'arrow-left' : 'check') + (done ? ' Open again' : ' Mark done') + '<span class="sr-only">: ' + esc(a.description) + '</span></button>';
    }
    return '<li class="unit-row mn-action' + (a.status === 'open' ? '' : ' is-inactive') + '">' +
      '<div class="unit-row-main"><span class="unit-row-name">' + esc(a.description) + '</span> ' + MN.statusHTML(a) +
        (a.mine ? ' <span class="status-pill">Yours</span>' : '') +
        '<span class="unit-row-meta">' + icon('user') + ' ' + esc(a.assignee || 'Someone') +
          (a.dueOn ? ' · ' + esc(MN.dueText(a.dueOn)) : ' · No due date') + '</span>' +
      '</div>' + (buttons ? '<div class="row-acts">' + buttons + '</div>' : '') + '</li>';
  }
  function render() {
    var n = notes, m = n.minutes;
    document.title = n.title + ' · Agenda and minutes · MSC Workforce';
    $('mn-title').textContent = n.title;
    var e = MN.eventById(n.eventId);
    $('mn-when').textContent = e ? EV.when(e) : (n.startsAt ? EV.day(n.startsAt) + ', ' + EV.time(n.startsAt) : '');

    // Agenda
    $('mn-agenda').innerHTML = n.agenda ? MN.textHTML(n.agenda) : '<p class="hint">No agenda yet.</p>';
    $('mn-edit-agenda').hidden = !n.canWrite;
    $('mn-edit-agenda').lastElementChild.textContent = n.agenda ? 'Edit agenda' : 'Add agenda';

    // Minutes
    var st = m ? m.status : '';
    $('mn-minutes-status').innerHTML = !m ? '' : '<span class="status-pill ' + (st === 'published' ? 'status-active' : 'status-pending') + '">' +
      esc(MIN[st] || st) + '</span>';
    $('mn-taker').textContent = n.minuteTaker ? 'Minute-taker: ' + n.minuteTaker.name : (n.canManage ? 'No minute-taker chosen. You can write the minutes yourself or choose someone.' : '');
    $('mn-taker').hidden = !$('mn-taker').textContent;
    $('mn-minutes').innerHTML = m && m.body
      ? (st === 'draft' ? '<p class="note mn-draft-note">' + icon('lock') + ' Draft: only the organisers and the minute-taker can see this.</p>' : '') +
        MN.textHTML(m.body) + (st === 'published' && m.publishedAt ? '<p class="hint">Published ' + esc(EV.day(m.publishedAt)) + '.</p>' : '')
      : '<p class="hint">' + (n.canWrite ? 'No minutes yet. Write them during or after the meeting, then publish them.' : 'The minutes haven’t been published yet.') + '</p>';
    $('mn-minutes-actions').hidden = !n.canWrite;
    $('mn-edit-minutes').lastElementChild.textContent = m && m.body ? 'Edit minutes' : 'Write minutes';
    $('mn-choose-taker').hidden = !n.canManage;

    // Action items
    var items = n.actions || [];
    $('mn-add-action').hidden = !n.canWrite;
    var open = items.filter(function (a) { return a.status === 'open'; }).length;
    $('mn-actions-count').textContent = items.length ? items.length + (items.length === 1 ? ' action item' : ' action items') + ', ' + open + ' open' : '';
    $('mn-actions').innerHTML = items.length ? items.map(actionHTML).join('')
      : '<li class="empty-state">' + icon('check-square') + '<p>' + (n.canWrite || (m && m.status === 'published')
          ? 'No action items for this meeting.' : 'Action items show here when the minutes are published.') + '</p></li>';
  }
  function refresh() {
    return MN.load(eventId).then(function (n) { notes = n; show(''); render(); }, function (err) { show(err.message); });
  }

  /* ---- Choosing a person ---------------------------------------------------------- */
  function workerChoices(keepId, keepName) {
    var list = (DEMO.workers || []).filter(function (w) {
      return w.status === 'active' && (!w.registration || w.registration === 'approved') && !w.mergedInto;
    }).map(function (w) { return { value: w.id, label: WF.displayName(w) }; })
      .sort(function (a, b) { return a.label.localeCompare(b.label); });
    if (keepId && !list.some(function (o) { return o.value === keepId; })) list.unshift({ value: keepId, label: keepName || 'The current person' });
    return list;
  }

  /* ---- Editing ------------------------------------------------------------------------ */
  function demoStore() { return (DEMO.meetingNotes[eventId] = DEMO.meetingNotes[eventId] || { agenda: '', minuteTakerId: '', minutes: null }); }
  function fail(err) { UI.toast(err.message); }

  function editAgenda() {
    UI.openForm({
      title: notes.agenda ? 'Edit agenda' : 'Add agenda',
      intro: 'Everyone invited to the meeting can read the agenda.',
      submitLabel: 'Save agenda',
      fields: [{ name: 'body', label: 'Agenda', type: 'textarea', maxlength: 10000, value: notes.agenda,
        hint: 'One item per line works well. Up to 10,000 characters.' }],
      onSave: function (v) {
        return Save.save(function (db) {
          return db.rpc('save_agenda', { p_event: eventId, p_body: v.body });
        }, function () {
          demoStore().agenda = v.body;
          return refresh().then(function () { UI.toast('Agenda saved' + Save.note + '.'); });
        });
      }
    });
  }

  function editMinutes() {
    var m = notes.minutes || { body: '', status: 'draft' };
    UI.openForm({
      title: m.body ? 'Edit minutes' : 'Write minutes',
      intro: 'Drafts are only for the organisers and the minute-taker. Published minutes can be read by everyone invited. Every save is kept.',
      submitLabel: 'Save minutes',
      fields: [
        { name: 'body', label: 'Minutes', type: 'textarea', maxlength: 20000, value: m.body,
          hint: 'Leave a blank line between paragraphs. Up to 20,000 characters.' },
        { name: 'status', label: 'Who can read them?', type: 'select', required: true, value: m.status,
          options: [{ value: 'draft', label: 'Draft: organisers and minute-taker only' },
                    { value: 'published', label: 'Published: everyone invited' }] }
      ],
      validate: function (v) {
        return v.status === 'published' && !v.body ? { body: 'Write the minutes before publishing them.' } : {};
      },
      onSave: function (v) {
        return Save.save(function (db) {
          return db.rpc('save_minutes', { p_event: eventId, p_body: v.body, p_status: v.status });
        }, function () {
          var s = demoStore(), was = s.minutes && s.minutes.status;
          s.minutes = { body: v.body, status: v.status,
            publishedAt: v.status === 'published' ? (was === 'published' && s.minutes.publishedAt) || new Date().toISOString() : '' };
          return refresh().then(function () {
            UI.toast((v.status === 'published' ? 'Minutes published' : 'Draft saved') + Save.note + '.');
          });
        });
      }
    });
  }

  function chooseTaker() {
    var cur = notes.minuteTaker;
    UI.openForm({
      title: 'Choose minute-taker',
      intro: 'The minute-taker can edit the agenda, write and publish the minutes, and manage action items for this meeting only.',
      submitLabel: 'Save',
      fields: [{ name: 'worker', label: 'Minute-taker', type: 'select', value: cur ? cur.id : '',
        options: [{ value: '', label: 'No minute-taker' }].concat(workerChoices(cur && cur.id, cur && cur.name)) }],
      onSave: function (v) {
        return Save.save(function (db) {
          return db.rpc('set_minute_taker', { p_event: eventId, p_worker: v.worker || null });
        }, function () {
          demoStore().minuteTakerId = v.worker;
          return refresh().then(function () { UI.toast((v.worker ? 'Minute-taker chosen' : 'Minute-taker removed') + Save.note + '.'); });
        });
      }
    });
  }

  function editAction(a) {
    var isNew = !a, t = MN.today();
    UI.openForm({
      title: isNew ? 'Add action item' : 'Change action item',
      intro: isNew ? 'The person responsible gets a notification, unless they’ve turned those off.' : 'Choosing someone new notifies them.',
      submitLabel: isNew ? 'Add action item' : 'Save changes',
      fields: [
        { name: 'description', label: 'What needs doing', type: 'textarea', required: true, maxlength: 500, value: a ? a.description : '' },
        { name: 'assigneeId', label: 'Person responsible', type: 'select', required: true, value: a ? a.assigneeId : '',
          options: [{ value: '', label: 'Choose a person' }].concat(workerChoices(a && a.assigneeId, a && a.assignee)) },
        { name: 'dueOn', label: 'Due date (optional)', type: 'date', value: a && a.dueOn ? a.dueOn : '' }
      ].concat(isNew ? [] : [{ name: 'status', label: 'Status', type: 'select', required: true, value: a.status,
        options: [{ value: 'open', label: A.open || 'Open' }, { value: 'done', label: A.done || 'Done' },
                  { value: 'dropped', label: (A.dropped || 'Dropped') + ': no longer needed' }] }]),
      onReady: function (form) {
        form.elements.dueOn.min = EV.addDays(t, -366);
        form.elements.dueOn.max = EV.addDays(t, 731);
      },
      validate: function (v) {
        var err = {};
        if (v.description.length < 3) err.description = 'Describe the action in 3 to 500 characters.';
        if (!v.assigneeId) err.assigneeId = 'Choose the person responsible.';
        if (v.dueOn && (v.dueOn < EV.addDays(t, -366) || v.dueOn > EV.addDays(t, 731))) err.dueOn = 'Choose a due date within two years.';
        return err;
      },
      onSave: function (v) {
        var p = { description: v.description, assigneeId: v.assigneeId, dueOn: v.dueOn || null, status: isNew ? 'open' : v.status };
        return Save.save(function (db) {
          return db.rpc('save_action_item', { p_id: isNew ? null : a.id, p_event: eventId, p: p });
        }, function () {
          if (isNew) DEMO.actionItems.push(Object.assign({ id: 'act' + Date.now(), eventId: eventId }, p));
          else Object.assign(DEMO.actionItems.filter(function (x) { return x.id === a.id; })[0] || {}, p);
          return refresh().then(function () { UI.toast((isNew ? 'Action item added' : 'Action item saved') + Save.note + '.'); });
        });
      }
    });
  }

  function setStatus(a, status) {
    var done = Save.save(function (db) {
      return db.rpc('set_action_status', { p_id: a.id, p_status: status });
    }, function () {
      var item = DEMO.actionItems.filter(function (x) { return x.id === a.id; })[0];
      if (item) item.status = status;
      return refresh().then(function () {
        var again = document.querySelector('[data-act="' + (status === 'done' ? 'open' : 'done') + '|' + a.id + '"]');
        if (again) again.focus();
        UI.toast((status === 'done' ? 'Marked done' : 'Opened again') + Save.note + '.');
      });
    });
    if (done && done.catch) done.catch(fail);
  }

  /* ---- Start ---------------------------------------------------------------------------- */
  $('mn-edit-agenda').addEventListener('click', editAgenda);
  $('mn-edit-minutes').addEventListener('click', editMinutes);
  $('mn-choose-taker').addEventListener('click', chooseTaker);
  $('mn-add-action').addEventListener('click', function () { editAction(null); });
  $('mn-actions').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    var p = b.getAttribute('data-act').split('|');
    var a = (notes.actions || []).filter(function (x) { return x.id === p[1]; })[0];
    if (!a) return;
    if (p[0] === 'edit') editAction(a); else setStatus(a, p[0]);
  });

  if (!eventId) { show('Choose a meeting from Meetings or Events to see its agenda and minutes.'); return; }
  refresh().then(function () {
    // Opened from a notification (#actions): bring the action items into view
    if (location.hash === '#actions' && notes) $('actions').focus();
  });
})();
