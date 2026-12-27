/* ==========================================================================
   MSC Workforce — Admin dashboard (admin.html)
   Rule (v2.1 plan): no typed-in figures. Every number is counted from the
   records when the page opens, and links to the list it counts, filtered so
   that the list shows exactly that many entries:
     directory.html?state=&dept=   Workers' Directory filters
     registrations.html?show=       Registrations filter
     datacall.html?show=            Data Call "People and invitations" filter
     duplicates.html                opens on "Needs a decision"
   Counting rules live in workforce.js (WF), datacall.js (DC) and review.js (REV).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, DC = window.DC, REV = window.REV;
  if (!M || !WF || !DC || !REV || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, esc = M.esc;
  var STATUS = APP.workerStatus, REG = APP.registrationStatus;

  /* ---- Pieces ------------------------------------------------------------ */
  function tile(label, value, href, note) {
    return '<a class="stat stat-link" href="' + esc(href) + '"><span class="stat-label">' + esc(label) + '</span>' +
      '<span class="stat-value">' + value + '</span>' + (note ? '<span class="stat-note">' + esc(note) + '</span>' : '') + '</a>';
  }
  function num(value, href, label) {
    return '<a class="num-link" href="' + esc(href) + '">' + value + '<span class="sr-only"> ' + esc(label) + '</span></a>';
  }
  function pct(a, b) { return b ? Math.round((a / b) * 100) + '%' : '–'; }
  // Same tests the linked lists use, so the figures always match them
  var all = WF.allWorkers().filter(function (w) { return !w.mergedInto; });
  function withStatus(s) { return all.filter(function (w) { return w.registration === 'approved' && w.status === s; }).length; }
  function regs(statuses) { return REV.registrations.filter(function (r) { return statuses.indexOf(r.status) !== -1; }).length; }
  var NEEDS_DECISION = ['submitted', 'under_review', 'duplicate_review', 'info_needed'];

  /* ---- Needs attention --------------------------------------------------- */
  var c = DC.counts(DC.trainees);
  var openAlerts = REV.alerts.filter(function (a) { return a.status === 'open'; }).length;
  document.getElementById('todo-stats').innerHTML =
    tile('Registrations needing a decision', regs(NEEDS_DECISION), 'registrations.html?show=action') +
    tile('Worker IDs to release', REV.toRelease().length, 'registrations.html?show=release', 'Finished registering') +
    tile('New photos to check', REV.newPhotos().length, 'registrations.html?show=photos') +
    tile('Possible duplicates to decide', openAlerts, 'duplicates.html') + (!APP.dataCall.personalLinks ? '' :
    tile('Training awaiting confirmation', c.awaiting, 'datacall.html?show=awaiting') +
    tile('Eligible, not invited yet', c.notInvited, 'datacall.html?show=ready') +
    tile('Invitations not sent yet', c.generated, 'datacall.html?show=generated') +
    tile('Expired invitations', c.expired, 'datacall.html?show=expired', 'Need a new invitation'));
  // Data Call progress and Progress by batch belong to the personal links
  ['funnel', 'batch-table'].forEach(function (id) { document.getElementById(id).closest('section').hidden = !APP.dataCall.personalLinks; });

  /* ---- Workforce --------------------------------------------------------- */
  var official = WF.officialWorkers();
  var memberships = 0;
  var depts = (DEMO.departments || []).filter(function (d) { return d.active !== false; });
  depts.forEach(function (d) { memberships += WF.departmentMembers(d.id).unique.length; });
  document.getElementById('wf-stats').innerHTML =
    tile('Approved and active workers', official.length, 'directory.html?state=official', 'Each person counted once') +
    tile(STATUS.on_leave, withStatus('on_leave'), 'directory.html?state=on_leave') +
    tile(STATUS.suspended, withStatus('suspended'), 'directory.html?state=suspended') +
    tile(STATUS.inactive, withStatus('inactive'), 'directory.html?state=inactive') +
    tile(STATUS.former, withStatus('former'), 'directory.html?state=former') +
    tile('Registration pending', all.filter(function (w) { return w.registration !== 'approved'; }).length, 'directory.html?state=pending', 'Not counted until approved');
  document.getElementById('wf-note').textContent = official.length + ' workers hold ' + memberships +
    ' department places between them, because some serve in more than one department.';

  /* ---- Workers by department -------------------------------------------- */
  document.getElementById('dept-table').innerHTML =
    '<caption class="sr-only">Approved and active workers by department</caption>' +
    '<thead><tr><th scope="col">Department</th><th scope="col">Workers</th><th scope="col">Primary</th><th scope="col">Also serve here</th><th scope="col">Teams</th><th scope="col">Vacant positions</th></tr></thead><tbody>' +
    depts.map(function (d) {
      var m = WF.departmentMembers(d.id);
      var vacant = WF.leadership(d).filter(function (l) { return !l.worker; }).length;
      var teams = (d.teams || []).filter(function (t) { return t.active !== false; }).length;
      return '<tr><th scope="row"><a href="departments.html?d=' + encodeURIComponent(d.id) + '">' + esc(d.name) + '</a></th>' +
        '<td data-label="Workers">' + num(m.unique.length, 'directory.html?state=official&dept=' + encodeURIComponent(d.id), 'workers in ' + d.name) + '</td>' +
        '<td data-label="Primary">' + m.primary.length + '</td><td data-label="Also serve here">' + m.secondary.length + '</td>' +
        '<td data-label="Teams">' + teams + '</td>' +
        '<td data-label="Vacant positions">' + (vacant ? '<span class="is-warn">' + vacant + '</span>' : '0') + '</td></tr>';
    }).join('') +
    '<tr class="total-row"><td colspan="6">All departments: ' + memberships + ' places, held by ' + official.length + ' people.</td></tr></tbody>';

  /* ---- Data Call funnel -------------------------------------------------- */
  var people = DC.trainees;
  var steps = [
    { label: 'On a batch list', n: people.length, href: 'datacall.html?show=all' },
    { label: 'Training confirmed (eligible)', n: people.filter(function (t) { return t.training === 'eligible'; }).length, href: 'datacall.html?show=eligible' },
    { label: 'Invitation sent', n: people.filter(DC.wasInvited).length, href: 'datacall.html?show=invited' },
    { label: 'Registered (invitation used)', n: c.used, href: 'datacall.html?show=used' },
    { label: 'Approved', n: regs(['approved']), href: 'registrations.html?show=approved' }
  ];
  var top = steps[0].n || 1;
  document.getElementById('funnel').innerHTML = steps.map(function (s, i) {
    var width = s.n ? Math.max(2, Math.round((s.n / top) * 100)) : 0;
    return '<li class="funnel-step"><div class="funnel-head"><a href="' + esc(s.href) + '">' + esc(s.label) + '</a>' +
      '<span class="funnel-num">' + s.n + (i ? ' <span class="funnel-pct">(' + pct(s.n, steps[i - 1].n) + ' of the step before)</span>' : '') + '</span></div>' +
      '<div class="funnel-bar" aria-hidden="true"><span style="width:' + width + '%"></span></div></li>';
  }).join('');

  /* ---- By batch ---------------------------------------------------------- */
  function approvedIn(batchId) {
    var ids = DC.traineesIn(batchId).map(function (t) { return t.id; });
    return REV.registrations.filter(function (r) { return r.status === 'approved' && ids.indexOf(r.traineeId) !== -1; }).length;
  }
  document.getElementById('batch-table').innerHTML =
    '<caption class="sr-only">Data Call progress for each batch</caption>' +
    '<thead><tr><th scope="col">Batch</th><th scope="col">People</th><th scope="col">Eligible</th><th scope="col">Invited</th><th scope="col">Registered</th><th scope="col">Approved</th></tr></thead><tbody>' +
    DC.batches.map(function (b) {
      var list = DC.traineesIn(b.id), k = DC.counts(list);
      return '<tr><th scope="row"><a href="datacall.html?b=' + encodeURIComponent(b.id) + '">' + esc(b.name) + '</a></th>' +
        '<td data-label="People">' + k.people + '</td><td data-label="Eligible">' + k.eligible + '</td>' +
        '<td data-label="Invited">' + list.filter(DC.wasInvited).length + '</td><td data-label="Registered">' + k.used + '</td>' +
        '<td data-label="Approved">' + approvedIn(b.id) + '</td></tr>';
    }).join('') + '</tbody>';

  /* ---- Registrations by status ------------------------------------------ */
  document.getElementById('reg-status').innerHTML = Object.keys(REG).map(function (k) {
    return '<li><a href="registrations.html?show=' + encodeURIComponent(k) + '"><span>' + esc(REG[k]) + '</span><span class="link-count">' + regs([k]) + '</span></a></li>';
  }).join('');
})();
