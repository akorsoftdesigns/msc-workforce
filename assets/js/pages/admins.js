/* ==========================================================================
   MSC Workforce — Admins and Access (admins.html), the Directorate only
   - Whole church: give_access / remove_access. Kinds and words: APP.access.
   - Departments: choosing a Minister-in-Charge, Head or Assistant Head
     (set_department_leaders) gives that person access to that department, and
     takes it from whoever held it (the database does both).
   admins.html?give=<worker id> opens the form with that person chosen,
   ?directorate=<worker id> the one that adds them to the Directorate.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !WF || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, KINDS = APP.access, esc = M.esc, icon = window.icon;
  var me = DEMO.currentWorker || {}, connected = APP.dataMode === 'connected', $ = function (id) { return document.getElementById(id); };
  var OTHERS = Object.keys(KINDS).filter(function (k) { return k !== 'directorate'; });
  var list = [];     // [{ profileId, workerId, role, me }]

  function registered(w) { return !connected || !!w.profileId; }
  function byName(a, b) { return (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName); }

  function faceOf(w, isMe) {
    if (w) return WF.face(w);
    return '<span class="avatar" aria-hidden="true">' + (isMe ? '<img src="' + esc(me.photoSmall || me.photo || APP.officePhoto) + '" alt="">' : icon('user')) + '</span>';
  }
  /** Only the first Directorate account adds or removes Directorate members, and nobody removes it */
  function iAmFirst() { return list.some(function (x) { return x.first && x.me; }); }
  function churchHTML(kinds) {
    return kinds.map(function (role) {
      return list.filter(function (x) { return x.role === role; }).map(function (x) {
        var w = x.workerId ? WF.byId(x.workerId) : null, name = w ? WF.displayName(w) : (x.name && x.name !== (APP.church || {}).name ? x.name : 'Workers’ Directorate');
        var may = role !== 'directorate' || (iAmFirst() && !x.first);          // the database checks the same
        return '<li class="access-row">' + faceOf(w, x.me) + '<div class="access-who"><b>' + esc(name) + (x.me ? ' (you)' : '') + '</b>' +
          '<span>' + esc(x.first ? 'First Directorate account' : KINDS[role].name) + '</span></div>' +
          (x.first ? '<span class="access-lock">' + icon('shield') + ' Protected</span>' : !may ? '' : '<button class="event-act" type="button" data-act="remove|' + esc(x.profileId + '|' + role) + '">' + icon('x') + 'Remove<span class="sr-only"> ' + esc(KINDS[role].name + ' access from ' + name) + '</span></button>') + '</li>';
      }).join('');
    }).join('');
  }
  function departmentsHTML() {
    return (DEMO.departments || []).filter(function (d) { return d.active !== false; }).map(function (d) {
      return '<section class="card page-section" aria-labelledby="d-' + esc(d.id) + '"><h3 class="card-title" id="d-' + esc(d.id) + '">' + esc(d.name) + '</h3><ul class="access-list" role="list">' +
        WF.leadership(d).map(function (l) {
          var w = l.worker;
          return '<li class="access-row">' + (w ? WF.face(w) : '<span class="avatar is-empty" aria-hidden="true">' + icon('user') + '</span>') +
            '<div class="access-who"><b>' + esc(w ? WF.displayName(w) : 'Vacant') + '</b><span>' + esc(l.position.label) + (w && !registered(w) ? ' · starts when they register' : '') + '</span></div>' +
            '<button class="event-act" type="button" data-act="lead|' + esc(d.id + '|' + l.position.key) + '">' + icon(w ? 'pencil' : 'plus') + (w ? 'Change' : 'Choose') + '<span class="sr-only"> ' + esc(l.position.label + ', ' + d.name) + '</span></button></li>';
        }).join('') + '</ul></section>';
    }).join('');
  }
  function render() {
    $('dir-hint').textContent = 'They see and manage everything. ' + (iAmFirst() ? 'Only you, the first Directorate account, can add or remove one, and nobody can remove you.' : 'Only the first Directorate account can add or remove one.');
    $('directorate-list').innerHTML = churchHTML(['directorate']);
    var others = churchHTML(OTHERS);
    $('church-list').innerHTML = others; $('other-access').hidden = !others;
    $('departments').innerHTML = departmentsHTML(); WF.showFaces();
  }

  function reload() {
    if (!connected) return Promise.resolve();
    return Save.client().rpc('access_list').then(function (r) {
      if (r.error) throw r.error;
      list = (r.data || []).map(function (x) { return { profileId: x.profile_id, workerId: x.worker_id, role: x.role_key, me: x.is_me, first: x.is_first, name: x.name || '' }; });
    });
  }

  function give(chosen) {
    var kinds = (iAmFirst() ? ['directorate'] : []).concat(OTHERS);
    var people = WF.officialWorkers().filter(registered).sort(byName);
    if (!people.length) { UI.confirm({ title: 'Nobody to choose yet', message: 'People can be given access once they have registered in the app.', confirmLabel: 'OK', onConfirm: function () {} }); return; }
    UI.openForm({
      title: 'Give access', submitLabel: 'Give access',
      intro: 'For the whole church. For one department, choose its leaders on the page instead.',
      fields: [
        { name: 'who', label: 'Who', type: 'select', required: true, value: chosen || '',
          hint: connected ? 'Only people who have registered in the app are listed.' : '',
          options: [{ value: '', label: 'Choose a person' }].concat(people.map(function (w) { return { value: w.id, label: WF.displayName(w) + ' (' + ((WF.department(w.departmentId) || {}).abbr || '') + ')' }; })) },
        { name: 'role', label: 'Access', type: 'custom', html: kinds.map(function (k) {
          return '<label class="check"><input type="radio" name="kind" value="' + k + '"><span><span class="check-title">' + esc(KINDS[k].name) + '</span><span class="check-desc">' + esc(KINDS[k].does) + '</span></span></label>'; }).join('') },
        { name: 'sure', label: 'I understand they can see and change everything, including home addresses and who has access', type: 'checkbox', value: false }
      ],
      onReady: function (form) {               // the button lights up once both are chosen
        var go = form.querySelector('[type="submit"]'), sure = form.elements.sure, box = sure.closest('.field') || sure.closest('label'), check = function () {
          var kind = (form.querySelector('[name="kind"]:checked') || {}).value;
          box.hidden = kind !== 'directorate';                  // the tick is only for full control
          go.disabled = !(form.elements.who.value && kind && (kind !== 'directorate' || sure.checked));
        };
        form.addEventListener('change', check); check();
      },
      collect: function (form) { var r = form.querySelector('[name="kind"]:checked'); return { role: r ? r.value : '', sure: form.elements.sure.checked }; },
      validate: function (v) {
        var e = {};
        if (!v.who) e.who = 'Choose a person.';
        if (!v.role) e.role = 'Choose the kind of access.';
        else if (list.some(function (x) { return x.workerId === v.who && x.role === v.role; })) e.role = 'They already have this access.';
        return e;
      },
      onSave: function (v) {
        return Save.save(function (db) { return db.rpc('give_access', { p_worker: v.who, p_role: v.role }); }, function () {
          var w = WF.byId(v.who);
          if (!connected) list.push({ profileId: v.who, workerId: v.who, role: v.role });
          else reload().then(render, function () {});
          render();
          UI.toast(WF.displayName(w) + (v.role === 'directorate' ? ' is now in the Workers’ Directorate' : ' now has ' + KINDS[v.role].name + ' access') + Save.note + '.');
        });
      }
    });
  }

  /** One more person with full control: who, then a tick to be sure. The database lets only a
      Directorate member do it (give_access, permission roles.manage). */
  function addDirectorate(chosen) {
    var people = WF.officialWorkers().filter(registered).filter(function (w) { return !list.some(function (x) { return x.workerId === w.id && x.role === 'directorate'; }); }).sort(byName);
    if (!people.length) { UI.confirm({ title: 'Nobody to choose yet', message: 'People can join the Directorate once they have registered in the app.', confirmLabel: 'OK', onConfirm: function () {} }); return; }
    UI.openForm({
      title: 'Add to the Directorate', submitLabel: 'Add to the Directorate',
      intro: 'We tell them in the app and by email. The next time they sign in, they set up a code on their phone to keep this access safe.',
      fields: [
        { name: 'who', label: 'Who', type: 'select', required: true, value: chosen || '', hint: connected ? 'Only people who have registered in the app are listed.' : '',
          options: [{ value: '', label: 'Choose a person' }].concat(people.map(function (w) { return { value: w.id, label: WF.displayName(w) + ' (' + ((WF.department(w.departmentId) || {}).abbr || '') + ')' }; })) },
        { name: 'sure', label: 'I understand they can see and change everything, including home addresses and who has access', type: 'checkbox', value: false }
      ],
      onReady: function (form) {
        var go = form.querySelector('[type="submit"]'), check = function () { go.disabled = !(form.elements.who.value && form.elements.sure.checked); };
        form.addEventListener('change', check); check();
      },
      validate: function (v) { var e = {}; if (!v.who) e.who = 'Choose a person.'; if (!v.sure) e.sure = 'Tick this first.'; return e; },
      onSave: function (v) {
        return Save.save(function (db) { return db.rpc('give_access', { p_worker: v.who, p_role: 'directorate' }); }, function () {
          if (!connected) list.push({ profileId: v.who, workerId: v.who, role: 'directorate' });
          else reload().then(render, function () {});
          render();
          UI.toast(WF.displayName(WF.byId(v.who)) + ' is now in the Workers’ Directorate' + Save.note + '.');
        });
      }
    });
  }

  function remove(profileId, role) {
    var x = list.filter(function (y) { return y.profileId === profileId && y.role === role; })[0];
    if (!x) return;
    var w = x.workerId ? WF.byId(x.workerId) : null, name = w ? WF.displayName(w) : 'this account';
    UI.confirm({
      title: 'Remove ' + KINDS[role].name + ' access?', message: name.charAt(0).toUpperCase() + name.slice(1) + ' will no longer have it. Anything else they do in the app stays the same.', confirmLabel: 'Remove',
      onConfirm: function () {
        return Save.save(function (db) { return db.rpc('remove_access', { p_profile: profileId, p_role: role }); }, function () {
          list = list.filter(function (y) { return y !== x; });
          render();
          UI.toast('Access removed' + Save.note + '.');
        });
      }
    });
  }

  function lead(deptId, key) {
    var d = WF.department(deptId), pos = APP.positions.filter(function (p) { return p.key === key; })[0], now = (d.leaders || {})[key] || '';
    var others = APP.positions.filter(function (p) { return p.key !== key; }).map(function (p) { return (d.leaders || {})[p.key]; });
    var people = WF.departmentMembers(deptId).unique.filter(function (w) { return others.indexOf(w.id) === -1; }).sort(byName);
    UI.openForm({
      title: pos.label, submitLabel: 'Save', intro: d.name,
      fields: [{ name: 'who', label: 'Who', type: 'select', required: true, value: now, hint: 'Active members of this department who don’t hold another position in it.',
        options: [{ value: '', label: 'Vacant' }].concat(people.map(function (w) { return { value: w.id, label: WF.displayName(w) }; })) }],
      onSave: function (v) {
        var leaders = {}; leaders[key] = v.who || null;
        return Save.save(function (db) { return db.rpc('set_department_leaders', { p_department: deptId, p_leaders: leaders }); }, function () {
          d.leaders[key] = v.who || null;
          render();
          UI.toast((v.who ? WF.displayName(WF.byId(v.who)) + ' is now ' + pos.label : pos.label + ' is now vacant') + Save.note + '.');
        });
      }
    });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act').split('|');
    if (a[0] === 'remove') remove(a[1], a[2]);
    if (a[0] === 'lead') lead(a[1], a[2]);
  });
  $('give').addEventListener('click', function () { give(); });

  // Demo: this account, a pastor and an attendance officer
  if (!connected) list = [{ profileId: 'office', workerId: '', role: 'directorate', me: true, first: true }, { profileId: 'w02', workerId: 'w02', role: 'directorate' }, { profileId: 'w09', workerId: 'w09', role: 'pastor' }, { profileId: 'w16', workerId: 'w16', role: 'attendance_officer' }];
  reload().then(function () {
    render();
    var qs = new URLSearchParams(location.search), ask = qs.get('give'), dir = qs.get('directorate');
    if (ask && WF.byId(ask)) give(ask);
    if (dir && WF.byId(dir)) { if (iAmFirst()) addDirectorate(dir); else UI.toast('Only the first Directorate account can add someone to the Directorate.'); }
  }).catch(function () {
    $('church-list').innerHTML = '<li class="hint">We couldn’t load this list. Check your internet and open the page again.</li>';
    $('departments').innerHTML = departmentsHTML(); WF.showFaces();
  });
})();
