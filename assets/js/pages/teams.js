/* ==========================================================================
   MSC Workforce — Teams (teams.html)
   Who sees what (demo):
     Directorate          every department's teams; can add and edit
     Department head      own department's teams; can add and edit
     Assistant head       own department's teams; view only
     Team leader          own team and its members; view only
   Edit rights come from APP.permissions.manageTeams.
   Demo: changes stay in memory until the page is reloaded.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, UI = window.MSCAdmin;
  var Save = window.MSCSave;   // demo: changes the screen only; connected: saves to the database first
  if (!M || !WF || M.denied) return;
  var DEMO = window.DEMO;
  var esc = M.esc, icon = window.icon, role = M.role;
  var me = DEMO.currentWorker || {};
  var groups = document.getElementById('team-groups');

  function vacantHTML(text) { return '<span class="vacant">' + icon('alert') + esc(text) + '</span>'; }

  function memberListHTML(dept, team) {
    var members = WF.teamMembers(dept.id, team.name);
    return '<ul class="member-list" role="list">' + (members.length ? members.map(function (w) {
      return '<li class="member-row"><span class="avatar" aria-hidden="true">' +
        esc((w.firstName || '?').charAt(0) + (w.lastName || '').charAt(0)) + '</span>' +
        '<span class="member-name">' + esc(WF.displayName(w)) +
        (w.id === team.leaderId ? '<span class="member-sub">Team leader</span>' : '') + '</span></li>';
    }).join('') : '<li class="hint">No active members yet.</li>') + '</ul>';
  }

  function render() {
    // Team leaders see only their own team
    if (role === 'team_leader') {
      var dept = WF.department(me.departmentId);
      var team = dept && dept.teams.filter(function (t) { return t.name === me.team; })[0];
      document.getElementById('teams-lead').textContent = 'Your team and its members. Ask your department head to change the team.';
      groups.innerHTML = team
        ? '<section class="card page-section" aria-labelledby="my-team"><h2 class="card-title" id="my-team">' + esc(team.name) +
          ' <span class="card-title-sub">' + esc(dept.name) + '</span></h2>' + memberListHTML(dept, team) + '</section>'
        : '<div class="card empty-state">' + icon('network') + '<p>You aren’t assigned to a team yet.</p></div>';
      return;
    }

    var depts = WF.scopeDepartments(role).filter(function (d) { return d.active !== false; });
    var anyEdit = depts.some(function (d) { return WF.can(role, 'manageTeams', d.id); });
    if (!anyEdit) document.getElementById('teams-lead').textContent = 'Teams in your department, their leaders and members. Only your department head or the Workers’ Directorate can change them.';

    groups.innerHTML = depts.map(function (d) {
      var canEdit = WF.can(role, 'manageTeams', d.id);
      var rows = d.teams.map(function (t) {
        var leader = t.leaderId ? WF.byId(t.leaderId) : null;
        var count = WF.teamMembers(d.id, t.name).length;
        var actions = canEdit
          ? '<div class="row-actions"><button class="btn btn-outline btn-sm" type="button" data-edit="' + esc(d.id) + '|' + esc(t.id) + '">' +
              icon('pencil') + 'Edit<span class="sr-only"> ' + esc(t.name) + '</span></button>' +
            '<button class="btn-link" type="button" data-toggle="' + esc(d.id) + '|' + esc(t.id) + '">' + (t.active === false ? 'Reactivate' : 'Deactivate') +
              '<span class="sr-only"> ' + esc(t.name) + '</span></button></div>'
          : '';
        return '<li class="unit-row' + (t.active === false ? ' is-inactive' : '') + '">' +
          '<div class="unit-row-main"><span class="unit-row-name">' + esc(t.name) + '</span>' +
            (t.active === false ? ' <span class="pill status-pill status-suspended">Inactive</span>' : '') +
            '<span class="unit-row-meta">' + count + ' member' + (count === 1 ? '' : 's') +
            (leader ? ' · Led by ' + esc(WF.displayName(leader)) : '') + '</span>' +
            (leader ? '' : vacantHTML('No team leader')) + '</div>' + actions + '</li>';
      }).join('');
      return '<section class="card page-section" aria-labelledby="g-' + esc(d.id) + '">' +
        '<div class="card-head"><h2 class="card-title" id="g-' + esc(d.id) + '">' + esc(d.name) + '</h2>' +
        (canEdit ? '<button class="btn btn-secondary btn-sm" type="button" data-add="' + esc(d.id) + '">' + icon('plus') + 'Add team<span class="sr-only"> to ' + esc(d.name) + '</span></button>' : '') +
        '</div><ul class="unit-rows" role="list">' + (rows || '<li class="hint">This department has no teams yet.</li>') + '</ul></section>';
    }).join('') || '<div class="card empty-state">' + icon('network') + '<p>No teams to show for your role.</p></div>';
  }

  /* ---- Add / edit / deactivate ------------------------------------------ */
  function renameInRecords(deptId, oldName, newName) {
    // Demo records refer to teams by name; the database will use ids instead.
    WF.allWorkers().forEach(function (w) {
      if (w.departmentId === deptId && w.team === oldName) w.team = newName;
    });
  }

  function openEditor(dept, team) {
    var isNew = !team;
    var members = team ? WF.teamMembers(dept.id, team.name) : [];
    UI.openForm({
      title: isNew ? 'Add a team to ' + dept.name : 'Edit ' + team.name,
      submitLabel: isNew ? 'Add team' : 'Save changes',
      fields: [
        { name: 'name', label: 'Team name', required: true, maxlength: 60, value: team ? team.name : '' },
        { name: 'leader', label: 'Team leader', type: 'select', value: team ? team.leaderId || '' : '',
          options: [{ value: '', label: 'No team leader yet' }].concat(members.map(function (w) { return { value: w.id, label: WF.displayName(w) }; })),
          hint: isNew ? 'A leader can be chosen once the team has members.' : 'Choose from this team’s active members.' }
      ],
      validate: function (v) {
        var errors = {};
        if (!v.name) errors.name = 'Enter the team name.';
        else if (dept.teams.some(function (t) { return t !== team && t.name.toLowerCase() === v.name.toLowerCase(); })) {
          errors.name = dept.name + ' already has a team with this name.';
        }
        return errors;
      },
      onSave: function (v) {
        // Connected mode: save the team, then the leader if it changed (database action)
        function toDatabase(db) {
          if (isNew) return db.from('teams').insert({ department_id: dept.id, name: v.name }).select('id').single();
          return db.from('teams').update({ name: v.name }).eq('id', team.id).select('id').then(function (r) {
            if (r.error || !r.data.length || (v.leader || null) === (team.leaderId || null)) return r;
            return db.rpc('set_team_leader', { p_team: team.id, p_worker: v.leader || null })
              .then(function (r2) { return r2.error ? r2 : r; });
          });
        }
        return Save.save(toDatabase, function (data) {
          if (isNew) {
            dept.teams.push({ id: data ? data.id : dept.id + '-' + Date.now(), name: v.name, active: true, leaderId: null });
          } else {
            if (team.name !== v.name) renameInRecords(dept.id, team.name, v.name);
            team.name = v.name;
            team.leaderId = v.leader || null;
          }
          render();
          UI.toast((isNew ? v.name + ' added' : 'Changes to ' + v.name + ' saved') + Save.note + '.');
        });
      }
    });
  }

  function toggleTeam(dept, team) {
    var active = team.active !== false;
    var count = WF.teamMembers(dept.id, team.name).length;
    UI.confirm({
      title: (active ? 'Deactivate ' : 'Reactivate ') + team.name + '?',
      message: active
        ? 'New workers won’t be able to join it. ' + (count ? count + ' current member' + (count === 1 ? ' stays' : 's stay') + ' in it and their history is kept. ' : '') + 'You can reactivate it at any time.'
        : 'Workers will be able to join it again.',
      confirmLabel: active ? 'Deactivate' : 'Reactivate',
      onConfirm: function () {
        return Save.save(function (db) {
          return db.from('teams').update({ active: !active }).eq('id', team.id).select('id');
        }, function () {
          team.active = !active;
          render();
          UI.toast(team.name + (team.active ? ' reactivated' : ' deactivated') + Save.note + '.');
        });
      }
    });
  }

  function find(ref) {
    var parts = ref.split('|');
    var dept = WF.department(parts[0]);
    return { dept: dept, team: parts[1] ? dept.teams.filter(function (t) { return t.id === parts[1]; })[0] : null };
  }
  groups.addEventListener('click', function (e) {
    var b = e.target.closest('[data-edit], [data-toggle], [data-add]');
    if (!b) return;
    if (b.hasAttribute('data-add')) return openEditor(WF.department(b.getAttribute('data-add')), null);
    var x = find(b.getAttribute(b.hasAttribute('data-edit') ? 'data-edit' : 'data-toggle'));
    if (b.hasAttribute('data-edit')) openEditor(x.dept, x.team); else toggleTeam(x.dept, x.team);
  });

  render();
})();
