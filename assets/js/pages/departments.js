/* ==========================================================================
   MSC Workforce — Departments (departments.html)
   - List view: church-wide figures (Directorate) and one card per department
   - Detail view (?d=mnc): leaders, teams and members of one department
   Who sees what: Directorate sees every department; department heads and
   assistants see their own (WF.scopeDepartments). Only roles listed in
   APP.permissions.manageDepartments get the add / edit / deactivate buttons.
   Demo: changes stay in memory until the page is reloaded.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, UI = window.MSCAdmin;
  var Save = window.MSCSave;   // demo: changes the screen only; connected: saves to the database first
  if (!M || !WF || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO;
  var esc = M.esc, icon = window.icon;
  var role = M.role;
  var canManage = WF.can(role, 'manageDepartments');
  var $ = function (id) { return document.getElementById(id); };

  /* ---- Small builders --------------------------------------------------- */
  function stat(label, value, note) {
    return '<div class="stat"><dt>' + esc(label) + '</dt><dd><span class="stat-value">' + esc(value) + '</span>' +
      (note ? '<span class="stat-note">' + esc(note) + '</span>' : '') + '</dd></div>';
  }
  function vacantHTML(text) {
    return '<span class="vacant">' + icon('alert') + esc(text || 'Vacant') + '</span>';
  }
  function statusPill(active) {
    return active ? '' : '<span class="pill status-pill status-suspended">Inactive</span>';
  }
  function leadersHTML(dept) {
    return WF.leadership(dept).map(function (l) {
      return '<li><span class="leader-role">' + esc(l.position.label) + '</span>' +
        (l.worker ? '<span class="leader-name">' + esc(WF.displayName(l.worker)) + '</span>' : '<span class="leader-name is-vacant">Vacant</span>') + '</li>';
    }).join('');
  }

  /* ---- List view -------------------------------------------------------- */
  function renderList() {
    var depts = WF.scopeDepartments(role);
    $('add-department').hidden = !canManage;
    if (!canManage) $('list-lead').textContent = 'Your department, its leaders and how many workers serve in it. Only the Workers’ Directorate can change departments.';

    // Church-wide figures: Directorate only
    var showSummary = role === 'directorate' || role === 'pastor';
    $('summary-section').hidden = !showSummary;
    if (showSummary) {
      var s = WF.summary();
      $('dept-summary').innerHTML =
        stat('Active departments', s.activeDepartments, 'of ' + s.departments + ' in total') +
        stat('Active workers', s.uniqueWorkers, 'each counted once') +
        stat('Department memberships', s.totalMemberships, s.primaryMemberships + ' main · ' + s.secondaryMemberships + ' other') +
        stat('Serving in 2+ departments', s.multiDepartment) +
        stat('Vacant positions', s.leadershipVacancies, 'in active departments');
    }

    $('dept-list').innerHTML = depts.length ? depts.map(function (d) {
      var m = WF.departmentMembers(d.id);
      var activeTeams = d.teams.filter(function (t) { return t.active !== false; }).length;
      var actions = canManage
        ? '<button class="event-act" type="button" data-edit="' + esc(d.id) + '">' + icon('pencil') + 'Edit<span class="sr-only"> ' + esc(d.name) + '</span></button>' +
          '<button class="event-act" type="button" data-toggle="' + esc(d.id) + '">' + icon(d.active ? 'eye-off' : 'repeat') + (d.active ? 'Deactivate' : 'Reactivate') + '<span class="sr-only"> ' + esc(d.name) + '</span></button>'
        : '';
      return '<article class="card unit-card' + (d.active ? '' : ' is-inactive') + '" aria-labelledby="dept-' + esc(d.id) + '">' +
        '<div class="unit-card-head"><h3 class="unit-name" id="dept-' + esc(d.id) + '"><a href="departments.html?d=' + encodeURIComponent(d.id) + '">' + esc(d.name) + '</a></h3>' +
          '<span class="abbr-pill" title="Department code, used in ID numbers">' + esc(d.abbr) + '</span></div>' +
        statusPill(d.active) +
        '<dl class="unit-counts">' +
          '<div><dt>Main members</dt><dd>' + m.primary.length + '</dd></div>' +
          '<div><dt>Other members</dt><dd>' + m.secondary.length + '</dd></div>' +
          '<div><dt>Total members</dt><dd>' + m.unique.length + '</dd></div>' +
          '<div><dt>Teams</dt><dd>' + activeTeams + '</dd></div></dl>' +
        '<ul class="leader-list" role="list">' + leadersHTML(d) + '</ul>' +
        '<div class="unit-actions event-bar"><a class="event-act" href="departments.html?d=' + encodeURIComponent(d.id) + '">' + icon('users') + 'View<span class="sr-only"> ' + esc(d.name) + '</span></a>' + actions + '</div>' +
        '</article>';
    }).join('') : '<div class="card empty-state">' + icon('building') + '<p>No departments to show for your role.</p></div>';
  }

  /* ---- Detail view ------------------------------------------------------ */
  function renderDetail(d) {
    document.title = d.name + ' · ' + APP.name;
    $('detail-title').textContent = d.name;
    $('detail-lead').innerHTML = 'Department code <strong>' + esc(d.abbr) + '</strong> · ID numbers look like <strong class="nowrap">' +
      esc(APP.church.shortName + '-' + d.abbr + '-0001') + '</strong>' + (d.active ? '' : ' · <strong>Inactive</strong>');
    $('edit-department').hidden = !canManage;
    // Statistics (Step 3.7): the Directorate for any department, a Department Head for their own
    var stats = WF.scopeOf(M.role, 'viewStatistics'), me = DEMO.currentWorker || {};
    $('department-statistics').hidden = !(stats === 'all' || (stats === 'dept' && d.id === (me.leads || me.departmentId)));
    $('department-statistics').href = 'statistics.html?d=' + encodeURIComponent(d.id);

    var m = WF.departmentMembers(d.id);
    var activeTeams = d.teams.filter(function (t) { return t.active !== false; });
    $('detail-stats').innerHTML =
      stat('Main members', m.primary.length, 'this is their main department') +
      stat('Other members', m.secondary.length, 'also serve here') +
      stat('Total members', m.unique.length, 'each counted once') +
      stat('Teams', activeTeams.length);

    $('detail-leaders').innerHTML = leadersHTML(d);
    $('detail-teams').innerHTML = activeTeams.length ? activeTeams.map(function (t) {
      var leader = t.leaderId ? WF.byId(t.leaderId) : null;
      var count = WF.teamMembers(d.id, t.name).length;
      return '<li><span class="leader-role">' + esc(t.name) + ' · ' + count + ' member' + (count === 1 ? '' : 's') + '</span>' +
        (leader ? '<span class="leader-name">Led by ' + esc(WF.displayName(leader)) + '</span>' : vacantHTML('No team leader')) + '</li>';
    }).join('') : '<li class="hint">This department has no teams.</li>';

    var members = m.primary.map(function (w) { return { w: w, main: true }; })
      .concat(m.secondary.map(function (w) { return { w: w, main: false }; }));
    $('detail-members').innerHTML = members.length ? members.map(function (x) {
      return '<li class="member-row">' + WF.face(x.w) +
        '<span class="member-name">' + esc(WF.displayName(x.w)) +
        '<span class="member-sub">' + esc(x.main ? (x.w.team || 'No team') : 'Other department · main: ' + ((WF.department(x.w.departmentId) || {}).name || '')) + '</span></span></li>';
    }).join('') : '<li class="hint">No active members yet.</li>';
    WF.showFaces();
  }

  /* ---- Add / edit / deactivate (Directorate) ---------------------------- */
  var ABBR = APP.abbreviation || { minLength: 2, maxLength: 4 };
  /** Everyone whose ID number uses this department's code */
  function numbered(d) {
    return WF.allWorkers().filter(function (w) { return !w.mergedInto && !w.idPending && w.regNo && w.regNo.indexOf(APP.church.shortName + '-' + d.abbr + '-') === 0; });
  }
  function codeOf(form) { return form.elements.abbr.value.trim().toUpperCase(); }

  function openEditor(d) {
    var isNew = !d;
    var members = d ? WF.departmentMembers(d.id).unique : [];
    var leaderOptions = [{ value: '', label: 'Vacant' }].concat(members.map(function (w) {
      return { value: w.id, label: WF.displayName(w) };
    }));
    var holders = d ? numbered(d) : [], MSC = APP.church.shortName + '-';
    var fields = [
      { name: 'name', label: 'Department name', required: true, maxlength: 60, value: d ? d.name : '' },
      { name: 'abbr', label: 'Department code', required: true, maxlength: ABBR.maxLength, value: d ? d.abbr : '',
        hint: ABBR.minLength + ' to ' + ABBR.maxLength + ' letters. It goes in ID numbers, for example ' + MSC + (d ? d.abbr : 'MUL') + '-0001.' }
    ].concat(holders.length ? [{ name: 'everyone', label: 'Change the ID numbers already given out too', type: 'checkbox', hint: ' ' }] : [], (APP.positions || []).map(function (p) {
      return { name: 'leader-' + p.key, label: p.label, type: 'select', options: leaderOptions,
        value: d && d.leaders ? d.leaders[p.key] || '' : '',
        hint: isNew ? 'Leaders can be chosen once the department has members.' : p.key === 'hod' ? 'Choose an active member, or leave it vacant. The Workers’ Directorate looks after a department with no head.' : 'Choose an active member, or leave it vacant.' };
    }));

    UI.openForm({
      title: isNew ? 'Add a department' : 'Edit ' + d.name,
      submitLabel: isNew ? 'Add department' : 'Save changes',
      fields: fields,
      // The code in capitals as it's typed; the question about numbers already given out shows once it's different
      onReady: function (form) {
        var ask = form.querySelector('[data-name="everyone"]'), box = form.elements.abbr;
        function look() {
          var code = codeOf(form), n = holders.length;
          if (!ask) return;
          ask.hidden = code === d.abbr || code.length < ABBR.minLength;
          var first = holders.map(function (w) { return w.regNo; }).sort()[0];
          form.querySelector('#mf-everyone-hint').textContent = n + (n === 1 ? ' person has' : ' people have') + ' one: ' + first + ' becomes ' + first.replace(MSC + d.abbr, MSC + code) +
            '. ' + (n === 1 ? 'They’re told.' : 'They’re each told.') + ' If you don’t tick this, only new ID numbers use ' + code + '.';
        }
        box.style.textTransform = 'uppercase';
        box.addEventListener('input', look);
        look();
      },
      validate: function (v) {
        var errors = {};
        var others = DEMO.departments.filter(function (x) { return x !== d; });
        if (!v.name) errors.name = 'Enter the department name.';
        else if (others.some(function (x) { return x.name.toLowerCase() === v.name.toLowerCase(); })) errors.name = 'There is already a department with this name.';
        var abbr = v.abbr.toUpperCase();
        var re = new RegExp('^[A-Z]{' + ABBR.minLength + ',' + ABBR.maxLength + '}$');
        if (!abbr) errors.abbr = 'Enter a department code.';
        else if (!re.test(abbr)) errors.abbr = 'Use ' + ABBR.minLength + ' to ' + ABBR.maxLength + ' letters A to Z, no spaces or numbers.';
        else if (abbr === 'DIR') errors.abbr = 'DIR is used on the Workers’ Directorate’s own Worker IDs. Choose another code.';
        else if (others.some(function (x) { return x.abbr === abbr; })) errors.abbr = 'Another department already uses ' + abbr + '.';
        // One person can't hold two positions in the same department
        var picked = {};
        (APP.positions || []).forEach(function (p) {
          var id = v['leader-' + p.key];
          if (!id) return;
          if (picked[id]) errors['leader-' + p.key] = 'This person already holds another position here.';
          picked[id] = true;
        });
        return errors;
      },
      onSave: function (v) {
        // Connected mode: save the department, then any leader changes (one database action)
        var code = v.abbr.toUpperCase(), newCode = !isNew && code !== d.abbr, everyone = newCode && !!v.everyone, moved = null;
        function toDatabase(db) {
          if (isNew) return db.from('departments').insert({ name: v.name, abbr: code }).select('id').single();
          if (!newCode) return theRest(db);
          return db.rpc('set_department_code', { p_department: d.id, p_code: code, p_everyone: everyone }).then(function (r) {
            if (r.error) return r;
            moved = r.data || {};
            return theRest(db);
          });
        }
        function theRest(db) {
          var leaders = {};
          (APP.positions || []).forEach(function (p) {
            var picked = v['leader-' + p.key] || null;
            if (picked !== ((d.leaders || {})[p.key] || null)) leaders[p.key] = picked;
          });
          return db.from('departments').update({ name: v.name }).eq('id', d.id).select('id').then(function (r) {
            if (r.error || !r.data.length || !Object.keys(leaders).length) return r;
            return db.rpc('set_department_leaders', { p_department: d.id, p_leaders: leaders })
              .then(function (r2) { return r2.error ? r2 : r; });
          });
        }
        return Save.save(toDatabase, function (data) {
          var target = d || { id: data ? data.id : v.abbr.toLowerCase(), active: true, teams: [], leaders: {} };
          target.name = v.name;
          if (everyone) holders.forEach(function (w) { w.regNo = (moved && moved[w.id]) || w.regNo.replace(MSC + d.abbr + '-', MSC + code + '-'); });
          target.abbr = code;
          (APP.positions || []).forEach(function (p) { target.leaders[p.key] = v['leader-' + p.key] || null; });
          if (isNew) DEMO.departments.push(target);
          render();
          UI.toast(isNew ? target.name + ' added' + Save.note + '.' : everyone ? target.name + '’s code is now ' + code + ', on ' + holders.length + ' ID number' + (holders.length === 1 ? '' : 's') + ' too' + Save.note + '.'
            : newCode ? target.name + '’s code is now ' + code + Save.note + '.' : 'Changes to ' + target.name + ' saved' + Save.note + '.');
        });
      }
    });
  }

  function toggleActive(d) {
    var count = WF.departmentMembers(d.id).unique.length;
    UI.confirm({
      title: (d.active ? 'Deactivate ' : 'Reactivate ') + d.name + '?',
      message: d.active
        ? 'New workers won’t be able to choose it when they register. ' + (count ? count + ' current member' + (count === 1 ? ' stays' : 's stay') + ' in it, and their history is kept.' : '') + ' You can reactivate it at any time.'
        : 'It will be open for registration again.',
      confirmLabel: d.active ? 'Deactivate' : 'Reactivate',
      onConfirm: function () {
        return Save.save(function (db) {
          return db.from('departments').update({ active: !d.active }).eq('id', d.id).select('id');
        }, function () {
          d.active = !d.active;
          render();
          UI.toast(d.name + (d.active ? ' reactivated' : ' deactivated') + Save.note + '.');
        });
      }
    });
  }

  /* ---- Wiring ----------------------------------------------------------- */
  var wantedId = new URLSearchParams(location.search).get('d');

  function render() {
    var visible = WF.scopeDepartments(role);
    var dept = wantedId ? visible.filter(function (x) { return x.id === wantedId; })[0] : null;
    $('list-view').hidden = !!dept;
    $('detail-view').hidden = !dept;
    if (dept) renderDetail(dept); else renderList();
  }

  document.addEventListener('click', function (e) {
    var edit = e.target.closest('[data-edit]');
    var toggle = e.target.closest('[data-toggle]');
    if (edit) openEditor(WF.department(edit.getAttribute('data-edit')));
    if (toggle) toggleActive(WF.department(toggle.getAttribute('data-toggle')));
  });
  $('add-department').addEventListener('click', function () { openEditor(null); });
  $('edit-department').addEventListener('click', function () { openEditor(WF.department(wantedId)); });

  render();
})();
