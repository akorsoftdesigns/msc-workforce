/* ==========================================================================
   MSC Workforce — Registrations to review (registrations.html)
   Who can use it: APP.permissions.reviewRegistrations (the Workers' Directorate).
   - List: figures and every registration, with a filter and search.
   - One registration (?r=id): the answers, the duplicate check, and the
     decision: approve, ask for more information, or don't approve.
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
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ---- Small pieces ------------------------------------------------------ */
  // Words always shown; colour is extra.
  var PILL = { email_pending: '', submitted: 'status-pending', under_review: 'status-pending', duplicate_review: 'status-suspended',
    info_needed: 'status-pending', approved: 'status-active', rejected: 'status-suspended', linked: '' };
  function pill(status) { return '<span class="pill status-pill ' + (PILL[status] || '') + '">' + esc(LABEL[status] || status) + '</span>'; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function nameOf(r) { return [r.answers.title, r.answers.firstName, r.answers.middleName, r.answers.lastName].filter(Boolean).join(' '); }
  function deptName(id) { var d = WF.department(id); return d ? d.name : ''; }
  function personName(id) { var w = WF.byId(id); return w ? (w.id === me.id ? 'you' : WF.displayName(w)) : ''; }
  function stat(label, value, note) {
    return '<div class="stat"><dt>' + esc(label) + '</dt><dd><span class="stat-value">' + value + '</span>' +
      (note ? '<span class="stat-note">' + esc(note) + '</span>' : '') + '</dd></div>';
  }
  function source(r) {
    var t = r.traineeId ? DC.trainee(r.traineeId) : null;
    var b = t ? DC.batch(t.batchId) : null;
    return b ? 'Invited via ' + b.name : 'No invitation on record';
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
  var FILTERS = [{ value: 'action', label: 'Needs a decision' }, { value: 'all', label: 'All registrations' }]
    .concat(Object.keys(LABEL).map(function (k) { return { value: k, label: LABEL[k] }; }));
  var filterEl = document.getElementById('reg-filter');
  var searchEl = document.getElementById('reg-search');
  filterEl.innerHTML = FILTERS.map(function (f) { return '<option value="' + f.value + '">' + esc(f.label) + '</option>'; }).join('');

  function count(statuses) { return REV.registrations.filter(function (r) { return statuses.indexOf(r.status) !== -1; }).length; }

  function renderList() {
    document.getElementById('reg-summary').innerHTML =
      stat('Waiting for review', count(['submitted', 'under_review'])) +
      stat('Possible duplicates', count(['duplicate_review']), 'Decide in Duplicate Records') +
      stat('More information requested', count(['info_needed'])) +
      stat('Email not confirmed yet', count(['email_pending']), 'Can’t be reviewed yet') +
      stat('Approved', count(['approved'])) +
      stat('Not approved or linked', count(['rejected', 'linked']));

    var f = filterEl.value, q = searchEl.value.trim().toLowerCase();
    var list = REV.registrations.filter(function (r) {
      var ok = f === 'all' || (f === 'action' ? NEEDS_DECISION.indexOf(r.status) !== -1 : r.status === f);
      return ok && (!q || (nameOf(r) + ' ' + r.answers.email).toLowerCase().indexOf(q) !== -1);
    }).sort(function (a, b) { return a.submittedOn < b.submittedOn ? -1 : 1; });   // oldest first
    document.getElementById('reg-count').textContent = 'Showing ' + plural(list.length, 'registration', 'registrations') + (f === 'action' ? ', oldest first.' : '.');
    document.getElementById('reg-list').innerHTML = list.map(function (r) {
      return '<li class="unit-row"><div class="unit-row-main"><span class="unit-row-name">' + esc(nameOf(r)) + '</span>' + pill(r.status) +
        '<span class="unit-row-meta">' + esc([deptName(r.answers.departmentId), 'Submitted ' + DC.formatDate(r.submittedOn), source(r)].filter(Boolean).join(' · ')) + '</span></div>' +
        '<div class="row-actions"><a class="btn btn-outline btn-sm" href="registrations.html?r=' + encodeURIComponent(r.id) + '">' +
        (REV.isOpen(r) && canReview ? 'Review' : 'View') + '<span class="sr-only"> ' + esc(nameOf(r)) + '</span></a></div></li>';
    }).join('') || '<li class="hint">No registrations match.</li>';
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
      var w = WF.byId(r.workerId);
      out.push(note('check-circle', '<strong>Approved</strong> on ' + esc(DC.formatDate(r.decisionOn)) + '. Registration number <strong>' + esc(r.regNo) + '</strong>' +
        (w ? ' · ' + esc(WF.displayName(w)) + ' is now an active worker.' : '')));
    }
    return out.join('');
  }

  function section(id, title, rows) {
    var body = rows.map(function (row) {
      return '<div class="review-row"><dt>' + esc(row[0]) + '</dt>' + (row[1] ? '<dd>' + esc(row[1]) + '</dd>' : '<dd class="is-empty">Not given</dd>') + '</div>';
    }).join('');
    return '<section class="card" aria-labelledby="sec-' + id + '"><h2 class="card-title" id="sec-' + id + '">' + esc(title) + '</h2><dl class="review-list">' + body + '</dl></section>';
  }

  function answersHTML(r) {
    var a = r.answers, c = a.consents || {};
    function yes(v) { return v ? 'Yes' : 'No'; }
    return section('personal', 'Personal information', [
        ['Name', nameOf(r)], ['Preferred name', a.preferredName],
        ['Birthday', a.birthMonth ? MONTHS[a.birthMonth - 1] + ' ' + a.birthDay : '']
      ]) +
      section('contact', 'Contact information', [
        ['Email', a.email], ['Phone', a.phone],
        ['Home address', [a.address, a.city, a.state, a.country].filter(Boolean).join(', ')]
      ]) +
      section('service', 'Where they serve', [
        ['Primary department', deptName(a.departmentId)], ['Team', a.team],
        ['Other departments', (a.secondaryDepartments || []).map(deptName).join(', ')],
        ['Ministries', (a.ministries || []).join(', ')],
        ['Profession category', a.professionCategory], ['Job title or occupation', a.profession],
        ['Church responsibilities', a.responsibilities]
      ]) +
      section('application', 'Application', [
        ['Invitation', source(r)], ['Submitted', DC.formatDate(r.submittedOn)],
        ['Email confirmed', r.emailVerifiedOn ? DC.formatDate(r.emailVerifiedOn) : 'Not yet'],
        ['Reviewed by', r.reviewedById ? personName(r.reviewedById).replace(/^you$/, 'You') : ''],
        ['Privacy notice', c.processing ? 'Agreed' : 'Not agreed'],
        ['Choices', ['Birthday greetings: ' + yes(c.birthday), 'Photo shown to workers: ' + yes(c.photo), 'Email reminders: ' + yes(c.email), 'Location check-in: ' + yes(c.location)].join(' · ')]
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
        : 'Approving gives registration number ' + REV.nextRegNo(r.answers.departmentId) + ' and the Worker ID' +
          (Save.connected && !APPROVAL_EMAIL ? '. No welcome email is sent: let them know yourself.' : ', and sends a welcome email.');
      document.getElementById('ask-info').disabled = r.status === 'email_pending';
    }
    document.getElementById('reg-answers').innerHTML = answersHTML(r);
    document.getElementById('dup-content').innerHTML = dupHTML(r);
  }

  /* ---- Decisions --------------------------------------------------------- */
  function noEmail() { return Save.connected ? ' No email was sent.' : ' Demo: no email was sent.'; }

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
    var number = REV.nextRegNo(r.answers.departmentId);
    UI.confirm({
      title: 'Approve ' + nameOf(r) + '?',
      message: 'They become an active worker with registration number ' + number + ' and can use their Worker ID.' +
        (Save.connected ? ' (The database issues the number, so it may differ if someone else approves at the same moment.)' : '') +
        (APPROVAL_EMAIL || !Save.connected ? ' A welcome email with their number is sent to ' + r.answers.email + '.' : ' No email is sent: let them know yourself.'),
      confirmLabel: 'Approve',
      onConfirm: function () {
        // The database issues the number (locked, so two approvals never share one).
        // With approval emails on, the send-approval function approves, then emails.
        return Save.save(function (db) {
          return APPROVAL_EMAIL ? Save.callFunction(db, 'send-approval', { registration: r.id })
            : db.rpc('approve_registration', { p_id: r.id });
        }, function (data) {
          var n = REV.approve(r, me.id);
          if (data) {
            var w = WF.byId(r.workerId);
            if (w) { w.id = data.worker_id; w.regNo = data.number || w.regNo; }
            r.workerId = data.worker_id;
            n = r.regNo = data.number || n;
          }
          var mail = !APPROVAL_EMAIL ? noEmail() : data.sent ? ' Welcome email sent to ' + r.answers.email + '.'
            : ' The welcome email couldn’t be sent: please let them know yourself.';
          after('Approved. Registration number ' + n + '.' + mail);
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
  if (regId) {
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
    var show = new URLSearchParams(window.location.search).get('show');
    if (show && FILTERS.some(function (x) { return x.value === show; })) filterEl.value = show;
    filterEl.addEventListener('change', renderList);
    searchEl.addEventListener('input', renderList);
    renderList();
  }
})();
