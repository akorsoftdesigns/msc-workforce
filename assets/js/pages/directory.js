/* ==========================================================================
   MSC Workforce — Workers' Directory (directory.html)
   Who sees whom (APP.permissions.viewWorkers):
     Directorate      every worker
     Department head  their department (primary and secondary members)
     Assistant head   their department
     Team leader      their own team
   Which details: names, department, team and number for everyone in scope;
   phone and email per APP.permissions.viewContact; home address, birthday
   and privacy choices only per APP.permissions.viewPrivate (the Directorate).
   The IT administrator sees no personal data (v2.1 plan), so has no access.
   In the live app the database enforces all of this, not just this page.
   Demo: status changes stay in memory until the page is reloaded.
   Connected: a status change is saved by the database action
   change_worker_status, which checks who may change whose status.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, UI = window.MSCAdmin;
  if (!M || !WF || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, Save = window.MSCSave;
  var esc = M.esc, icon = window.icon, role = M.role;
  var me = DEMO.currentWorker || {};
  var STATUS = APP.workerStatus;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var workerId = new URLSearchParams(window.location.search).get('w');
  var scope = WF.scopeOf(role, 'viewWorkers');

  /* ---- Who and what this role can see ------------------------------------ */
  function visible(w) { return !w.mergedInto && WF.covers(role, 'viewWorkers', w); }
  function canContact(w) { return WF.covers(role, 'viewContact', w); }
  function canPrivate() { return WF.scopeOf(role, 'viewPrivate') === 'all'; }
  function canChangeStatus(w) { return w.registration === 'approved' && w.id !== me.id && WF.covers(role, 'changeStatus', w); }

  function workers() {
    return WF.allWorkers().filter(visible).sort(function (a, b) {
      return (a.lastName + ' ' + a.firstName).localeCompare(b.lastName + ' ' + b.firstName);
    });
  }

  /* ---- Small pieces ------------------------------------------------------ */
  function deptName(id) { var d = WF.department(id); return d ? d.name : ''; }
  function initials(w) { return ((w.firstName || '?').charAt(0) + (w.lastName || '').charAt(0)).toUpperCase(); }
  function statusKey(w) { return w.registration !== 'approved' ? 'pending' : w.status; }
  function statusLabel(w) { return w.registration !== 'approved' ? 'Registration pending' : (STATUS[w.status] || w.status); }
  // Words always shown; colour is extra.
  function statusPill(w) {
    var k = statusKey(w);
    var cls = k === 'active' ? 'status-active' : k === 'pending' || k === 'on_leave' ? 'status-pending' : 'status-suspended';
    return '<span class="pill status-pill ' + cls + '">' + esc(statusLabel(w)) + '</span>';
  }
  function positionsOf(w) {
    var out = [];
    (DEMO.departments || []).forEach(function (d) {
      (APP.positions || []).forEach(function (p) {
        if (d.leaders && d.leaders[p.key] === w.id) out.push(p.label + ', ' + d.name);
      });
      (d.teams || []).forEach(function (t) { if (t.leaderId === w.id) out.push('Team leader, ' + t.name); });
    });
    return out;
  }
  function options(list, allLabel) {
    return '<option value="">' + esc(allLabel) + '</option>' + list.map(function (o) {
      return '<option value="' + esc(o.value) + '">' + esc(o.label) + '</option>';
    }).join('');
  }

  /* ---- List -------------------------------------------------------------- */
  var F = {
    search: document.getElementById('f-search'), dept: document.getElementById('f-dept'),
    team: document.getElementById('f-team'), status: document.getElementById('f-status'), ministry: document.getElementById('f-ministry')
  };

  function setupFilters() {
    var list = workers();
    var depts = (DEMO.departments || []).filter(function (d) {
      return list.some(function (w) { return w.departmentId === d.id || (w.secondaryDepartments || []).indexOf(d.id) !== -1; });
    });
    F.dept.innerHTML = options(depts.map(function (d) { return { value: d.id, label: d.name }; }), 'All departments');
    document.getElementById('f-dept-field').hidden = scope !== 'all';
    F.status.innerHTML = options([{ value: 'official', label: 'Approved and active (counted)' }]
      .concat(Object.keys(STATUS).map(function (k) { return { value: k, label: STATUS[k] }; }))
      .concat([{ value: 'pending', label: 'Registration pending' }]), 'Any status');
    var ministries = [];
    list.forEach(function (w) { (w.ministries || []).forEach(function (m) { if (ministries.indexOf(m) === -1) ministries.push(m); }); });
    F.ministry.innerHTML = options(ministries.sort().map(function (m) { return { value: m, label: m }; }), 'Any ministry');
    fillTeams();
  }

  function fillTeams() {
    var chosen = F.team.value;
    var teams = [];
    workers().forEach(function (w) {
      if (w.team && (!F.dept.value || w.departmentId === F.dept.value) && teams.indexOf(w.team) === -1) teams.push(w.team);
    });
    F.team.innerHTML = options(teams.sort().map(function (t) { return { value: t, label: t }; }), 'All teams');
    F.team.value = teams.indexOf(chosen) !== -1 ? chosen : '';
    F.team.closest('.field').hidden = scope === 'team';
  }

  function matches(w) {
    var q = F.search.value.trim().toLowerCase();
    if (q) {
      var text = [w.title, w.firstName, w.middleName, w.lastName, w.preferredName, w.regNo].join(' ').toLowerCase();
      // Email and phone are searched only where this role may see them
      if (canContact(w)) text += ' ' + (w.email || '').toLowerCase() + ' ' + (w.phone || '').replace(/\D/g, '');
      var digits = q.replace(/\D/g, '');
      if (text.indexOf(q) === -1 && !(digits.length >= 4 && text.indexOf(digits) !== -1)) return false;
    }
    if (F.dept.value && w.departmentId !== F.dept.value && (w.secondaryDepartments || []).indexOf(F.dept.value) === -1) return false;
    if (F.team.value && w.team !== F.team.value) return false;
    if (F.status.value === 'official' && !WF.isOfficial(w)) return false;
    if (F.status.value && F.status.value !== 'official' && statusKey(w) !== F.status.value) return false;
    if (F.ministry.value && (w.ministries || []).indexOf(F.ministry.value) === -1) return false;
    return true;
  }

  function renderList() {
    var all = workers();
    var list = all.filter(matches);
    var official = list.filter(WF.isOfficial).length;
    document.getElementById('dir-count').textContent = 'Showing ' + list.length + ' of ' + all.length + ' worker records · ' +
      official + ' approved and active (each person counted once).';
    document.getElementById('dir-list').innerHTML = list.map(function (w) {
      var secondary = F.dept.value && w.departmentId !== F.dept.value ? 'Also serves in ' + deptName(F.dept.value) : '';
      var contact = canContact(w) ? [w.email, (w.phone || '').replace(/ /g, '\u00a0')].filter(Boolean).join(' · ') : '';
      return '<li class="member-row dir-row">' + WF.face(w) +
        '<span class="member-name"><a href="directory.html?w=' + encodeURIComponent(w.id) + '">' + esc(WF.displayName(w)) + '</a>' +
        '<span class="member-sub">' + esc([w.regNo, deptName(w.departmentId), w.team, secondary].filter(Boolean).join(' · ')) + '</span>' +
        (contact ? '<span class="member-sub">' + esc(contact) + '</span>' : '') + '</span>' +
        (statusKey(w) === 'active' ? '' : statusPill(w)) + '</li>';
    }).join('') || '<li class="hint">No workers match. Try clearing the filters.</li>';
    WF.showFaces();
  }

  /* ---- One worker -------------------------------------------------------- */
  function section(id, title, rows) {
    rows = rows.filter(function (r) { return r !== null; });
    return '<section class="card" aria-labelledby="sec-' + id + '"><h2 class="card-title" id="sec-' + id + '">' + esc(title) + '</h2><dl class="review-list">' +
      rows.map(function (r) {
        return '<div class="review-row"><dt>' + esc(r[0]) + '</dt>' + (r[1] ? '<dd>' + esc(r[1]) + '</dd>' : '<dd class="is-empty">Not given</dd>') + '</div>';
      }).join('') + '</dl></section>';
  }

  function renderWorker() {
    var w = WF.byId(workerId);
    document.title = WF.displayName(w) + ' · ' + APP.name;
    document.getElementById('w-initials').textContent = initials(w);
    document.getElementById('w-initials').setAttribute('data-face', w.id);
    WF.showFaces();
    document.getElementById('w-name').textContent = [w.title, w.firstName, w.middleName, w.lastName].filter(Boolean).join(' ');
    document.getElementById('w-pills').innerHTML = statusPill(w);
    document.getElementById('w-lead').textContent = [w.regNo || 'No registration number yet', deptName(w.departmentId), w.team].filter(Boolean).join(' · ');

    var actions = '';
    if (canChangeStatus(w)) actions += '<button class="btn btn-outline" type="button" id="change-status" data-act="status|' + esc(w.id) + '">' + icon('pencil') + 'Change status</button>';
    if (WF.can(role, 'manageAccess') && w.registration === 'approved' && w.status === 'active') {
      actions += '<a class="btn btn-outline" href="admins.html?give=' + encodeURIComponent(w.id) + '">' + icon('shield') + 'Give access</a>';
    }
    document.getElementById('w-actions').innerHTML = actions;

    var notices = '';
    if (w.registration !== 'approved') {
      var reg = (DEMO.registrations || []).filter(function (r) { return r.workerId === w.id; })[0];
      notices += '<p class="note page-section">' + icon('clipboard') + '<span>This person’s registration hasn’t been approved yet, so they have no registration number or Worker ID.' +
        (reg && M.canSee(M.findModule('registrations')) ? ' <a href="registrations.html?r=' + encodeURIComponent(reg.id) + '">Review the registration</a>' : '') + '</span></p>';
    }
    if (w.id === me.id) notices += '<p class="note page-section">' + icon('user') + '<span>This is you. Change your own details in <a href="profile.html">My Profile</a>.</span></p>';
    document.getElementById('w-notices').innerHTML = notices;

    var positions = positionsOf(w);
    var html = section('service', 'Where they serve', [
      ['Primary department', deptName(w.departmentId)], ['Team', w.team],
      ['Other departments', (w.secondaryDepartments || []).map(deptName).join(', ')],
      ['Ministries', (w.ministries || []).join(', ')],
      ['Leadership', positions.join('; ')]
    ]);
    html += section('record', 'Worker record', [
      ['Registration number', w.regNo || 'Given once approved'],
      ['Status', statusLabel(w)],
      w.approvedOn ? ['Approved on', new Date(w.approvedOn + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })] : null
    ].concat((w.statusHistory || []).slice().reverse().map(function (h) {
      return ['Status changed ' + h.on, (STATUS[h.from] || h.from) + ' → ' + (STATUS[h.to] || h.to) + '. Reason: ' + h.reason];
    })));
    if (canContact(w)) html += section('contact', 'Contact', [['Email', w.email], ['Phone', w.phone]]);
    if (canPrivate()) {
      var c = w.consents;
      html += section('private', 'Private details (Workers’ Directorate only)', [
        ['Date of birth', w.birthMonth ? w.birthDay + ' ' + MONTHS[w.birthMonth - 1] + (w.birthYear ? ' ' + w.birthYear : '') : ''],
        ['Became a worker', M.trainedOn(w)], ['Male or female', w.gender], ['Marital status', w.maritalStatus],
        ['Home address', window.MSC.addressLine(w)],
        ['Privacy choices', c ? ['Photo shown to workers: ' + (c.photo !== false ? 'Yes' : 'No'),
          'Email reminders: ' + (c.email ? 'Yes' : 'No'), 'Location check-in: ' + (c.location ? 'Yes' : 'No')].join(' · ') : '']
      ]);
    }
    if (!canContact(w) && !canPrivate()) {
      html += '<section class="card"><h2 class="card-title">Contact</h2><p class="hint">Your role can’t see this worker’s contact details. Ask their department head or the Workers’ Directorate.</p></section>';
    }
    document.getElementById('w-details').innerHTML = html;
  }

  function changeStatus() {
    var w = WF.byId(workerId);
    var keys = Object.keys(STATUS).filter(function (k) {
      return k !== w.status && (k !== 'former' || WF.scopeOf(role, 'setFormer') === 'all');
    });
    UI.openForm({
      title: 'Change ' + WF.displayName(w) + '’s status',
      intro: 'Now: ' + statusLabel(w) + '. Only active workers are counted in official figures and can use their Worker ID.',
      submitLabel: 'Change status',
      fields: [
        { name: 'status', label: 'New status', type: 'select', required: true, value: keys[0],
          options: keys.map(function (k) { return { value: k, label: STATUS[k] }; }) },
        { name: 'reason', label: 'Reason', type: 'textarea', required: true, maxlength: 300, hint: 'Kept in the worker’s record.' }
      ],
      validate: function (v) { return v.reason ? {} : { reason: 'Give a reason. It’s kept in the worker’s record.' }; },
      onSave: function (v) {
        return Save.save(function (db) {
          return db.rpc('change_worker_status', { p_worker: w.id, p_status: v.status, p_reason: v.reason });
        }, function () {
          (w.statusHistory = w.statusHistory || []).push({
            from: w.status, to: v.status, reason: v.reason, byId: me.id,
            on: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
          });
          w.status = v.status;
          renderWorker();
          UI.toast('Status changed to ' + STATUS[v.status] + Save.note + '.');
        });
      }
    });
  }

  /* ---- Start ------------------------------------------------------------- */
  var lead = {
    all: 'Every worker record in the church. Search and filter by department, team, status or ministry.',
    dept: 'Workers who serve in your department, including those for whom it’s a second department.',
    team: 'The workers in your team.'
  };
  document.getElementById('dir-eyebrow').textContent = scope === 'all' ? 'Administration' : 'Leadership';
  document.getElementById('dir-lead').textContent = lead[scope] || '';

  var target = workerId ? WF.byId(workerId) : null;
  if (target && target.mergedInto) {
    // A merged record opens the record it was merged into
    workerId = target.mergedInto; target = WF.byId(workerId);
  }
  if (target && visible(target)) {
    document.getElementById('list-view').hidden = true;
    document.getElementById('worker-view').hidden = false;
    document.getElementById('w-actions').addEventListener('click', function (e) { if (e.target.closest('#change-status')) changeStatus(); });
    renderWorker();
  } else {
    if (workerId) {
      // Unknown, or outside this role's scope: say nothing about who it is
      document.getElementById('dir-count').insertAdjacentHTML('beforebegin',
        '<p class="note">' + icon('alert') + '<span>That worker isn’t in your directory.</span></p>');
    }
    setupFilters();
    // ?dept= &team= &state= &ministry= open the list already filtered (used by the Admin dashboard).
    // (Not ?status=: in the demo that previews your own status on every page.)
    var qs = new URLSearchParams(window.location.search);
    if (qs.get('state') !== null) F.status.value = qs.get('state');
    ['dept', 'ministry'].forEach(function (k) { var v = qs.get(k); if (v !== null) F[k].value = v; });
    if (qs.get('dept') !== null) fillTeams();
    if (qs.get('team') !== null) F.team.value = qs.get('team');
    F.search.addEventListener('input', renderList);
    F.dept.addEventListener('change', function () { fillTeams(); renderList(); });
    [F.team, F.status, F.ministry].forEach(function (el) { el.addEventListener('change', renderList); });
    document.getElementById('f-clear').addEventListener('click', function () {
      F.search.value = ''; F.dept.value = ''; F.team.value = ''; F.status.value = ''; F.ministry.value = '';
      fillTeams(); renderList(); F.search.focus();
    });
    renderList();
  }
})();
