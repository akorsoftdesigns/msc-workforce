/* ==========================================================================
   MSC Workforce — Data Call (datacall.html)
   Who can use it: APP.permissions.manageDataCall (the Workers' Directorate).
   - Overview: figures, training batches, and everyone with their invitation.
   - One batch (?b=id): its people, confirm eligibility, invite one or all.
   - Existing workers (?b=existing): also add people from a pasted list.
   Rules (statuses, expiry, figures) are in assets/js/datacall.js.
   Demo: changes stay in memory until the page is reloaded; no email is sent.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, DC = window.DC, UI = window.MSCAdmin;
  if (!M || !WF || !DC || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO;
  var CFG = APP.dataCall;
  var esc = M.esc, icon = window.icon;
  var params = new URLSearchParams(window.location.search);
  var batchId = params.get('b');

  /* ---- Small pieces ------------------------------------------------------ */
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function fullName(t) { return t.firstName + ' ' + t.lastName; }
  function deptName(id) { var d = WF.department(id); return d ? d.name : 'Department not set'; }
  function activeDepts() { return (DEMO.departments || []).filter(function (d) { return d.active !== false; }); }

  // Words are always shown; colour is extra.
  var INVITE_PILL = { none: '', generated: '', sent: 'status-pending', opened: 'status-pending', used: 'status-active', expired: 'status-suspended', revoked: 'status-suspended' };
  var TRAINING_PILL = { completed: 'status-pending', eligible: 'status-active', not_eligible: 'status-suspended' };
  function pill(cls, text) { return '<span class="pill status-pill ' + cls + '">' + esc(text) + '</span>'; }

  function stat(label, value, note) {
    return '<div class="stat"><dt>' + esc(label) + '</dt><dd><span class="stat-value">' + value + '</span>' +
      (note ? '<span class="stat-note">' + esc(note) + '</span>' : '') + '</dd></div>';
  }

  function inviteNote(inv, s) {
    if (!inv) return '';
    var f = DC.formatDate;
    if (s === 'used') return 'Used ' + f(inv.usedOn);
    if (s === 'revoked') return 'Revoked ' + f(inv.revokedOn);
    if (s === 'expired') return 'Expired ' + f(inv.expiresOn);
    if (s === 'opened') return 'Opened ' + f(inv.openedOn) + ' · Expires ' + f(inv.expiresOn);
    if (s === 'sent') return 'Sent ' + f(inv.sentOn) + ' · Expires ' + f(inv.expiresOn);
    return 'Made ' + f(inv.createdOn) + ' · Expires ' + f(inv.expiresOn);
  }

  function btn(cls, act, t, iconName, text) {
    return '<button class="' + cls + '" type="button" data-act="' + act + '|' + esc(t.id) + '">' +
      (iconName ? icon(iconName) : '') + esc(text) + '<span class="sr-only"> for ' + esc(fullName(t)) + '</span></button>';
  }

  /** One person: details, training and invitation status, and what can be done next. */
  function personRow(t, opts) {
    var b = DC.batch(t.batchId);
    var inv = DC.latest(t.id), s = DC.status(inv);
    var acts = [];
    if (t.training === 'completed') acts.push(btn('btn btn-secondary btn-sm', 'confirm', t, 'check', 'Confirm eligible'));
    if (DC.canInvite(t)) acts.push(btn('btn btn-secondary btn-sm', 'invite', t, 'send', s === 'none' ? 'Invite' : 'New invitation'));
    if (DC.isLive(s)) {
      acts.push(btn('btn btn-outline btn-sm', 'copy', t, 'copy', 'Copy link'));
      acts.push(btn('btn-link', 'send', t, '', s === 'generated' ? 'Send by email' : 'Resend email'));
      acts.push(btn('btn-link', 'revoke', t, '', 'Revoke'));
    }
    if (opts.edit) acts.push(btn('btn-link', 'edit', t, '', 'Edit'));

    var meta = [t.email, deptName(t.departmentId)];
    if (opts.showBatch && b) meta.push(b.name);
    var training = b && b.kind === 'existing' && t.training === 'eligible'
      ? pill('status-active', 'Existing worker')
      : pill(TRAINING_PILL[t.training] || '', CFG.trainingStatus[t.training] || t.training);
    var invitePill = s === 'none' && t.training !== 'eligible' ? '' : pill(INVITE_PILL[s], CFG.invitationStatus[s]);
    var note = inviteNote(inv, s);

    return '<li class="unit-row person-row">' +
      '<div class="unit-row-main"><span class="unit-row-name">' + esc(fullName(t)) + '</span>' + training + invitePill +
        '<span class="unit-row-meta">' + esc(meta.join(' · ')) + '</span>' +
        (note ? '<span class="unit-row-meta">' + esc(note) + '</span>' : '') + '</div>' +
      (acts.length ? '<div class="row-actions">' + acts.join('') + '</div>' : '') + '</li>';
  }

  /* ---- Overview ---------------------------------------------------------- */
  var FILTERS = [
    { value: 'all',       label: 'Everyone' },
    { value: 'eligible',  label: 'Training confirmed (eligible)' },
    { value: 'invited',   label: 'Invitation sent at any time' },
    { value: 'ready',     label: 'Eligible, not invited yet' },
    { value: 'awaiting',  label: 'Training awaiting confirmation' },
    { value: 'generated', label: CFG.invitationStatus.generated },
    { value: 'waiting',   label: 'Sent or opened' },
    { value: 'used',      label: CFG.invitationStatus.used },
    { value: 'expired',   label: CFG.invitationStatus.expired },
    { value: 'revoked',   label: CFG.invitationStatus.revoked }
  ];
  var filterEl = document.getElementById('inv-filter');
  var searchEl = document.getElementById('inv-search');
  filterEl.innerHTML = FILTERS.map(function (f) { return '<option value="' + f.value + '">' + esc(f.label) + '</option>'; }).join('');

  function matchesFilter(t, f) {
    var s = DC.personStatus(t);
    if (f === 'all') return true;
    if (f === 'ready') return DC.canInvite(t);
    if (f === 'eligible') return t.training === 'eligible';
    if (f === 'invited') return DC.wasInvited(t);
    if (f === 'awaiting') return t.training === 'completed';
    if (f === 'waiting') return s === 'sent' || s === 'opened';
    return s === f;
  }

  function renderSummary() {
    var c = DC.counts(DC.trainees);
    document.getElementById('dc-summary').innerHTML =
      stat('Eligible, not invited yet', c.notInvited) +
      stat('Training awaiting confirmation', c.awaiting) +
      stat('Invitations not sent yet', c.generated) +
      stat('Waiting to be used', c.waiting) +
      stat('Used', c.used, 'Registrations started') +
      stat('Expired or revoked', c.expired + c.revoked, 'Need a new invitation');
  }

  function renderBatches() {
    document.getElementById('batch-list').innerHTML = DC.batches.map(function (b) {
      var c = DC.counts(DC.traineesIn(b.id));
      var coord = b.coordinatorId ? WF.byId(b.coordinatorId) : null;
      var when = b.kind === 'existing'
        ? 'Workers already serving at launch. No training record needed.'
        : DC.formatDate(b.startOn) + ' to ' + DC.formatDate(b.endOn);
      return '<article class="card unit-card" aria-labelledby="b-' + esc(b.id) + '">' +
        '<div class="unit-card-head"><h3 class="unit-name" id="b-' + esc(b.id) + '"><a href="datacall.html?b=' + encodeURIComponent(b.id) + '">' + esc(b.name) + '</a></h3></div>' +
        '<p class="unit-row-meta">' + esc(when) + (coord ? '<br>Coordinator: ' + esc(WF.displayName(coord)) : '') + '</p>' +
        '<dl class="unit-counts">' +
          '<div><dt>People</dt><dd>' + c.people + '</dd></div>' +
          '<div><dt>Eligible</dt><dd>' + c.eligible + '</dd></div>' +
          '<div><dt>Open links</dt><dd>' + (c.generated + c.waiting) + '</dd></div>' +
          '<div><dt>Used</dt><dd>' + c.used + '</dd></div>' +
        '</dl>' +
        '<div class="unit-actions"><a class="btn btn-outline btn-sm" href="datacall.html?b=' + encodeURIComponent(b.id) + '">Open<span class="sr-only"> ' + esc(b.name) + '</span></a>' +
        (b.kind === 'training' ? '<button class="btn-link" type="button" data-edit="' + esc(b.id) + '">Edit<span class="sr-only"> ' + esc(b.name) + '</span></button>' : '') +
        '</div></article>';
    }).join('');
  }

  function renderPeople() {
    var f = filterEl.value, q = searchEl.value.trim().toLowerCase();
    var list = DC.trainees.filter(function (t) {
      return matchesFilter(t, f) && (!q || (fullName(t) + ' ' + t.email).toLowerCase().indexOf(q) !== -1);
    });
    document.getElementById('inv-count').textContent = 'Showing ' + plural(list.length, 'person').replace('persons', 'people') + '.';
    document.getElementById('inv-list').innerHTML = list.map(function (t) { return personRow(t, { showBatch: true }); }).join('') ||
      '<li class="hint">No one matches.</li>';
  }

  /* ---- One batch --------------------------------------------------------- */
  function renderBatch() {
    var b = DC.batch(batchId);
    var people = DC.traineesIn(b.id);
    var c = DC.counts(people);
    var coord = b.coordinatorId ? WF.byId(b.coordinatorId) : null;
    document.title = b.name + ' · ' + APP.name;
    document.getElementById('batch-eyebrow').textContent = b.kind === 'existing' ? 'Data Call' : 'Training batch';
    document.getElementById('batch-title').textContent = b.name;
    document.getElementById('batch-lead').textContent = b.kind === 'existing'
      ? 'Workers already serving when the app starts. Each gets their own invitation; their registrations are still checked and approved.'
      : DC.formatDate(b.startOn) + ' to ' + DC.formatDate(b.endOn) + (coord ? ' · Coordinator: ' + WF.displayName(coord) : '') +
        '. Confirm who is eligible once they finish training, then invite them.';
    document.getElementById('batch-stats').innerHTML =
      stat('People', c.people) + stat('Awaiting confirmation', c.awaiting) + stat('Eligible', c.eligible) +
      stat('Not sent yet', c.generated) + stat('Waiting to be used', c.waiting) + stat('Used', c.used);
    var all = document.getElementById('invite-all');
    all.hidden = !c.notInvited;
    document.getElementById('invite-all-text').textContent = 'Invite everyone eligible (' + c.notInvited + ')';
    document.getElementById('people-list').innerHTML = people.map(function (t) { return personRow(t, { edit: true }); }).join('') ||
      '<li class="hint">No one on this list yet.</li>';
    document.getElementById('import-section').hidden = b.kind !== 'existing';
  }

  function render() {
    if (batchId) { renderBatch(); return; }
    renderSummary(); renderBatches(); renderPeople();
  }

  /* ---- Invitations ------------------------------------------------------- */
  function done(text) { render(); UI.toast(text); }

  function invite(t) {
    UI.openForm({
      title: 'Invite ' + fullName(t),
      intro: 'The link works once and expires after ' + CFG.invitationExpiryDays + ' days. Using it only starts a registration; the Workers’ Directorate still reviews and approves it.',
      submitLabel: 'Create invitation',
      fields: [{ name: 'how', label: 'How will you send it?', type: 'select', required: true, value: 'email', options: [
        { value: 'email', label: 'Email it to ' + t.email },
        { value: 'copy', label: 'I’ll copy the link and send it myself (for example on WhatsApp)' }
      ] }],
      onSave: function (v) {
        var inv = DC.createInvitation(t.id, v.how === 'email');
        if (v.how === 'email') { done('Invitation emailed to ' + fullName(t) + ' (demo: no email was sent).'); return; }
        render();
        setTimeout(function () { copyLink(t, inv); }, 0);    // once this pop-up has closed
      }
    });
  }

  function copyLink(t, inv) {
    var link = DC.linkFor(inv);
    UI.openForm({
      title: 'Copy invitation link',
      intro: 'Paste it into a message to ' + fullName(t) + ' yourself. It works once and expires on ' + DC.formatDate(inv.expiresOn) + '. Copying it marks the invitation as sent.',
      submitLabel: 'Copy link',
      fields: [{ name: 'link', label: 'Invitation link for ' + fullName(t), readonly: true, value: link }],
      onSave: function () {
        var input = document.getElementById('mf-link');
        input.select();
        var copied = false;
        try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
        if (!copied && navigator.clipboard) navigator.clipboard.writeText(link).catch(function () {});
        if (!inv.sentOn) inv.sentOn = DC.today();
        done('Link copied. Paste it into your message to ' + t.firstName + '.');
      }
    });
  }

  function resend(t, inv) {
    inv.sentOn = DC.today();
    done('Invitation emailed to ' + fullName(t) + ' (demo: no email was sent).');
  }

  function revoke(t, inv) {
    UI.confirm({
      title: 'Revoke ' + fullName(t) + '’s invitation?',
      message: 'The link stops working straight away. You can send a new invitation later.',
      confirmLabel: 'Revoke invitation',
      onConfirm: function () { inv.revokedOn = DC.today(); done('Invitation revoked (demo only).'); }
    });
  }

  function confirmEligible(t) {
    UI.confirm({
      title: 'Confirm ' + fullName(t) + ' is eligible?',
      message: 'Confirm only once they have finished the workers’ training and you’re satisfied they can serve. You can then invite them.',
      confirmLabel: 'Confirm eligible',
      onConfirm: function () { t.training = 'eligible'; done(fullName(t) + ' is eligible (demo only).'); }
    });
  }

  function inviteAll() {
    var b = DC.batch(batchId);
    var ready = DC.traineesIn(b.id).filter(DC.canInvite);
    UI.confirm({
      title: 'Invite ' + plural(ready.length, 'person').replace('persons', 'people') + '?',
      message: 'Each person on this list who is eligible and not yet invited gets their own link by email. Each link works once and expires after ' + CFG.invitationExpiryDays + ' days.',
      confirmLabel: 'Create and email invitations',
      onConfirm: function () {
        ready.forEach(function (t) { DC.createInvitation(t.id, true); });
        done(plural(ready.length, 'invitation') + ' emailed (demo: no emails were sent).');
      }
    });
  }

  /* ---- Add / edit a person ----------------------------------------------- */
  function editPerson(t) {
    var b = DC.batch(batchId);
    var isNew = !t;
    var trainingKeys = b.kind === 'existing' ? ['eligible', 'not_eligible'] : ['completed', 'eligible', 'not_eligible'];
    UI.openForm({
      title: isNew ? 'Add a person to ' + b.name : 'Edit ' + fullName(t),
      intro: 'Only what’s needed to invite them. They fill in everything else themselves when they register.',
      submitLabel: isNew ? 'Add person' : 'Save changes',
      fields: [
        { name: 'firstName', label: 'First name', required: true, maxlength: 60, value: t ? t.firstName : '' },
        { name: 'lastName', label: 'Last name', required: true, maxlength: 60, value: t ? t.lastName : '' },
        { name: 'email', label: 'Email address', type: 'email', required: true, maxlength: 120, value: t ? t.email : '', hint: 'The invitation is sent here.' },
        { name: 'phone', label: 'Phone number', type: 'tel', maxlength: 25, value: t ? t.phone : '' },
        { name: 'departmentId', label: 'Department they will join', type: 'select', value: t ? t.departmentId : '',
          options: [{ value: '', label: 'Not decided yet' }].concat(activeDepts().map(function (d) { return { value: d.id, label: d.name }; })),
          hint: 'They confirm it when they register.' },
        { name: 'training', label: b.kind === 'existing' ? 'Status' : 'Training', type: 'select', required: true,
          value: t ? t.training : (b.kind === 'existing' ? 'eligible' : 'completed'),
          options: trainingKeys.map(function (k) { return { value: k, label: b.kind === 'existing' && k === 'eligible' ? 'Existing worker, can be invited' : CFG.trainingStatus[k] }; }) }
      ],
      validate: function (v) {
        var e = {};
        if (!v.firstName) e.firstName = 'Enter the first name.';
        if (!v.lastName) e.lastName = 'Enter the last name.';
        if (!v.email) e.email = 'Enter the email address.';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) e.email = 'Enter an email address like name@example.com.';
        else {
          var used = DC.emailInUse(v.email, t && t.id);
          if (used === 'trainee') e.email = 'This email is already on a Data Call list.';
          if (used === 'worker') e.email = 'A registered worker already uses this email.';
        }
        if (v.phone && (!/^[+()\-.\s\d]+$/.test(v.phone) || v.phone.replace(/\D/g, '').length < 7)) e.phone = 'Enter a phone number using numbers, spaces and + only.';
        return e;
      },
      onSave: function (v) {
        var message;
        if (isNew) {
          DC.trainees.push({ id: 't' + Date.now(), batchId: b.id, firstName: v.firstName, lastName: v.lastName,
            email: v.email, phone: v.phone, departmentId: v.departmentId, training: v.training });
          message = fullName(v) + ' added (demo only).';
        } else {
          ['firstName', 'lastName', 'email', 'phone', 'departmentId', 'training'].forEach(function (k) { t[k] = v[k]; });
          message = 'Changes saved (demo only).';
          var inv = DC.latest(t.id);
          if (v.training !== 'eligible' && DC.isLive(DC.status(inv))) {
            inv.revokedOn = DC.today();
            message = 'Changes saved. Their invitation was revoked because they’re no longer eligible (demo only).';
          }
        }
        done(message);
      }
    });
  }

  /* ---- Add / edit a training batch --------------------------------------- */
  function editBatch(b) {
    var isNew = !b;
    UI.openForm({
      title: isNew ? 'New training batch' : 'Edit ' + b.name,
      submitLabel: isNew ? 'Add batch' : 'Save changes',
      fields: [
        { name: 'name', label: 'Batch name', required: true, maxlength: 80, value: b ? b.name : '', hint: 'For example: Workers’ Training · Batch 3' },
        { name: 'startOn', label: 'First day of training', type: 'date', required: true, value: b ? b.startOn : '' },
        { name: 'endOn', label: 'Last day of training', type: 'date', required: true, value: b ? b.endOn : '' },
        { name: 'coordinatorId', label: 'Coordinator', type: 'select', value: b ? b.coordinatorId || '' : '',
          options: [{ value: '', label: 'Not chosen yet' }].concat(WF.officialWorkers().map(function (w) { return { value: w.id, label: WF.displayName(w) }; })) }
      ],
      validate: function (v) {
        var e = {};
        if (!v.name) e.name = 'Enter the batch name.';
        else if (DC.batches.some(function (x) { return x !== b && x.name.toLowerCase() === v.name.toLowerCase(); })) e.name = 'Another batch already has this name.';
        if (!v.startOn) e.startOn = 'Choose the first day.';
        if (!v.endOn) e.endOn = 'Choose the last day.';
        else if (v.startOn && v.endOn < v.startOn) e.endOn = 'The last day can’t be before the first day.';
        return e;
      },
      onSave: function (v) {
        if (isNew) {
          // New batches go before "Existing workers", which stays last
          DC.batches.splice(DC.batches.length - 1, 0, { id: 'b' + Date.now(), name: v.name, kind: 'training', startOn: v.startOn, endOn: v.endOn, coordinatorId: v.coordinatorId || null });
        } else {
          b.name = v.name; b.startOn = v.startOn; b.endOn = v.endOn; b.coordinatorId = v.coordinatorId || null;
        }
        done((isNew ? v.name + ' added' : 'Changes to ' + v.name + ' saved') + ' (demo only).');
      }
    });
  }

  /* ---- Existing workers: add from a pasted list -------------------------- */
  var importRows = [];

  function splitLine(line) {
    // Commas separate values; a value in "double quotes" may contain commas.
    var out = [], cur = '', quoted = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i);
      if (ch === '"') { if (quoted && line.charAt(i + 1) === '"') { cur += '"'; i++; } else quoted = !quoted; }
      else if (ch === ',' && !quoted) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  function findDept(text) {
    var x = text.trim().toLowerCase();
    return activeDepts().filter(function (d) { return d.abbr.toLowerCase() === x || d.name.toLowerCase() === x; })[0] || null;
  }

  function checkImport() {
    var lines = document.getElementById('import-text').value.split(/\r?\n/);
    var seen = {};
    importRows = [];
    lines.forEach(function (line, n) {
      if (!line.trim()) return;
      var v = splitLine(line);
      if (n === 0 && /e-?mail/i.test(line)) return;     // skip a heading row
      var row = { line: n + 1, firstName: v[0] || '', lastName: v[1] || '', email: v[2] || '', phone: v[3] || '', deptText: v[4] || '', problems: [] };
      var dept = findDept(row.deptText);
      row.departmentId = dept ? dept.id : '';
      if (!row.firstName || !row.lastName) row.problems.push('First and last name are needed.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(row.email)) row.problems.push('The email address isn’t valid.');
      else {
        var key = DC.normEmail(row.email);
        if (seen[key]) row.problems.push('The same email is on line ' + seen[key] + '.');
        else seen[key] = row.line;
        var used = DC.emailInUse(row.email);
        if (used === 'trainee') row.problems.push('Already on a Data Call list.');
        if (used === 'worker') row.problems.push('Already a registered worker.');
      }
      if (row.phone && row.phone.replace(/\D/g, '').length < 7) row.problems.push('The phone number is too short.');
      if (!row.deptText) row.problems.push('The department is missing.');
      else if (!dept) row.problems.push('No active department called “' + row.deptText + '”.');
      importRows.push(row);
    });
    renderImport();
  }

  function renderImport() {
    var box = document.getElementById('import-result');
    if (!importRows.length) { box.innerHTML = '<p class="hint">The list is empty. Paste one person per line.</p>'; box.focus(); return; }
    var ok = importRows.filter(function (r) { return !r.problems.length; });
    var bad = importRows.length - ok.length;
    box.innerHTML = '<h3 class="group-title">' + esc(plural(ok.length, 'person').replace('persons', 'people') + ' ready to add') +
      (bad ? ', ' + esc(plural(bad, 'line')) + ' to fix' : '') + '</h3>' +
      '<ul class="unit-rows" role="list">' + importRows.map(function (r) {
        return '<li class="unit-row"><div class="unit-row-main"><span class="unit-row-name">Line ' + r.line + ': ' + esc((r.firstName + ' ' + r.lastName).trim() || 'No name') + '</span>' +
          (r.problems.length ? pill('status-suspended', 'Fix this line') : pill('status-active', 'Ready')) +
          '<span class="unit-row-meta">' + esc([r.email, r.departmentId ? deptName(r.departmentId) : r.deptText].filter(Boolean).join(' · ')) + '</span>' +
          r.problems.map(function (p) { return '<span class="vacant">' + icon('alert') + esc(p) + '</span>'; }).join('') +
          '</div></li>';
      }).join('') + '</ul>' +
      (ok.length ? '<div class="btn-row"><button class="btn btn-primary" type="button" id="import-add">Add ' + esc(plural(ok.length, 'person').replace('persons', 'people')) + '</button></div>' +
        (bad ? '<p class="hint">Lines to fix are left out. Correct them in the box above and check again.</p>' : '') : '');
    box.focus();
  }

  function addImported() {
    var ok = importRows.filter(function (r) { return !r.problems.length; });
    ok.forEach(function (r, i) {
      DC.trainees.push({ id: 't' + Date.now() + '-' + i, batchId: 'existing', firstName: r.firstName, lastName: r.lastName,
        email: r.email, phone: r.phone, departmentId: r.departmentId, training: 'eligible' });
    });
    importRows = [];
    document.getElementById('import-text').value = '';
    document.getElementById('import-result').innerHTML = '';
    render();
    document.getElementById('batch-people-title').setAttribute('tabindex', '-1');
    document.getElementById('batch-people-title').focus();
    UI.toast(plural(ok.length, 'person').replace('persons', 'people') + ' added. Invite them when you’re ready (demo only).');
  }

  // Fictional sample, including two lines with problems to show the checks
  var SAMPLE = [
    'first name, last name, email, phone, department',
    'Bola, Martins, bola.martins@example.org, 0800 000 0201, MNC',
    'Emeka, Nwankwo, emeka.nwankwo@example.org, , Choir',
    'Halima, Yusuf, halima.yusuf@example, 0800 000 0203, USH',
    'Ruth, Eze, joy.ekpo@example.org, , Protocol',
    '"Okafor, Jnr", Ade, ade.okafor@example.org, 0800 000 0205, DRM'
  ].join('\n');

  /* ---- Wiring ------------------------------------------------------------ */
  function onAction(e) {
    var b = e.target.closest('[data-act], [data-edit]');
    if (!b) return;
    if (b.hasAttribute('data-edit')) return editBatch(DC.batch(b.getAttribute('data-edit')));
    var parts = b.getAttribute('data-act').split('|');
    var t = DC.trainee(parts[1]), inv = DC.latest(t.id);
    ({
      invite: function () { invite(t); }, copy: function () { copyLink(t, inv); }, send: function () { resend(t, inv); },
      revoke: function () { revoke(t, inv); }, confirm: function () { confirmEligible(t); }, edit: function () { editPerson(t); }
    })[parts[0]]();
  }
  document.getElementById('main').addEventListener('click', onAction);

  if (batchId && !DC.batch(batchId)) batchId = null;     // unknown batch: show the overview
  if (batchId) {
    document.getElementById('list-view').hidden = true;
    document.getElementById('batch-view').hidden = false;
    document.getElementById('add-person').addEventListener('click', function () { editPerson(null); });
    document.getElementById('invite-all').addEventListener('click', inviteAll);
    document.getElementById('import-check').addEventListener('click', checkImport);
    document.getElementById('import-sample').addEventListener('click', function () {
      document.getElementById('import-text').value = SAMPLE;
      document.getElementById('import-text').focus();
    });
    document.getElementById('import-result').addEventListener('click', function (e) {
      if (e.target.closest('#import-add')) addImported();
    });
  } else {
    document.getElementById('add-batch').addEventListener('click', function () { editBatch(null); });
    // ?show=<filter> opens the people list already filtered (used by the Admin dashboard)
    var show = params.get('show');
    if (show && FILTERS.some(function (x) { return x.value === show; })) filterEl.value = show;
    filterEl.addEventListener('change', renderPeople);
    searchEl.addEventListener('input', renderPeople);
  }
  render();
})();
