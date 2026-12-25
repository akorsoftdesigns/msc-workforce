/* ==========================================================================
   MSC Workforce — meal selection (Step 4.5), window.ML
   Shared by the Meals page (meals.html) and Meetings.
   For a session, the people who manage the event set a fixed list of meal
   options (one can be the "no meal" choice) and when choices close (without
   a closing time, choices close when the session starts). Workers invited to
   the event choose one option per session, and can change or clear it until
   choices close; with registration on, only those who registered. There is
   no free-text dietary note. Replying "not attending" (or, with
   registration, anything but "attending") clears the choices still to come.
   Who manages and sees the catering list: APP.permissions.manageMeals (the
   same reach as events), plus the worker named as the event's organiser.
   Connected: ML.call() asks the database (event_meals, save_meal_option,
   delete_meal_option, set_meal_deadline, my_meals, choose_meal, clear_meal),
   which checks every rule.
   Demo: the same functions worked out here from DEMO.mealOptions,
   DEMO.mealDeadlines and DEMO.mealChoices, with the same rules and messages;
   changes last until the page is reloaded.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, M = window.MSCW;
  if (!EV || !WF || !M) return;
  DEMO.mealOptions = DEMO.mealOptions || [];
  DEMO.mealDeadlines = DEMO.mealDeadlines || {};
  DEMO.mealChoices = DEMO.mealChoices || [];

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
  function optionById(id) { return DEMO.mealOptions.filter(function (o) { return o.id === id; })[0] || null; }
  function canManage(e) {
    return !!e && (EV.canManage(M.role, e.departmentId, e.teamId, 'manageMeals') || (!!e.organiserId && e.organiserId === me() && !noWorker()));
  }
  function live(e) { return !!e && e.status === 'scheduled'; }
  function nameOf(id) { var w = WF.byId(id); return w ? WF.displayName(w) : 'Someone'; }
  function deptOf(id) { var w = WF.byId(id), d = w && WF.department(w.departmentId); return d ? d.name : ''; }
  function invited(e, workerId) {
    var w = WF.byId(workerId);
    return !!w && (!w.status || w.status === 'active') && (!w.registration || w.registration === 'approved') && EV.isInvited(e, w);
  }
  function choiceOf(sessionId, workerId) {
    return DEMO.mealChoices.filter(function (c) { return c.sessionId === sessionId && c.workerId === workerId; })[0] || null;
  }
  function future(iso) { return new Date(iso) > new Date(); }
  function closesAt(s) { return DEMO.mealDeadlines[s.id] || s.startsAt; }
  var seq = 0;
  function newId(prefix) { seq += 1; return prefix + Date.now().toString(36) + seq; }
  function tidy(v) { return String(v == null ? '' : v).trim().replace(/\s+/g, ' '); }
  function optionsOf(sessionId) {
    return DEMO.mealOptions.filter(function (o) { return o.sessionId === sessionId; })
      .sort(function (a, b) { return (a.noMeal - b.noMeal) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
  }
  function byName(p, q) { return p.name.localeCompare(q.name); }

  var demo = {
    event_meals: function (a) {
      var e = eventById(a.p_event);
      need(e && canManage(e), 'You can’t manage meals for this event.');
      return { eventId: e.id, eventTitle: e.title, status: e.status, published: e.status !== 'draft', registration: !!e.registration,
        sessions: EV.sessions(e).map(function (s) {
          var opts = optionsOf(s.id), mine = DEMO.mealChoices.filter(function (c) { return c.sessionId === s.id; });
          return { id: s.id, title: s.title || '', startsAt: s.startsAt, endsAt: s.endsAt,
            closesAt: closesAt(s), deadlineSet: !!DEMO.mealDeadlines[s.id], open: future(closesAt(s)),
            options: opts.map(function (o) {
              return { id: o.id, name: o.name, noMeal: !!o.noMeal, count: mine.filter(function (c) { return c.optionId === o.id; }).length };
            }),
            choices: mine.map(function (c) { return { workerId: c.workerId, name: nameOf(c.workerId), department: deptOf(c.workerId), optionId: c.optionId }; }).sort(byName),
            waiting: !opts.length ? [] : (DEMO.eventResponses || []).filter(function (r) {
              return r.eventId === e.id && r.response === 'attending' && invited(e, r.workerId) && !choiceOf(s.id, r.workerId);
            }).map(function (r) { return { workerId: r.workerId, name: nameOf(r.workerId), department: deptOf(r.workerId) }; }).sort(byName) };
        }) };
    },
    save_meal_option: function (a) {
      var p = a.p || {}, o = a.p_id ? optionById(a.p_id) : null, hit;
      if (a.p_id) { need(o, 'This meal option wasn’t found.'); hit = sessionById(o.sessionId); }
      else { hit = sessionById(p.sessionId); need(hit, 'Choose the session the meal is for.'); }
      var e = hit.event, s = hit.session, name = tidy(p.name), none = !!p.noMeal;
      need(canManage(e), 'You can’t manage meals for this event.');
      need(e.status !== 'cancelled', 'This event is cancelled.');
      need(future(s.endsAt), 'This session has already ended.');
      need(name.length >= 2 && name.length <= 80, 'Name the meal in 2 to 80 characters.');
      need(!DEMO.mealOptions.some(function (x) { return x.sessionId === s.id && x.name.toLowerCase() === name.toLowerCase() && x.id !== a.p_id; }),
        'This session already has a meal with that name.');
      need(!none || !DEMO.mealOptions.some(function (x) { return x.sessionId === s.id && x.noMeal && x.id !== a.p_id; }),
        'This session already has a “no meal” choice.');
      if (o) { o.name = name; o.noMeal = none; return o.id; }
      var id = newId('mo');
      DEMO.mealOptions.push({ id: id, sessionId: s.id, name: name, noMeal: none });
      return id;
    },
    delete_meal_option: function (a) {
      var o = optionById(a.p_id), hit = o && sessionById(o.sessionId);
      need(o && canManage(hit.event), 'This meal option wasn’t found.');
      var n = DEMO.mealChoices.filter(function (c) { return c.optionId === o.id; }).length;
      need(!n, n + (n === 1 ? ' person has' : ' people have') + ' chosen this meal. Rename it instead, or ask them to choose again first.');
      DEMO.mealOptions = DEMO.mealOptions.filter(function (x) { return x.id !== o.id; });
    },
    set_meal_deadline: function (a) {
      var hit = sessionById(a.p_session);
      need(hit && canManage(hit.event), 'You can’t manage meals for this event.');
      need(future(hit.session.endsAt), 'This session has already ended.');
      if (!a.p_closes) { delete DEMO.mealDeadlines[hit.session.id]; return; }
      need(new Date(a.p_closes) <= new Date(hit.session.startsAt), 'Choices must close by the time the session starts.');
      DEMO.mealDeadlines[hit.session.id] = a.p_closes;
    },
    my_meals: function () {
      need(me() && !noWorker(), 'Only workers choose meals.');
      var out = [];
      (DEMO.events || []).forEach(function (e) {
        if (!live(e) || !invited(e, me())) return;
        EV.sessions(e).forEach(function (s) {
          var opts = optionsOf(s.id);
          if (!opts.length || !future(s.endsAt)) return;
          var c = choiceOf(s.id, me()), reply = EV.replyOf(e, me());
          out.push({ eventId: e.id, eventTitle: e.title, sessionId: s.id, sessionTitle: s.title || '', startsAt: s.startsAt, endsAt: s.endsAt,
            closesAt: closesAt(s), open: future(closesAt(s)), registration: !!e.registration, attending: reply === 'attending', reply: reply,
            myOptionId: c ? c.optionId : null,
            options: opts.map(function (o) { return { id: o.id, name: o.name, noMeal: !!o.noMeal }; }) });
        });
      });
      return out.sort(function (p, q) { return p.startsAt < q.startsAt ? -1 : p.startsAt > q.startsAt ? 1 : p.eventTitle.localeCompare(q.eventTitle); });
    },
    choose_meal: function (a) {
      need(me() && !noWorker(), 'Only workers choose meals.');
      var o = optionById(a.p_option), hit = o && sessionById(o.sessionId);
      need(o && live(hit.event) && invited(hit.event, me()), 'This meal wasn’t found.');
      var e = hit.event, reply = EV.replyOf(e, me());
      need(future(closesAt(hit.session)), 'Meal choices for this session have closed.');
      need(!e.registration || reply === 'attending', 'Register for the event first, then choose your meal.');
      need(reply !== 'not_attending', 'You’ve said you’re not attending. Change your reply first.');
      var cur = choiceOf(o.sessionId, me());
      if (cur) { cur.optionId = o.id; return cur.id; }
      var id = newId('mc');
      DEMO.mealChoices.push({ id: id, optionId: o.id, sessionId: o.sessionId, workerId: me() });
      return id;
    },
    clear_meal: function (a) {
      var c = choiceOf(a.p_session, me()), hit = sessionById(a.p_session);
      need(me() && c, 'You haven’t chosen a meal for this session.');
      need(future(closesAt(hit.session)), 'Meal choices for this session have closed.');
      DEMO.mealChoices = DEMO.mealChoices.filter(function (x) { return x.id !== c.id; });
    }
  };

  /** The demo's copy of the database's trigger: stopping attending clears the meals still to come */
  function afterReply(eventId, workerId, response) {
    var e = eventById(eventId);
    if (!e || !(response === 'not_attending' || (response !== 'attending' && e.registration))) return;
    var later = EV.sessions(e).filter(function (s) { return future(s.startsAt); }).map(function (s) { return s.id; });
    DEMO.mealChoices = DEMO.mealChoices.filter(function (c) { return !(c.workerId === workerId && later.indexOf(c.sessionId) !== -1); });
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
  /** "Wed, 20 Jan 2027, 18:00" */
  function closesText(iso) { return EV.day(iso) + ', ' + EV.time(iso); }
  /** The option a worker chose, from one of my_meals' rows */
  function myOption(x) { return (x.options || []).filter(function (o) { return o.id === x.myOptionId; })[0] || null; }

  window.ML = { call: call, afterReply: afterReply, noWorker: noWorker, closesText: closesText, myOption: myOption };
})();
