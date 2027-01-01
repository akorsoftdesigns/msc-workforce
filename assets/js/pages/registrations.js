/* ==========================================================================
   MSC Workforce — Registrations to review (registrations.html)
   Who can use it: APP.permissions.reviewRegistrations (the Workers' Directorate).
   - List: figures and every registration, with a filter and search.
   - One registration (?r=id): the answers, the duplicate check, and the
     decision: approve, ask for more information, or don't approve.
   - After approval the person adds a photo, department and so on. Then the
     last approval: the Directorate sees the Worker ID as the person will (idCard),
     keeps the next ID number or types another (numberField), then releases it, or
     takes the photo down.
     A new photo sent later is checked the same way (?w=worker id).
   Rules (approval, numbers, duplicates) are in assets/js/review.js.
   Demo: changes stay in memory until the page is reloaded; no email is sent.
   Connected: approving can also email the person (send-approval, Step 1.9f)
   when APP.connection.emails.approvals is true.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, DC = window.DC, REV = window.REV, UI = window.MSCAdmin;
  var Save = window.MSCSave;   // demo: changes the screen only; connected: saves to the database first
  if (!M || !WF || !DC || !REV || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO;
  var LABEL = APP.registrationStatus;
  var esc = M.esc, icon = window.icon;
  var me = DEMO.currentWorker || {};
  var canReview = WF.can(M.role, 'reviewRegistrations');
  // Connected: only approval can email the person (Step 1.9f, when
  // APP.connection.emails.approvals is true); other decisions are seen when
  // they sign in. The demo never sends anything.
  var APPROVAL_EMAIL = Save.connected && ((APP.connection || {}).emails || {}).approvals === true;
  var regId = new URLSearchParams(window.location.search).get('r');
  var workerId = new URLSearchParams(window.location.search).get('w');   // someone without a registration here
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ---- Small pieces ------------------------------------------------------ */
  // Words always shown; colour is extra.
  var PILL = { email_pending: '', submitted: 'status-pending', under_review: 'status-pending', duplicate_review: 'status-suspended',
    info_needed: 'status-pending', approved: 'status-active', rejected: 'status-suspended', linked: '' };
  function pill(status) { return '<span class="pill status-pill ' + (PILL[status] || '') + '">' + esc(LABEL[status] || status) + '</span>'; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function nameOf(r) { return [r.answers.callMe === 'name' ? '' : r.answers.title || { Male: 'Bro.', Female: 'Sis.' }[r.answers.gender], r.answers.firstName, r.answers.middleName, r.answers.lastName].filter(Boolean).join(' '); }
  function deptName(id) { var d = WF.department(id); return d ? d.name : ''; }
  function personName(id) { var w = WF.byId(id); return w ? (w.id === me.id ? 'you' : WF.displayName(w)) : ''; }
  /** A figure you can press: it opens its own list below (show = a value in FILTERS) */
  function stat(show, value, note) {
    return '<button class="stat stat-link" type="button" data-show="' + show + '" aria-pressed="' + (filterEl.value === show) + '">' +
      '<span class="stat-label">' + esc(filterLabel(show)) + '</span><span class="stat-value">' + value + '</span>' +
      (note ? '<span class="stat-note">' + esc(note) + '</span>' : '') + icon('arrow-right') + '</button>';
  }
  function source(r) {
    var t = r.traineeId ? DC.trainee(r.traineeId) : null;
    var b = t ? DC.batch(t.batchId) : null;
    return b ? 'Invited via ' + b.name : r.invitationId ? 'Registered with the workforce code' : 'No invitation on record';
  }
  function linkName(key) {
    var p = REV.personByKey(key);
    if (!p) return '';
    return p.kind === 'worker'
      ? WF.displayName(p.record) + (p.record.regNo ? ' (' + p.record.regNo + ')' : '')
      : nameOf(p.record) + ' (another registration)';
  }

  /* ---- List -------------------------------------------------------------- */
  var NEEDS_DECISION = ['submitted', 'under_review', 'duplicate_review', 'info_needed'];
  // The list's choices. "At a glance" uses the same ones, so a figure always matches its list.
  var FILTERS = [{ value: 'action', label: 'Needs a decision' }, { value: 'waiting', label: 'Waiting for review' },
    { value: 'duplicate_review', label: 'Possible duplicates' }, { value: 'info_needed', label: LABEL.info_needed },
    { value: 'email_pending', label: LABEL.email_pending }, { value: 'finishing', label: 'Approved, still finishing' },
    { value: 'release', label: 'Worker IDs to release' }, { value: 'photos', label: 'New photos to check' },
    { value: 'approved', label: LABEL.approved }, { value: 'closed', label: 'Not approved or linked' }, { value: 'all', label: 'All registrations' }];
  var GROUPS = { action: NEEDS_DECISION, waiting: ['submitted', 'under_review'], closed: ['rejected', 'linked'] };
  function filterLabel(v) { return FILTERS.filter(function (x) { return x.value === v; })[0].label; }
  // The Admin dashboard also links to one status on its own (?show=under_review)
  var show = new URLSearchParams(window.location.search).get('show');
  if (LABEL[show] && !FILTERS.some(function (x) { return x.value === show; })) FILTERS.push({ value: show, label: LABEL[show] + (show === 'submitted' ? ' (not opened yet)' : '') });
  var filterEl = document.getElementById('reg-filter');
  var searchEl = document.getElementById('reg-search');
  filterEl.innerHTML = FILTERS.map(function (f) { return '<option value="' + f.value + '">' + esc(f.label) + '</option>'; }).join('');

  function inFilter(r, f) { return f === 'all' || (GROUPS[f] || [f]).indexOf(r.status) !== -1; }
  function count(f) { return REV.registrations.filter(function (r) { return inFilter(r, f); }).length; }

  /* After approval, by worker record */
  function workerOf(r) { return r.workerId && r.status !== 'linked' && !REV.isOpen(r) ? WF.byId(r.workerId) : null; }
  function regFor(w) { return REV.registrations.filter(function (r) { return r.workerId === w.id && r.status === 'approved'; })[0]; }
  function checkLink(w) { var r = regFor(w); return 'registrations.html?' + (r ? 'r=' + encodeURIComponent(r.id) : 'w=' + encodeURIComponent(w.id)); }
  function finishingPeople() { return WF.allWorkers().filter(function (w) { return w.setupPending && !w.mergedInto; }); }
  var LATER = { release: [REV.toRelease, 'Ready for Worker ID'], finishing: [finishingPeople, 'Still finishing'], photos: [REV.newPhotos, 'New photo'] };
  function laterRow(w, words, go) {
    return '<li class="unit-row has-face">' + WF.face(w) + '<div class="unit-row-main"><span class="unit-row-name">' + esc(WF.displayName(w)) + '</span>' +
      '<span class="pill status-pill status-pending">' + esc(w.idPending && w.photoStatus === 'removed' ? 'Waiting for a new photo' : words) + '</span>' +
      '<span class="unit-row-meta">' + esc([w.department, w.team, w.approvedOn ? 'Approved ' + DC.formatDate(w.approvedOn) : ''].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="row-actions"><a class="btn ' + (go ? 'btn-primary' : 'btn-outline') + ' btn-sm" href="' + checkLink(w) + '">' + (go ? 'Check and release' : 'View') + '<span class="sr-only"> ' + esc(WF.displayName(w)) + '</span></a></div></li>';
  }

  function renderList() {
    var ready = REV.toRelease().filter(function (w) { return w.photoStatus !== 'removed'; });
    document.getElementById('release-card').hidden = !ready.length;
    document.getElementById('release-title').textContent = plural(ready.length, 'person has', 'people have') + ' finished registering';
    document.getElementById('release-list').innerHTML = ready.map(function (w) { return laterRow(w, 'Ready for Worker ID', true); }).join('');
    WF.showFaces();
    document.getElementById('reg-summary').innerHTML =
      stat('waiting', count('waiting')) +
      stat('duplicate_review', count('duplicate_review')) +
      stat('info_needed', count('info_needed')) +
      stat('email_pending', count('email_pending'), 'Can’t be reviewed yet') +
      stat('finishing', finishingPeople().length, 'Adding their photo and department') +
      stat('release', REV.toRelease().length) +
      stat('approved', count('approved')) +
      stat('closed', count('closed'));
    document.getElementById('reg-list-title').textContent = filterLabel(filterEl.value);

    var f = filterEl.value, q = searchEl.value.trim().toLowerCase();
    if (LATER[f]) {
      var people = LATER[f][0]().filter(function (w) { return !q || (WF.displayName(w) + ' ' + (w.email || '')).toLowerCase().indexOf(q) !== -1; });
      document.getElementById('reg-count').textContent = !people.length ? '' : 'Showing ' + plural(people.length, 'person', 'people') + '.';
      document.getElementById('reg-list').innerHTML = people.map(function (w) { return laterRow(w, LATER[f][1]); }).join('') || '<li class="hint">No one here just now.</li>';
      WF.showFaces();
      return;
    }
    var list = REV.registrations.filter(function (r) {
      return inFilter(r, f) && (!q || (nameOf(r) + ' ' + r.answers.email).toLowerCase().indexOf(q) !== -1);
    }).sort(function (a, b) { return a.submittedOn < b.submittedOn ? -1 : 1; });   // oldest first
    document.getElementById('reg-count').textContent = !list.length ? '' : 'Showing ' + plural(list.length, 'registration', 'registrations') + (list.length > 1 ? ', oldest first.' : '.');
    document.getElementById('reg-list').innerHTML = list.map(function (r) {
      return '<li class="unit-row"><div class="unit-row-main"><span class="unit-row-name">' + esc(nameOf(r)) + '</span>' + pill(r.status) +
        '<span class="unit-row-meta">' + esc([deptName(r.answers.departmentId), 'Submitted ' + DC.formatDate(r.submittedOn), source(r)].filter(Boolean).join(' · ')) + '</span></div>' +
        '<div class="row-actions"><a class="btn btn-outline btn-sm" href="registrations.html?r=' + encodeURIComponent(r.id) + '">' +
        (REV.isOpen(r) && canReview ? 'Review' : 'View') + '<span class="sr-only"> ' + esc(nameOf(r)) + '</span></a></div></li>';
    }).join('') || '<li class="hint">' + (q ? 'No registrations match.' : 'No one here just now.') + '</li>';
  }

  /* ---- One registration -------------------------------------------------- */
  function note(iconName, html) { return '<p class="note page-section">' + icon(iconName) + '<span>' + html + '</span></p>'; }

  function noticesHTML(r) {
    var out = [];
    if (r.status === 'email_pending') out.push(note('mail', 'This person hasn’t confirmed their email address yet. The registration can be reviewed once they do.'));
    if (r.status === 'duplicate_review') {
      out.push(note('alert', '<strong>Possible duplicate.</strong> This registration looks like an existing record. Compare them and decide before approving. ' +
        REV.openAlertsFor('r:' + r.id).map(function (a) {
          return '<a href="duplicates.html?a=' + encodeURIComponent(a.id) + '">Compare with ' + esc(linkName(a.a === 'r:' + r.id ? a.b : a.a)) + '</a>';
        }).join(' · ')));
    }
    if (r.status === 'info_needed') out.push(note('help', '<strong>More information requested</strong> on ' + esc(DC.formatDate(r.infoRequestedOn)) + ': “' + esc(r.infoRequest) + '”'));
    if (r.status === 'rejected') out.push(note('alert', '<strong>Not approved</strong> on ' + esc(DC.formatDate(r.decisionOn)) + '. Reason given: “' + esc(r.reason) + '”'));
    if (r.status === 'linked') out.push(note('check-circle', '<strong>Linked to an existing record:</strong> ' + esc(linkName(r.linkedTo)) + '. No new worker record or number was made.' + (r.reason ? ' Note: “' + esc(r.reason) + '”' : '')));
    if (r.status === 'approved') {
      var w = workerOf(r), on = '<strong>Approved</strong> on ' + esc(DC.formatDate(r.decisionOn)) + '. ';
      out.push(note('check-circle', on + (!w ? '' : w.setupPending
        ? 'They still have to add their photo, phone number and department. You’ll be told when they’ve finished.'
        : w.idPending ? 'They’ve finished their details. The last step is yours.'
        : 'Worker ID released: <strong>' + esc(w.regNo) + '</strong>')));
    }
    return out.join('');
  }

  function section(id, title, rows) {
    var body = rows.map(function (row) {
      return '<div class="review-row"><dt>' + esc(row[0]) + '</dt>' + (row[1] ? '<dd>' + esc(row[1]) + '</dd>' : '<dd class="is-empty">Not given</dd>') + '</div>';
    }).join('');
    return '<section class="card" aria-labelledby="sec-' + id + '"><h2 class="card-title" id="sec-' + id + '">' + esc(title) + '</h2><dl class="review-list">' + body + '</dl></section>';
  }

  function fullDate(p) { return p.birthMonth ? MONTHS[p.birthMonth - 1] + ' ' + p.birthDay + (p.birthYear ? ', ' + p.birthYear : '') : ''; }
  /** What they added after approval */
  function laterHTML(w) {
    return section('service', 'Where they serve', [
        ['Department', w.department], ['Team', w.team], ['Other departments', (w.secondaryDepartments || []).map(deptName).join(', ')],
        ['Kind of work', w.professionCategory], ['Job title', w.profession]
      ]) +
      section('contact', 'Contact information', [
        ['Phone', w.phone], ['Email', w.email], ['Home address', window.MSC.addressLine(w)]
      ]);
  }

  function answersHTML(r) {
    var a = r.answers, c = a.consents || {}, w = workerOf(r), older = a.departmentId || a.phone;   // older forms asked everything at once
    return section('personal', 'Personal information', [
        ['Registered as', a.workerKind ? (a.workerKind === 'serving' ? 'Already a worker' : 'New worker') : ''], ['Name', nameOf(r)], ['Male or female', a.gender], ['Likes to be called', a.callMe ? (a.callMe === 'name' ? '' : a.title ? a.title.replace(/\.$/, '') + ' ' : { Male: 'Bro ', Female: 'Sis ' }[a.gender] || '') + a.firstName : ''], ['Marital status', a.maritalStatus], ['Date of birth', fullDate(a)], [a.workerKind === 'serving' ? 'Became a worker' : 'Finished training', M.trainedOn(a)], ['Email', a.email]
      ]) +
      (w && !w.setupPending ? laterHTML(w) : !older ? '' : section('contact', 'Contact information', [
        ['Email', a.email], ['Phone', a.phone],
        ['Home address', window.MSC.addressLine(a)]
      ]) +
      section('service', 'Where they serve', [
        ['Primary department', deptName(a.departmentId)], ['Team', a.team],
        ['Other departments', (a.secondaryDepartments || []).map(deptName).join(', ')],
        ['Ministries', (a.ministries || []).join(', ')],
        ['Profession category', a.professionCategory], ['Job title or occupation', a.profession],
        ['Church responsibilities', a.responsibilities]
      ])) +
      section('application', 'Application', [
        ['Invitation', source(r)], ['Submitted', DC.formatDate(r.submittedOn)],
        ['Email confirmed', r.emailVerifiedOn ? DC.formatDate(r.emailVerifiedOn) : 'Not yet'],
        ['Reviewed by', r.reviewedById ? personName(r.reviewedById).replace(/^you$/, 'You') : ''],
        ['Privacy notice', c.processing ? 'Agreed' : 'Not agreed']
      ]);
  }

  function dupHTML(r) {
    var mine = 'r:' + r.id;
    var alerts = REV.alertsFor(mine);
    var near = REV.nearMisses(r.id);
    var html = '';
    if (alerts.length) {
      html += '<ul class="unit-rows" role="list">' + alerts.map(function (a) {
        var other = a.a === mine ? a.b : a.a;
        var state = a.status === 'open' ? '<span class="pill status-pill status-suspended">Needs a decision</span>'
          : '<span class="pill status-pill">' + esc({ same: 'Same person', different: 'Different people', closed: 'Closed' }[a.status]) + '</span>';
        return '<li class="unit-row"><div class="unit-row-main"><span class="unit-row-name">' + esc(linkName(other)) + '</span>' + state +
          '<span class="unit-row-meta">' + a.score + ' points: ' + esc(a.reasons.map(function (x) { return x.text; }).join(', ')) + '</span></div>' +
          '<div class="row-actions"><a class="btn btn-outline btn-sm" href="duplicates.html?a=' + encodeURIComponent(a.id) + '">Compare<span class="sr-only"> with ' + esc(linkName(other)) + '</span></a></div></li>';
      }).join('') + '</ul>';
    } else {
      html += '<p>No possible duplicates found. Checked against every worker record and every open registration.</p>';
    }
    if (near.length) {
      html += '<h3 class="group-title">Other similarities, not flagged</h3>' +
        '<p class="hint">Below the threshold of ' + APP.duplicates.threshold + ' points, so they’re not treated as duplicates. For example, a shared family phone or the same name and birthday alone isn’t enough.</p>' +
        '<ul class="unit-rows" role="list">' + near.map(function (n) {
          return '<li class="unit-row"><div class="unit-row-main"><span class="unit-row-name">' + esc(linkName(n.person.key)) + '</span>' +
            '<span class="unit-row-meta">' + n.score + ' points: ' + esc(n.reasons.map(function (x) { return x.text; }).join(', ')) + '</span></div></li>';
        }).join('') + '</ul>';
    }
    return html;
  }

  function renderDetail() {
    var r = REV.registration(regId);
    document.title = nameOf(r) + ' · ' + APP.name;
    document.getElementById('reg-name').textContent = nameOf(r);
    document.getElementById('reg-status').innerHTML = pill(r.status);
    document.getElementById('reg-lead').textContent = [deptName(r.answers.departmentId), 'Submitted ' + DC.formatDate(r.submittedOn), source(r)].filter(Boolean).join(' · ');
    document.getElementById('reg-notices').innerHTML = noticesHTML(r);

    var open = REV.isOpen(r) && canReview;
    document.getElementById('decision').hidden = !open;
    if (open) {
      var block = REV.approvalBlock(r);
      var approve = document.getElementById('approve');
      approve.disabled = !!block;
      document.getElementById('approve-hint').textContent = block
        ? 'Can’t approve yet: ' + block
        : 'They then add their photo and department. You release their Worker ID after that.' +
          (Save.connected && !APPROVAL_EMAIL ? ' No email is sent yet: let them know yourself.' : ' We’ll email them the good news.');
      document.getElementById('ask-info').disabled = r.status === 'email_pending';
    }
    renderLast(workerOf(r));
    document.getElementById('reg-answers').innerHTML = answersHTML(r);
    document.getElementById('dup-content').innerHTML = dupHTML(r);
  }

  /* ---- The last approval: photo and Worker ID ------------------------------ */
  var $ = function (id) { return document.getElementById(id); };
  var shown = null;                       // the worker on this page

  /** The Worker ID exactly as they'll see it on My Worker ID (id.html), before and just after it's released */
  function idCard(w) {
    return window.IDCARD.html({
      name: [w.title, w.firstName, w.lastName].filter(Boolean).join(' '), photo: w.photo, position: M.positionOf(w), department: w.department, team: w.team,
      number: w.regNo || chosenNo(w) || '…', status: 'active', statusText: ((APP.workerId || {}).statusText || {}).active || 'Active worker',
      foot: '<p class="worker-card-message">' + (w.idPending ? 'Their QR code is added here when you release it.' : 'Their QR code is on it now. Only they can show it.') + '</p>'
    });
  }
  /* ---- Their ID number: the next free one, or 4 digits the Directorate types ---- */
  function startOf(w) { return w.nextNo.slice(0, w.nextNo.lastIndexOf('-') + 1); }
  function chosenNo(w) { return w.nextNo && w.typedNo !== undefined ? startOf(w) + (UI.fourDigits(w.typedNo) || '····') : w.nextNo; }
  /** The digits to send, or '' for the next number as it is */
  function ownDigits(w) { return w.nextNo && w.typedNo !== undefined && chosenNo(w) !== w.nextNo ? UI.fourDigits(w.typedNo) || '0' : ''; }
  function showNo(w) { var el = $('last-id').querySelector('[data-number]'); if (el) el.textContent = chosenNo(w) || 'Given on release'; }
  function numberField(w) {
    var box = $('last-no'), on = w.idPending && !!w.nextNo && !REV.releaseBlock(w);
    box.hidden = !on;
    if (!on) return;
    var next = w.nextNo.slice(startOf(w).length);
    box.innerHTML = '<label class="label" for="new-no">ID number</label>' + UI.numberBox('new-no', startOf(w), w.typedNo !== undefined ? w.typedNo : next, 'new-no-hint') +
      UI.freeHTML(w.freeNos, w.typedNo !== undefined ? UI.fourDigits(w.typedNo) : next) +
      '<p class="hint" id="new-no-hint">We’ve filled in the next available number. Tap another, or type your own.</p>';
    UI.freeReady(box, $('new-no'));
    $('new-no').addEventListener('input', function () {
      w.typedNo = this.value;
      noProblem('');
      showNo(w);
    });
  }
  function noProblem(text) {
    var box = $('last-no'), old = box.querySelector('.field-error'), input = $('new-no');
    if (old) old.remove();
    box.classList.toggle('has-error', !!text);
    if (!input) return;
    input.toggleAttribute('aria-invalid', !!text);
    if (text) { box.insertAdjacentHTML('beforeend', '<p class="field-error" role="alert">' + icon('alert') + '<span>' + esc(text) + '</span></p>'); input.focus(); }
  }
  /** The number they'll get. The database gives the real one again at release, so two releases can never share it. */
  function nextNumber(w) {
    numberField(w);
    if (!w.idPending || w.nextNo) return;
    var put = function (n) {
      w.nextNo = n;
      if (shown === w && w.idPending) { numberField(w); showNo(w); }
    };
    UI.freeNumbers(w).then(function (list) { w.freeNos = list; put(list[0] || ''); });
  }
  function renderLast(w) {
    shown = w;
    var on = !!w && canReview && (w.idPending || !!w.photoStatus && !w.setupPending);
    $('last-step').hidden = !on;
    if (!on) return;
    var down = w.photoStatus === 'removed', block = w.idPending ? REV.releaseBlock(w) : '';
    var card = w.idPending || w.justReleased;       // the ID itself, for checking
    $('last-id').hidden = !card;
    $('last-id').innerHTML = card ? idCard(w) : '';
    $('last-title').textContent = w.idPending ? 'Check their Worker ID' : card ? 'Their Worker ID' : 'Their photo';
    $('last-text').textContent = w.idPending ? 'This is the Worker ID ' + WF.displayName(w) + ' will get. Check the title, name, photo, position, department and team.'
      : card ? 'Released. ' + WF.displayName(w) + ' can now open this Worker ID in the app.'
      : down ? 'You took this photo down: “' + w.photoNote + '”' : w.photoStatus === 'waiting' ? 'This is a new photo. Does it follow the rules?' : 'You’ve accepted this photo.';
    $('last-hint').textContent = !w.idPending ? '' : block ? 'Can’t release yet: ' + block
      : 'If it’s right, release it. They can’t see it until you do.' + (APPROVAL_EMAIL || !Save.connected ? ' We’ll email them too.' : ' They’re told in the app.');
    $('release').hidden = !w.idPending; $('release').disabled = !!block;
    $('photo-ok').hidden = w.idPending || w.photoStatus !== 'waiting';
    $('photo-down').hidden = down;
    var pic = $('last-photo');
    var paint = function () {
      pic.innerHTML = '<img src="' + esc(w.photo) + '" alt="Photo of ' + esc(WF.displayName(w)) + '">';
      var small = $('last-id').querySelector('[data-pic]');
      if (small) small.innerHTML = '<img src="' + esc(w.photo) + '" alt="">';
    };
    pic.innerHTML = icon('user');
    nextNumber(w);
    if (w.photo) paint();
    else if (w.photoPath && Save.client()) {
      Save.client().storage.from('worker-photos').download(w.photoPath).then(function (r) {
        if (!r.data || shown !== w) return;
        w.photo = URL.createObjectURL(r.data);
        paint();
      });
    }
  }
  function lastDone(text) {
    if (regId) { after(text); return; }
    renderWorker(); UI.toast(text); $('reg-name').focus();
  }

  function onRelease() {
    var w = shown, own = ownDigits(w), problem = own && UI.numberProblem(startOf(w), own, w);
    noProblem(problem);
    if (problem) return;
    UI.confirm({
      title: 'Release this Worker ID to ' + WF.displayName(w) + '?',
      message: (w.nextNo ? 'Their ID number is ' + chosenNo(w) + '. ' : '') + 'They’ll see it in the app straight away.',
      confirmLabel: 'Release Worker ID',
      onConfirm: function () {
        return Save.save(function (db) {
          return APPROVAL_EMAIL ? Save.callFunction(db, 'send-approval', own ? { worker: w.id, digits: own } : { worker: w.id })
            : db.rpc('release_worker_id', own ? { p_worker: w.id, p_digits: own } : { p_worker: w.id });
        }, function (data) {
          var n = REV.release(w, (data && data.number) || (own && chosenNo(w)));
          w.justReleased = true;
          lastDone('Worker ID released: ' + n + '.' + (!APPROVAL_EMAIL ? '' : data.sent ? ' We’ve emailed them.' : ' The email couldn’t be sent: please tell them yourself.'));
        });
      }
    });
  }
  function onPhotoOK() {
    var w = shown;
    var saving = Save.save(function (db) { return db.rpc('review_photo', { p_worker: w.id, p_accept: true }); }, function () {
      w.photoStatus = 'accepted'; lastDone('Photo accepted.');
    });
    if (saving) saving.catch(function (err) { UI.toast(err.message); });
  }
  function onPhotoDown() {
    var w = shown;
    UI.openForm({
      title: 'Take this photo down?',
      intro: 'They’re asked for a new one, and see your reason. Be kind and clear.',
      submitLabel: 'Take photo down',
      fields: [{ name: 'reason', label: 'What should they change?', type: 'textarea', required: true, maxlength: 300 }],
      validate: function (v) { return v.reason ? {} : { reason: 'Say what they should change. They’ll see it.' }; },
      onSave: function (v) {
        return Save.save(function (db) {
          return db.rpc('review_photo', { p_worker: w.id, p_accept: false, p_note: v.reason }).then(function (r) {
            if (r.error || !r.data) return r;
            return db.storage.from('worker-photos').remove([r.data]).then(function () { return r; }, function () { return r; });
          });
        }, function () {
          w.photoStatus = 'removed'; w.photoNote = v.reason; w.photo = w.photoPath = ''; lastDone('Photo taken down. They’ll be asked for a new one.');
        });
      }
    });
  }

  /** A worker with a new photo but no registration on this page (?w=) */
  function renderWorker() {
    var w = WF.byId(workerId);
    document.title = WF.displayName(w) + ' · ' + APP.name;
    document.querySelector('#detail-view .eyebrow').textContent = 'Worker';
    $('reg-name').textContent = WF.displayName(w);
    $('reg-lead').textContent = [w.regNo, w.department].filter(Boolean).join(' · ');
    $('dup-section').hidden = true;
    renderLast(w);
    $('reg-answers').innerHTML = laterHTML(w);
  }

  /* ---- Decisions --------------------------------------------------------- */
  function noEmail() { return ' No email was sent.'; }

  /** Connected mode: one review decision through the database action. */
  function review(r, status, note) {
    return function (db) { return db.rpc('review_registration', { p_id: r.id, p_status: status, p_note: note || '' }); };
  }

  function after(text) {
    renderDetail();
    UI.toast(text);
    document.getElementById('reg-name').focus();
  }

  function onApprove() {
    var r = REV.registration(regId);
    UI.confirm({
      title: 'Approve ' + nameOf(r) + '?',
      message: 'They can then sign in and finish: their photo, phone number and department. You’ll be told when they’re done, so you can release their Worker ID.' +
        (APPROVAL_EMAIL || !Save.connected ? ' We’ll email the good news to ' + r.answers.email + '.' : ' No email is sent yet: let them know yourself.'),
      confirmLabel: 'Approve',
      onConfirm: function () {
        // With approval emails on, the send-approval function approves, then emails.
        return Save.save(function (db) {
          return APPROVAL_EMAIL ? Save.callFunction(db, 'send-approval', { registration: r.id })
            : db.rpc('approve_registration', { p_id: r.id });
        }, function (data) {
          REV.approve(r, me.id);
          if (data) {
            var w = WF.byId(r.workerId);
            if (w) w.id = data.worker_id;
            r.workerId = data.worker_id;
          }
          var mail = !APPROVAL_EMAIL ? noEmail() : data.sent ? ' Welcome email sent to ' + r.answers.email + '.'
            : ' The welcome email couldn’t be sent: please let them know yourself.';
          after('Approved. They can now finish their details.' + mail);
        });
      }
    });
  }

  function onAskInfo() {
    var r = REV.registration(regId);
    UI.openForm({
      title: 'Ask ' + r.answers.firstName + ' for more information',
      intro: (Save.connected ? 'The person sees this when they sign in. No email is sent.' : 'This is emailed to ' + r.answers.email + '.') +
        ' Ask only for what you need to decide.',
      submitLabel: 'Send request',
      fields: [{ name: 'message', label: 'What do you need to know?', type: 'textarea', required: true, maxlength: 500 }],
      validate: function (v) { return v.message ? {} : { message: 'Write what you need to know.' }; },
      onSave: function (v) {
        return Save.save(review(r, 'info_needed', v.message), function () {
          REV.requestInfo(r, me.id, v.message); after('Request saved.' + noEmail());
        });
      }
    });
  }

  function onReject() {
    var r = REV.registration(regId);
    UI.openForm({
      title: 'Don’t approve ' + nameOf(r) + '?',
      intro: (Save.connected ? 'The person will see the reason.' : 'The reason is emailed to ' + r.answers.email + '.') +
        ' Be kind and clear, and say what they can do next.',
      submitLabel: 'Don’t approve',
      fields: [{ name: 'reason', label: 'Reason', type: 'textarea', required: true, maxlength: 500 }],
      validate: function (v) { return v.reason ? {} : { reason: 'Give a reason. The person will see it.' }; },
      onSave: function (v) {
        return Save.save(review(r, 'rejected', v.reason), function () {
          REV.reject(r, me.id, v.reason); after('Registration not approved.' + noEmail());
        });
      }
    });
  }

  /* ---- Start ------------------------------------------------------------- */
  if (regId && !REV.registration(regId)) regId = null;        // unknown id: show the list
  if (workerId && !(canReview && WF.byId(workerId))) workerId = null;
  $('release').addEventListener('click', onRelease);
  $('photo-ok').addEventListener('click', onPhotoOK);
  $('photo-down').addEventListener('click', onPhotoDown);
  if (workerId && !regId) {
    $('list-view').hidden = true;
    $('detail-view').hidden = false;
    renderWorker();
  } else if (regId) {
    document.getElementById('list-view').hidden = true;
    document.getElementById('detail-view').hidden = false;
    // Opening a waiting registration marks it "under review" (quietly; a refusal changes nothing)
    var opened = REV.registration(regId);
    if (canReview && opened.status === 'submitted') {
      var marking = Save.save(review(opened, 'under_review'), function () { REV.startReview(opened, me.id); renderDetail(); });
      if (marking) marking.catch(function () {});
    }
    document.getElementById('approve').addEventListener('click', onApprove);
    document.getElementById('ask-info').addEventListener('click', onAskInfo);
    document.getElementById('reject').addEventListener('click', onReject);
    renderDetail();
  } else {
    // ?show=<filter> opens the list already filtered (used by the Admin dashboard)
    if (show && FILTERS.some(function (x) { return x.value === show; })) filterEl.value = show;
    filterEl.addEventListener('change', renderList);
    // Pressing a figure shows its list and moves down to it
    document.getElementById('reg-summary').addEventListener('click', function (e) {
      var b = e.target.closest('[data-show]');
      if (!b) return;
      filterEl.value = b.getAttribute('data-show'); searchEl.value = '';
      renderList();
      var title = document.getElementById('reg-list-title');
      title.focus({ preventScroll: true });
      title.closest('.card').scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    searchEl.addEventListener('input', renderList);
    renderList();
  }
})();
