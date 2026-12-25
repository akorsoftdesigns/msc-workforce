/* ==========================================================================
   MSC Workforce — Duty rosters (duties.html), Step 3.5
   duties.html       the rosters this leader can build (upcoming, and the
                     last week's), with how full each is and any swap requests
   duties.html?r=ID  one roster: its positions and the people on duty, with
                     warnings (on leave, on duty elsewhere at the same time)
                     and who checked in ("present", from the Phase 2 check-in)
   Leaders: department heads and assistants for their department, team
   leaders for their team, the Directorate for any group
   (APP.permissions.manageDuties). Once the session starts the roster is fixed.
   Every change goes through DU.call (duties.js): the database checks it in
   the live app; the demo applies the same rules in memory.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, DU = window.DU, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !EV || !DU || M.denied) return;
  var APP = window.APP, esc = M.esc, icon = window.icon, T = APP.duties || {};
  var $ = function (id) { return document.getElementById(id); };
  var rosterId = new URLSearchParams(location.search).get('r') || '';
  var roster = null;
  var note = function () { return (Save && Save.note) || ''; };

  function problem(text) {
    $('du-problem').hidden = !text;
    $('du-problem').textContent = text || '';
  }
  function people(n) { return n + (n === 1 ? ' person' : ' people'); }
  /** Put focus on a redrawn button (its data-act), or on a fallback. Waits a
      moment so it runs after the pop-up has closed and returned focus. */
  function refocus(act, fallback) {
    setTimeout(function () {
      var el = act && document.querySelector('[data-act="' + act + '"]');
      (el || $(fallback) || $('main')).focus();
    }, 60);   // after the dialog's own 'close' event, which some browsers deliver a little late
  }

  /* ---- The list ----------------------------------------------------------- */
  function rowHTML(r) {
    var open = new Date(r.startsAt) > new Date();
    var count = r.filled + ' of ' + r.needed + ' places filled · ' + r.confirmed + ' confirmed';
    return '<li class="unit-row du-row' + (open ? '' : ' is-inactive') + '">' +
      '<div class="unit-row-main">' +
        '<a class="unit-row-name" href="duties.html?r=' + encodeURIComponent(r.id) + '">' + esc(r.group) + '</a> ' + DU.rosterStatusHTML(r.status) +
        (r.swapRequests ? ' <span class="status-pill status-suspended">' + icon('repeat') + ' ' + esc(r.swapRequests === 1 ? '1 swap request' : r.swapRequests + ' swap requests') + '</span>' : '') +
        (open ? '' : ' <span class="status-pill">' + (new Date(r.endsAt) > new Date() ? 'Started' : 'Ended') + '</span>') +
        '<span class="unit-row-meta">' + icon('calendar') + ' ' + esc(DU.sessionText(r)) + '</span>' +
        '<span class="unit-row-meta">' + icon('users') + ' ' + esc(count) + '</span>' +
      '</div></li>';
  }
  function showList() {
    $('du-detail-view').hidden = true;
    $('du-list-view').hidden = false;
    document.title = 'Duty rosters · MSC Workforce';
    $('du-new').hidden = !groupChoices().length;
    return DU.call('manage_rosters', { p_from: null }).then(function (list) {
      list = list || [];
      $('du-count').textContent = list.length ? list.length + (list.length === 1 ? ' roster' : ' rosters') + ', from the last week onwards.' : '';
      $('du-list').innerHTML = list.length ? list.map(rowHTML).join('')
        : '<li class="empty-state">' + icon('list-checks') + '<p>No rosters yet. Choose “New roster” to plan who is on duty at a service or event.</p></li>';
    }, function (err) { problem(err.message); });
  }
  /** Departments and teams this leader can build rosters for (no church-wide rosters) */
  function groupChoices() {
    return EV.groupChoices(M.role, 'manageDuties').filter(function (g) { return g.value !== 'church'; });
  }
  function newRoster() {
    var groups = groupChoices(), sessions = DU.sessionChoices();
    if (!sessions.length) { UI.toast('There are no upcoming sessions of published events to plan for.'); return; }
    UI.openForm({
      title: 'New roster',
      intro: 'A roster is for one session and one department or team. It stays a draft, seen only by its leaders, until you publish it.',
      submitLabel: 'Create roster',
      fields: [
        { name: 'group', label: 'Department or team', type: 'select', required: true, value: groups.length === 1 ? groups[0].value : '',
          options: (groups.length === 1 ? [] : [{ value: '', label: 'Choose a group' }]).concat(groups) },
        { name: 'session', label: 'Service or event', type: 'select', required: true, value: '',
          options: [{ value: '', label: 'Choose a session' }].concat(sessions) },
        { name: 'notes', label: 'Notes for the people on duty', type: 'textarea', maxlength: 1000, value: '',
          hint: 'For example what time to arrive. Up to 1,000 characters.' }
      ],
      validate: function (v) {
        var err = {};
        if (!v.group) err.group = 'Choose the department or team.';
        if (!v.session) err.session = 'Choose the service or event.';
        return err;
      },
      onSave: function (v) {
        var g = v.group.split(':');
        return DU.call('save_roster', { p_id: null, p: { sessionId: v.session, departmentId: g[0] === 'd' ? g[1] : null,
          teamId: g[0] === 't' ? g[1] : null, notes: v.notes } }).then(function (id) {
          return go(id).then(function () { refocus('', 'du-add-position'); UI.toast('Roster created as a draft' + note() + '.'); });
        });
      }
    });
  }

  /* ---- One roster ----------------------------------------------------------- */
  function personHTML(r, p, a) {
    var buttons = '', label = '<span class="sr-only">: ' + esc(a.name) + ', ' + esc(p.name) + '</span>';
    if (r.open && a.status === 'swap_requested') {
      buttons += '<button class="btn btn-primary btn-sm" type="button" data-act="approve|' + esc(a.id) + '">' + icon('repeat') + ' Approve swap' + label + '</button>' +
        '<button class="btn btn-outline btn-sm" type="button" data-act="decline|' + esc(a.id) + '">Decline' + label + '</button>';
    }
    if (r.open && a.status !== 'swapped') {
      buttons += '<button class="btn btn-outline btn-sm" type="button" data-act="remove|' + esc(a.id) + '">' + icon('x') + ' Remove' + label + '</button>';
    }
    var warn = (a.warnings || []).map(function (w) {
      return '<span class="unit-row-meta du-warning">' + icon('alert') + ' ' + esc(w) + '</span>';
    }).join('');
    return '<li class="unit-row du-person' + (a.status === 'swapped' ? ' is-inactive' : '') + '">' +
      '<div class="unit-row-main"><span class="unit-row-name">' + esc(a.name) + '</span> ' + DU.statusHTML(a.status) +
        (a.present ? ' <span class="status-pill status-active">' + icon('check') + ' Present</span>' : '') +
        (a.status === 'swap_requested' && a.swapReason ? '<span class="unit-row-meta">Reason: ' + esc(a.swapReason) + '</span>' : '') +
        (a.status === 'swapped' && a.decisionNote ? '<span class="unit-row-meta">Note: ' + esc(a.decisionNote) + '</span>' : '') +
        warn +
      '</div>' + (buttons ? '<div class="row-actions">' + buttons + '</div>' : '') + '</li>';
  }
  function positionHTML(r, p) {
    var live = p.people.filter(function (a) { return a.status !== 'swapped'; }).length;
    var full = live >= p.needed, name = '<span class="sr-only">: ' + esc(p.name) + '</span>';
    var buttons = !r.open ? '' :
      (full ? '' : '<button class="btn btn-primary btn-sm" type="button" data-act="assign|' + esc(p.id) + '">' + icon('plus') + ' Add person' + name + '</button>') +
      '<button class="btn btn-outline btn-sm" type="button" data-act="position|' + esc(p.id) + '">' + icon('pencil') + ' Edit' + name + '</button>' +
      '<button class="btn btn-outline btn-sm" type="button" data-act="drop|' + esc(p.id) + '">' + icon('x') + ' Delete' + name + '</button>';
    return '<section class="card page-section du-position" aria-labelledby="dp-' + esc(p.id) + '">' +
      '<div class="card-head"><h2 class="card-title" id="dp-' + esc(p.id) + '" tabindex="-1">' + esc(p.name) +
        '<span class="card-title-sub">' + esc(live + ' of ' + p.needed + (full ? ' · full' : ' · ' + people(p.needed - live) + ' still needed')) + '</span></h2>' +
        (buttons ? '<div class="row-actions">' + buttons + '</div>' : '') + '</div>' +
      '<ul class="unit-rows du-people" role="list">' + (p.people.length ? p.people.map(function (a) { return personHTML(r, p, a); }).join('')
        : '<li class="empty-state"><p>Nobody yet.</p></li>') + '</ul></section>';
  }
  function renderRoster() {
    var r = roster, live = 0, warnings = 0;
    r.positions.forEach(function (p) { p.people.forEach(function (a) { if (a.status !== 'swapped') { live += 1; if ((a.warnings || []).length) warnings += 1; } }); });
    document.title = r.group + ' · Duty roster · MSC Workforce';
    $('du-group').textContent = 'Duty roster · ' + r.group;
    $('du-title').textContent = r.eventTitle + (r.sessionTitle ? ', ' + r.sessionTitle : '');
    $('du-when').textContent = EV.day(r.startsAt) + ', ' + EV.time(r.startsAt) + ' to ' + EV.time(r.endsAt);
    $('du-status').innerHTML = DU.rosterStatusHTML(r.status);
    $('du-closed').hidden = r.open;
    $('du-closed').textContent = r.open ? '' : 'This session has started, so the roster can’t change. “Present” shows who checked in.';
    var needed = r.positions.reduce(function (n, p) { return n + p.needed; }, 0);
    $('du-summary').textContent = r.positions.length
      ? r.positions.length + (r.positions.length === 1 ? ' position' : ' positions') + ' · ' + live + ' of ' + needed + ' places filled' +
        (warnings ? ' · ' + people(warnings) + ' with a warning' : '') +
        (r.status === 'draft' ? '. Only leaders can see a draft.' : '. The people on duty can see their own duty.')
      : 'No positions yet. Add the duty positions this ' + (r.teamId ? 'team' : 'department') + ' needs, such as “Camera 1” or “Main Hall, door 1”.';
    $('du-notes').innerHTML = r.notes ? '<p><strong>Notes:</strong> ' + esc(r.notes) + '</p>' : '';
    $('du-publish').hidden = !(r.open && r.status === 'draft');
    $('du-add-position').hidden = !r.open;
    $('du-delete').hidden = r.status !== 'draft';
    $('du-positions').innerHTML = r.positions.map(function (p) { return positionHTML(r, p); }).join('');
  }
  function loadRoster() {
    return DU.call('roster_detail', { p_roster: rosterId }).then(function (r) {
      roster = r;
      problem('');
      $('du-list-view').hidden = true;
      $('du-detail-view').hidden = false;
      renderRoster();
    }, function (err) {
      $('du-detail-view').hidden = true;
      problem(err.message);
    });
  }
  function findPosition(id) { return roster.positions.filter(function (p) { return p.id === id; })[0]; }
  function findPerson(id) {
    var out = null;
    roster.positions.forEach(function (p) { p.people.forEach(function (a) { if (a.id === id) out = { position: p, person: a }; }); });
    return out;
  }
  function countOptions() {
    var out = [];
    for (var i = 1; i <= (T.maxPeople || 20); i += 1) out.push({ value: String(i), label: people(i) });
    return out;
  }

  function editPosition(p) {
    UI.openForm({
      title: p ? 'Edit position' : 'Add position',
      intro: 'A duty position is a place someone stands or a job they do, such as “Camera 2” or “Main Hall, door 1”.',
      submitLabel: p ? 'Save' : 'Add position',
      fields: [
        { name: 'name', label: 'Position', type: 'text', required: true, maxlength: 80, value: p ? p.name : '' },
        { name: 'needed', label: 'People needed', type: 'select', required: true, value: p ? String(p.needed) : '1', options: countOptions() }
      ],
      validate: function (v) { return v.name.length < 2 ? { name: 'Name the position in 2 to 80 characters.' } : {}; },
      onSave: function (v) {
        return DU.call('save_duty_position', { p_id: p ? p.id : null, p_roster: rosterId, p_name: v.name, p_needed: Number(v.needed) })
          .then(loadRoster).then(function () { UI.toast((p ? 'Position saved' : 'Position added') + note() + '.'); });
      }
    });
  }
  function dropPosition(p) {
    UI.confirm({
      title: 'Delete ' + p.name + '?',
      message: p.people.length ? 'The ' + people(p.people.length) + ' on it will be taken off this roster.' : 'This position has nobody on it yet.',
      confirmLabel: 'Delete position',
      onConfirm: function () {
        return DU.call('delete_duty_position', { p_id: p.id }).then(loadRoster)
          .then(function () { refocus('', 'du-add-position'); UI.toast('Position deleted' + note() + '.'); });
      }
    });
  }
  function assign(p) {
    var choices = DU.memberChoices(roster);
    if (!choices.length) { UI.toast('Everyone in this ' + (roster.teamId ? 'team' : 'department') + ' who can serve is already on this roster.'); return; }
    UI.openForm({
      title: 'Add person: ' + p.name,
      intro: roster.status === 'published' ? 'This roster is published, so they get a notification (unless they’ve turned those off).'
        : 'They’ll be told when you publish the roster.',
      submitLabel: 'Add to roster',
      fields: [{ name: 'worker', label: 'Who', type: 'select', required: true, value: '',
        options: [{ value: '', label: 'Choose a person' }].concat(choices),
        hint: 'Only active members of this ' + (roster.teamId ? 'team' : 'department') + ', and anyone on leave (with a warning).' }],
      validate: function (v) { return v.worker ? {} : { worker: 'Choose who is on duty.' }; },
      onSave: function (v) {
        return DU.call('assign_duty', { p_position: p.id, p_worker: v.worker }).then(function (res) {
          return loadRoster().then(function () {
            var w = (res && res.warnings) || [];
            refocus('assign|' + p.id, 'dp-' + p.id);
            UI.toast(w.length ? 'Added, with a warning: ' + w.join('; ') + note() + '.' : 'Added to the roster' + note() + '.');
          });
        });
      }
    });
  }
  function remove(x) {
    UI.confirm({
      title: 'Take ' + x.person.name + ' off ' + x.position.name + '?',
      message: roster.status === 'published' ? 'They won’t get a message about it, so let them know yourself.' : 'The roster is still a draft, so they haven’t been told.',
      confirmLabel: 'Remove',
      onConfirm: function () {
        return DU.call('unassign_duty', { p_assignment: x.person.id }).then(loadRoster)
          .then(function () { refocus('assign|' + x.position.id, 'dp-' + x.position.id); UI.toast('Removed' + note() + '.'); });
      }
    });
  }
  function approve(x) {
    var choices = DU.memberChoices(roster);
    if (!choices.length) { UI.toast('Nobody else in this group can take the duty. Add people to the group first, or decline the swap.'); return; }
    UI.openForm({
      title: 'Approve swap: ' + x.position.name,
      intro: x.person.name + ' asked to swap' + (x.person.swapReason ? ': “' + x.person.swapReason + '”' : '.') + ' Choose who takes the duty. Both get a notification.',
      submitLabel: 'Approve swap',
      fields: [
        { name: 'worker', label: 'Who takes the duty', type: 'select', required: true, value: '', options: [{ value: '', label: 'Choose a person' }].concat(choices) },
        { name: 'note', label: 'Note', type: 'textarea', maxlength: 300, value: '', hint: 'Kept with the swap. Up to 300 characters.' }
      ],
      validate: function (v) { return v.worker ? {} : { worker: 'Choose who takes the duty.' }; },
      onSave: function (v) {
        return DU.call('decide_swap', { p_assignment: x.person.id, p_approve: true, p_replacement: v.worker, p_note: v.note }).then(function (res) {
          return loadRoster().then(function () {
            var w = (res && res.warnings) || [];
            refocus('', 'dp-' + x.position.id);
            UI.toast('Swap approved' + (w.length ? ', with a warning: ' + w.join('; ') : '') + note() + '.');
          });
        });
      }
    });
  }
  function decline(x) {
    UI.openForm({
      title: 'Decline swap: ' + x.position.name,
      intro: x.person.name + ' stays on duty and gets a notification with your note.',
      submitLabel: 'Decline swap',
      fields: [{ name: 'note', label: 'Note to ' + x.person.name, type: 'textarea', maxlength: 300, value: '',
        hint: 'For example why, or who to speak to. Up to 300 characters.' }],
      onSave: function (v) {
        return DU.call('decide_swap', { p_assignment: x.person.id, p_approve: false, p_replacement: null, p_note: v.note })
          .then(loadRoster).then(function () { refocus('remove|' + x.person.id, 'dp-' + x.position.id); UI.toast('Swap declined' + note() + '.'); });
      }
    });
  }
  function editNotes() {
    UI.openForm({
      title: 'Notes for the people on duty',
      submitLabel: 'Save notes',
      fields: [{ name: 'notes', label: 'Notes', type: 'textarea', maxlength: 1000, value: roster.notes, hint: 'For example what time to arrive. Up to 1,000 characters.' }],
      onSave: function (v) {
        return DU.call('save_roster', { p_id: rosterId, p: { notes: v.notes } }).then(loadRoster)
          .then(function () { UI.toast('Notes saved' + note() + '.'); });
      }
    });
  }
  function publish() {
    var live = 0;
    roster.positions.forEach(function (p) { p.people.forEach(function (a) { if (a.status !== 'swapped') live += 1; }); });
    UI.confirm({
      title: 'Publish this roster?',
      message: live ? 'The ' + people(live) + ' on it will get a notification and see the duty on My Schedule. A published roster can’t be deleted.'
        : 'Put at least one person on duty before publishing.',
      confirmLabel: 'Publish',
      onConfirm: function () {
        return DU.call('publish_roster', { p_roster: rosterId }).then(function (n) {
          return loadRoster().then(function () { refocus('', 'du-edit-notes'); UI.toast('Published: ' + people(n) + ' told' + note() + '.'); });
        });
      }
    });
  }
  function del() {
    UI.confirm({
      title: 'Delete this draft roster?',
      message: 'Its positions and the people on them will be deleted. Nobody has been told about it yet.',
      confirmLabel: 'Delete roster',
      onConfirm: function () {
        return DU.call('delete_roster', { p_id: rosterId }).then(function () {
          return go('').then(function () { refocus('', 'du-new'); UI.toast('Draft roster deleted' + note() + '.'); });
        });
      }
    });
  }

  /* ---- Moving between the list and a roster --------------------------------------
     Done in the page (the address changes, so Back works and links can be
     shared) rather than by reloading, so demo changes aren't lost. */
  function render() { problem(''); return rosterId ? loadRoster() : showList(); }
  function go(id) {
    rosterId = id || '';
    history.pushState(null, '', rosterId ? 'duties.html?r=' + encodeURIComponent(rosterId) : 'duties.html');
    window.scrollTo(0, 0);
    return render();
  }
  window.addEventListener('popstate', function () { rosterId = new URLSearchParams(location.search).get('r') || ''; render(); });
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('a[href^="duties.html"]');
    if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button !== 0) return;
    ev.preventDefault();
    var id = new URL(a.href).searchParams.get('r') || '';
    go(id).then(function () { $(id ? 'du-title' : 'du-list-title').focus(); });
  });

  /* ---- Start ------------------------------------------------------------------ */
  $('du-new').addEventListener('click', newRoster);
  $('du-add-position').addEventListener('click', function () { editPosition(null); });
  $('du-edit-notes').addEventListener('click', editNotes);
  $('du-publish').addEventListener('click', publish);
  $('du-delete').addEventListener('click', del);
  $('du-positions').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b || !roster) return;
    var p = b.getAttribute('data-act').split('|');
    if (p[0] === 'assign') assign(findPosition(p[1]));
    else if (p[0] === 'position') editPosition(findPosition(p[1]));
    else if (p[0] === 'drop') dropPosition(findPosition(p[1]));
    else {
      var x = findPerson(p[1]);
      if (!x) return;
      if (p[0] === 'remove') remove(x); else if (p[0] === 'approve') approve(x); else if (p[0] === 'decline') decline(x);
    }
  });

  render();
})();
