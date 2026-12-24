/* ==========================================================================
   MSC Workforce — Duplicate Records (duplicates.html)
   Who can use it: APP.permissions.resolveDuplicates; merging also needs
   APP.permissions.mergeRecords (both: the Workers' Directorate).
   - List: possible duplicates to decide, and the merge history (with undo).
   - One pair (?a=id): why it was flagged, both records side by side, and the
     decision: different people, same person (link), or merge two workers.
   Rules are in assets/js/review.js. Demo: changes stay until the page reloads.
   Connected (Step 1.9e part 3): each decision is one database action
   (resolve_duplicate, link_duplicate_registration, merge_duplicate,
   undo_merge) that checks the person's permission itself.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, DC = window.DC, REV = window.REV, UI = window.MSCAdmin;
  if (!M || !WF || !DC || !REV || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, S = window.MSC, Save = window.MSCSave;
  var esc = M.esc, icon = window.icon;
  var me = DEMO.currentWorker || {};
  var canResolve = WF.can(M.role, 'resolveDuplicates');
  var canMerge = WF.can(M.role, 'mergeRecords');
  var alertId = new URLSearchParams(window.location.search).get('a');
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DECIDED = { same: 'Same person', different: 'Different people', closed: 'Closed' };

  /* ---- Small pieces ------------------------------------------------------ */
  function findAlert(id) { return REV.alerts.filter(function (a) { return a.id === id; })[0] || null; }
  function deptName(id) { var d = WF.department(id); return d ? d.name : ''; }
  function who(id) { var w = WF.byId(id); return w ? (w.id === me.id ? 'you' : WF.displayName(w)) : ''; }
  function fullName(p) { return [p.title, p.firstName, p.middleName, p.lastName].filter(Boolean).join(' '); }
  function label(p) {
    return p.kind === 'worker'
      ? fullName(p) + (p.record.regNo ? ' (' + p.record.regNo + ')' : '')
      : fullName(p) + ' (registration)';
  }
  function statusPill(a) {
    return a.status === 'open'
      ? '<span class="pill status-pill status-suspended">Needs a decision</span>'
      : '<span class="pill status-pill">' + esc(DECIDED[a.status]) + '</span>';
  }
  function reasonsText(a) { return a.score + ' points: ' + a.reasons.map(function (r) { return r.text; }).join(', '); }
  function recordName(id) { var w = WF.byId(id); return WF.displayName(w) + (w.regNo ? ' (' + w.regNo + ')' : ''); }
  function stat(label, value) { return '<div class="stat"><dt>' + esc(label) + '</dt><dd><span class="stat-value">' + value + '</span></dd></div>'; }

  /* ---- List -------------------------------------------------------------- */
  var filterEl = document.getElementById('alert-filter');

  function renderList() {
    var count = function (s) { return REV.alerts.filter(function (a) { return a.status === s; }).length; };
    var activeMerges = REV.merges.filter(function (m) { return !m.undoneOn; }).length;
    document.getElementById('dup-summary').innerHTML =
      stat('Needs a decision', count('open')) + stat('Same person', count('same')) +
      stat('Different people', count('different')) + stat('Records merged', activeMerges);

    var P = APP.duplicates.points;
    document.getElementById('threshold').textContent = APP.duplicates.threshold;
    document.getElementById('points-list').textContent = 'same first and last name ' + P.sameName + ', same birthday ' + P.sameBirthday +
      ', same phone ' + P.samePhone + ', same email ' + P.sameEmail;

    var f = filterEl.value;
    var list = REV.alerts.filter(function (a) { return f === 'all' || (f === 'open' ? a.status === 'open' : a.status !== 'open'); });
    document.getElementById('alert-list').innerHTML = list.map(function (a) {
      var pa = REV.personByKey(a.a), pb = REV.personByKey(a.b);
      return '<li class="unit-row"><div class="unit-row-main"><span class="unit-row-name">' + esc(label(pa)) + ' and ' + esc(label(pb)) + '</span>' + statusPill(a) +
        '<span class="unit-row-meta">' + esc(reasonsText(a)) + '</span></div>' +
        '<div class="row-actions"><a class="btn btn-outline btn-sm" href="duplicates.html?a=' + encodeURIComponent(a.id) + '">Compare<span class="sr-only"> ' +
        esc(label(pa)) + ' and ' + esc(label(pb)) + '</span></a></div></li>';
    }).join('') || '<li class="hint">' + (f === 'open' ? 'Nothing needs a decision.' : 'Nothing to show.') + '</li>';

    document.getElementById('merge-list').innerHTML = REV.merges.map(function (m) {
      var kept = WF.byId(m.keptId), gone = WF.byId(m.mergedId);
      var undo = !m.undoneOn && canMerge
        ? '<div class="row-actions"><button class="btn btn-outline btn-sm" type="button" data-undo="' + esc(m.id) + '">Undo merge<span class="sr-only"> of ' + esc(WF.displayName(gone)) + '</span></button></div>'
        : '';
      return '<li class="unit-row"><div class="unit-row-main"><span class="unit-row-name">Kept ' + esc(WF.displayName(kept)) + ' (' + esc(kept.regNo) + ')</span>' +
        (m.undoneOn ? '<span class="pill status-pill">Undone</span>' : '<span class="pill status-pill status-active">Merged</span>') +
        '<span class="unit-row-meta">Merged in: ' + esc(WF.displayName(gone)) + ' (' + esc(gone.regNo) + ') · ' + esc(DC.formatDate(m.on)) + ' by ' + esc(who(m.byId)) + '</span>' +
        '<span class="unit-row-meta">Reason: ' + esc(m.reason) + (m.undoneOn ? ' · Undone ' + esc(DC.formatDate(m.undoneOn)) + ' by ' + esc(who(m.undoneById)) : '') + '</span></div>' + undo + '</li>';
    }).join('') || '<li class="hint">No records have been merged.</li>';
  }

  function undo(m) {
    UI.openForm({
      title: 'Undo this merge?',
      intro: 'Both records go back exactly as they were before the merge, and the pair goes back to “Needs a decision”.',
      submitLabel: 'Undo merge',
      fields: [{ name: 'reason', label: 'Reason', type: 'textarea', required: true, maxlength: 300, hint: 'Kept in the merge history.' }],
      validate: function (v) { return v.reason ? {} : { reason: 'Give a reason. It’s kept in the merge history.' }; },
      onSave: function (v) {
        return Save.save(function (db) {
          return db.rpc('undo_merge', { p_merge: m.id, p_reason: v.reason });
        }, function () {
          // A merge read from the database has no copy of the records on this
          // screen: read them again to show both as they are now.
          if (!m.snapshot) { location.reload(); return; }
          REV.undoMerge(m, me.id);
          m.undoReason = v.reason;
          if (alertId) { renderPair(); document.getElementById('pair-title').focus(); } else renderList();
          UI.toast('Merge undone' + Save.note + '.');
        });
      }
    });
  }

  /* ---- One pair ---------------------------------------------------------- */
  function rows(pa, pb) {
    function birthday(p) { return p.birthMonth ? MONTHS[p.birthMonth - 1] + ' ' + p.birthDay : ''; }
    function extra(p, field) {
      var r = p.record, src = p.kind === 'registration' ? r.answers : r;
      if (field === 'team') return src.team || '';
      if (field === 'other') return (src.secondaryDepartments || []).map(deptName).join(', ');
      if (field === 'ministries') return (src.ministries || []).join(', ');
      if (field === 'regNo') return p.kind === 'worker' ? (r.regNo || 'Not given yet') : 'Not given yet';
      if (field === 'status') return p.kind === 'worker'
        ? (r.mergedInto ? 'Merged into another record' : r.registration === 'approved' ? 'Approved · ' + r.status.replace('_', ' ') : 'Registration pending')
        : (APP.registrationStatus[r.status] || r.status);
      if (field === 'date') return p.kind === 'worker' ? (r.approvedOn ? 'Approved ' + DC.formatDate(r.approvedOn) : '') : 'Submitted ' + DC.formatDate(r.submittedOn);
      return '';
    }
    // [label, value A, value B, normalised A, normalised B]
    return [
      ['Name', fullName(pa), fullName(pb), S.normName(pa.firstName + ' ' + pa.lastName), S.normName(pb.firstName + ' ' + pb.lastName)],
      ['Middle name', pa.middleName || '', pb.middleName || ''],
      ['Birthday', birthday(pa), birthday(pb)],
      ['Email', pa.email || '', pb.email || '', S.normEmail(pa.email), S.normEmail(pb.email)],
      ['Phone', pa.phone || '', pb.phone || '', S.normPhone(pa.phone), S.normPhone(pb.phone)],
      ['Primary department', deptName(pa.departmentId), deptName(pb.departmentId)],
      ['Team', extra(pa, 'team'), extra(pb, 'team')],
      ['Other departments', extra(pa, 'other'), extra(pb, 'other')],
      ['Ministries', extra(pa, 'ministries'), extra(pb, 'ministries')],
      ['Registration number', extra(pa, 'regNo'), extra(pb, 'regNo'), 'x', 'y'],
      ['Status', extra(pa, 'status'), extra(pb, 'status'), 'x', 'y'],
      ['Date', extra(pa, 'date'), extra(pb, 'date'), 'x', 'y']
    ];
  }

  function renderPair() {
    var a = findAlert(alertId);
    var pa = REV.personByKey(a.a), pb = REV.personByKey(a.b);
    document.title = 'Compare records · ' + APP.name;
    document.getElementById('pair-title').textContent = fullName(pa) + ' and ' + fullName(pb);
    document.getElementById('pair-status').innerHTML = statusPill(a);

    document.getElementById('pair-reasons').innerHTML = a.reasons.map(function (r) {
      return '<li><span>' + esc(r.text) + '</span><span class="reason-points">' + r.points + ' points</span></li>';
    }).join('') + '<li class="reason-total"><span>Total (flagged at ' + APP.duplicates.threshold + ')</span><span class="reason-points">' + a.score + ' points</span></li>';

    var kindLabel = function (p) { return p.kind === 'worker' ? 'Worker record' : 'Registration'; };
    document.getElementById('compare-table').innerHTML =
      '<caption class="sr-only">The two records side by side. The last column says where they are the same.</caption>' +
      '<thead><tr><th scope="col">Detail</th><th scope="col">' + esc(kindLabel(pa)) + '</th><th scope="col">' + esc(kindLabel(pb)) + '</th><th scope="col">Same?</th></tr></thead><tbody>' +
      rows(pa, pb).map(function (r) {
        var na = r.length > 3 ? r[3] : S.normName(r[1]), nb = r.length > 3 ? r[4] : S.normName(r[2]);
        var same = na && na === nb;
        return '<tr' + (same ? ' class="is-same"' : '') + '><th scope="row">' + esc(r[0]) + '</th><td data-label="' + esc(kindLabel(pa)) + '">' + (esc(r[1]) || '<span class="is-empty">Not given</span>') +
          '</td><td data-label="' + esc(kindLabel(pb)) + '">' + (esc(r[2]) || '<span class="is-empty">Not given</span>') + '</td><td class="same-cell">' + (same ? icon('check') + 'Same' : '') + '</td></tr>';
      }).join('') + '</tbody>';

    // Decision
    var decision = document.getElementById('pair-decision');
    decision.hidden = a.status !== 'open' || !canResolve;
    if (!decision.hidden) {
      var bothWorkers = pa.kind === 'worker' && pb.kind === 'worker';
      document.getElementById('decide-help').textContent = bothWorkers
        ? 'If these are the same person, merge the two records into one. If they are different people, say so and they stay separate.'
        : 'If this is someone already in the records, link the registration to that record: no new worker or number is made. If they are different people, the registration goes back for review.';
      document.getElementById('decide-buttons').innerHTML =
        (bothWorkers
          ? (canMerge ? '<button class="btn btn-primary" type="button" data-decide="merge">Same person: merge records</button>' : '')
          : '<button class="btn btn-primary" type="button" data-decide="same">Same person: link records</button>') +
        '<button class="btn btn-outline" type="button" data-decide="different">Different people</button>';
    }

    // What was decided
    var out = '';
    if (a.status !== 'open') {
      var m = a.mergeId ? REV.merges.filter(function (x) { return x.id === a.mergeId; })[0] : null;
      out = '<p class="note page-section">' + icon('check-circle') + '<span><strong>' + esc(DECIDED[a.status]) + '</strong>, decided ' +
        esc(DC.formatDate(a.decidedOn)) + (a.decidedById ? ' by ' + esc(who(a.decidedById)) : '') + '.' +
        (m ? ' ' + esc(recordName(m.mergedId)) + ' was merged into ' + esc(recordName(m.keptId)) + '.' : '') +
        (a.note ? ' Note: “' + esc(a.note) + '”' : '') + '</span></p>';
      if (m && canMerge) out += '<p class="page-section"><button class="btn btn-outline" type="button" data-undo="' + esc(m.id) + '">Undo merge</button></p>';
      var reg = pa.kind === 'registration' ? pa : pb.kind === 'registration' ? pb : null;
      if (reg) out += '<p class="page-section"><a class="btn btn-outline" href="registrations.html?r=' + encodeURIComponent(reg.id) + '">Open the registration</a></p>';
    }
    document.getElementById('pair-outcome').innerHTML = out;
  }

  function after(text) { renderPair(); UI.toast(text); document.getElementById('pair-title').focus(); }

  function decide(kind) {
    var a = findAlert(alertId);
    var pa = REV.personByKey(a.a), pb = REV.personByKey(a.b);
    if (kind === 'different') {
      UI.openForm({
        title: 'Different people?',
        intro: 'They stay as separate records and this pair won’t be flagged again. Any registration goes back to waiting for review.',
        submitLabel: 'Mark as different people',
        fields: [{ name: 'note', label: 'Note for other reviewers', type: 'textarea', maxlength: 300, hint: 'For example: brothers sharing a family phone.' }],
        onSave: function (v) {
          return Save.save(function (db) {
            return db.rpc('resolve_duplicate', { p_alert: a.id, p_decision: 'different_people', p_note: v.note || '' });
          }, function () { REV.markDifferent(a, me.id, v.note); after('Marked as different people' + Save.note + '.'); });
        }
      });
    } else if (kind === 'same') {
      var reg = pa.kind === 'registration' ? pa : pb;
      var other = reg === pa ? pb : pa;
      UI.openForm({
        title: 'Same person?',
        intro: 'The registration from ' + fullName(reg) + ' is closed and linked to ' + label(other) + '. No new worker record or registration number is made. Staff can then help them sign in to their existing account.',
        submitLabel: 'Link records',
        fields: [{ name: 'note', label: 'Note for other reviewers', type: 'textarea', maxlength: 300 }],
        onSave: function (v) {
          return Save.save(function (db) {
            return db.rpc('link_duplicate_registration', { p_alert: a.id, p_note: v.note || '' });
          }, function () { REV.markSame(a, me.id, v.note); after('Registration linked to the existing record' + Save.note + '.'); });
        }
      });
    } else if (kind === 'merge') {
      UI.openForm({
        title: 'Merge these records?',
        intro: 'One record is kept. The other is marked as merged, no longer counted, and never deleted. Its departments, ministries and leadership positions move to the kept record. You can undo this from the merge history.',
        submitLabel: 'Merge records',
        fields: [
          { name: 'keep', label: 'Record to keep', type: 'select', required: true, value: pa.id, options: [pa, pb].map(function (p) {
            return { value: p.id, label: label(p) + (p.record.approvedOn ? ', approved ' + DC.formatDate(p.record.approvedOn) : '') };
          }), hint: 'Usually the older record, whose registration number the person already uses.' },
          { name: 'reason', label: 'Reason', type: 'textarea', required: true, maxlength: 300 }
        ],
        validate: function (v) { return v.reason ? {} : { reason: 'Give a reason. It’s kept in the merge history.' }; },
        onSave: function (v) {
          return Save.save(function (db) {
            return db.rpc('merge_duplicate', { p_alert: a.id, p_keep: v.keep, p_reason: v.reason });
          }, function (mergeId) {
            var log = REV.merge(a, v.keep, me.id, v.reason);
            if (mergeId) { log.id = mergeId; a.mergeId = mergeId; }     // the database's id, so it can be undone
            after('Records merged. ' + WF.byId(log.keptId).regNo + ' is kept' + Save.note + '.');
          });
        }
      });
    }
  }

  /* ---- Start ------------------------------------------------------------- */
  if (alertId && !findAlert(alertId)) alertId = null;      // unknown pair: show the list
  if (alertId) {
    document.getElementById('list-view').hidden = true;
    document.getElementById('pair-view').hidden = false;
    document.getElementById('pair-outcome').addEventListener('click', function (e) {
      var b = e.target.closest('[data-undo]');
      if (b) undo(REV.merges.filter(function (m) { return m.id === b.getAttribute('data-undo'); })[0]);
    });
    document.getElementById('decide-buttons').addEventListener('click', function (e) {
      var b = e.target.closest('[data-decide]');
      if (b) decide(b.getAttribute('data-decide'));
    });
    renderPair();
  } else {
    filterEl.addEventListener('change', renderList);
    document.getElementById('merge-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-undo]');
      if (b) undo(REV.merges.filter(function (m) { return m.id === b.getAttribute('data-undo'); })[0]);
    });
    renderList();
  }
})();
