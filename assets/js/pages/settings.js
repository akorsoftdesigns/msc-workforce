/* ==========================================================================
   MSC Workforce — Settings (settings.html), Step 3.1
   The values and lists the church edits, in one place:
     - church settings: changed by the Workers' Directorate (manageSettings)
     - technical settings: also by the IT Administrator (manageTechnicalSettings)
     - profession categories (registration form) and event categories
     - fixed settings are shown with the reason they can't be changed here.
   Wording and limits for each setting are in SETTINGS below. The database
   checks the same limits again in update_setting and records every change in
   the audit log (shown under "Recent changes").
   Demo: values start from APP in config.js and changes last until reload.
   Connected: every change goes through the database first (MSCSave).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !WF || !UI || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO;
  var esc = M.esc, icon = window.icon;
  var role = M.role;
  var canChurch = WF.can(role, 'manageSettings');
  var canTech = WF.can(role, 'manageTechnicalSettings');
  var canCategories = WF.can(role, 'manageEventCategories');

  if (!canChurch && !canTech) return;            // everyone else: the theme only (app.js)
  document.getElementById('church-settings').hidden = false;

  /* ---- What each setting means --------------------------------------------
     key    the setting's name in the database (settings table)
     type   'int' | 'num' | 'bool' | 'text' | 'tz' | 'digits' | 'points' | 'currency'
     who    'church' (Directorate) | 'technical' (Directorate and IT) | absent = fixed
     why    for fixed settings: why it can't be changed here                    */
  var SETTINGS = [
    { title: 'Registration', items: [
      // Personal links only (APP.dataCall.personalLinks in config.js)
      window.APP.dataCall.personalLinks && { key: 'invitation_expiry_days', label: 'Invitation links last', type: 'int', unit: 'days', min: 1, max: 60, who: 'church',
        hint: 'How long a new invitation link works. Links already made keep their own expiry date.' },
      { key: 'approval_required', label: 'Every registration is approved first', type: 'bool',
        why: 'Always on: a workforce code alone never makes someone an approved worker.' },
      { key: 'registration_number_format', label: 'Registration number pattern', type: 'text',
        why: '{ABBR} is the department’s short name and {NNNN} the next number. Fixed, because numbers already issued follow it.' }
    ].filter(Boolean) },
    { title: 'Possible duplicate checks', items: [
      { key: 'duplicate_threshold', label: 'Flag two records from a score of', type: 'int', min: 1, max: 300, who: 'church',
        hint: 'Each kind of match adds points (below). Two records at or above this score are flagged for a person to decide. Nothing is ever merged automatically.' },
      { key: 'similar_name_level', label: 'Similar spelling level', type: 'num', min: 0.5, max: 0.95, who: 'church',
        hint: 'How alike two spellings must be to count as “similar”, from 0.5 to 0.95. Higher is stricter.' },
      { key: 'duplicate_points', label: 'Points for each kind of match', type: 'points',
        why: 'Ask the IT Administrator if these need to change.' }
    ] },
    { title: 'Notifications', items: [
      { key: 'reminder_hours', label: 'Reminder before a session', type: 'int', unit: 'hours', min: 1, max: 168, who: 'church',
        hint: 'Invited workers get a reminder this many hours before a session starts, unless they replied “Not attending”.' },
      { key: 'notification_emails', label: 'Email copies of notifications', type: 'bool',
        why: 'Off until the church mailbox is set up. Switching it on is a separate step, so no real emails go out by accident.' },
      { key: 'push_enabled', label: 'Alerts on workers’ devices', type: 'bool',
        why: 'Off until approved. Switching it on also needs the signing key and a scheduled job on the server (Step 5.4), so no real alerts go out by accident.' }
    ] },
    { title: 'Birthdays, announcements, duties and volunteers', items: [
      { key: 'birthday_greetings', label: 'Birthday greeting in the app', type: 'bool', who: 'church',
        hint: 'A happy birthday message to the person, on the day.' },
      { key: 'birthday_department_notice', label: 'Tell everyone about a birthday', type: 'bool', who: 'church',
        hint: 'Everyone is told in the app. Emails go only to the person’s own department.' },
      { key: 'announcement_days', label: 'Announcements stay up for', type: 'int', unit: 'days', min: 1, max: 365, who: 'church',
        hint: 'Unless the writer chooses another end date. Used from Step 3.2 (Announcements).' },
      { key: 'duty_swaps', label: 'Workers can ask to swap a duty', type: 'bool', who: 'church',
        hint: 'A leader still approves each swap and chooses who takes the duty. Used from Step 3.5 (Duty rosters).' },
      { key: 'volunteer_withdraw', label: 'Accepted volunteers can withdraw themselves', type: 'bool', who: 'church',
        hint: 'Until the slot starts. When off, they ask the organiser instead. Used from Step 4.1 (Volunteer).' },
      { key: 'external_volunteer_days', label: 'Delete outside helpers’ details after', type: 'int', unit: 'days', min: 1, max: 90, who: 'church',
        hint: 'Counted from the event’s last day. Their name and contact are then deleted for good. Used from Step 4.2 (External volunteers).' },
      { key: 'volunteers_home', label: 'Show “Volunteers needed” on Home', type: 'bool', who: 'church',
        hint: 'Open volunteer slots a worker can apply for. Used from Step 4.1 (Volunteer).' }
    ] },
    { title: 'Payments', items: [
      { key: 'currency', label: 'Church currency', type: 'currency', who: 'church',
        hint: 'A three-letter code, such as USD for US dollars. Shown with every amount.' }
    ] },
    { title: 'Technical', items: [
      { key: 'time_zone', label: 'Church time zone', type: 'tz', who: 'technical',
        hint: 'Everyone sees times on their own phone or computer’s clock. This one is used for emails and alerts until we know theirs.' },
      { key: 'country_code', label: 'Country code for phone numbers', type: 'digits', who: 'technical',
        hint: 'Added to numbers that start with 0 before they are compared for duplicates.' },
      { key: 'password_min_length', label: 'Shortest password allowed', type: 'int', unit: 'characters',
        why: 'Set in the Supabase dashboard (Authentication), not here.' }
    ] }
  ];
  var POINT_LABELS = { sameEmail: 'Same email', sameName: 'Same name', reversedName: 'Names swapped', similarName: 'Similar spelling',
    middleInitial: 'Same middle initial', sameBirthday: 'Same birthday', samePhone: 'Same phone', sameDepartment: 'Same department' };
  var DEF = {};
  SETTINGS.forEach(function (g) { g.items.forEach(function (d) { DEF[d.key] = d; }); });

  /* ---- Values ---------------------------------------------------------------- */
  var dup = APP.duplicates || {}, dc = APP.dataCall || {};
  // Demo starting values (connected mode reads the settings table instead)
  var values = {
    invitation_expiry_days: dc.invitationExpiryDays || 14,
    approval_required: true,
    registration_number_format: 'MSC-{ABBR}-{NNNN}',
    duplicate_threshold: dup.threshold || 65,
    similar_name_level: dup.similarNameLevel || 0.6,
    duplicate_points: dup.points || {},
    reminder_hours: 24,
    notification_emails: false,
    push_enabled: false,
    birthday_greetings: (APP.birthdays || {}).greetings !== false,
    birthday_department_notice: (APP.birthdays || {}).departmentNotice !== false,
    announcement_days: (APP.announcements || {}).days || 30,
    duty_swaps: (APP.duties || {}).swaps !== false,
    volunteer_withdraw: (APP.volunteers || {}).withdraw !== false,
    volunteers_home: (APP.volunteers || {}).homeCard !== false,
    external_volunteer_days: (APP.volunteers || {}).externalDays || 30,
    currency: (APP.payments || {}).currency || 'USD',
    time_zone: APP.churchTimeZone,
    country_code: dup.countryCode || '234',
    password_min_length: 12,
    profession_categories: ((APP.registration || {}).professionCategories || []).slice()
  };
  var history = [];          // newest first: { at, key, before, after, by }

  function canChange(d) { return d.who === 'church' ? canChurch : d.who === 'technical' ? canTech : false; }
  function show(d, v) {
    if (v === undefined || v === null) return 'Not set';
    if (d.type === 'bool') return v ? 'On' : 'Off';
    if (d.type === 'points') {
      return Object.keys(v).map(function (k) { return (POINT_LABELS[k] || k) + ' ' + v[k]; }).join(' · ');
    }
    if (d.unit) return v + ' ' + (Number(v) === 1 ? d.unit.replace(/s$/, '') : d.unit);
    return String(v);
  }
  function threshold() {
    var p = values.duplicate_points || {};
    return Math.max((p.sameName || 0) + (p.sameBirthday || 0), p.samePhone || 0);
  }
  function when(t) {
    return new Date(t).toLocaleString('en-US', { timeZone: APP.timeZone, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function me() {
    var w = DEMO.currentWorker || {};
    return [w.firstName, w.lastName].filter(Boolean).join(' ') || 'You';
  }

  /* ---- Setting cards -------------------------------------------------------- */
  var groupsEl = document.getElementById('setting-groups');
  function renderGroups() {
    groupsEl.innerHTML = SETTINGS.map(function (g, gi) {
      return '<section class="card page-section" aria-labelledby="sg-' + gi + '"><h2 class="card-title" id="sg-' + gi + '">' + esc(g.title) + '</h2>' +
        '<ul class="unit-rows" role="list">' + g.items.map(function (d) {
          var change = canChange(d);
          var note = d.why || d.hint || '';
          if (d.key === 'duplicate_threshold') note += ' It must stay above ' + threshold() + ', so the same name and birthday alone, or a shared phone alone, never flag two people.';
          if (!d.why && !change) note += ' Changed by the ' + (d.who === 'technical' ? 'Workers’ Directorate or IT Administrator' : 'Workers’ Directorate') + '.';
          return '<li class="unit-row"><div class="unit-row-main">' +
            '<span class="unit-row-name">' + esc(d.label) + '</span>' +
            '<span class="setting-value">' + esc(show(d, values[d.key])) + '</span>' +
            '<span class="unit-row-meta">' + esc(note) + '</span></div>' +
            (change ? '<div class="row-actions"><button class="btn btn-outline btn-sm" type="button" data-setting="' + esc(d.key) + '">' +
              icon('pencil') + 'Change<span class="sr-only"> ' + esc(d.label) + '</span></button></div>'
              : (d.why ? '<div class="row-actions"><span class="setting-fixed">' + icon('lock') + 'Fixed</span></div>' : '')) +
            '</li>';
        }).join('') + '</ul></section>';
    }).join('');
  }

  /** Save one setting: the database first (connected), then the screen. */
  function saveSetting(key, value, label) {
    var before = values[key];
    return Save.save(function (db) {
      return db.rpc('update_setting', { p_key: key, p_value: value });
    }, function (data) {
      var after = data === null || data === undefined ? value : data;
      if (JSON.stringify(after) !== JSON.stringify(before)) {
        history.unshift({ at: new Date().toISOString(), key: key, before: before, after: after, by: me() });
      }
      values[key] = after;
      render();
      UI.toast((label || 'Setting') + ' saved' + Save.note + '.');
    });
  }

  function timeZones() {
    var list = [];
    try { if (Intl.supportedValuesOf) list = Intl.supportedValuesOf('timeZone'); } catch (e) { list = []; }
    if (list.indexOf(values.time_zone) === -1) list = [values.time_zone].concat(list);
    return list;
  }

  function editSetting(d) {
    var v = values[d.key], field;
    if (d.type === 'bool') {
      field = { name: 'value', label: d.label, type: 'select', required: true, value: v ? 'on' : 'off',
        options: [{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }], hint: d.hint };
    } else if (d.type === 'tz') {
      field = { name: 'value', label: d.label, type: 'select', required: true, value: v,
        options: timeZones().map(function (z) { return { value: z, label: z.replace(/_/g, ' ') }; }), hint: d.hint };
    } else {
      var range = d.min !== undefined ? 'From ' + d.min + ' to ' + d.max + (d.unit ? ' ' + d.unit : '') + '. ' : '';
      field = { name: 'value', label: d.label + (d.unit ? ' (' + d.unit + ')' : ''), required: true, value: String(v), maxlength: 10,
        hint: range + (d.hint || '') };
    }
    UI.openForm({
      title: 'Change: ' + d.label,
      intro: d.key === 'time_zone' ? 'Used for emails and alerts to people whose own clock we don’t know yet. Events don’t move.' : '',
      submitLabel: 'Save change',
      fields: [field],
      validate: function (f) {
        var s = f.value;
        if (d.type === 'int' || d.type === 'num') {
          var n = Number(s);
          if (s === '' || isNaN(n)) return { value: 'Enter a number.' };
          if (d.type === 'int' && n % 1 !== 0) return { value: 'Enter a whole number.' };
          if (n < d.min || n > d.max) return { value: 'Choose from ' + d.min + ' to ' + d.max + '.' };
          if (d.key === 'duplicate_threshold' && n <= threshold()) {
            return { value: 'Choose a score above ' + threshold() + ', so the same name and birthday alone, or a shared phone alone, never flag two people.' };
          }
        }
        if (d.type === 'digits' && !/^[0-9]{1,4}$/.test(s)) return { value: 'Enter 1 to 4 digits, without + or spaces.' };
        if (d.type === 'currency' && !/^[A-Za-z]{3}$/.test(s)) return { value: 'Enter a three-letter currency code, such as USD.' };
        return {};
      },
      onSave: function (f) {
        var value = d.type === 'bool' ? f.value === 'on' : (d.type === 'int' || d.type === 'num') ? Number(f.value) : d.type === 'currency' ? f.value.toUpperCase() : f.value;
        return saveSetting(d.key, value, d.label);
      }
    });
  }

  /* ---- Profession categories ------------------------------------------------- */
  var profList = document.getElementById('profession-list');
  var addProf = document.getElementById('add-profession');
  function renderProfessions() {
    addProf.hidden = !canChurch;
    var list = values.profession_categories || [];
    profList.innerHTML = list.map(function (name, i) {
      return '<li class="unit-row"><div class="unit-row-main"><span class="unit-row-name">' + esc(name) + '</span></div>' +
        (canChurch ? '<div class="row-actions"><button class="btn btn-outline btn-sm" type="button" data-prof-edit="' + i + '">' + icon('pencil') +
          'Rename<span class="sr-only"> ' + esc(name) + '</span></button>' +
          '<button class="btn-link" type="button" data-prof-remove="' + i + '">Remove<span class="sr-only"> ' + esc(name) + '</span></button></div>' : '') +
        '</li>';
    }).join('');
  }
  function editProfession(index) {
    var list = values.profession_categories || [];
    var isNew = index === null, old = isNew ? '' : list[index];
    UI.openForm({
      title: isNew ? 'Add a profession category' : 'Rename ' + old,
      submitLabel: isNew ? 'Add category' : 'Save changes',
      fields: [{ name: 'name', label: 'Category name', required: true, maxlength: 60, value: old,
        hint: isNew ? '' : 'Workers who already chose “' + old + '” keep it as it was.' }],
      validate: function (v) {
        if (v.name.length < 2) return { name: 'Enter the category name.' };
        if (list.some(function (x, i) { return i !== index && x.toLowerCase() === v.name.toLowerCase(); })) return { name: 'This category is already on the list.' };
        if (isNew && list.length >= 40) return { name: 'The list can have up to 40 categories.' };
        return {};
      },
      onSave: function (v) {
        var next = list.slice();
        if (isNew) next.push(v.name); else next[index] = v.name;
        return saveSetting('profession_categories', next, isNew ? v.name + ' added; profession categories' : 'Profession categories');
      }
    });
  }
  function removeProfession(index) {
    var list = values.profession_categories || [], name = list[index];
    if (list.length <= 3) { UI.show({ title: 'Keep at least three categories', html: '<p>The registration form needs at least three to choose from. Add another before removing this one.</p>' }); return; }
    UI.confirm({
      title: 'Remove ' + name + '?',
      message: 'It won’t be offered on the registration form any more. Workers who already chose it keep it.',
      confirmLabel: 'Remove',
      onConfirm: function () {
        return saveSetting('profession_categories', list.filter(function (x, i) { return i !== index; }), name + ' removed; profession categories');
      }
    });
  }

  /* ---- Event categories (moved here from the Events page) ------------------ */
  DEMO.eventCategories = DEMO.eventCategories || [];
  DEMO.events = DEMO.events || [];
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
      title: isNew ? 'Add an event category' : 'Rename ' + c.name,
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
          renderCategories();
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
          renderCategories();
          UI.toast(c.name + (c.active ? ' reactivated' : ' deactivated') + Save.note + '.');
        });
      }
    });
  }

  /* ---- Recent changes -------------------------------------------------------- */
  var histList = document.getElementById('history-list');
  function brief(key, v) {
    var d = DEF[key];
    if (key === 'profession_categories' && Array.isArray(v)) return v.length + ' categories';
    return d ? show(d, v) : JSON.stringify(v);
  }
  function renderHistory() {
    if (!history.length) {
      histList.innerHTML = '<li class="unit-row"><span class="unit-row-meta">No changes yet' + (window.APP.demoMode ? ' in this demo.' : '.') + '</span></li>';
      return;
    }
    histList.innerHTML = history.slice(0, 20).map(function (h) {
      var d = DEF[h.key], label = d ? d.label : h.key === 'profession_categories' ? 'Profession categories' : h.key;
      return '<li class="unit-row"><div class="unit-row-main"><span class="unit-row-name">' + esc(label) + '</span>' +
        '<span class="setting-value">' + esc(brief(h.key, h.before)) + ' → ' + esc(brief(h.key, h.after)) + '</span>' +
        '<span class="unit-row-meta">' + esc(h.by) + ' · ' + esc(when(h.at)) + '</span></div></li>';
    }).join('');
  }

  function render() { renderGroups(); renderProfessions(); renderCategories(); renderHistory(); }

  /* ---- Wiring ------------------------------------------------------------------ */
  groupsEl.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-setting]');
    if (b && DEF[b.getAttribute('data-setting')]) editSetting(DEF[b.getAttribute('data-setting')]);
  });
  profList.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-prof-edit], [data-prof-remove]');
    if (!b) return;
    if (b.hasAttribute('data-prof-edit')) editProfession(Number(b.getAttribute('data-prof-edit')));
    else removeProfession(Number(b.getAttribute('data-prof-remove')));
  });
  addProf.addEventListener('click', function () { editProfession(null); });
  catList.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-edit], [data-toggle]');
    if (!b) return;
    if (b.hasAttribute('data-edit')) editCategory(catById(b.getAttribute('data-edit')));
    else toggleCategory(catById(b.getAttribute('data-toggle')));
  });
  document.getElementById('add-category').addEventListener('click', function () { editCategory(null); });

  if (!canChurch && canTech) {
    document.getElementById('settings-lead').textContent =
      'The lists and values the app uses. You can change the technical settings; the Workers’ Directorate changes the rest. Every change is recorded.';
  }

  /* ---- Start: connected mode reads the settings and their recent changes ---- */
  var db = Save.client();
  if (!db) { render(); return; }
  groupsEl.innerHTML = '<p class="hint">Loading settings…</p>';
  Promise.all([
    db.from('settings').select('key, value'),
    db.rpc('settings_history', { p_limit: 20 })
  ]).then(function (r) {
    if (r[0].error) throw r[0].error;
    (r[0].data || []).forEach(function (row) { values[row.key] = row.value; });
    history = (r[1].data || []).map(function (h) {
      return { at: h.changed_at, key: h.setting, before: h.before, after: h.after, by: h.changed_by };
    });
    render();
  }).catch(function (err) {
    if (window.console) console.error(err);
    groupsEl.innerHTML = '<p class="note">' + icon('help') + '<span>We couldn’t load the settings. Check your connection and reload the page.</span></p>';
  });
})();
