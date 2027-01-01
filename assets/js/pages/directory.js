/* ==========================================================================
   MSC Workforce — Workers' Directory (directory.html)
   Who sees whom (APP.permissions.viewWorkers):
     Directorate      every worker
     Department head  their department (primary and secondary members), and the
                      name, photo, department, team and position of everyone
                      else (APP.permissions.lookUpWorkers, look_up_workers)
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

  /* Everyone else, for a Head of Department. lite = only name, photo and where they serve. */
  var others = [];
  function byId(id) { return others.filter(function (w) { return w.id === id; })[0] || WF.byId(id); }
  function loadOthers() {
    if (!WF.can(role, 'lookUpWorkers')) return Promise.resolve([]);
    var db = Save.client();
    if (!db) return Promise.resolve(WF.officialWorkers().filter(function (w) { return !visible(w); }).map(function (w) {
      return { id: w.id, title: w.title, firstName: w.firstName, lastName: w.lastName, photo: w.photo, departmentId: w.departmentId,
        secondaryDepartments: w.secondaryDepartments, team: w.team, positions: positionsOf(w), status: 'active', registration: 'approved', lite: true };
    }));
    return db.rpc('look_up_workers').then(function (r) {
      if (r.error) throw r.error;
      return (r.data || []).map(function (x) {
        return { id: x.id, title: x.title, firstName: x.first_name, lastName: x.last_name, photoPath: x.photo_path, departmentId: x.department_id,
          secondaryDepartments: x.other_departments || [], team: x.team, positions: x.positions || [], status: 'active', registration: 'approved', lite: true };
      });
    });
  }

  function workers() {
    return WF.allWorkers().filter(visible).concat(others).sort(function (a, b) {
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
    if (w.lite && w.positions) return w.positions;
    var out = [];
    (DEMO.departments || []).forEach(function (d) {
      (APP.positions || []).forEach(function (p) {
        if (d.leaders && d.leaders[p.key] === w.id) out.push(p.label + ', ' + d.name);
      });
      (d.teams || []).forEach(function (t) { if (t.leaderId === w.id) out.push('Team leader, ' + t.name); });
    });
    return out;
  }
  /* Leadership: the Directorate sets any position; a Head of Department only their own
     assistant (the database checks the same: set_department_leaders) */
  var POS = APP.positions || [];
  function placesOf(w) {
    return [w.departmentId].concat(w.secondaryDepartments || []).map(function (id) { return WF.department(id); }).filter(function (d) { return d && d.active; });
  }
  function held(d, w) { return (POS.filter(function (p) { return (d.leaders || {})[p.key] === w.id; })[0] || {}).key || ''; }
  /** The department this Head may choose an assistant for, if this worker can be that assistant. */
  function headOver(w) {
    if (WF.scopeOf(role, 'chooseAssistant') !== 'own' || w.id === me.id) return null;
    return placesOf(w).filter(function (d) {
      var mine = Save.client() ? (d.leaders || {}).hod === me.id : d.id === (me.leads || me.departmentId);
      return mine && ['', 'ahod'].indexOf(held(d, w)) !== -1;
    })[0] || null;
  }
  function saveLeaders(d, leaders, words) {
    return Save.save(function (db) { return db.rpc('set_department_leaders', { p_department: d.id, p_leaders: leaders }); }, function () {
      Object.keys(leaders).forEach(function (k) { d.leaders[k] = leaders[k]; });
      renderWorker();
      UI.toast(words + Save.note + '.');
    });
  }
  function chooseLeadership() {
    var w = WF.byId(workerId), places = placesOf(w), name = WF.displayName(w);
    function cards(d) {
      var now = held(d, w);
      return POS.map(function (p) {
        var who = (d.leaders || {})[p.key], other = who && who !== w.id ? WF.byId(who) : null;
        return { key: p.key, title: p.label, desc: who === w.id ? 'Their position now' : other ? 'Replaces ' + WF.displayName(other) : 'Vacant' };
      }).concat([{ key: '', title: 'No position', desc: now ? POS.filter(function (p) { return p.key === now; })[0].label + ' becomes vacant' : '' }]).map(function (o) {
        return '<label class="check"><input type="radio" name="position" value="' + o.key + '"' + (o.key === now ? ' checked' : '') + '><span><span class="check-title">' + esc(o.title) + '</span>' +
          (o.desc ? '<span class="check-desc">' + esc(o.desc) + '</span>' : '') + '</span></label>';
      }).join('');
    }
    UI.openForm({
      title: name, submitLabel: 'Save', intro: places.length === 1 ? places[0].name : '',
      fields: (places.length > 1 ? [{ name: 'dept', label: 'Department', type: 'select', required: true, value: places[0].id,
        options: places.map(function (d) { return { value: d.id, label: d.name }; }) }] : [])
        .concat([{ name: 'position', label: 'Position', type: 'custom', required: true, html: '<div class="position-cards" data-cards>' + cards(places[0]) + '</div>' }]),
      onReady: function (form) {              // the button lights up once something changes
        var go = form.querySelector('[type="submit"]'), dept = form.elements.dept;
        function check() { var r = form.querySelector('[name="position"]:checked'); go.disabled = !r || r.value === held(dept ? WF.department(dept.value) : places[0], w); }
        form.addEventListener('change', function (e) {
          if (e.target === dept) form.querySelector('[data-cards]').innerHTML = cards(WF.department(dept.value));
          check();
        });
        check();
      },
      collect: function (form) { var r = form.querySelector('[name="position"]:checked'); return { position: r ? r.value : '' }; },
      onSave: function (v) {
        var d = v.dept ? WF.department(v.dept) : places[0], old = held(d, w), leaders = {};
        if (old) leaders[old] = null;
        if (v.position) leaders[v.position] = w.id;
        var pos = POS.filter(function (p) { return p.key === v.position; })[0];
        return saveLeaders(d, leaders, pos ? name + ' is now ' + pos.label : name + ' no longer has a position in ' + d.name);
      }
    });
  }
  function chooseAssistant() {
    var w = WF.byId(workerId), d = headOver(w), name = WF.displayName(w);
    if (!d) return;
    var is = held(d, w) === 'ahod', other = d.leaders.ahod && !is ? WF.byId(d.leaders.ahod) : null;
    UI.confirm({
      title: is ? 'Remove ' + name + ' as your assistant?' : 'Make ' + name + ' your assistant?',
      message: is ? 'They stay in ' + d.name + ' as a worker.' : 'They’ll be Assistant Head of Department, ' + d.name + (other ? ', in place of ' + WF.displayName(other) : '') + '.',
      confirmLabel: is ? 'Remove' : 'Make assistant',
      onConfirm: function () { return saveLeaders(d, { ahod: is ? null : w.id }, is ? name + ' is no longer your assistant' : name + ' is now your assistant'); }
    });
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

  var more = document.getElementById('f-more');
  more.addEventListener('click', function () {
    var open = document.getElementById('list-view').classList.toggle('is-filtering');
    more.setAttribute('aria-expanded', String(open));
  });

  function setupFilters() {
    var list = workers();
    var depts = (DEMO.departments || []).filter(function (d) {
      return list.some(function (w) { return w.departmentId === d.id || (w.secondaryDepartments || []).indexOf(d.id) !== -1; });
    });
    F.dept.innerHTML = options(depts.map(function (d) { return { value: d.id, label: d.name }; }), 'All departments');
    document.getElementById('f-dept-field').hidden = scope !== 'all' && !others.length;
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

  /* Search as you type. Every word typed must begin a word of the name (any order,
     accents and capitals ignored). Best first: first name, then last name, then the rest.
     0 = no match. */
  function plain(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f.'’]/g, '').toLowerCase().trim(); }
  function words(s) { return plain(s).split(/[\s-]+/).filter(Boolean); }
  function rank(w, contact) {
    var q = plain(F.search.value), typed = words(q);
    if (!typed.length) return 1;
    var first = plain(w.firstName), last = plain(w.lastName);
    var name = words([w.firstName, w.middleName, w.lastName, w.preferredName].join(' '));
    if (typed.every(function (t) { return t === plain(w.title) || name.some(function (n) { return n.indexOf(t) === 0; }); })) {
      return first.indexOf(q) === 0 || (first + ' ' + last).indexOf(q) === 0 ? 5 : plain(w.preferredName).indexOf(q) === 0 ? 4 : last.indexOf(q) === 0 ? 3 : 2;
    }
    if (w.regNo && q.length >= 3 && plain(w.regNo).indexOf(q) !== -1) return 1;
    // Email and phone are searched only where this role may see them
    if (contact) {
      var raw = F.search.value.trim().toLowerCase(), digits = raw.replace(/\D/g, '');
      if ((w.email || '').toLowerCase().indexOf(raw) === 0) return 1;
      if (/^[\d\s()+.-]+$/.test(raw) && digits.length >= 4 && (w.phone || '').replace(/\D/g, '').indexOf(digits) !== -1) return 1;
    }
    return 0;
  }
  function byRank(list, contact) {
    return list.map(function (w, i) { return { w: w, i: i, r: rank(w, contact(w)) }; })
      .sort(function (a, b) { return b.r - a.r || a.i - b.i; }).map(function (x) { return x.w; });
  }
  /** The name with the letters typed so far in coral. */
  function marked(name) {
    var typed = words(F.search.value);
    return esc(name).replace(/[^\s-]+/g, function (word) {
      var hit = typed.filter(function (t) { return plain(word).indexOf(t) === 0; }).sort(function (a, b) { return b.length - a.length; })[0];
      return hit && word.slice(0, hit.length).toLowerCase() === hit ? '<mark>' + word.slice(0, hit.length) + '</mark>' + word.slice(hit.length) : word;
    });
  }

  /** People who registered but aren't approved yet have no worker record. The office
      still finds them here by name, with a link to their registration. */
  var WAITING = ['submitted', 'under_review', 'duplicate_review', 'info_needed'];
  function waiting() {
    if (!F.search.value.trim() || !WF.can(role, 'reviewRegistrations') || F.dept.value || F.team.value || F.status.value || F.ministry.value) return [];
    return byRank((DEMO.registrations || []).filter(function (r) { return !r.workerId && WAITING.indexOf(r.status) !== -1 && r.answers; })
      .map(function (r) { return Object.assign({}, r.answers, { id: r.id, regNo: '' }); })
      .filter(function (a) { return rank(a, true); }), function () { return true; });
  }

  function matches(w) {
    if (!rank(w, canContact(w))) return false;
    if (F.dept.value && w.departmentId !== F.dept.value && (w.secondaryDepartments || []).indexOf(F.dept.value) === -1) return false;
    if (F.team.value && w.team !== F.team.value) return false;
    if (F.status.value === 'official' && !WF.isOfficial(w)) return false;
    if (F.status.value && F.status.value !== 'official' && statusKey(w) !== F.status.value) return false;
    if (F.ministry.value && (w.ministries || []).indexOf(F.ministry.value) === -1) return false;
    return true;
  }

  function renderList() {
    var all = workers();
    var typing = !!F.search.value.trim();
    var list = byRank(all.filter(matches), canContact), extra = waiting();
    var official = list.filter(WF.isOfficial).length;
    // While searching, the names come straight under the box; the other choices step aside on phones
    document.getElementById('list-view').classList.toggle('is-searching', typing);
    document.getElementById('dir-count').textContent = typing ? (list.length + extra.length) + (list.length + extra.length === 1 ? ' person' : ' people') + ' found' : 'Showing ' + list.length + ' of ' + all.length + ' worker records · ' +
      official + ' approved and active (each person counted once).';
    document.getElementById('dir-list').innerHTML = extra.map(function (a) {
      return '<li class="member-row dir-row"><span class="avatar" aria-hidden="true">' + esc(initials(a)) + '</span>' +
        '<span class="member-name"><a href="registrations.html?r=' + encodeURIComponent(a.id) + '">' + marked(WF.displayName(a)) + '</a>' +
        '<span class="member-sub">' + esc([deptName(a.departmentId), a.email].filter(Boolean).join(' · ')) + '</span>' +
        '<span class="pill status-pill status-pending">Waiting for approval</span></span></li>';
    }).join('') + list.map(function (w) {
      var secondary = F.dept.value && w.departmentId !== F.dept.value ? 'Also serves in ' + deptName(F.dept.value) : '';
      var contact = canContact(w) ? [w.email, (w.phone || '').replace(/ /g, '\u00a0')].filter(Boolean).join(' · ') : '';
      return '<li class="member-row dir-row">' + WF.face(w) +
        '<span class="member-name"><a href="directory.html?w=' + encodeURIComponent(w.id) + '">' + marked(WF.displayName(w)) + '</a>' +
        '<span class="member-sub">' + esc([w.regNo, deptName(w.departmentId), w.team, secondary, others.length ? (positionsOf(w)[0] || '').split(',')[0].replace(/ /g, '\u00a0') : ''].filter(Boolean).join(' · ')) + '</span>' +
        (contact ? '<span class="member-sub">' + esc(contact) + '</span>' : '') + '</span>' +
        (statusKey(w) === 'active' ? '' : statusPill(w)) + '</li>';
    }).join('') || '<li class="hint">' + (typing ? 'Nobody with that name' + (F.dept.value || F.team.value || F.status.value || F.ministry.value ? ' in these filters' : '') + '. Check the spelling.' : 'No workers match. Try clearing the filters.') + '</li>';
    var on = [F.dept, F.team, F.status, F.ministry].filter(function (el) { return el.value; }).length;
    document.getElementById('f-clear').hidden = !on && !typing;
    more.textContent = on ? 'Filters (' + on + ')' : 'Filters';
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

  /* ---- What can be done with a person: the first three sit under the name, the rest behind More ---- */
  function actionsOf(w) {
    var approved = w.registration === 'approved', official = approved && w.status === 'active', mine = official && headOver(w), id = encodeURIComponent(w.id), access = official && WF.can(role, 'manageAccess');
    return [
      w.id !== me.id && !w.lite && !w.setupPending && official && WF.covers(role, 'postAnnouncements', w) && { icon: 'message-circle', label: 'Message', href: 'messages.html?to=' + id },
      canChangeStatus(w) && { act: 'status', icon: 'user', label: 'Status', long: 'Change status' },
      canNumber(w) && { act: 'number', icon: 'id-card', label: 'ID number', long: 'Change ID number' },
      canNumber(w) && { act: 'code', icon: 'qr-code', label: 'QR code', long: 'Replace QR code' },
      official && WF.can(role, 'manageDepartments') && placesOf(w).length ? { act: 'leadership', icon: 'network', label: 'Position', long: positionsOf(w).length ? 'Change position' : 'Make a leader' }
        : mine && { act: 'assistant', icon: 'network', label: held(mine, w) ? 'Remove as assistant' : 'Make my assistant' },
      access && { icon: 'lock', label: 'Access', long: 'Give access', href: 'admins.html?give=' + id },
      access && { icon: 'shield', label: 'Directorate', long: 'Add to the Directorate', href: 'admins.html?directorate=' + id }
    ].filter(Boolean);
  }
  /** full: in the More list, with the whole wording */
  function actHTML(x, full) {
    var inside = icon(x.icon) + '<span aria-hidden="true">' + esc(full && x.long || x.label) + '</span><span class="sr-only">' + esc(x.long || x.label) + '</span>';
    return x.href ? '<a class="event-act" href="' + esc(x.href) + '">' + inside + '</a>' : '<button class="event-act" type="button" aria-haspopup="dialog" data-act="' + x.act + '">' + inside + '</button>';
  }
  function act(e) {
    var b = e.target.closest('[data-act]'), what = b && b.dataset.act;
    if (what === 'more') {
      var w = WF.byId(workerId);
      UI.show({ title: WF.displayName(w), html: '<div class="event-more">' + actionsOf(w).slice(3).map(function (x) { return actHTML(x, true); }).join('') + '</div>' })
        .querySelector('.event-more').addEventListener('click', act);
    }
    if (what === 'status') changeStatus();
    if (what === 'number') changeNumber();
    if (what === 'code') replaceCode();
    if (what === 'leadership') chooseLeadership();
    if (what === 'assistant') chooseAssistant();
  }

  function renderWorker() {
    var w = byId(workerId);
    document.title = WF.displayName(w) + ' · ' + APP.name;
    document.getElementById('w-initials').textContent = initials(w);
    document.getElementById('w-initials').setAttribute('data-face', w.id);
    WF.showFaces();
    document.getElementById('w-name').textContent = [w.title, w.firstName, w.middleName, w.lastName].filter(Boolean).join(' ');
    document.getElementById('w-pills').innerHTML = statusPill(w);
    document.getElementById('w-lead').textContent = [w.lite ? '' : w.regNo || 'No ID number yet', deptName(w.departmentId), w.team].filter(Boolean).join(' · ');

    var acts = actionsOf(w), first = acts.length > 4 ? acts.slice(0, 3) : acts;
    document.getElementById('w-actions').innerHTML = first.map(function (x) { return actHTML(x); }).join('') +
      (first.length < acts.length ? actHTML({ act: 'more', icon: 'dots', label: 'More' }) : '');

    var notices = '';
    if (w.registration !== 'approved') {
      var reg = (DEMO.registrations || []).filter(function (r) { return r.workerId === w.id; })[0];
      notices += '<p class="note page-section">' + icon('clipboard') + '<span>This person’s registration hasn’t been approved yet, so they have no ID number or Worker ID.' +
        (reg && M.canSee(M.findModule('registrations')) ? ' <a href="registrations.html?r=' + encodeURIComponent(reg.id) + '">Review the registration</a>' : '') + '</span></p>';
    }
    if (w.id === me.id) notices += '<p class="note page-section">' + icon('user') + '<span>This is you. Change your own details in <a href="profile.html">My Profile</a>.</span></p>';
    document.getElementById('w-notices').innerHTML = notices;

    var positions = positionsOf(w);
    var html = section('service', 'Where they serve', [
      ['Primary department', deptName(w.departmentId)], ['Team', w.team],
      w.lite && !(w.secondaryDepartments || []).length ? null : ['Other departments', (w.secondaryDepartments || []).map(deptName).join(', ')],
      w.lite ? null : ['Ministries', (w.ministries || []).join(', ')],
      w.lite && !positions.length ? null : ['Leadership', positions.join('; ')]
    ]);
    if (!w.lite) html += section('record', 'Worker record', [
      ['ID number', w.regNo || 'Given once approved'],
      ['Status', statusLabel(w)],
      w.approvedOn ? ['Approved on', new Date(w.approvedOn + 'T12:00:00').toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })] : null
    ].concat((w.statusHistory || []).slice().reverse().map(function (h) {
      return ['Status changed ' + h.on, (STATUS[h.from] || h.from) + ' → ' + (STATUS[h.to] || h.to) + '. Reason: ' + h.reason];
    })));
    if (canContact(w)) html += section('contact', 'Contact', [['Email', w.email], ['Phone', w.phone]]);
    if (canPrivate()) {
      var c = w.consents;
      html += section('private', 'Private details (Workers’ Directorate only)', [
        ['Date of birth', w.birthMonth ? MONTHS[w.birthMonth - 1] + ' ' + w.birthDay + (w.birthYear ? ', ' + w.birthYear : '') : ''],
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

  /* ---- ID number (the Directorate): MSC and the department's code stay, the last 4 digits are chosen ---- */
  function canNumber(w) { return WF.can(role, 'reviewRegistrations') && !w.lite && !!w.regNo && !w.idPending && w.registration === 'approved'; }
  function changeNumber() {
    var w = WF.byId(workerId), dept = WF.department(w.departmentId) || {};
    var start = APP.church.shortName + '-' + dept.abbr + '-', moved = w.regNo.indexOf(start) !== 0;
    UI.openForm({
      title: 'Change ' + WF.displayName(w) + '’s ID number',
      intro: 'Now: ' + w.regNo + '. Their Worker ID shows the new number at once. Their QR code and attendance stay the same.',
      submitLabel: 'Change ID number',
      fields: [{ name: 'digits', label: 'New ID number', type: 'custom', html: UI.numberBox('digits', start, moved ? w.regNo.split('-').pop() : ''),
        hint: moved ? dept.name + '’s code is ' + dept.abbr + ', so it starts with ' + start.slice(0, -1) + '. Type the last 4 digits, or tap an available number.' : 'Type the last 4 digits, or tap an available number.' }],
      onReady: function (form) {
        var input = form.elements.digits, box = input.closest('fieldset');
        UI.freeReady(box, input);
        UI.freeNumbers(w).then(function (list) { box.querySelector('.no-box').insertAdjacentHTML('afterend', UI.freeHTML(list, UI.fourDigits(input.value))); });
      },
      collect: function (form) { return { digits: UI.fourDigits(form.elements.digits.value) }; },
      validate: function (v) { var p = UI.numberProblem(start, v.digits, w); return p ? { digits: { text: p, focus: 'input' } } : {}; },
      onSave: function (v) {
        return Save.save(function (db) {
          return db.rpc('change_worker_number', { p_worker: w.id, p_digits: v.digits });
        }, function (data) {
          w.regNo = data || start + v.digits;
          renderWorker();
          UI.toast('ID number changed to ' + w.regNo + Save.note + '.');
        });
      }
    });
  }

  /** Someone copied their QR code: the old one stops working and they get a new one */
  function replaceCode() {
    var w = WF.byId(workerId), name = WF.displayName(w);
    UI.confirm({
      title: 'Replace ' + name + '’s QR code?',
      message: 'The old code stops working at once, and we tell them to open their Worker ID for the new one. Their ID number and attendance stay the same.',
      confirmLabel: 'Replace QR code',
      onConfirm: function () {
        return Save.save(function (db) { return db.rpc('replace_worker_code', { p_worker: w.id }); },
          function () { UI.toast(name + ' has a new QR code' + Save.note + '.'); });
      }
    });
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
            on: new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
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
  document.getElementById('dir-lead').textContent = WF.can(role, 'lookUpWorkers') ? 'Everyone who serves in the church. Phone and email show for your own department.' : lead[scope] || '';

  var listView = document.getElementById('list-view');
  listView.hidden = !!workerId;                              // opening one person: no flash of the list first
  (workerId && WF.byId(workerId) && visible(WF.byId(workerId)) ? Promise.resolve([]) : loadOthers()).then(function (list) { others = list; start(); }, function () {
    // No connection: their own department still shows
    start();
    document.getElementById('dir-count').insertAdjacentHTML('beforebegin',
      '<p class="note">' + icon('alert') + '<span>Only your department is shown. Check your internet and open this page again to see everyone.</span></p>');
  });
  function start() {
  var target = workerId ? byId(workerId) : null;
  if (target && target.mergedInto) {
    // A merged record opens the record it was merged into
    workerId = target.mergedInto; target = WF.byId(workerId);
  }
  if (target && (target.lite || visible(target))) {
    document.getElementById('worker-view').hidden = false;
    document.getElementById('w-actions').addEventListener('click', act);
    renderWorker();
  } else {
    listView.hidden = false;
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
    F.search.addEventListener('input', function () {
      renderList();
      // On a phone the keyboard covers half the screen: bring the box to the top so the names show above it
      if (F.search.value.length === 1 && window.matchMedia('(max-width: 599.98px)').matches) F.search.closest('.field').scrollIntoView({ block: 'start' });
    });
    F.dept.addEventListener('change', function () { fillTeams(); renderList(); });
    [F.team, F.status, F.ministry].forEach(function (el) { el.addEventListener('change', renderList); });
    document.getElementById('f-clear').addEventListener('click', function () {
      F.search.value = ''; F.dept.value = ''; F.team.value = ''; F.status.value = ''; F.ministry.value = '';
      fillTeams(); renderList(); F.search.focus();
    });
    renderList();
  }
  }
})();
