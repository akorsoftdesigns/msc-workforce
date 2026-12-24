/* ==========================================================================
   MSC Workforce — Home page
   Fills in the greeting, status, quick-action tiles, "My service", the
   profile checklist and the next meetings (Step 2.2, from events.js).
   Tiles and their order are set in APP.quickActions (config.js).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW;
  if (!M) return;
  var w = M.worker;
  var info = M.info;

  // Greeting by time of day
  var hour = new Date().getHours();
  var greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  var greetEl = document.querySelector('[data-greeting]');
  if (greetEl) greetEl.textContent = greeting;

  // (Name, registration number etc. marked data-worker are filled by app.js.)

  // Status pill on the summary banner
  var statusEl = document.getElementById('worker-status');
  if (statusEl) {
    statusEl.textContent = (window.APP.workerId.statusText || {})[info.status] || '';
    statusEl.className = 'pill pill-on-blue status-' + info.status;
  }

  // "My service" card
  var service = document.getElementById('my-service');
  if (service) {
    var rows = [
      ['Department', w.department],
      ['Team', w.team],
      ['Other departments', info.secondaryDepartments.join(', ')],
      ['Ministries', (w.ministries || []).join(', ')]
    ].filter(function (r) { return r[1]; });
    service.innerHTML = rows.map(function (r) {
      return '<div class="detail-row"><dt>' + M.esc(r[0]) + '</dt><dd>' + M.esc(r[1]) + '</dd></div>';
    }).join('');
  }

  // "Your profile" checklist: optional details the worker may still add
  var checklist = document.getElementById('profile-checklist');
  if (checklist) {
    var items = [
      { done: true, text: 'Registration approved' },
      { done: !!w.photo, text: w.photo ? 'Photo added' : 'Add a photo for your Worker ID (optional)' },
      { done: !!info.birthday, text: info.birthday ? 'Birthday added' : 'Add your birthday, month and day only (optional)' },
      { done: !!(w.consents && w.consents.processing), text: 'Privacy choices made' }
    ];
    if (info.status === 'pending') items[0] = { done: false, text: 'Waiting for approval by the Workers’ Directorate' };
    if (w.registrationStatus === 'info_needed') {
      items[0] = { done: false, text: 'The Workers’ Directorate needs more information before approving your registration: “' +
        w.infoRequest + '” Please reply to their email.' };
    }
    if (info.status === 'suspended') items[0] = { done: false, text: 'Your worker status is not active. Please contact the Workers’ Directorate.' };
    checklist.innerHTML = items.map(function (i) {
      return '<li class="check-item' + (i.done ? ' is-done' : '') + '">' +
        '<span class="check-mark">' + window.icon(i.done ? 'check' : 'arrow-right') + '</span>' +
        '<span>' + M.esc(i.text) + (i.done ? '<span class="sr-only"> (done)</span>' : '') + '</span></li>';
    }).join('');
  }

  // "Upcoming meetings": the next three this worker is invited to (Step 2.2)
  var meetings = document.getElementById('home-meetings');
  if (meetings && window.EV) {
    var next = window.EV.myEvents('upcoming').slice(0, 3);
    meetings.innerHTML = next.length
      ? next.map(function (e) { return window.EV.meetingHTML(e, false); }).join('')
      : '<li class="empty-state">' + window.icon('calendar-check') + '<p>No upcoming meetings for you yet.</p></li>';
  }

  // Quick-action tiles
  var list = document.getElementById('quick-actions');
  if (list) {
    list.innerHTML = (window.APP.quickActions || [])
      .map(M.findModule)
      .filter(function (m) { return m && M.canSee(m); })
      .map(function (m) {
        return '<li><a class="quick-action" href="' + M.esc(M.hrefFor(m)) + '">' +
          '<span class="quick-icon">' + window.icon(m.icon) + '</span>' +
          '<span>' + M.esc(m.label) + '</span></a></li>';
      }).join('');
  }
})();
