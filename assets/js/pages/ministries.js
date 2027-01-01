/* ==========================================================================
   MSC Workforce — Ministries (ministries.html)
   Everyone with access sees the list; only roles in
   APP.permissions.manageMinistries can add, rename or deactivate.
   Demo: changes stay in memory until the page is reloaded.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, UI = window.MSCAdmin;
  var Save = window.MSCSave;   // demo: changes the screen only; connected: saves to the database first
  if (!M || !WF || M.denied) return;
  var DEMO = window.DEMO;
  var esc = M.esc, icon = window.icon;
  var canManage = WF.can(M.role, 'manageMinistries');
  var list = document.getElementById('ministry-list');

  function render() {
    document.getElementById('add-ministry').hidden = !canManage;
    if (!canManage) document.getElementById('ministries-lead').textContent =
      'Ministries workers can belong to, with the number of active workers in each. Only the Workers’ Directorate can change them.';
    list.innerHTML = DEMO.ministries.map(function (m) {
      var count = WF.ministryMembers(m.name).length;
      var actions = canManage
        ? '<div class="row-acts"><button class="event-act" type="button" data-edit="' + esc(m.id) + '">' + icon('pencil') +
            'Edit<span class="sr-only"> ' + esc(m.name) + '</span></button>' +
          '<button class="event-act" type="button" data-toggle="' + esc(m.id) + '">' + icon(m.active ? 'eye-off' : 'repeat') + (m.active ? 'Deactivate' : 'Reactivate') +
            '<span class="sr-only"> ' + esc(m.name) + '</span></button></div>'
        : '';
      return '<li class="unit-row' + (m.active ? '' : ' is-inactive') + '"><div class="unit-row-main">' +
        '<span class="unit-row-name">' + esc(m.name) + '</span>' +
        (m.active ? '' : ' <span class="pill status-pill status-suspended">Inactive</span>') +
        '<span class="unit-row-meta">' + count + ' active worker' + (count === 1 ? '' : 's') + '</span></div>' + actions + '</li>';
    }).join('');
  }

  function byId(id) { return DEMO.ministries.filter(function (m) { return m.id === id; })[0]; }

  function openEditor(m) {
    var isNew = !m;
    UI.openForm({
      title: isNew ? 'Add a ministry' : 'Rename ' + m.name,
      submitLabel: isNew ? 'Add ministry' : 'Save changes',
      fields: [{ name: 'name', label: 'Ministry name', required: true, maxlength: 60, value: m ? m.name : '' }],
      validate: function (v) {
        if (!v.name) return { name: 'Enter the ministry name.' };
        if (DEMO.ministries.some(function (x) { return x !== m && x.name.toLowerCase() === v.name.toLowerCase(); })) {
          return { name: 'There is already a ministry with this name.' };
        }
        return {};
      },
      onSave: function (v) {
        return Save.save(function (db) {
          return isNew
            ? db.from('ministries').insert({ name: v.name }).select('id').single()
            : db.from('ministries').update({ name: v.name }).eq('id', m.id).select('id');
        }, function (data) {
        if (isNew) {
          DEMO.ministries.push({ id: data ? data.id : 'm' + Date.now(), name: v.name, active: true });
        } else if (m.name !== v.name) {
          // Demo records refer to ministries by name; the database will use ids.
          WF.allWorkers().forEach(function (w) {
            var i = (w.ministries || []).indexOf(m.name);
            if (i !== -1) w.ministries[i] = v.name;
          });
          m.name = v.name;
        }
        render();
        UI.toast((isNew ? v.name + ' added' : 'Renamed to ' + v.name) + Save.note + '.');
        });
      }
    });
  }

  function toggle(m) {
    UI.confirm({
      title: (m.active ? 'Deactivate ' : 'Reactivate ') + m.name + '?',
      message: m.active
        ? 'New workers won’t be able to choose it. Current members keep it in their history. You can reactivate it at any time.'
        : 'Workers will be able to choose it again.',
      confirmLabel: m.active ? 'Deactivate' : 'Reactivate',
      onConfirm: function () {
        return Save.save(function (db) {
          return db.from('ministries').update({ active: !m.active }).eq('id', m.id).select('id');
        }, function () {
          m.active = !m.active;
          render();
          UI.toast(m.name + (m.active ? ' reactivated' : ' deactivated') + Save.note + '.');
        });
      }
    });
  }

  list.addEventListener('click', function (e) {
    var b = e.target.closest('[data-edit], [data-toggle]');
    if (!b) return;
    if (b.hasAttribute('data-edit')) openEditor(byId(b.getAttribute('data-edit')));
    else toggle(byId(b.getAttribute('data-toggle')));
  });
  document.getElementById('add-ministry').addEventListener('click', function () { openEditor(null); });

  render();
})();
