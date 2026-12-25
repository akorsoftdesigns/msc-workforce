/* ==========================================================================
   MSC Workforce — agenda, minutes and action items (Step 3.4), window.MN
   Shared by the Agenda and minutes page (meeting-notes.html) and Home.
   Who may write: whoever can manage the event (APP.permissions.manageEvents)
   and the minute-taker they name. Who may read: writers, and the people
   invited to the event once it is published. Draft minutes are only for
   writers; action items show with published minutes, and the person
   responsible always sees their own. Someone given an action item can also
   read that meeting's agenda and published minutes.
   Connected: the database applies these rules (meeting_notes,
   my_action_items); the demo works them out here from DEMO.meetingNotes and
   DEMO.actionItems.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, M = window.MSCW;
  if (!EV || !WF || !M) return;
  var T = APP.meetingNotes || {}, A = T.actions || {};
  DEMO.meetingNotes = DEMO.meetingNotes || {};
  DEMO.actionItems = DEMO.actionItems || [];

  /** Today in the church's time zone, 'YYYY-MM-DD' */
  function today() { return EV.fromISO(new Date().toISOString()).date; }
  function me() { return (DEMO.currentWorker || {}).id || ''; }
  /** Demo: a role without a worker record (the IT Administrator) sees no notes */
  function noWorker() { return (T.noWorkerRoles || []).indexOf(M.role) !== -1; }
  function nameOf(id) { var w = EV.workerById(id); return w ? WF.displayName(w) : ''; }
  function eventById(id) { return (DEMO.events || []).filter(function (e) { return e.id === id; })[0] || null; }
  function isOverdue(a) { return a.status === 'open' && !!a.dueOn && a.dueOn < today(); }

  /** Demo: the same shape as the database's meeting_notes(), or null with no access */
  function demoNotes(eventId) {
    var e = eventById(eventId);
    if (!e || noWorker()) return null;
    var n = DEMO.meetingNotes[eventId] || {}, mine = me();
    var canManage = EV.canManage(M.role, e.departmentId, e.teamId);
    var writer = canManage || (!!n.minuteTakerId && n.minuteTakerId === mine);
    var given = DEMO.actionItems.some(function (a) { return a.eventId === eventId && a.assigneeId === mine && a.status !== 'dropped'; });
    if (!writer && !(e.status !== 'draft' && (EV.invitedToMe(e) || given))) return null;
    var published = !!(n.minutes && n.minutes.status === 'published');
    return {
      eventId: e.id, title: e.title, status: e.status, startsAt: (EV.firstStart(e) || new Date()).toISOString(),
      canWrite: writer, canManage: canManage, agenda: n.agenda || '',
      minuteTaker: n.minuteTakerId ? { id: n.minuteTakerId, name: nameOf(n.minuteTakerId) } : null,
      minutes: writer || published ? { body: (n.minutes || {}).body || '', status: (n.minutes || {}).status || 'draft',
        publishedAt: (n.minutes || {}).publishedAt || '' } : null,
      actions: DEMO.actionItems.filter(function (a) {
        return a.eventId === eventId && (writer || published || a.assigneeId === mine);
      }).map(function (a) {
        return { id: a.id, description: a.description, assigneeId: a.assigneeId, assignee: nameOf(a.assigneeId),
          dueOn: a.dueOn || null, status: a.status, overdue: isOverdue(a), mine: a.assigneeId === mine };
      }).sort(order)
    };
  }
  /** Open first, then by due date (none last) */
  function order(a, b) {
    return ((b.status === 'open') - (a.status === 'open')) || ((a.dueOn || '9999') < (b.dueOn || '9999') ? -1 : (a.dueOn || '9999') > (b.dueOn || '9999') ? 1 : 0);
  }

  /** One meeting's notes: a Promise of the notes, rejected with a friendly error */
  function load(eventId) {
    var db = window.MSCSave && window.MSCSave.client();
    if (!db) {
      var n = demoNotes(eventId);
      return n ? Promise.resolve(n) : Promise.reject(new Error('You don’t have access to this meeting’s notes.'));
    }
    return db.rpc('meeting_notes', { p_event: eventId }).then(function (r) {
      if (r.error) throw new Error(r.error.message || 'These notes couldn’t be loaded.');
      return r.data;
    });
  }

  /** The signed-in worker's own action items (not dropped), open first */
  function mine() {
    if (window.MSCSave && window.MSCSave.client()) return (DEMO.myActionItems || []).slice();
    var who = me();
    if (noWorker()) return [];
    return DEMO.actionItems.filter(function (a) { return a.assigneeId === who && a.status !== 'dropped'; }).map(function (a) {
      var e = eventById(a.eventId) || {};
      return { id: a.id, eventId: a.eventId, eventTitle: e.title || '', description: a.description, dueOn: a.dueOn || null,
        status: a.status, overdue: isOverdue(a) };
    }).sort(order);
  }

  /** "Due 5 Jan 2027", or '' */
  function dueText(dueOn) {
    if (!dueOn) return '';
    return 'Due ' + EV.day(EV.toISO(dueOn, '12:00'));
  }
  /** The status pill(s); overdue is said in words, not colour alone */
  function statusHTML(a) {
    var esc = M.esc;
    if (a.overdue) return '<span class="status-pill status-suspended">' + esc(A.overdue || 'Overdue') + '</span>';
    var cls = { open: 'status-pending', done: 'status-active', dropped: '' }[a.status] || '';
    return '<span class="status-pill ' + cls + '">' + esc(A[a.status] || a.status) + '</span>';
  }
  /** Text with its line breaks and blank-line paragraphs kept */
  function textHTML(text) {
    var esc = M.esc;
    return String(text || '').split(/\n\s*\n/).map(function (p) {
      return '<p>' + esc(p.trim()).split('\n').join('<br>') + '</p>';
    }).join('');
  }

  window.MN = {
    today: today, load: load, mine: mine, demoNotes: demoNotes, isOverdue: isOverdue, order: order,
    dueText: dueText, statusHTML: statusHTML, textHTML: textHTML, nameOf: nameOf, eventById: eventById
  };
})();
