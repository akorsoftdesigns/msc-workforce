/* ==========================================================================
   MSC Workforce — duty schedules (Step 3.5), window.DU
   Shared by Duty rosters (duties.html, for leaders) and My Schedule
   (schedule.html, for every worker).
   A roster belongs to one session of a published event and one department
   or team. It lists duty positions ("Camera 2"), how many people each needs
   and who is on duty. Leaders build rosters for their own group
   (APP.permissions.manageDuties); workers see their own duties once a roster
   is published, confirm them or ask to swap. A swap happens only when a
   leader approves it and chooses who takes the duty.
   Connected: DU.call() asks the database (manage_rosters, roster_detail,
   my_duties, save_roster, assign_duty, respond_duty, decide_swap …), which
   checks every rule, writes the audit log and sends the notifications.
   Demo: the same functions are worked out here from DEMO.dutyRosters, with
   the same rules and messages; changes stay until the page is reloaded.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, M = window.MSCW;
  if (!EV || !WF || !M) return;
  var T = APP.duties || {}, S = T.statuses || {};
  DEMO.dutyRosters = DEMO.dutyRosters || [];

  function client() { return window.MSCSave && window.MSCSave.client(); }
  function me() { return (DEMO.currentWorker || {}).id || ''; }
  /** Roles shown without a worker record (the IT Administrator) have no duties */
  function noWorker() { return ((APP.meetingNotes || {}).noWorkerRoles || []).indexOf(M.role) !== -1; }
  /** Are workers allowed to ask for swaps? (Settings: duty_swaps) */
  function swapsAllowed() {
    var s = (DEMO.settings || {}).duty_swaps;
    return client() ? s !== false : T.swaps !== false;
  }

  /* ---- Demo: the same answers as the database ---------------------------- */
  function fail(message) { throw new Error(message); }
  function need(ok, message) { if (!ok) fail(message); }
  function sessionById(id) {
    var found = null;
    (DEMO.events || []).forEach(function (e) {
      (e.sessions || []).forEach(function (s) { if (s.id === id) found = found || { event: e, session: s }; });
    });
    return found;
  }
  function rosterById(id) { return DEMO.dutyRosters.filter(function (r) { return r.id === id; })[0] || null; }
  function canBuild(r) { return EV.canManage(M.role, r.departmentId, r.teamId, 'manageDuties'); }
  function isOpen(r) { var x = sessionById(r.sessionId); return !!x && new Date(x.session.startsAt) > new Date(); }
  function live(p) { return p.status !== 'swapped'; }
  function allPeople(r) { return r.positions.reduce(function (a, p) { return a.concat(p.people); }, []); }
  function find(assignmentId) {
    var out = null;
    DEMO.dutyRosters.forEach(function (r) {
      r.positions.forEach(function (p) { p.people.forEach(function (a) { if (a.id === assignmentId) out = out || { roster: r, position: p, person: a }; }); });
    });
    return out;
  }
  function groupOf(r) { return EV.groupName({ departmentId: r.departmentId, teamId: r.teamId }); }
  function nameOf(id) { var w = WF.byId(id); return w ? WF.displayName(w) : 'Someone'; }
  /** Is this worker in the roster's department (primary or secondary) and, for a team roster, the team? */
  function isMember(r, w) {
    if (!w) return false;
    var inDept = w.departmentId === r.departmentId || (w.secondaryDepartments || []).indexOf(r.departmentId) !== -1;
    if (!inDept) return false;
    if (!r.teamId) return true;
    var t = EV.team(r.teamId);
    return !!t && w.departmentId === t.department.id && w.team === t.team.name;
  }
  function canServe(w) { return !!w && !w.mergedInto && (!w.registration || w.registration === 'approved') && (w.status === 'active' || w.status === 'on_leave'); }
  /** The warnings for one person on duty: on leave, not active, on duty elsewhere at the same time */
  function warnings(r, a) {
    var w = WF.byId(a.workerId), x = sessionById(r.sessionId), out = [];
    if (w && w.status === 'on_leave') out.push('On leave');
    if (w && w.status !== 'active' && w.status !== 'on_leave') out.push('Not an active worker');
    if (!x) return out;
    var s0 = new Date(x.session.startsAt), e0 = new Date(x.session.endsAt);
    DEMO.dutyRosters.forEach(function (r2) {
      var y = sessionById(r2.sessionId);
      if (!y || !(new Date(y.session.startsAt) < e0 && new Date(y.session.endsAt) > s0)) return;
      r2.positions.forEach(function (p2) {
        p2.people.forEach(function (b) {
          if (b !== a && b.workerId === a.workerId && live(b)) out.push('Also on duty at the same time: ' + p2.name + ', ' + groupOf(r2));
        });
      });
    });
    return out;
  }
  function present(sessionId, workerId) {
    return (DEMO.attendance || []).some(function (x) { return x.sessionId === sessionId && x.workerId === workerId && !!x.checkInAt; });
  }
  function summary(r) {
    var x = sessionById(r.sessionId) || { event: {}, session: {} }, people = allPeople(r);
    return { id: r.id, sessionId: r.sessionId, eventId: x.event.id, eventTitle: x.event.title, sessionTitle: x.session.title || '',
      startsAt: x.session.startsAt, endsAt: x.session.endsAt, departmentId: r.departmentId, teamId: r.teamId || null,
      group: groupOf(r), status: r.status, notes: r.notes || '',
      needed: r.positions.reduce(function (n, p) { return n + p.needed; }, 0),
      filled: people.filter(live).length,
      confirmed: people.filter(function (a) { return a.status === 'confirmed'; }).length,
      swapRequests: people.filter(function (a) { return a.status === 'swap_requested'; }).length };
  }
  function changeable(r) { need(r && canBuild(r), 'You can’t change this roster.'); need(isOpen(r), 'This session has already started, so its roster can’t change.'); }
  var seq = 0;
  function newId(prefix) { seq += 1; return prefix + Date.now().toString(36) + seq; }

  var demo = {
    manage_rosters: function () {
      var since = Date.now() - 7 * 86400000;
      return DEMO.dutyRosters.filter(function (r) {
        var x = sessionById(r.sessionId);
        return canBuild(r) && x && new Date(x.session.endsAt).getTime() >= since;
      }).map(summary).sort(function (a, b) { return a.startsAt < b.startsAt ? -1 : 1; });
    },
    roster_detail: function (a) {
      var r = rosterById(a.p_roster);
      need(r && canBuild(r), 'You don’t have access to this roster.');
      var out = summary(r);
      out.open = isOpen(r);
      out.swapsAllowed = swapsAllowed();
      out.positions = r.positions.slice().sort(function (p, q) { return p.sort - q.sort; }).map(function (p) {
        return { id: p.id, name: p.name, needed: p.needed, sort: p.sort, people: p.people.slice().sort(function (x, y) { return live(y) - live(x); }).map(function (b) {
          return { id: b.id, workerId: b.workerId, name: nameOf(b.workerId), status: b.status, swapReason: b.swapReason || '',
            decisionNote: b.decisionNote || '', warnings: warnings(r, b), present: present(r.sessionId, b.workerId) };
        }) };
      });
      return out;
    },
    my_duties: function () {
      var who = me(), out = [];
      if (!who || noWorker()) return out;
      DEMO.dutyRosters.forEach(function (r) {
        if (r.status !== 'published') return;
        var x = sessionById(r.sessionId);
        if (!x) return;
        r.positions.forEach(function (p) {
          p.people.forEach(function (b) {
            if (b.workerId !== who) return;
            out.push({ id: b.id, rosterId: r.id, positionName: p.name, group: groupOf(r), eventId: x.event.id, eventTitle: x.event.title,
              sessionTitle: x.session.title || '', startsAt: x.session.startsAt, endsAt: x.session.endsAt, location: x.event.location || '',
              status: b.status, swapReason: b.swapReason || '', decisionNote: b.decisionNote || '',
              present: present(r.sessionId, who), open: new Date(x.session.startsAt) > new Date() });
          });
        });
      });
      return out.sort(function (a, b) { return a.startsAt < b.startsAt ? -1 : 1; });
    },
    save_roster: function (a) {
      var p = a.p || {}, notes = String(p.notes || '').trim();
      need(notes.length <= 1000, 'Keep the notes to 1,000 characters.');
      if (a.p_id) {
        var old = rosterById(a.p_id);
        need(old && canBuild(old), 'You can’t change this roster.');
        old.notes = notes;
        return old.id;
      }
      var team = p.teamId ? EV.team(p.teamId) : null, dept = team ? team.department.id : p.departmentId;
      var r = { id: newId('dr'), sessionId: p.sessionId, departmentId: dept, teamId: team ? team.team.id : '', notes: notes, status: 'draft', positions: [] };
      need(dept && WF.department(dept), 'Choose a department or team.');
      need(canBuild(r), 'You can’t build rosters for this group.');
      var x = sessionById(p.sessionId);
      need(x && x.event.status !== 'draft' && x.event.status !== 'cancelled', 'Choose a session of a published event.');
      need(new Date(x.session.startsAt) > new Date(), 'This session has already started. Choose one that hasn’t.');
      need(!DEMO.dutyRosters.some(function (o) { return o.sessionId === r.sessionId && o.departmentId === dept && (o.teamId || '') === r.teamId; }),
        'This group already has a roster for that session.');
      DEMO.dutyRosters.push(r);
      return r.id;
    },
    delete_roster: function (a) {
      var r = rosterById(a.p_id);
      need(r && canBuild(r), 'You can’t change this roster.');
      need(r.status === 'draft', 'Only a draft roster can be deleted. People on a published roster have already been told.');
      DEMO.dutyRosters.splice(DEMO.dutyRosters.indexOf(r), 1);
    },
    save_duty_position: function (a) {
      var r = a.p_id ? DEMO.dutyRosters.filter(function (o) { return o.positions.some(function (p) { return p.id === a.p_id; }); })[0] : rosterById(a.p_roster);
      changeable(r);
      var name = String(a.p_name || '').trim(), n = Number(a.p_needed);
      need(name.length >= 2 && name.length <= 80, 'Name the position in 2 to 80 characters.');
      need(n >= 1 && n <= 50 && Math.floor(n) === n, 'Choose between 1 and 50 people.');
      need(!r.positions.some(function (p) { return p.id !== a.p_id && p.name.toLowerCase() === name.toLowerCase(); }), 'This roster already has a position with that name.');
      if (!a.p_id) {
        var pos = { id: newId('dp'), name: name, needed: n, sort: r.positions.length, people: [] };
        r.positions.push(pos);
        return pos.id;
      }
      var p = r.positions.filter(function (q) { return q.id === a.p_id; })[0], filled = p.people.filter(live).length;
      need(n >= filled, 'Already ' + filled + ' people are on this position. Remove some first.');
      p.name = name; p.needed = n;
      return p.id;
    },
    delete_duty_position: function (a) {
      var r = DEMO.dutyRosters.filter(function (o) { return o.positions.some(function (p) { return p.id === a.p_id; }); })[0];
      changeable(r);
      r.positions = r.positions.filter(function (p) { return p.id !== a.p_id; });
    },
    assign_duty: function (a) {
      var r = DEMO.dutyRosters.filter(function (o) { return o.positions.some(function (p) { return p.id === a.p_position; }); })[0];
      changeable(r);
      var pos = r.positions.filter(function (p) { return p.id === a.p_position; })[0], w = WF.byId(a.p_worker);
      need(canServe(w), 'Only active workers (or workers on leave) can be put on duty.');
      need(isMember(r, w), r.teamId ? 'Choose someone in this team.' : 'Choose someone in this department.');
      need(!allPeople(r).some(function (b) { return b.workerId === w.id && live(b); }), 'This person already has a position on this roster.');
      need(pos.people.filter(live).length < pos.needed, 'This position is full. Raise the number needed first.');
      var b = { id: newId('da'), workerId: w.id, status: 'assigned', swapReason: '', decisionNote: '' };
      pos.people.push(b);
      return { id: b.id, warnings: warnings(r, b) };
    },
    unassign_duty: function (a) {
      var f = find(a.p_assignment);
      changeable(f && f.roster);
      need(f.person.status !== 'swapped', 'A swapped duty is kept as a record.');
      f.position.people.splice(f.position.people.indexOf(f.person), 1);
    },
    publish_roster: function (a) {
      var r = rosterById(a.p_roster);
      need(r && canBuild(r), 'You can’t change this roster.');
      need(r.status === 'draft', 'This roster is already published.');
      need(isOpen(r), 'This session has already started.');
      need(allPeople(r).length > 0, 'Put at least one person on duty before publishing.');
      r.status = 'published';
      r.publishedAt = new Date().toISOString();
      return allPeople(r).filter(live).length;
    },
    respond_duty: function (a) {
      var f = find(a.p_assignment), why = String(a.p_reason || '').trim();
      need(f && f.roster.status === 'published' && f.person.workerId === me() && !noWorker(), 'This duty wasn’t found.');
      var b = f.person;
      need(b.status !== 'swapped', 'This duty has already been swapped.');
      need(isOpen(f.roster), 'This duty has already started.');
      if (a.p_action === 'confirm') {
        need(b.status !== 'confirmed', 'You’ve already confirmed this duty.');
        b.status = 'confirmed'; b.swapReason = '';
      } else if (a.p_action === 'swap') {
        need(swapsAllowed(), 'Swap requests are turned off. Speak to your leader.');
        need(b.status !== 'swap_requested', 'You’ve already asked to swap this duty.');
        need(why.length >= 3 && why.length <= 300, 'Give a short reason (3 to 300 characters).');
        b.status = 'swap_requested'; b.swapReason = why; b.decisionNote = '';
      } else {
        need(b.status === 'swap_requested', 'There’s no swap request to cancel.');
        b.status = 'assigned'; b.swapReason = '';
      }
    },
    decide_swap: function (a) {
      var f = find(a.p_assignment), note = String(a.p_note || '').trim();
      need(f && canBuild(f.roster), 'You can’t change this roster.');
      need(f.person.status === 'swap_requested', 'There’s no swap request on this duty.');
      need(isOpen(f.roster), 'This duty has already started.');
      need(note.length <= 300, 'Keep the note to 300 characters.');
      if (!a.p_approve) { f.person.status = 'assigned'; f.person.decisionNote = note; return { id: f.person.id, warnings: [] }; }
      need(a.p_replacement && a.p_replacement !== f.person.workerId, 'Choose who takes this duty.');
      var before = f.person.status;
      f.person.status = 'swapped';
      try {
        var res = demo.assign_duty({ p_position: f.position.id, p_worker: a.p_replacement });
      } catch (err) { f.person.status = before; throw err; }   // nothing changes when the replacement is refused
      f.person.decisionNote = note; f.person.replacedBy = res.id;
      return res;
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

  /** The signed-in worker's published duties (connected: the database's rows, put into the demo shape) */
  function mine() {
    if (!client()) return call('my_duties');
    return call('my_duties').then(function (rows) {
      return (rows || []).map(function (d) {
        return { id: d.id, rosterId: d.roster_id, positionName: d.position_name, group: d.duty_group, eventId: d.event_id,
          eventTitle: d.event_title, sessionTitle: d.session_title || '', startsAt: d.starts_at, endsAt: d.ends_at,
          location: d.location || '', status: d.status, swapReason: d.swap_reason || '', decisionNote: d.decision_note || '',
          present: !!d.present, open: !!d.open };
      });
    });
  }

  /* ---- Words and small pieces of page ------------------------------------- */
  /** "Sunday service · Sun, 27 Dec 2026, 08:00", with the session's own title if it has one */
  function sessionText(x) {
    return x.eventTitle + (x.sessionTitle ? ', ' + x.sessionTitle : '') + ' · ' + EV.day(x.startsAt) + ', ' + EV.time(x.startsAt);
  }
  /** The status pill; the word is always shown, never colour alone */
  function statusHTML(status) {
    var cls = { assigned: 'status-pending', confirmed: 'status-active', swap_requested: 'status-suspended', swapped: '' }[status] || '';
    return '<span class="status-pill ' + cls + '">' + M.esc(S[status] || status) + '</span>';
  }
  function rosterStatusHTML(status) {
    return '<span class="status-pill ' + (status === 'published' ? 'status-active' : 'status-pending') + '">' + M.esc((T.rosters || {})[status] || status) + '</span>';
  }
  /** Sessions a new roster can be for: upcoming sessions of published, not cancelled events */
  function sessionChoices() {
    var now = new Date(), out = [];
    (DEMO.events || []).forEach(function (e) {
      if (e.status === 'draft' || e.status === 'cancelled') return;
      (e.sessions || []).forEach(function (s) {
        if (new Date(s.startsAt) > now) out.push({ value: s.id, startsAt: s.startsAt,
          label: sessionText({ eventTitle: e.title, sessionTitle: s.title, startsAt: s.startsAt }) });
      });
    });
    return out.sort(function (a, b) { return a.startsAt < b.startsAt ? -1 : 1; });
  }
  /** People who can be put on a roster's position, with a word about on leave */
  function memberChoices(roster) {
    var r = { departmentId: roster.departmentId, teamId: roster.teamId || '' }, taken = {};
    (roster.positions || []).forEach(function (p) { p.people.forEach(function (b) { if (b.status !== 'swapped') taken[b.workerId] = true; }); });
    return WF.allWorkers().filter(function (w) { return canServe(w) && isMember(r, w) && !taken[w.id]; })
      .map(function (w) { return { value: w.id, label: WF.displayName(w) + (w.status === 'on_leave' ? ' (on leave)' : '') }; })
      .sort(function (a, b) { return a.label.localeCompare(b.label); });
  }

  window.DU = {
    call: call, mine: mine, swapsAllowed: swapsAllowed, noWorker: noWorker,
    sessionText: sessionText, statusHTML: statusHTML, rosterStatusHTML: rosterStatusHTML,
    sessionChoices: sessionChoices, memberChoices: memberChoices
  };
})();
