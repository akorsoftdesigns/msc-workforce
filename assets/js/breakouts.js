/* ==========================================================================
   MSC Workforce — breakout groups (Step 4.4), window.BK
   Shared by the Breakout groups page (breakouts.html), Meetings, Check In
   and Reports.
   Within a session, the people who manage the event set up groups that run
   at the same time: a name, an optional room and a number of places. Each
   event says how people join: workers choose (until the session starts; with
   registration on, only those who registered) or the organiser assigns. One
   group per worker per session; a full group takes nobody else. Replying
   "not attending" (or, with registration, anything but "attending") leaves
   the groups still to come.
   Who manages: APP.permissions.manageBreakouts (the same reach as events),
   plus the worker named as the event's organiser. Who sees the lists: they,
   the people who record the event's attendance, and
   APP.permissions.viewAttendanceReports.
   Connected: BK.call() asks the database (event_breakouts, my_breakouts,
   save_breakout_group, delete_breakout_group, set_breakout_choose,
   breakout_candidates, assign_breakout, remove_from_breakout,
   choose_breakout, leave_breakout), which checks every rule.
   Demo: the same functions worked out here from DEMO.breakoutGroups and
   DEMO.breakoutChoices, with the same rules and messages; changes last until
   the page is reloaded.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, M = window.MSCW;
  if (!EV || !WF || !M) return;
  var T = APP.breakouts || {};
  DEMO.breakoutGroups = DEMO.breakoutGroups || [];
  DEMO.breakoutChoices = DEMO.breakoutChoices || [];

  function client() { return window.MSCSave && window.MSCSave.client(); }
  function me() { return (DEMO.currentWorker || {}).id || ''; }
  function noWorker() { return ((APP.meetingNotes || {}).noWorkerRoles || []).indexOf(M.role) !== -1; }

  /* ---- Demo: the database's rules for the fictional data ------------------ */
  function need(ok, message) { if (!ok) throw new Error(message); }
  function eventById(id) { return (DEMO.events || []).filter(function (e) { return e.id === id; })[0] || null; }
  function sessionById(id) {
    var hit = null;
    (DEMO.events || []).some(function (e) {
      return (e.sessions || []).some(function (s) { if (s.id === id) { hit = { event: e, session: s }; return true; } return false; });
    });
    return hit;
  }
  function groupById(id) { return DEMO.breakoutGroups.filter(function (g) { return g.id === id; })[0] || null; }
  function canManage(e) {
    return !!e && (EV.canManage(M.role, e.departmentId, e.teamId, 'manageBreakouts') || (!!e.organiserId && e.organiserId === me() && !noWorker()));
  }
  function canSee(e) {
    return canManage(e) || (!!window.ATT && window.ATT.canRecord(e)) || !!((APP.permissions || {}).viewAttendanceReports || {})[M.role];
  }
  function live(e) { return !!e && e.status === 'scheduled'; }
  function taken(groupId) { return DEMO.breakoutChoices.filter(function (c) { return c.groupId === groupId; }).length; }
  function nameOf(id) { var w = WF.byId(id); return w ? WF.displayName(w) : 'Someone'; }
  function invited(e, workerId) {
    var w = WF.byId(workerId);
    return !!w && (!w.status || w.status === 'active') && (!w.registration || w.registration === 'approved') && EV.isInvited(e, w);
  }
  function choiceOf(sessionId, workerId) {
    return DEMO.breakoutChoices.filter(function (c) { return c.sessionId === sessionId && c.workerId === workerId; })[0] || null;
  }
  function future(iso) { return new Date(iso) > new Date(); }
  var seq = 0;
  function newId(prefix) { seq += 1; return prefix + Date.now().toString(36) + seq; }
  function tidy(v) { return String(v == null ? '' : v).trim().replace(/\s+/g, ' '); }
  function groupsOf(sessionId) {
    return DEMO.breakoutGroups.filter(function (g) { return g.sessionId === sessionId; })
      .sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
  }

  var demo = {
    event_breakouts: function (a) {
      var e = eventById(a.p_event);
      need(e && canSee(e), 'You can’t see the breakout groups for this event.');
      return { eventId: e.id, eventTitle: e.title, status: e.status, published: e.status !== 'draft', canManage: canManage(e),
        choose: !!e.breakoutChoose, registration: !!e.registration,
        sessions: EV.sessions(e).map(function (s) {
          return { id: s.id, title: s.title || '', startsAt: s.startsAt, endsAt: s.endsAt, groups: groupsOf(s.id).map(function (g) {
            return { id: g.id, name: g.name, room: g.room || '', places: g.places, taken: taken(g.id),
              members: DEMO.breakoutChoices.filter(function (c) { return c.groupId === g.id; }).map(function (c) {
                return { id: c.id, workerId: c.workerId, name: nameOf(c.workerId), how: c.how };
              }).sort(function (p, q) { return p.name.localeCompare(q.name); }) };
          }) };
        }) };
    },
    save_breakout_group: function (a) {
      var p = a.p || {}, g = a.p_id ? groupById(a.p_id) : null, hit;
      if (a.p_id) { need(g, 'This group wasn’t found.'); hit = sessionById(g.sessionId); }
      else { hit = sessionById(p.sessionId); need(hit, 'Choose the session the group belongs to.'); }
      var e = hit.event, s = hit.session, name = tidy(p.name), room = tidy(p.room), places = Number(p.places);
      need(canManage(e), 'You can’t manage breakout groups for this event.');
      need(e.status !== 'cancelled', 'This event is cancelled.');
      need(future(s.endsAt), 'This session has already ended.');
      need(name.length >= 2 && name.length <= 80, 'Give the group a name of 2 to 80 characters.');
      need(room.length <= 80, 'Keep the room to 80 characters.');
      need(Number.isInteger(places) && places >= 1 && places <= (T.maxPlaces || 1000), 'Places must be a whole number from 1 to ' + (T.maxPlaces || 1000) + '.');
      need(!DEMO.breakoutGroups.some(function (x) { return x.sessionId === s.id && x.name.toLowerCase() === name.toLowerCase() && x.id !== a.p_id; }),
        'This session already has a group with that name.');
      if (g) {
        need(places >= taken(g.id), taken(g.id) + ' people are already in this group. Move some first.');
        g.name = name; g.room = room; g.places = places;
        return g.id;
      }
      var id = newId('bg');
      DEMO.breakoutGroups.push({ id: id, sessionId: s.id, name: name, room: room, places: places });
      return id;
    },
    delete_breakout_group: function (a) {
      var g = groupById(a.p_id), hit = g && sessionById(g.sessionId);
      need(g && canManage(hit.event), 'This group wasn’t found.');
      need(!taken(g.id), 'Move or remove the people in this group first.');
      DEMO.breakoutGroups = DEMO.breakoutGroups.filter(function (x) { return x.id !== g.id; });
    },
    set_breakout_choose: function (a) {
      var e = eventById(a.p_event);
      need(canManage(e), 'You can’t manage breakout groups for this event.');
      e.breakoutChoose = !!a.p_choose;
    },
    breakout_candidates: function (a) {
      var hit = sessionById(a.p_session);
      need(hit && canManage(hit.event), 'You can’t manage breakout groups for this event.');
      var e = hit.event;
      return WF.allWorkers().filter(function (w) {
        return invited(e, w.id) && EV.replyOf(e, w.id) !== 'not_attending' && !choiceOf(a.p_session, w.id);
      }).map(function (w) {
        var d = WF.department(w.departmentId);
        return { workerId: w.id, name: WF.displayName(w), department: d ? d.name : '', reply: EV.replyOf(e, w.id) };
      }).sort(function (p, q) { return ((q.reply === 'attending') - (p.reply === 'attending')) || p.name.localeCompare(q.name); });
    },
    assign_breakout: function (a) {
      var g = groupById(a.p_group), hit = g && sessionById(g.sessionId);
      need(g && canManage(hit.event), 'You can’t manage breakout groups for this event.');
      need(live(hit.event), 'This event isn’t published, or it’s cancelled.');
      need(future(hit.session.endsAt), 'This session has already ended.');
      need(invited(hit.event, a.p_worker), 'This worker isn’t invited to this event.');
      var cur = choiceOf(g.sessionId, a.p_worker);
      need(!cur || cur.groupId !== g.id, 'They’re already in this group.');
      need(taken(g.id) < g.places, 'This group is full.');
      if (cur) { cur.groupId = g.id; cur.how = 'assigned'; return cur.id; }
      var id = newId('bc');
      DEMO.breakoutChoices.push({ id: id, groupId: g.id, sessionId: g.sessionId, workerId: a.p_worker, how: 'assigned' });
      return id;
    },
    remove_from_breakout: function (a) {
      var c = DEMO.breakoutChoices.filter(function (x) { return x.id === a.p_choice; })[0], hit = c && sessionById(c.sessionId);
      need(c && canManage(hit.event), 'You can’t manage breakout groups for this event.');
      need(future(hit.session.endsAt), 'This session has already ended.');
      DEMO.breakoutChoices = DEMO.breakoutChoices.filter(function (x) { return x.id !== c.id; });
    },
    my_breakouts: function () {
      need(me() && !noWorker(), 'Only workers have breakout groups.');
      var out = [];
      (DEMO.events || []).forEach(function (e) {
        if (!live(e) || !invited(e, me())) return;
        EV.sessions(e).forEach(function (s) {
          var groups = groupsOf(s.id);
          if (!groups.length || !future(s.endsAt)) return;
          var c = choiceOf(s.id, me()), reply = EV.replyOf(e, me());
          out.push({ eventId: e.id, eventTitle: e.title, sessionId: s.id, sessionTitle: s.title || '', startsAt: s.startsAt, endsAt: s.endsAt,
            open: future(s.startsAt), choose: !!e.breakoutChoose, registration: !!e.registration, attending: reply === 'attending', reply: reply,
            myGroupId: c ? c.groupId : null, how: c ? c.how : null,
            groups: groups.map(function (g) { return { id: g.id, name: g.name, room: g.room || '', places: g.places, taken: taken(g.id) }; }) });
        });
      });
      return out.sort(function (p, q) { return p.startsAt < q.startsAt ? -1 : p.startsAt > q.startsAt ? 1 : p.eventTitle.localeCompare(q.eventTitle); });
    },
    choose_breakout: function (a) {
      need(me() && !noWorker(), 'Only workers can choose a group.');
      var g = groupById(a.p_group), hit = g && sessionById(g.sessionId);
      need(g && live(hit.event) && invited(hit.event, me()), 'This group wasn’t found.');
      var e = hit.event, reply = EV.replyOf(e, me());
      need(e.breakoutChoose, 'The organiser assigns the groups for this event.');
      need(future(hit.session.startsAt), 'This session has started, so groups can’t change.');
      need(!e.registration || reply === 'attending', 'Register for the event first, then choose your group.');
      need(reply !== 'not_attending', 'You’ve said you’re not attending. Change your reply first.');
      var cur = choiceOf(g.sessionId, me());
      need(!cur || cur.groupId !== g.id, 'You’re already in this group.');
      need(!cur || cur.how === 'chosen', 'The organiser put you in your group. Ask them if you need to change it.');
      need(taken(g.id) < g.places, 'This group is full. Please choose another.');
      if (cur) { cur.groupId = g.id; return cur.id; }
      var id = newId('bc');
      DEMO.breakoutChoices.push({ id: id, groupId: g.id, sessionId: g.sessionId, workerId: me(), how: 'chosen' });
      return id;
    },
    leave_breakout: function (a) {
      var c = choiceOf(a.p_session, me()), hit = sessionById(a.p_session);
      need(me() && c, 'You aren’t in a group for this session.');
      need(c.how === 'chosen', 'The organiser put you in your group. Ask them if you need to change it.');
      need(future(hit.session.startsAt), 'This session has started, so groups can’t change.');
      DEMO.breakoutChoices = DEMO.breakoutChoices.filter(function (x) { return x.id !== c.id; });
    }
  };

  /** The demo's copy of the database's trigger: stopping attending frees the places */
  function afterReply(eventId, workerId, response) {
    var e = eventById(eventId);
    if (!e || !(response === 'not_attending' || (response !== 'attending' && e.registration))) return;
    var later = EV.sessions(e).filter(function (s) { return future(s.startsAt); }).map(function (s) { return s.id; });
    DEMO.breakoutChoices = DEMO.breakoutChoices.filter(function (c) { return !(c.workerId === workerId && later.indexOf(c.sessionId) !== -1); });
  }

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

  /* ---- Words -------------------------------------------------------------- */
  /** "Track A: Leadership, Room 2" */
  function groupText(g) { return g.name + (g.room ? ', ' + g.room : ''); }
  /** "2 of 30 places taken" */
  function placesText(g) { return g.taken + ' of ' + g.places + (g.places === 1 ? ' place' : ' places') + ' taken'; }
  /** "Day 1 afternoon · Sat, 23 Jan 2027, 14:00–16:00" */
  function sessionText(s) { return (s.sessionTitle || s.title ? (s.sessionTitle || s.title) + ' · ' : '') + EV.day(s.startsAt) + ', ' + EV.time(s.startsAt) + '–' + EV.time(s.endsAt); }
  /** { workerId: group } for one session of event_breakouts' answer */
  function groupMap(session) {
    var out = {};
    ((session && session.groups) || []).forEach(function (g) { g.members.forEach(function (m) { out[m.workerId] = g; }); });
    return out;
  }

  window.BK = {
    call: call, afterReply: afterReply, noWorker: noWorker,
    groupText: groupText, placesText: placesText, sessionText: sessionText, groupMap: groupMap
  };
})();
