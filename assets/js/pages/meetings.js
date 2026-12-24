/* ==========================================================================
   MSC Workforce — Meetings (meetings.html), Steps 2.2 and 2.4
   "My meetings and events": the events the signed-in worker is invited to,
   with their reply (attending, maybe, not attending, or registering).
   Demo: worked out from the fictional data (events.js, isInvited).
   Connected: the database sends only these events (and the events a leader
   manages, which are left out here unless they're invited too).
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

  function render() {
    var which = showSel.value, events = EV.myEvents(which);
    count.textContent = events.length ? events.length + (events.length === 1 ? ' meeting or event' : ' meetings and events') : '';
    list.innerHTML = events.length
      ? events.map(function (e) { return EV.meetingHTML(e, true); }).join('')
      : '<li class="empty-state">' + window.icon('calendar-check') + '<p>' + M.esc(EMPTY[which]) + '</p></li>';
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
})();
