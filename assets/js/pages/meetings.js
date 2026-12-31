/* ==========================================================================
   MSC Workforce — Meetings (meetings.html), Steps 2.2 and 2.4
   "My meetings and events": the events the signed-in worker is invited to,
   with their reply (attending, maybe, not attending, or registering).
   Demo: worked out from the fictional data (events.js, isInvited).
   Connected: the database sends only these events (and the events a leader
   manages, which are left out here unless they're invited too).
   Step 4.4: a meeting with breakout groups shows my group for each session,
   or a link to choose one (breakouts.html).
   Step 4.5: a meeting with a meal shows my meal for each session, or a link
   to choose one before choices close (meals.html).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV;
  if (!M || !EV || M.denied) return;
  var showSel = document.getElementById('m-show');
  var list = document.getElementById('meeting-list');
  var count = document.getElementById('meeting-count');

  var EMPTY = {
    upcoming: 'No upcoming meetings or events for you. When you’re invited to one, it appears here.',
    past: 'No past meetings or events yet.',
    cancelled: 'None of your meetings or events has been cancelled.'
  };

  if (EV.seesAll()) {   // the Directorate: every department's meetings
    document.querySelector('.page-head .lead').textContent = 'Every meeting and event, from every department.';
    document.getElementById('meeting-list-title').textContent = 'All meetings and events';
    EMPTY = { upcoming: 'No upcoming meetings or events yet.', past: 'No past meetings or events yet.', cancelled: 'No meeting or event has been cancelled.' };
  }

  function render() {
    var which = showSel.value, events = EV.myEvents(which);
    count.textContent = events.length ? events.length + (events.length === 1 ? ' meeting or event' : ' meetings and events') : '';
    list.innerHTML = events.length
      ? events.map(function (e) { return EV.meetingHTML(e, true); }).join('')
      : '<li class="empty-state">' + window.icon('calendar-check') + '<p>' + M.esc(EMPTY[which]) + '</p></li>';
    if (which === 'upcoming') { showGroups(); showMeals(); }
  }
  /* ---- Breakout groups (Step 4.4): one line per session that has groups ----- */
  var groups = null;
  function groupLine(x) {
    var g = (x.groups || []).filter(function (y) { return y.id === x.myGroupId; })[0];
    var when = (x.sessionTitle ? x.sessionTitle : EV.day(x.startsAt)) + ': ';
    var text = g ? when + window.BK.groupText(g)
      : x.choose && x.open && x.reply !== 'not_attending' ? when + 'choose your breakout group'
      : when + 'breakout group to be assigned';
    return '<a class="btn-link meeting-group-link" href="breakouts.html#s-' + encodeURIComponent(x.sessionId) + '">' + window.icon('layers') + ' ' + M.esc(text) + '</a>';
  }
  function drawGroups() {
    (groups || []).forEach(function (x) {
      var li = list.querySelector('li[data-event="' + x.eventId + '"] .meeting-body');
      if (li) li.insertAdjacentHTML('beforeend', groupLine(x));
    });
  }
  function showGroups(fresh) {
    if (!window.BK || window.BK.noWorker()) return;
    if (groups && !fresh) { drawGroups(); return; }
    window.BK.call('my_breakouts').then(function (rows) { groups = rows || []; if (showSel.value === 'upcoming') { list.querySelectorAll('.meeting-group-link').forEach(function (a) { a.remove(); }); drawGroups(); } }, function () { groups = []; });
  }
  /* ---- Meals (Step 4.5): one line per session that offers a meal ------------ */
  var meals = null;
  function mealLine(x) {
    var o = window.ML.myOption(x), when = (x.sessionTitle ? x.sessionTitle : EV.day(x.startsAt)) + ' meal: ';
    var text = o ? when + o.name
      : x.open && x.reply !== 'not_attending' ? when + 'choose by ' + window.ML.closesText(x.closesAt)
      : when + 'none chosen';
    return '<a class="btn-link meeting-meal-link" href="meals.html#s-' + encodeURIComponent(x.sessionId) + '">' + window.icon('utensils') + ' ' + M.esc(text) + '</a>';
  }
  function drawMeals() {
    (meals || []).forEach(function (x) {
      var li = list.querySelector('li[data-event="' + x.eventId + '"] .meeting-body');
      if (li) li.insertAdjacentHTML('beforeend', mealLine(x));
    });
  }
  function showMeals() {
    if (!window.ML || window.ML.noWorker()) return;
    if (meals) { drawMeals(); return; }
    window.ML.call('my_meals').then(function (rows) { meals = rows || []; if (showSel.value === 'upcoming') { list.querySelectorAll('.meeting-meal-link').forEach(function (a) { a.remove(); }); drawMeals(); } }, function () { meals = []; });
  }
  showSel.addEventListener('change', render);

  /* ---- Replying (Step 2.4) ----------------------------------------------------
     The worker's own reply only. Connected: the database checks it
     (respond_to_event: invited, not started, places and deadline) and says
     how many places are taken. Demo: the same rules, worked out here. */
  var Save = window.MSCSave, UI = window.MSCAdmin, DEMO = window.DEMO, R = (window.APP.events || {}).replies || {};
  list.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-reply]');
    if (!b || b.disabled || b.getAttribute('aria-pressed') === 'true') return;
    var parts = b.getAttribute('data-reply').split('|'), response = parts[0];
    var e = DEMO.events.filter(function (x) { return x.id === parts[1]; })[0];
    if (!e) return;
    var problem = EV.replyProblem(e, response);
    if (problem) { UI.toast(problem); return; }
    var me = (DEMO.currentWorker || {}).id;
    var done = Save.save(function (db) {
      return db.rpc('respond_to_event', { p_event: e.id, p_response: response });
    }, function (data) {
      DEMO.eventResponses = (DEMO.eventResponses || []).filter(function (x) { return !(x.eventId === e.id && x.workerId === me); });
      DEMO.eventResponses.push({ eventId: e.id, workerId: me, response: response });
      if (!Save.client() && window.BK) window.BK.afterReply(e.id, me, response);   // the demo's copy of the database's rule (Step 4.4)
      if (!Save.client() && window.ML) window.ML.afterReply(e.id, me, response);   // the same for meals (Step 4.5)
      groups = null; meals = null;
      if (data && typeof data.taken === 'number') e.taken = data.taken;
      render();
      // Keep the keyboard where it was
      var again = list.querySelector('[data-reply="' + response + '|' + e.id + '"]');
      if (again) again.focus();
      UI.toast('Reply saved: ' + (response === 'attending' && e.registration ? R.registered : R[response]) + Save.note + '.');
    });
    if (done && done.catch) done.catch(function (err) { UI.toast(err.message); });
  });
  render();

  // "Check in by location" (Step 5.3): shown only while a session is open for it
  if (window.LC) window.LC.card(document.querySelector('[data-location-card]'));
})();
