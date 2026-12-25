/* ==========================================================================
   MSC Workforce — volunteer opportunities (Step 4.1), window.VO
   Shared by the Volunteer page (volunteer.html), Home ("Volunteers needed")
   and My Schedule.
   On an event, the people who manage it list volunteer slots: a title, how
   many people, and when (within a day of one of its sessions). Any active
   worker invited to a published event can apply, once per slot, with an
   optional note. The organiser accepts or declines; a slot never takes more
   accepted people than it needs. A clash (on duty, or on another slot, at the
   same time) is a warning, not a refusal. Volunteering is not department
   membership and changes no worker figures.
   Who manages: APP.permissions.manageVolunteers (the same reach as events),
   plus the worker named as the event's organiser.
   Connected: VO.call() asks the database (volunteer_board, my_volunteering,
   manage_volunteer_events, event_volunteers, save_volunteer_opportunity,
   apply_to_volunteer, withdraw_volunteer, decide_volunteer …), which checks
   every rule, writes the audit log and sends the notifications.
   Demo: the same functions are worked out here from DEMO.volunteerSlots, with
   the same rules and messages; changes stay until the page is reloaded.
   Step 4.2 adds helpers from outside the church (slot.externals): a name and
   one contact, added by a manager who confirms the person agreed. They fill a
   place, are seen only by the event's managers, and are deleted
   APP.volunteers.externalDays (live: the external_volunteer_days setting)
   after the event's last day (add_external_volunteer,
   remove_external_volunteer).
   Step 4.3: the event's Volunteers report (volunteer_report): for each slot,
   needed, accepted and present, and hours served. Workers count as present
   from the Phase 2 check-in (present, late or left early); outside helpers
   are marked present by hand (mark_external_present). After the set days an
   outside helper's name and contact are cleared, not the row, so the
   figures stay.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, M = window.MSCW;
  if (!EV || !WF || !M) return;
  var T = APP.volunteers || {}, S = T.statuses || {};
  DEMO.volunteerSlots = DEMO.volunteerSlots || [];

  function client() { return window.MSCSave && window.MSCSave.client(); }
  function me() { return (DEMO.currentWorker || {}).id || ''; }
  /** Roles shown without a worker record (the IT Administrator) don't volunteer */
  function noWorker() { return ((APP.meetingNotes || {}).noWorkerRoles || []).indexOf(M.role) !== -1; }
  /** Settings switches: may accepted volunteers withdraw themselves? Show the Home card? */
  function setting(key, demoValue) {
    var s = (DEMO.settings || {})[key];
    return client() ? s !== false : demoValue !== false;
  }
  function withdrawAllowed() { return setting('volunteer_withdraw', T.withdraw); }
  function homeCard() { return setting('volunteers_home', T.homeCard); }

  /* ---- Demo: the same answers as the database ---------------------------- */
  function need(ok, message) { if (!ok) throw new Error(message); }
  function eventById(id) { return (DEMO.events || []).filter(function (e) { return e.id === id; })[0] || null; }
  function sessionOf(slot) {
    var e = eventById(slot.eventId);
    return e && (e.sessions || []).filter(function (s) { return s.id === slot.sessionId; })[0];
  }
  function slotById(id) { return DEMO.volunteerSlots.filter(function (o) { return o.id === id; })[0] || null; }
  function find(applicationId) {
    var out = null;
    DEMO.volunteerSlots.forEach(function (o) {
      o.applications.forEach(function (a) { if (a.id === applicationId) out = out || { slot: o, app: a }; });
    });
    return out;
  }
  /** May the signed-in person manage this event's volunteers? */
  function canManage(e) {
    return !!e && (EV.canManage(M.role, e.departmentId, e.teamId, 'manageVolunteers') || (!!e.organiserId && e.organiserId === me() && !noWorker()));
  }
  function live(e) { return !!e && e.status !== 'draft' && e.status !== 'cancelled'; }
  function future(iso) { return new Date(iso) > new Date(); }
  /** Places filled: accepted workers plus helpers from outside the church (Step 4.2) */
  function accepted(o) {
    return o.applications.filter(function (a) { return a.status === 'accepted'; }).length + (o.externals || []).length;
  }
  /** "2027-02-23": the day an outside helper's details are deleted */
  function removeOn(o) {
    var e = eventById(o.eventId), last = EV.sessions(e || { sessions: [] }).map(function (s) { return s.endsAt; }).sort().pop();
    if (!last) return '';
    var d = new Date(EV.fromISO(last).date + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + (T.externalDays || 30));
    return d.toISOString().slice(0, 10);
  }
  /** "phone" or "email", or "" when it is neither (the same rules as the database) */
  function contactKind(c) {
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c)) return 'email';
    var digits = c.replace(/[^0-9]/g, '').length;
    return /^\+?[0-9 ()-]+$/.test(c) && digits >= 7 && digits <= 15 ? 'phone' : '';
  }
  function today() { return EV.fromISO(new Date().toISOString()).date; }
  // The demo clears outside helpers' details once their day has passed, as the database does
  DEMO.volunteerSlots.forEach(function (o) {
    var r = removeOn(o);
    (o.externals || []).forEach(function (x) {
      if (r && r < today() && !x.detailsRemoved) { x.name = null; x.contact = null; x.contactKind = null; x.consentBy = null; x.detailsRemoved = true; }
    });
  });
  /** May the signed-in person mark volunteers present / see the report? (as private.volunteer_marker) */
  function canMark(e) { return canManage(e) || (!!window.ATT && window.ATT.canRecord(e)); }
  function canReport(e) { return canMark(e) || !!((APP.permissions || {}).viewAttendanceReports || {})[M.role]; }
  /** Present at the slot's session: checked in (present, late, left early) */
  function attendanceOf(e, o, workerId) {
    var s = sessionOf(o), w = WF.byId(workerId);
    return window.ATT && s && w ? window.ATT.statusOf(e, s, w) : 'not_applicable';
  }
  function hoursOf(o) { return Math.round((new Date(o.endsAt) - new Date(o.startsAt)) / 36e3) / 100; }
  function current(a) { return a.status !== 'withdrawn'; }
  function nameOf(id) { var w = WF.byId(id); return w ? WF.displayName(w) : 'Someone'; }
  function overlaps(a0, a1, b0, b1) { return new Date(a0) < new Date(b1) && new Date(a1) > new Date(b0); }
  /** On duty (published rosters), or on another slot, at the same time */
  function warnings(workerId, o) {
    var out = [];
    (DEMO.dutyRosters || []).forEach(function (r) {
      if (r.status !== 'published') return;
      var s = null;
      (DEMO.events || []).forEach(function (e) { (e.sessions || []).forEach(function (x) { if (x.id === r.sessionId) s = s || x; }); });
      if (!s || !overlaps(s.startsAt, s.endsAt, o.startsAt, o.endsAt)) return;
      r.positions.forEach(function (p) {
        p.people.forEach(function (b) {
          if (b.workerId === workerId && b.status !== 'swapped') {
            out.push('On duty at the same time: ' + p.name + ', ' + EV.groupName({ departmentId: r.departmentId, teamId: r.teamId }));
          }
        });
      });
    });
    DEMO.volunteerSlots.forEach(function (o2) {
      if (o2 === o || !overlaps(o2.startsAt, o2.endsAt, o.startsAt, o.endsAt)) return;
      o2.applications.forEach(function (a) {
        if (a.workerId === workerId && (a.status === 'applied' || a.status === 'accepted')) {
          out.push('Also volunteering at the same time: ' + o2.title + ', ' + ((eventById(o2.eventId) || {}).title || ''));
        }
      });
    });
    return out;
  }
  function slotBase(o) {
    var e = eventById(o.eventId) || {}, s = sessionOf(o) || {};
    return { id: o.id, eventId: o.eventId, eventTitle: e.title || '', sessionId: o.sessionId, sessionTitle: s.title || '',
      title: o.title, description: o.description || '', needed: o.needed, startsAt: o.startsAt, endsAt: o.endsAt,
      location: e.location || '', status: o.status, accepted: accepted(o) };
  }
  var seq = 0;
  function newId(prefix) { seq += 1; return prefix + Date.now().toString(36) + seq; }
  /** Is this time on the session's day, or the day before or after? */
  function within(s, iso) {
    var day = EV.fromISO(iso).date;
    return EV.dayDiff(EV.fromISO(s.startsAt).date, day) >= -1 && EV.dayDiff(EV.fromISO(s.endsAt).date, day) <= 1;
  }

  var demo = {
    volunteer_board: function () {
      var who = me(), cw = DEMO.currentWorker || {};
      if (!who || noWorker()) return [];
      return DEMO.volunteerSlots.filter(function (o) {
        var e = eventById(o.eventId);
        if (!live(e) || !future(o.endsAt)) return false;
        var mine = o.applications.some(function (a) { return a.workerId === who && current(a); });
        return mine || (o.status === 'open' && future(o.startsAt) && EV.isInvited(e, cw));
      }).map(function (o) {
        var x = slotBase(o), mine = o.applications.filter(function (a) { return a.workerId === who && current(a); })[0];
        x.open = o.status === 'open' && future(o.startsAt);
        x.mine = mine ? { id: mine.id, status: mine.status, note: mine.note || '', decisionNote: mine.decisionNote || '' } : null;
        x.warnings = warnings(who, o);
        return x;
      }).sort(function (a, b) { return a.startsAt < b.startsAt ? -1 : a.startsAt > b.startsAt ? 1 : a.title.localeCompare(b.title); });
    },
    my_volunteering: function () {
      var who = me(), out = [];
      if (!who || noWorker()) return out;
      DEMO.volunteerSlots.forEach(function (o) {
        o.applications.forEach(function (a) {
          if (a.workerId !== who || !current(a)) return;
          var x = slotBase(o), e = eventById(o.eventId) || {};
          out.push({ id: a.id, opportunityId: o.id, title: o.title, eventId: o.eventId, eventTitle: x.eventTitle, sessionTitle: x.sessionTitle,
            startsAt: o.startsAt, endsAt: o.endsAt, location: x.location, status: a.status, note: a.note || '', decisionNote: a.decisionNote || '',
            open: future(o.startsAt), eventCancelled: e.status === 'cancelled' });
        });
      });
      return out.sort(function (a, b) { return a.startsAt < b.startsAt ? -1 : 1; });
    },
    manage_volunteer_events: function () {
      var since = Date.now() - 7 * 86400000;
      return (DEMO.events || []).filter(function (e) {
        return e.status !== 'cancelled' && canManage(e) && (e.sessions || []).some(function (s) { return new Date(s.endsAt).getTime() > since; });
      }).map(function (e) {
        var slots = DEMO.volunteerSlots.filter(function (o) { return o.eventId === e.id; });
        return { id: e.id, title: e.title, status: e.status, published: e.status !== 'draft',
          startsAt: (EV.firstStart(e) || new Date()).toISOString(), slots: slots.length,
          needed: slots.reduce(function (n, o) { return n + o.needed; }, 0),
          accepted: slots.reduce(function (n, o) { return n + accepted(o); }, 0),
          waiting: slots.reduce(function (n, o) { return n + o.applications.filter(function (a) { return a.status === 'applied'; }).length; }, 0) };
      }).sort(function (a, b) { return a.startsAt < b.startsAt ? -1 : 1; });
    },
    event_volunteers: function (a) {
      var e = eventById(a.p_event);
      need(canManage(e), 'You can’t manage volunteers for this event.');
      return { eventId: e.id, eventTitle: e.title, status: e.status, published: e.status !== 'draft', externalDays: T.externalDays || 30,
        sessions: EV.sessions(e).map(function (s) { return { id: s.id, title: s.title || '', startsAt: s.startsAt, endsAt: s.endsAt }; }),
        opportunities: DEMO.volunteerSlots.filter(function (o) { return o.eventId === e.id; }).map(function (o) {
          var x = slotBase(o);
          x.open = future(o.startsAt);
          x.applications = o.applications.filter(current).slice().sort(function (p, q) {
            return ((p.status === 'declined') - (q.status === 'declined')) || (p.appliedAt < q.appliedAt ? -1 : 1);
          }).map(function (p) {
            return { id: p.id, workerId: p.workerId, name: nameOf(p.workerId), note: p.note || '', status: p.status,
              decisionNote: p.decisionNote || '', appliedAt: p.appliedAt, warnings: warnings(p.workerId, o) };
          });
          x.externals = (o.externals || []).map(function (h) {
            return { id: h.id, name: h.name, contact: h.contact, contactKind: h.contactKind,
              consentBy: h.consentBy ? nameOf(h.consentBy) : '', addedAt: h.addedAt, removeOn: removeOn(o),
              detailsRemoved: !!h.detailsRemoved, present: !!h.presentAt };
          });
          return x;
        }).sort(function (p, q) { return p.startsAt < q.startsAt ? -1 : p.startsAt > q.startsAt ? 1 : p.title.localeCompare(q.title); }) };
    },
    save_volunteer_opportunity: function (a) {
      var p = a.p || {}, old = a.p_id ? slotById(a.p_id) : null, e, s;
      if (a.p_id) {
        need(old && canManage(eventById(old.eventId)), 'You can’t change this volunteer slot.');
        need(future(old.startsAt), 'This slot has already started, so it can’t change.');
        e = eventById(old.eventId); s = sessionOf(old);
      } else {
        (DEMO.events || []).forEach(function (x) { (x.sessions || []).forEach(function (y) { if (y.id === p.sessionId) { e = e || x; s = s || y; } }); });
        need(s, 'Choose a session of this event.');
        need(canManage(e), 'You can’t manage volunteers for this event.');
      }
      need(e.status !== 'cancelled', 'This event is cancelled.');
      var title = String(p.title || '').trim(), desc = String(p.description || '').trim(), n = Number(p.needed), st = p.status || 'open';
      var from = p.startsAt || (old ? old.startsAt : s.startsAt), to = p.endsAt || (old ? old.endsAt : s.endsAt);
      need(title.length >= 2 && title.length <= 80, 'Name the slot in 2 to 80 characters.');
      need(desc.length <= 500, 'Keep the description to 500 characters.');
      need(Math.floor(n) === n && n >= 1 && n <= 200, 'Choose between 1 and 200 people.');
      need(st === 'open' || st === 'closed', 'Choose open or closed.');
      need(new Date(to) > new Date(from), 'The slot must end after it starts.');
      need(future(from), 'Choose a start time that hasn’t passed.');
      need(within(s, from) && within(s, to), 'Keep the slot within a day of its session.');
      need(!DEMO.volunteerSlots.some(function (o) { return o.sessionId === s.id && o.id !== a.p_id && o.title.toLowerCase() === title.toLowerCase(); }),
        'This session already has a slot with that name.');
      if (!old) {
        var o = { id: newId('vo'), eventId: e.id, sessionId: s.id, title: title, description: desc, needed: n, startsAt: from, endsAt: to, status: st, applications: [] };
        DEMO.volunteerSlots.push(o);
        return o.id;
      }
      need(n >= accepted(old), 'Already ' + accepted(old) + ' people are accepted. Decline some first.');
      Object.assign(old, { title: title, description: desc, needed: n, startsAt: from, endsAt: to, status: st });
      return old.id;
    },
    delete_volunteer_opportunity: function (a) {
      var o = slotById(a.p_id);
      need(o && canManage(eventById(o.eventId)), 'You can’t change this volunteer slot.');
      need(!o.applications.some(function (x) { return x.status === 'applied' || x.status === 'accepted'; }),
        'People have applied to this slot. Close it instead, so they keep their answer.');
      need(!(o.externals || []).length, 'Remove the helpers from outside the church first, or close the slot instead.');
      DEMO.volunteerSlots.splice(DEMO.volunteerSlots.indexOf(o), 1);
    },
    apply_to_volunteer: function (a) {
      var who = me(), o = slotById(a.p_opportunity), e = o && eventById(o.eventId), note = String(a.p_note || '').trim();
      need(who && !noWorker(), 'Only workers can volunteer.');
      need(o && live(e) && EV.isInvited(e, DEMO.currentWorker), 'This volunteer slot wasn’t found.');
      need(o.status === 'open' && future(o.startsAt), 'This slot isn’t taking volunteers any more.');
      need(note.length <= 300, 'Keep the note to 300 characters.');
      need(!o.applications.some(function (x) { return x.workerId === who && current(x); }), 'You’ve already applied for this slot.');
      need(accepted(o) < o.needed, 'This slot is full. Thank you for offering.');
      var x = { id: newId('va'), workerId: who, note: note, status: 'applied', decisionNote: '', appliedAt: new Date().toISOString() };
      o.applications.push(x);
      return { id: x.id, warnings: warnings(who, o) };
    },
    withdraw_volunteer: function (a) {
      var f = find(a.p_application);
      need(f && f.app.workerId === me() && current(f.app) && !noWorker(), 'This application wasn’t found.');
      need(future(f.slot.startsAt), 'This slot has already started.');
      need(f.app.status !== 'declined', 'This application was already declined.');
      need(f.app.status === 'applied' || withdrawAllowed(), 'You’ve been accepted for this slot. To step down, speak to the organiser.');
      f.app.status = 'withdrawn';
    },
    decide_volunteer: function (a) {
      var f = find(a.p_application), note = String(a.p_note || '').trim();
      need(f && canManage(eventById(f.slot.eventId)), 'You can’t decide on this application.');
      need(f.app.status !== 'withdrawn', 'This person has withdrawn.');
      need(future(f.slot.startsAt), 'This slot has already started.');
      need(note.length <= 300, 'Keep the note to 300 characters.');
      if (a.p_accept) {
        need(f.app.status !== 'accepted', 'This person is already accepted.');
        need(accepted(f.slot) < f.slot.needed, 'This slot is full. Raise the number needed first.');
        var w = WF.byId(f.app.workerId);
        need(w && w.status === 'active' && !w.mergedInto, 'Only active workers can be accepted.');
      } else {
        need(f.app.status !== 'declined', 'This application is already declined.');
      }
      f.app.status = a.p_accept ? 'accepted' : 'declined';
      f.app.decisionNote = note;
      return { id: f.app.id, warnings: warnings(f.app.workerId, f.slot) };
    },
    add_external_volunteer: function (a) {
      var o = slotById(a.p_opportunity), p = a.p || {}, e = o && eventById(o.eventId);
      var name = String(p.name || '').trim().replace(/\s+/g, ' '), contact = String(p.contact || '').trim(), kind = contactKind(contact);
      need(o && canManage(e), 'You can’t manage volunteers for this event.');
      need(e.status !== 'cancelled', 'This event is cancelled.');
      need(future(o.startsAt), 'This slot has already started.');
      need(name.length >= 2 && name.length <= 80, 'Enter their name in 2 to 80 characters.');
      need(kind && contact.length <= 120, 'Enter one phone number or one email address.');
      if (kind === 'email') contact = contact.toLowerCase();
      need(p.consent === true, 'Confirm that they agreed to their name and contact being kept for this event.');
      need(accepted(o) < o.needed, 'This slot is full.');
      o.externals = o.externals || [];
      need(!o.externals.some(function (h) { return h.name.toLowerCase() === name.toLowerCase() && h.contact === contact; }), 'This person is already on the slot.');
      var id = newId('xv');
      o.externals.push({ id: id, name: name, contact: contact, contactKind: kind, consentBy: me(), addedAt: new Date().toISOString() });
      return id;
    },
    volunteer_report: function (a) {
      var e = eventById(a.p_event);
      need(e && canReport(e), 'You can’t see the volunteers report for this event.');
      var mark = canMark(e), attended = (APP.attendance || {}).attended || ['present', 'late', 'left_early'];
      return { eventId: e.id, eventTitle: e.title, status: e.status, canMark: mark,
        slots: DEMO.volunteerSlots.filter(function (o) { return o.eventId === e.id; }).map(function (o) {
          var s = sessionOf(o) || {};
          var people = o.applications.filter(function (p) { return p.status === 'accepted'; }).map(function (p) {
            var st = attendanceOf(e, o, p.workerId);
            return { kind: 'worker', id: p.id, workerId: p.workerId, name: nameOf(p.workerId), attendance: st, present: attended.indexOf(st) !== -1 };
          }).sort(function (p, q) { return p.name.localeCompare(q.name); }).concat((o.externals || []).map(function (h) {
            return { kind: 'outside', id: h.id, name: mark ? h.name : null, detailsRemoved: !!h.detailsRemoved, present: !!h.presentAt, presentAt: h.presentAt || null };
          }));
          return { id: o.id, title: o.title, sessionTitle: s.title || '', startsAt: o.startsAt, endsAt: o.endsAt, hours: hoursOf(o),
            needed: o.needed, status: o.status, people: people };
        }).sort(function (p, q) { return p.startsAt < q.startsAt ? -1 : p.startsAt > q.startsAt ? 1 : p.title.localeCompare(q.title); }) };
    },
    mark_external_present: function (a) {
      var o = DEMO.volunteerSlots.filter(function (s) { return (s.externals || []).some(function (h) { return h.id === a.p_id; }); })[0];
      var e = o && eventById(o.eventId), h = o && o.externals.filter(function (x) { return x.id === a.p_id; })[0];
      need(o && canMark(e), 'You can’t record attendance for this event.');
      need(!h.detailsRemoved, 'This helper’s details have been deleted, so their attendance can’t change.');
      need(e.status !== 'cancelled', 'This event is cancelled.');
      need(Date.now() >= new Date(o.startsAt).getTime() - (T.presentEarlyHours || 2) * 3600e3,
        'You can mark helpers present from ' + (T.presentEarlyHours || 2) + ' hours before the slot starts.');
      h.presentAt = a.p_present ? (h.presentAt || new Date().toISOString()) : null;
    },
    remove_external_volunteer: function (a) {
      var o = DEMO.volunteerSlots.filter(function (s) { return (s.externals || []).some(function (h) { return h.id === a.p_id; }); })[0];
      need(o && canManage(eventById(o.eventId)), 'You can’t change this volunteer slot.');
      o.externals = o.externals.filter(function (h) { return h.id !== a.p_id; });
    }
  };

  /** Ask the database (connected) or the demo: a Promise of the answer, rejected with a plain-English Error */
  function call(name, args) {
    var db = client();
    if (!db) {
      try { return Promise.resolve(demo[name](args || {})); } catch (err) { return Promise.reject(err); }
    }
    return db.rpc(name, args || {}).then(function (r) {
      if (r.error) throw new Error(r.error.message || 'That didn’t work. Please try again.');
      return r.data;
    });
  }

  /* ---- Words and small pieces of page ------------------------------------- */
  /** "Sat, 23 Jan 2027, 08:00–10:00" */
  function timeText(x) { return EV.day(x.startsAt) + ', ' + EV.time(x.startsAt) + '–' + EV.time(x.endsAt); }
  /** "First-quarter workers’ workshop, Day 1 morning" */
  function eventText(x) { return x.eventTitle + (x.sessionTitle ? ', ' + x.sessionTitle : ''); }
  /** The status pill; the word is always shown, never colour alone */
  function statusHTML(status) {
    var cls = { applied: 'status-pending', accepted: 'status-active', declined: 'status-suspended', withdrawn: '' }[status] || '';
    return '<span class="status-pill ' + cls + '">' + M.esc(S[status] || status) + '</span>';
  }
  function slotStatusHTML(x) {
    if (x.status === 'closed') return '<span class="status-pill">' + M.esc((T.slots || {}).closed || 'Closed') + '</span>';
    if (x.accepted >= x.needed) return '<span class="status-pill status-active">' + window.icon('check') + ' Full</span>';
    return '';
  }
  /** "1 of 3 places filled" */
  function placesText(x) { return x.accepted + ' of ' + x.needed + (x.needed === 1 ? ' place' : ' places') + ' filled'; }
  /** Accepted volunteering still to come, for My Schedule */
  function upcomingAccepted() {
    return call('my_volunteering').then(function (list) {
      return (list || []).filter(function (v) { return v.status === 'accepted' && v.open && !v.eventCancelled; });
    });
  }

  window.VO = {
    contactKind: contactKind,
    call: call, noWorker: noWorker, withdrawAllowed: withdrawAllowed, homeCard: homeCard,
    timeText: timeText, eventText: eventText, statusHTML: statusHTML, slotStatusHTML: slotStatusHTML, placesText: placesText,
    upcomingAccepted: upcomingAccepted, canReport: canReport
  };
})();
