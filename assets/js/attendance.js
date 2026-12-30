/* ==========================================================================
   MSC Workforce — attendance statuses (Step 2.6), shared by My Attendance
   and the Attendance page.

   In the live app the database works out every status (private.attendance_status)
   and checks who may excuse or confirm. This file only:
     - shows a status as words with an icon (APP.attendance.statuses), and
     - repeats the database's rules for the fictional demo data.
   Demo simplification: a worker's status today is used for past sessions
   (the database uses their status at the time of each session).
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, M = window.MSCW;
  if (!APP || !EV || !WF || !M) return;
  var esc = M.esc, icon = window.icon;
  var CFG = APP.attendance || {}, ST = CFG.statuses || {};
  var SET = (APP.events && APP.events.checkin) || {};
  var LATE = SET.lateMinutes == null ? 15 : SET.lateMinutes;
  var me = DEMO.currentWorker || {};
  DEMO.attendance = DEMO.attendance || [];
  DEMO.attendanceMarks = DEMO.attendanceMarks || [];
  DEMO.attendanceCorrections = DEMO.attendanceCorrections || [];

  /* ---- Showing a status ----------------------------------------------------- */
  function info(s) { return ST[s] || { label: String(s || '').replace(/_/g, ' '), icon: 'help', tone: 'muted' }; }
  /** A status as a pill: icon + words (colour is only extra) */
  function pill(s) {
    var i = info(s);
    return '<span class="att-pill tone-' + esc(i.tone) + '">' + icon(i.icon) + '<span>' + esc(i.label) + '</span></span>';
  }
  /** { status: count } for a list of rows with .status */
  function counts(rows) {
    var out = {};
    rows.forEach(function (r) { out[r.status] = (out[r.status] || 0) + 1; });
    return out;
  }
  /** Attended / counted, leaving out excused, not applicable and not-yet-known sessions */
  function rate(rows) {
    var attended = CFG.attended || ['present', 'late', 'left_early'];
    var skip = CFG.notCounted || ['pending_verification', 'not_applicable', 'awaiting', 'excused'];
    var counted = rows.filter(function (r) { return skip.indexOf(r.status) === -1; });
    var yes = counted.filter(function (r) { return attended.indexOf(r.status) !== -1; }).length;
    return { attended: yes, counted: counted.length, percent: counted.length ? Math.round(100 * yes / counted.length) : null };
  }

  /* ---- Demo: the database's rules for the fictional data -------------------- */
  function sessionById(id) {
    var hit = null;
    (DEMO.events || []).some(function (e) {
      return (e.sessions || []).some(function (s) { if (s.id === id) { hit = { event: e, session: s }; return true; } return false; });
    });
    return hit;
  }
  function record(sid, wid) { return DEMO.attendance.filter(function (a) { return a.sessionId === sid && a.workerId === wid; })[0] || null; }
  function markOf(sid, wid) { return DEMO.attendanceMarks.filter(function (a) { return a.sessionId === sid && a.workerId === wid; })[0] || null; }
  function lateOf(e) { return e.checkin && e.checkin.lateMinutes != null ? e.checkin.lateMinutes : LATE; }
  function expected(e, s, w) {
    if (!w || w.registration && w.registration !== 'approved') return false;
    return EV.isInvited(e, w);
  }
  /** Same order as the database: check-in, then a mark, then expected or not, then time */
  function statusOf(e, s, w, at) {
    var r = record(s.id, w.id), late = lateOf(e) * 60000;
    var start = new Date(s.startsAt).getTime(), end = new Date(s.endsAt).getTime();
    if (r) {
      if (new Date(r.checkInAt).getTime() > start + late) return 'late';
      if (e.checkin && e.checkin.checkout && r.checkOutAt && new Date(r.checkOutAt).getTime() < end - late) return 'left_early';
      return 'present';
    }
    var m = markOf(s.id, w.id);
    if (m) return m.status;
    if (!expected(e, s, w)) return 'not_applicable';
    if ((at || new Date()).getTime() <= end) return 'awaiting';
    return e.format === 'virtual' || e.format === 'hybrid' ? 'pending_verification' : 'absent';
  }
  function canRecord(e) {
    var role = M.role;
    if (role === 'attendance_officer' || role === 'directorate') return true;
    return EV.canManage(role, e.departmentId, e.teamId) || (!!e.organiserId && e.organiserId === me.id);
  }
  /** Directorate: anyone. Head of department: members of their department. Organisers: anyone at their event. */
  function canExcuse(e, w) {
    var role = M.role;
    if (role === 'directorate') return true;
    if (role === 'dept_head' && w && (w.departmentId === (me.leads || me.departmentId) || (w.secondaryDepartments || []).indexOf((me.leads || me.departmentId)) !== -1)) return true;
    if (role === 'attendance_officer') return false;
    return EV.canManage(role, e.departmentId, e.teamId) || (!!e.organiserId && e.organiserId === me.id);
  }
  function canView(e, w) { return canRecord(e) || canExcuse(e, w); }
  function card(w) {
    var d = WF.department(w.departmentId);
    return { workerId: w.id, name: WF.displayName(w), department: d ? d.name : '', regNo: w.regNo || '' };
  }
  function nameOf(id) { var w = EV.workerById(id); return w ? WF.displayName(w) : 'This person'; }

  /** Demo version of public.mark_attendance: same checks and messages */
  function mark(sid, wid, status, reason) {
    var hit = sessionById(sid), w = EV.workerById(wid), nm = nameOf(wid);
    if (!hit || !w) throw new Error('This session wasn’t found.');
    var e = hit.event, s = hit.session;
    if (['excused', 'present', 'not_applicable'].indexOf(status) === -1) throw new Error('Choose excused, present or not applicable.');
    if (status === 'excused' && !canExcuse(e, w)) throw new Error('You don’t have permission to excuse this person.');
    if (status === 'present' && !canRecord(e)) throw new Error('You don’t have permission to confirm attendance at this event.');
    if (status === 'not_applicable' && !canRecord(e) && !canExcuse(e, w)) throw new Error('You don’t have permission to change this person’s attendance.');
    reason = String(reason || '').trim();
    if (reason.length < 3 || reason.length > 300) throw new Error('Give a reason (3 to 300 characters).');
    if (record(sid, wid)) throw new Error(nm + ' is checked in to this session. To change that, use Correct on the Check In page.');
    if (!expected(e, s, w)) throw new Error(nm + ' wasn’t expected at this session.');
    if (status === 'present' && Date.now() < new Date(s.startsAt).getTime()) throw new Error('Attendance can be confirmed once the session has started.');
    var old = statusOf(e, s, w), m = markOf(sid, wid);
    if (m && m.status === status) throw new Error(nm + ' is already marked ' + info(status).label.toLowerCase() + '.');
    if (m) { m.status = status; m.reason = reason; m.markedBy = me.id; m.markedAt = new Date().toISOString(); }
    else DEMO.attendanceMarks.push({ sessionId: sid, workerId: wid, status: status, reason: reason, markedBy: me.id, markedAt: new Date().toISOString() });
    DEMO.attendanceCorrections.push({ sessionId: sid, workerId: wid, action: 'mark', before: { status: old }, after: { status: status }, reason: reason, correctedBy: me.id, correctedAt: new Date().toISOString() });
    return statusOf(e, s, w);
  }
  /** Demo version of public.clear_attendance_mark */
  function clearMark(sid, wid, reason) {
    var hit = sessionById(sid), w = EV.workerById(wid), m = markOf(sid, wid);
    if (!hit || !w) throw new Error('This session wasn’t found.');
    if (!m) throw new Error(nameOf(wid) + ' has no mark to remove.');
    var e = hit.event;
    var ok = m.status === 'excused' ? canExcuse(e, w) : m.status === 'present' ? canRecord(e) : (canRecord(e) || canExcuse(e, w));
    if (!ok) throw new Error('You don’t have permission to change this person’s attendance.');
    reason = String(reason || '').trim();
    if (reason.length < 3 || reason.length > 300) throw new Error('Give a reason (3 to 300 characters).');
    DEMO.attendanceMarks.splice(DEMO.attendanceMarks.indexOf(m), 1);
    var now = statusOf(e, hit.session, w);
    DEMO.attendanceCorrections.push({ sessionId: sid, workerId: wid, action: 'unmark', before: { status: m.status }, after: { status: now }, reason: reason, correctedBy: me.id, correctedAt: new Date().toISOString() });
    return now;
  }

  window.ATT = {
    info: info, pill: pill, counts: counts, rate: rate,
    sessionById: sessionById, record: record, markOf: markOf, lateOf: lateOf, expected: expected,
    statusOf: statusOf, canRecord: canRecord, canExcuse: canExcuse, canView: canView,
    card: card, nameOf: nameOf, mark: mark, clearMark: clearMark
  };
})();
