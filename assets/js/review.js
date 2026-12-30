/* ==========================================================================
   MSC Workforce — registration review and duplicate rules
   Shared by registrations.html and duplicates.html.
   Load after shared.js, demo-data.js, workforce.js and datacall.js.

   POSSIBLE DUPLICATES (v2.1 plan, section 5)
   - Names, emails and phones are normalised first (shared.js).
   - Each kind of match adds points (APP.duplicates.points). A pair at or above
     APP.duplicates.threshold becomes an alert in Duplicate Records.
   - An alert never blocks or merges anything by itself. A person decides:
     different people, same person (link the registration to the existing
     record), or for two worker records, merge them.
   - A merge keeps both records: the second is marked mergedInto and is no
     longer counted. A snapshot is kept so the merge can be undone.

   APPROVAL
   - Needs a confirmed email and no open duplicate alert.
   - Lets the person in to finish their details (photo, department…).
   - When they've finished, the Directorate releases the Worker ID. That gives
     the next registration number for their department (MSC-MNC-0008). In the
     live app the database does this in one step, so two people can never get
     the same number.

   In the live app the database runs these rules (pg_trgm for spelling).
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO || {}, S = window.MSC, WF = window.WF, DC = window.DC;
  var CFG = APP.duplicates;
  var regs = DEMO.registrations || [];
  var merges = DEMO.recordMerges || (DEMO.recordMerges = []);
  var OPEN_STATUSES = ['email_pending', 'submitted', 'under_review', 'duplicate_review', 'info_needed'];

  // Demo records give dates as "days from today"; turn them into real dates once.
  regs.forEach(function (r) {
    [['submittedDay', 'submittedOn'], ['emailVerifiedDay', 'emailVerifiedOn'], ['decisionDay', 'decisionOn'], ['infoRequestedDay', 'infoRequestedOn']]
      .forEach(function (p) {
        if (typeof r[p[0]] === 'number') r[p[1]] = DC.addDays(DC.today(), r[p[0]]);
        delete r[p[0]];
      });
  });

  function registration(id) { return regs.filter(function (r) { return r.id === id; })[0] || null; }
  function isOpen(r) { return OPEN_STATUSES.indexOf(r.status) !== -1; }

  /* ---- People to compare --------------------------------------------------
     Both registrations and worker records are turned into the same shape. */
  function fromRegistration(r) {
    var a = r.answers;
    return { key: 'r:' + r.id, kind: 'registration', id: r.id, record: r, title: a.title, firstName: a.firstName, middleName: a.middleName,
      lastName: a.lastName, birthMonth: a.birthMonth, birthDay: a.birthDay, email: a.email, phone: a.phone, departmentId: a.departmentId };
  }
  function fromWorker(w) {
    return { key: 'w:' + w.id, kind: 'worker', id: w.id, record: w, title: w.title, firstName: w.firstName, middleName: w.middleName,
      lastName: w.lastName, birthMonth: w.birthMonth, birthDay: w.birthDay, email: w.email, phone: w.phone, departmentId: w.departmentId };
  }
  function personByKey(key) {
    var id = key.slice(2);
    if (key.charAt(0) === 'r') { var r = registration(id); return r ? fromRegistration(r) : null; }
    var w = WF.byId(id);
    return w ? fromWorker(w) : null;
  }

  /* ---- Spelling similarity (the same idea as PostgreSQL's pg_trgm) ------- */
  function trigrams(text) {
    var set = {};
    text.split(' ').forEach(function (word) {
      var padded = '  ' + word + ' ';
      for (var i = 0; i < padded.length - 2; i++) set[padded.substr(i, 3)] = true;
    });
    return Object.keys(set);
  }
  function similarity(a, b) {
    if (!a || !b) return 0;
    var ta = trigrams(a), tb = trigrams(b);
    var shared = ta.filter(function (t) { return tb.indexOf(t) !== -1; }).length;
    return shared / (ta.length + tb.length - shared);
  }

  /** Compares two people. Returns { score, reasons: [{ text, points }] }. */
  function compare(a, b) {
    var P = CFG.points, reasons = [];
    function add(text, points) { reasons.push({ text: text, points: points }); }
    var af = S.normName(a.firstName), al = S.normName(a.lastName), bf = S.normName(b.firstName), bl = S.normName(b.lastName);

    if (a.email && S.normEmail(a.email) === S.normEmail(b.email)) add('Same email address', P.sameEmail);
    if (af && al && af === bf && al === bl) add('Same first and last name', P.sameName);
    else if (af && al && af === bl && al === bf) add('Same names in reverse order', P.reversedName);
    else {
      var sim = similarity(af + ' ' + al, bf + ' ' + bl);
      if (sim >= CFG.similarNameLevel) add('Names spelled very alike (' + Math.round(sim * 100) + '% alike)', P.similarName);
    }
    var am = S.normName(a.middleName), bm = S.normName(b.middleName);
    if (am && bm && am.charAt(0) === bm.charAt(0)) add(am === bm ? 'Same middle name' : 'Middle name and initial agree', P.middleInitial);
    if (a.birthMonth && a.birthDay && a.birthMonth === b.birthMonth && a.birthDay === b.birthDay) add('Same birthday (day and month)', P.sameBirthday);
    if (a.phone && S.normPhone(a.phone) === S.normPhone(b.phone)) add('Same phone number', P.samePhone);
    if (a.departmentId && a.departmentId === b.departmentId) add('Same department', P.sameDepartment);

    var score = reasons.reduce(function (n, r) { return n + r.points; }, 0);
    // A department on its own is not a similarity worth showing
    if (reasons.length === 1 && reasons[0].text === 'Same department') return { score: 0, reasons: [] };
    return { score: score, reasons: reasons };
  }

  /* ---- Finding possible duplicates --------------------------------------- */
  var alerts = [];
  var nearMisses = {};        // registration id → similar records below the threshold

  // Connected mode: the database has already found the alerts (data.js) and
  // names each reason by a key. They are shown as they are; this page only
  // works out the "similar but below the threshold" hints.
  var stored = DEMO.duplicateAlerts || null;
  var REASON_TEXT = {
    sameEmail: 'Same email address', sameName: 'Same first and last name', reversedName: 'Same names in reverse order',
    similarName: 'Names spelled very alike', middleInitial: 'Middle name and initial agree',
    sameBirthday: 'Same birthday (day and month)', samePhone: 'Same phone number', sameDepartment: 'Same department'
  };
  if (stored) stored.forEach(function (x) {
    x.reasons = (x.reasonKeys || []).map(function (k) { return { text: REASON_TEXT[k] || k, points: CFG.points[k] || 0 }; });
    alerts.push(x);
  });

  function candidatesFor(r) {
    var list = [];
    WF.allWorkers().forEach(function (w) {
      if (w.mergedInto || w.id === r.workerId) return;
      list.push(fromWorker(w));
    });
    regs.forEach(function (o) {
      if (o !== r && isOpen(o)) list.push(fromRegistration(o));
    });
    return list;
  }

  function addAlert(a, b, result) {
    if (stored) return;                        // the database decides what is flagged
    var id = [a.key, b.key].sort().join('|');
    if (alerts.some(function (x) { return x.id === id; })) return;
    alerts.push({ id: id, a: a.key, b: b.key, score: result.score, reasons: result.reasons, status: 'open', foundOn: DC.today() });
  }

  function scan() {
    // Registrations still open, against every worker and every other open registration
    regs.filter(isOpen).forEach(function (r) {
      var me = fromRegistration(r);
      nearMisses[r.id] = [];
      candidatesFor(r).forEach(function (other) {
        var result = compare(me, other);
        if (result.score >= CFG.threshold) addAlert(me, other, result);
        else if (result.score > 0) nearMisses[r.id].push({ person: other, score: result.score, reasons: result.reasons });
      });
    });
    // Worker records against each other (people registered twice in the past)
    if (stored) { refreshStatuses(); return; }
    var workers = WF.allWorkers().filter(function (w) { return !w.mergedInto; });
    for (var i = 0; i < workers.length; i++) {
      for (var j = i + 1; j < workers.length; j++) {
        var a = fromWorker(workers[i]), b = fromWorker(workers[j]);
        var result = compare(a, b);
        if (result.score >= CFG.threshold) addAlert(a, b, result);
      }
    }
    refreshStatuses();
  }

  function alertsFor(key) { return alerts.filter(function (x) { return x.a === key || x.b === key; }); }
  function openAlertsFor(key) { return alertsFor(key).filter(function (x) { return x.status === 'open'; }); }

  /** A registration with an open alert waits in "Possible duplicate"; once
      every alert is decided it goes back to waiting for review. */
  function refreshStatuses() {
    regs.forEach(function (r) {
      var open = openAlertsFor('r:' + r.id).length;
      if (open && (r.status === 'submitted' || r.status === 'under_review')) { r.statusBeforeDuplicate = r.status; r.status = 'duplicate_review'; }
      // (the database puts it back to "being reviewed")
      if (!open && r.status === 'duplicate_review') { r.status = r.statusBeforeDuplicate || (stored ? 'under_review' : 'submitted'); delete r.statusBeforeDuplicate; }
    });
  }

  /* ---- Decisions on an alert --------------------------------------------- */
  function decide(alert, status, byId, note) {
    alert.status = status;
    alert.decidedById = byId;
    alert.decidedOn = DC.today();
    alert.note = note || '';
  }

  function markDifferent(alert, byId, note) {
    decide(alert, 'different', byId, note);
    refreshStatuses();
  }

  /** Same person: the registration is closed and linked to the existing record. */
  function markSame(alert, byId, note) {
    var a = personByKey(alert.a), b = personByKey(alert.b);
    var reg = a.kind === 'registration' ? a : b, other = reg === a ? b : a;
    decide(alert, 'same', byId, note);
    reg.record.status = 'linked';
    reg.record.linkedTo = other.key;
    reg.record.decisionOn = DC.today();
    reg.record.reviewedById = byId;
    reg.record.reason = note || '';
    // Any other open alert on this registration no longer matters
    openAlertsFor(reg.key).forEach(function (x) { decide(x, 'closed', byId, 'Registration linked to an existing record'); });
    refreshStatuses();
  }

  /* ---- Merging two worker records ---------------------------------------- */
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function union(a, b) { return (a || []).concat((b || []).filter(function (x) { return (a || []).indexOf(x) === -1; })); }

  /* Phase 4 records (Step 4.8), as the database does: volunteer applications,
     group and meal choices, fee concessions, payments and merchandise orders
     move to the kept record. Where both records chose for the same thing, the
     kept record's choice wins and the other stays on the hidden record. The
     log lists what moved, so undo moves exactly that back. */
  function movePhase4(fromId, toId) {
    var moved = { apps: [], groups: [], meals: [], fees: [], payments: [], orders: [] };
    (DEMO.volunteerSlots || []).forEach(function (sl) {
      (sl.applications || []).forEach(function (a) {
        var clash = sl.applications.some(function (b) { return b.workerId === toId && b.status !== 'withdrawn'; });
        if (a.workerId === fromId && (a.status === 'withdrawn' || !clash)) { a.workerId = toId; moved.apps.push(a.id); }
      });
    });
    [['breakoutChoices', 'groups'], ['mealChoices', 'meals']].forEach(function (p) {
      var list = DEMO[p[0]] || [];
      list.forEach(function (c) {
        if (c.workerId === fromId && !list.some(function (o) { return o.workerId === toId && o.sessionId === c.sessionId; })) { c.workerId = toId; moved[p[1]].push(c.id); }
      });
    });
    var fc = DEMO.feeConcessions || {};
    Object.keys(fc).forEach(function (k) {
      var ev = k.split('|')[0];
      if (k.split('|')[1] === fromId && !fc[ev + '|' + toId]) { fc[ev + '|' + toId] = fc[k]; delete fc[k]; moved.fees.push(ev); }
    });
    (DEMO.payments || []).forEach(function (p) { if (p.workerId === fromId) { p.workerId = toId; moved.payments.push(p.id); } });
    (DEMO.merchOrders || []).forEach(function (o) { if (o.workerId === fromId) { o.workerId = toId; moved.orders.push(o.id); } });
    return moved;
  }
  function unmovePhase4(m, keptId, mergedId) {
    if (!m) return;
    var back = function (list, ids) { (list || []).forEach(function (x) { if (x.workerId === keptId && ids.indexOf(x.id) !== -1) x.workerId = mergedId; }); };
    (DEMO.volunteerSlots || []).forEach(function (sl) { back(sl.applications, m.apps); });
    back(DEMO.breakoutChoices, m.groups); back(DEMO.mealChoices, m.meals);
    back(DEMO.payments, m.payments); back(DEMO.merchOrders, m.orders);
    var fc = DEMO.feeConcessions || {};
    m.fees.forEach(function (ev) { if (fc[ev + '|' + keptId]) { fc[ev + '|' + mergedId] = fc[ev + '|' + keptId]; delete fc[ev + '|' + keptId]; } });
  }

  /** Keeps one record, marks the other as merged into it, and moves its
      departments, ministries and leadership positions across. */
  function merge(alert, keepId, byId, reason) {
    var a = personByKey(alert.a).record, b = personByKey(alert.b).record;
    var kept = a.id === keepId ? a : b, gone = kept === a ? b : a;
    var log = { id: 'm' + Date.now(), keptId: kept.id, mergedId: gone.id, alertId: alert.id, byId: byId, on: DC.today(), reason: reason,
      snapshot: { kept: copy(kept), merged: copy(gone) }, positions: [] };

    // Departments: the other record's primary and secondary become secondary here
    var extra = union([gone.departmentId], gone.secondaryDepartments).filter(function (d) { return d && d !== kept.departmentId; });
    kept.secondaryDepartments = union(kept.secondaryDepartments, extra);
    kept.ministries = union(kept.ministries, gone.ministries);
    // Leadership positions held by the other record move to the kept one
    (DEMO.departments || []).forEach(function (d) {
      Object.keys(d.leaders || {}).forEach(function (pos) {
        if (d.leaders[pos] === gone.id) { d.leaders[pos] = kept.id; log.positions.push({ dept: d.id, pos: pos }); }
      });
      (d.teams || []).forEach(function (t) {
        if (t.leaderId === gone.id) { t.leaderId = kept.id; log.positions.push({ dept: d.id, team: t.id }); }
      });
    });
    gone.mergedInto = kept.id;
    log.phase4 = movePhase4(gone.id, kept.id);
    merges.unshift(log);
    decide(alert, 'same', byId, reason);
    alert.mergeId = log.id;
    return log;
  }

  function restore(target, snap) {
    Object.keys(target).forEach(function (k) { delete target[k]; });
    Object.keys(snap).forEach(function (k) { target[k] = snap[k]; });
  }

  /** Puts both records back exactly as they were and reopens the alert. */
  function undoMerge(log, byId) {
    restore(WF.byId(log.keptId), copy(log.snapshot.kept));
    restore(WF.byId(log.mergedId), copy(log.snapshot.merged));
    log.positions.forEach(function (p) {
      var d = WF.department(p.dept);
      if (p.pos) d.leaders[p.pos] = log.mergedId;
      else d.teams.forEach(function (t) { if (t.id === p.team) t.leaderId = log.mergedId; });
    });
    unmovePhase4(log.phase4, log.keptId, log.mergedId);
    log.undoneOn = DC.today();
    log.undoneById = byId;
    var alert = alerts.filter(function (x) { return x.id === log.alertId; })[0];
    if (alert) { alert.status = 'open'; delete alert.mergeId; }
  }

  /* ---- Decisions on a registration --------------------------------------- */
  /** Why a registration can't be approved yet ('' = it can). */
  function approvalBlock(r) {
    if (!r.emailVerifiedOn) return 'The person hasn’t confirmed their email address yet.';
    if (openAlertsFor('r:' + r.id).length) return 'A possible duplicate needs a decision in Duplicate Records first.';
    if (!isOpen(r)) return 'This registration has already been decided.';
    return '';
  }

  /** Next number for a department: one more than the highest already given. */
  function nextRegNo(deptId) {
    var dept = WF.department(deptId);
    var prefix = APP.church.shortName + '-' + dept.abbr + '-';
    var max = 0;
    WF.allWorkers().forEach(function (w) {
      if (w.regNo && w.regNo.indexOf(prefix) === 0) max = Math.max(max, parseInt(w.regNo.slice(prefix.length), 10) || 0);
    });
    return prefix + String(max + 1).padStart(4, '0');
  }

  function approve(r, byId) {
    var a = r.answers;
    var fields = {
      title: a.title, firstName: a.firstName, middleName: a.middleName, lastName: a.lastName, preferredName: a.preferredName,
      birthMonth: a.birthMonth, birthDay: a.birthDay, email: a.email, phone: a.phone, departmentId: a.departmentId,
      department: (WF.department(a.departmentId) || {}).name, team: a.team, secondaryDepartments: (a.secondaryDepartments || []).slice(),
      ministries: (a.ministries || []).slice(), gender: a.gender, maritalStatus: a.maritalStatus, birthYear: a.birthYear,
      trainedYear: a.trainedYear, trainedMonth: a.trainedMonth, trainedDay: a.trainedDay,
      registration: 'pending', status: 'active', regNo: '', setupPending: true, approvedOn: DC.today()
    };
    var worker = r.workerId ? WF.byId(r.workerId) : null;
    if (worker) Object.keys(fields).forEach(function (k) { worker[k] = fields[k]; });
    else {
      fields.id = 'w' + Date.now();
      DEMO.workers.push(fields);
      worker = fields;
    }
    if (DEMO.existingEmails) DEMO.existingEmails.push(S.normEmail(a.email));
    r.status = 'approved';
    r.workerId = worker.id;
    r.decisionOn = DC.today();
    r.reviewedById = byId;
  }

  /* ---- After approval: the photo and the Worker ID (27 Dec 2026) --------- */
  function live(w) { return !w.mergedInto; }
  function toRelease() { return WF.allWorkers().filter(function (w) { return live(w) && w.idPending; }); }
  function newPhotos() { return WF.allWorkers().filter(function (w) { return live(w) && !w.idPending && !w.setupPending && w.photoStatus === 'waiting'; }); }
  /** Why the Worker ID can't be released yet ('' = it can). */
  function releaseBlock(w) {
    if (!w.photoStatus || w.photoStatus === 'removed') return 'waiting for a new photo from them.';
    if (openAlertsFor('w:' + w.id).length) return 'a possible duplicate needs a decision in Duplicate Records first.';
    return '';
  }
  function release(w, number) {
    w.regNo = number || nextRegNo(w.departmentId);
    w.idPending = false;
    w.photoStatus = 'accepted';
    return w.regNo;
  }

  function reject(r, byId, reason) {
    r.status = 'rejected'; r.reason = reason; r.decisionOn = DC.today(); r.reviewedById = byId;
  }

  function requestInfo(r, byId, message) {
    r.status = 'info_needed'; r.infoRequest = message; r.infoRequestedOn = DC.today(); r.reviewedById = byId;
  }

  /** Opening a waiting registration marks it as being reviewed. */
  function startReview(r, byId) {
    if (r.status === 'submitted') { r.status = 'under_review'; r.reviewedById = byId; }
  }

  scan();

  window.REV = {
    toRelease: toRelease, newPhotos: newPhotos, releaseBlock: releaseBlock, release: release, nextRegNo: nextRegNo,
    registrations: regs, alerts: alerts, merges: merges,
    registration: registration, isOpen: isOpen, personByKey: personByKey, compare: compare,
    alertsFor: alertsFor, openAlertsFor: openAlertsFor, nearMisses: function (id) { return nearMisses[id] || []; },
    markDifferent: markDifferent, markSame: markSame, merge: merge, undoMerge: undoMerge,
    approvalBlock: approvalBlock, nextRegNo: nextRegNo, approve: approve, reject: reject, requestInfo: requestInfo, startReview: startReview
  };
})();
