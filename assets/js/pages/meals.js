/* ==========================================================================
   MSC Workforce — Meals (meals.html), Step 4.5
   meals.html       Every worker: the event sessions they're invited to that
                    offer a meal. They choose one option, change it or clear
                    it until choices close. With registration on, they
                    register first (under Meetings).
   meals.html?e=ID  One event, for the people who manage it: for each
                    session, the meal options (one can be the "no meal"
                    choice), when choices close, and the catering list: the
                    number for each option, who chose what, and who is coming
                    but hasn't chosen. The list can be printed (recorded in
                    the export log first).
   No free-text dietary note is collected (Phase 4, decision 4).
   Every change goes through ML.call (meals.js): the database checks it in
   the live app; the demo applies the same rules in memory.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, ML = window.ML, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !EV || !ML || M.denied) return;
  var APP = window.APP, esc = M.esc, icon = window.icon, T = APP.meals || {};
  var $ = function (id) { return document.getElementById(id); };
  var eventId = new URLSearchParams(location.search).get('e') || '';
  var mine = [], event = null;
  var note = function () { return (Save && Save.note) || ''; };

  function problem(text) {
    $('ml-problem').hidden = !text;
    $('ml-problem').textContent = text || '';
  }
  function refocus(selector, fallback) {
    setTimeout(function () { (document.querySelector(selector) || $(fallback) || $('main')).focus(); }, 60);
  }
  function future(iso) { return new Date(iso) > new Date(); }
  function people(n) { return n + (n === 1 ? ' person' : ' people'); }
  function sessionWhen(s) { return EV.day(s.startsAt) + ', ' + EV.time(s.startsAt) + '–' + EV.time(s.endsAt); }

  /* ---- Every worker ---------------------------------------------------------- */
  function canChoose(x) { return x.open && x.reply !== 'not_attending' && (!x.registration || x.attending); }
  function mineSessionHTML(x) {
    var chosen = ML.myOption(x), body = '';
    if (chosen) {
      body += '<p class="bk-yours">' + icon('check-circle') + ' <span>Your meal: <strong>' + esc(chosen.name) + '</strong></span></p>';
    }
    if (canChoose(x)) {
      body += '<form class="ml-choose" data-session="' + esc(x.sessionId) + '"><fieldset><legend class="label">' +
        (chosen ? 'Change your meal' : 'Choose your meal') + '</legend>' +
        x.options.map(function (o) {
          return '<label class="check"><input type="radio" name="m-' + esc(x.sessionId) + '" value="' + esc(o.id) + '"' +
            (o.id === x.myOptionId ? ' checked' : '') + '><span><span class="check-title">' + esc(o.name) + '</span></span></label>';
        }).join('') + '</fieldset>' +
        '<p class="hint">Choices close ' + esc(ML.closesText(x.closesAt)) + '.</p><div class="row-actions">' +
        '<button class="btn btn-primary btn-sm" type="submit">' + icon('check') + ' Save my choice</button>' +
        (chosen ? '<button class="btn btn-outline btn-sm" type="button" data-clear="' + esc(x.sessionId) + '">Clear my choice</button>' : '') +
        '</div></form>';
    } else {
      var why = !x.open ? (chosen ? 'Choices have closed.' : 'Choices have closed, and you didn’t choose a meal. Speak to the organiser if you need one.')
        : x.reply === 'not_attending' ? 'You’ve said you’re not attending, so there’s no meal to choose.'
        : 'Register for this event first, then come back to choose your meal.';
      body += '<p class="hint">' + esc(why) + (x.open && x.reply !== 'not_attending' && x.registration && !x.attending
        ? ' <a href="meetings.html">Go to Meetings</a>' : '') + '</p>';
      if (!chosen) body += '<ul class="bk-glist" role="list">' + x.options.map(function (o) { return '<li>' + esc(o.name) + '</li>'; }).join('') + '</ul>';
    }
    return '<div class="bk-session" id="s-' + esc(x.sessionId) + '" tabindex="-1"><h3 class="bk-session-title">' +
      esc((x.sessionTitle ? x.sessionTitle + ' · ' : '') + sessionWhen(x)) + '</h3>' + body + '</div>';
  }
  function renderMine() {
    var byEvent = [], seen = {};
    mine.forEach(function (x) {
      if (!seen[x.eventId]) { seen[x.eventId] = { id: x.eventId, title: x.eventTitle, list: [] }; byEvent.push(seen[x.eventId]); }
      seen[x.eventId].list.push(x);
    });
    $('ml-mine').innerHTML = byEvent.length ? byEvent.map(function (e) {
      return '<section class="card page-section" aria-labelledby="me-' + esc(e.id) + '"><h2 class="card-title" id="me-' + esc(e.id) + '">' + esc(e.title) + '</h2>' +
        e.list.map(mineSessionHTML).join('') + '</section>';
    }).join('') : '<section class="card page-section"><div class="empty-state">' + icon('utensils') +
      '<p>None of your upcoming meetings or events offers a meal to choose.</p></div></section>';
  }
  function loadMine() {
    $('ml-mine-view').hidden = false;
    if (ML.noWorker()) { problem('Your account has no worker record, so there are no meals to choose.'); $('ml-mine-view').hidden = true; return Promise.resolve(); }
    return ML.call('my_meals').then(function (list) { mine = list || []; renderMine(); }, function (err) { problem(err.message); });
  }
  $('ml-mine').addEventListener('submit', function (ev) {
    var form = ev.target.closest('form.ml-choose');
    if (!form) return;
    ev.preventDefault();
    var sid = form.getAttribute('data-session'), x = mine.filter(function (m) { return m.sessionId === sid; })[0];
    var pick = form.querySelector('input[type="radio"]:checked');
    if (!pick) { UI.toast('Choose a meal first.'); return; }
    if (pick.value === x.myOptionId) { UI.toast('That’s already your choice.'); return; }
    var o = x.options.filter(function (y) { return y.id === pick.value; })[0];
    ML.call('choose_meal', { p_option: o.id }).then(loadMine).then(function () {
      refocus('#s-' + sid, 'ml-mine');
      UI.toast('Saved: ' + o.name + note() + '.');
    }, function (err) { UI.toast(err.message); loadMine(); });
  });
  $('ml-mine').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-clear]');
    if (!b) return;
    var sid = b.getAttribute('data-clear');
    ML.call('clear_meal', { p_session: sid }).then(loadMine).then(function () {
      refocus('#s-' + sid, 'ml-mine'); UI.toast('Your meal choice is cleared' + note() + '.');
    }, function (err) { UI.toast(err.message); });
  });

  /* ---- One event, for the people who manage it ----------------------------------- */
  function optionRow(s, o, open) {
    var name = '<span class="sr-only">: ' + esc(o.name) + '</span>';
    return '<tr><th scope="row">' + esc(o.name) + (o.noMeal && !/^no meal$/i.test(o.name) ? ' <span class="pill status-pill">No meal</span>' : '') + '</th>' +
      '<td>' + o.count + '</td>' +
      '<td class="ml-actions no-print">' + (open ? '<button class="event-act" type="button" data-act="edit|' + esc(o.id) + '">' + icon('pencil') + 'Edit' + name + '</button>' +
        (o.count ? '' : ' <button class="event-act" type="button" data-act="delete|' + esc(o.id) + '">' + icon('trash') + 'Delete' + name + '</button>') : '') + '</td></tr>';
  }
  function cateringHTML(s) {
    if (!s.options.length) return '';
    var meals = s.options.filter(function (o) { return !o.noMeal; }).reduce(function (n, o) { return n + o.count; }, 0);
    var byOption = s.options.map(function (o) {
      var names = s.choices.filter(function (c) { return c.optionId === o.id; });
      return '<div class="ml-names"><h4 class="ml-names-title">' + esc(o.name) + ' <span class="hint">(' + names.length + ')</span></h4>' +
        (names.length ? '<ul class="ml-name-list" role="list">' + names.map(function (c) {
          return '<li>' + esc(c.name) + (c.department ? ' <span class="hint">· ' + esc(c.department) + '</span>' : '') + '</li>';
        }).join('') + '</ul>' : '<p class="hint">Nobody yet.</p>') + '</div>';
    }).join('');
    var waiting = s.waiting.length
      ? '<div class="ml-names"><h4 class="ml-names-title">Coming, but no meal chosen <span class="hint">(' + s.waiting.length + ')</span></h4>' +
        '<ul class="ml-name-list" role="list">' + s.waiting.map(function (c) {
          return '<li>' + esc(c.name) + (c.department ? ' <span class="hint">· ' + esc(c.department) + '</span>' : '') + '</li>';
        }).join('') + '</ul></div>' : '';
    return '<p class="ml-total"><strong>' + meals + (meals === 1 ? ' meal' : ' meals') + ' to prepare</strong>' +
      ' <span class="hint">(' + people(s.choices.length) + ' chose' + (s.waiting.length ? ', ' + s.waiting.length + ' coming but not chosen' : '') + ')</span></p>' +
      '<h3 class="bk-session-title">Who chose what</h3><div class="ml-names-grid">' + byOption + waiting + '</div>';
  }
  function sessionHTML(s) {
    var open = future(s.endsAt) && event.status !== 'cancelled';
    var closing = s.options.length
      ? '<p class="ml-closes">' + icon('clock') + ' <span>' + (s.open ? 'Choices close ' : 'Choices closed ') + esc(ML.closesText(s.closesAt)) +
        (s.deadlineSet ? '' : ' (when the session starts)') + '</span>' +
        (open ? ' <button class="event-act no-print" type="button" data-act="closes|' + esc(s.id) + '">' + icon('pencil') + 'Change<span class="sr-only"> when meal choices close for ' + esc(s.title || 'this session') + '</span></button>' : '') + '</p>'
      : '';
    var table = s.options.length
      ? '<div class="table-wrap"><table class="data-table ml-table"><caption class="sr-only">Meal options for ' + esc(s.title || 'this session') + '</caption>' +
        '<thead><tr><th scope="col">Meal</th><th scope="col">Chosen</th><th scope="col" class="no-print"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
        s.options.map(function (o) { return optionRow(s, o, open); }).join('') + '</tbody></table></div>'
      : '<p class="hint no-print">' + (open ? 'No meal for this session. Add each option workers can choose' +
          (T.suggestions ? ', for example ' + T.suggestions.map(function (x) { return '“' + x + '”'; }).join(', ') : '') + '.' : 'No meal for this session.') + '</p>';
    return '<section class="card page-section ml-session' + (s.options.length ? '' : ' no-print') + '" aria-labelledby="s-' + esc(s.id) + '">' +
      '<div class="card-head"><h2 class="card-title" id="s-' + esc(s.id) + '" tabindex="-1">' + esc(s.title || 'Session') +
        '<span class="card-title-sub">' + esc(sessionWhen(s)) + '</span></h2>' +
        (open ? '<div class="row-actions no-print"><button class="btn btn-primary btn-sm" type="button" data-act="new|' + esc(s.id) + '">' + icon('plus') +
          ' Add a meal<span class="sr-only"> to ' + esc(s.title || 'this session') + '</span></button>' +
          (!s.options.length && T.suggestions ? '<button class="btn btn-outline btn-sm" type="button" data-act="suggest|' + esc(s.id) + '">Add the usual three</button>' : '') +
          '</div>' : '') + '</div>' +
      closing + table + cateringHTML(s) + '</section>';
  }
  function renderEvent() {
    var e = event, ss = e.sessions;
    document.title = e.eventTitle + ' · Meals · MSC Workforce';
    $('ml-title').textContent = e.eventTitle;
    $('ml-when').textContent = ss.length ? EV.day(ss[0].startsAt) + (ss.length > 1 && EV.day(ss[ss.length - 1].startsAt) !== EV.day(ss[0].startsAt)
      ? ' to ' + EV.day(ss[ss.length - 1].startsAt) : '') + (e.status === 'cancelled' ? ' · Cancelled' : '') : '';
    $('ml-draft').hidden = e.published;
    $('ml-draft').textContent = e.published ? '' : 'This event is a draft. You can set up meals now; workers can choose once it’s published.';
    $('ml-print-row').hidden = !ss.some(function (s) { return s.options.length; });
    $('ml-sessions').innerHTML = ss.map(sessionHTML).join('');
  }
  function loadEvent() {
    $('ml-event-view').hidden = false;
    return ML.call('event_meals', { p_event: eventId }).then(function (e) { event = e; renderEvent(); })
      .catch(function (err) { $('ml-event-view').hidden = true; problem(err.message); });
  }
  function find(id) {
    var out = {};
    event.sessions.forEach(function (s) {
      if (s.id === id) out.session = s;
      s.options.forEach(function (o) { if (o.id === id) { out.session = s; out.option = o; } });
    });
    return out;
  }
  function editOption(s, o) {
    var other = s.options.some(function (x) { return x.noMeal && (!o || x.id !== o.id); });
    var fields = [{ name: 'name', label: 'Meal', type: 'text', required: true, maxlength: 80, value: o ? o.name : '',
      hint: 'For example “Jollof rice and chicken” or “Vegetarian option”. 2 to 80 characters. Don’t name a person or a health condition.' }];
    if (!other) fields.push({ name: 'noMeal', label: 'This is the “no meal” choice', type: 'checkbox', value: o ? o.noMeal : false, hint: T.noMealHint || '' });
    UI.openForm({
      title: o ? 'Edit: ' + o.name : 'Add a meal',
      intro: (s.title ? s.title + ' · ' : '') + sessionWhen(s) + (o && o.count ? '. ' + people(o.count) + ' chose this; renaming keeps their choice.' : '.'),
      submitLabel: o ? 'Save' : 'Add meal',
      fields: fields,
      validate: function (v) { return v.name.replace(/\s+/g, ' ').length < 2 ? { name: 'Name the meal in 2 to 80 characters.' } : {}; },
      onSave: function (v) {
        return ML.call('save_meal_option', { p_id: o ? o.id : null, p: { sessionId: s.id, name: v.name, noMeal: other ? false : !!v.noMeal } }).then(function () {
          return loadEvent().then(function () { refocus('#s-' + s.id, 'ml-title'); UI.toast((o ? 'Meal saved' : 'Meal added') + note() + '.'); });
        });
      }
    });
  }
  function addSuggested(s) {
    var list = T.suggestions || [], last = list.length - 1;
    // The usual list ends with the "no meal" choice
    list.reduce(function (p, name, i) {
      return p.then(function () { return ML.call('save_meal_option', { p_id: null, p: { sessionId: s.id, name: name, noMeal: i === last && /^no meal$/i.test(name) } }); });
    }, Promise.resolve()).then(loadEvent).then(function () {
      refocus('#s-' + s.id, 'ml-title'); UI.toast(list.length + ' meals added' + note() + '. Edit them to suit the event.');
    }, function (err) { UI.toast(err.message); loadEvent(); });
  }
  function editCloses(s) {
    var cur = EV.fromISO(s.closesAt);
    UI.openForm({
      title: 'When meal choices close',
      intro: (s.title ? s.title + ' · ' : '') + sessionWhen(s) + '. Choices must close by the time the session starts. Give the caterers enough notice.',
      submitLabel: 'Save',
      fields: [
        { name: 'date', label: 'Date', type: 'date', required: true, value: cur.date },
        { name: 'time', label: 'Time', type: 'time', required: true, value: cur.time },
        { name: 'atStart', label: 'Close when the session starts instead', type: 'checkbox', value: !s.deadlineSet }
      ],
      validate: function (v) {
        if (v.atStart) return {};
        var err = {};
        if (!v.date) err.date = 'Choose a date.';
        if (!v.time) err.time = 'Choose a time.';
        else if (v.date && new Date(EV.toISO(v.date, v.time)) > new Date(s.startsAt)) err.time = 'Choices must close by the time the session starts.';
        return err;
      },
      onSave: function (v) {
        return ML.call('set_meal_deadline', { p_session: s.id, p_closes: v.atStart ? null : EV.toISO(v.date, v.time) }).then(loadEvent).then(function () {
          refocus('#s-' + s.id, 'ml-title'); UI.toast('Closing time saved' + note() + '.');
        });
      }
    });
  }
  function printList() {
    if (!event || !window.RPRINT) return;
    var withMeals = event.sessions.filter(function (s) { return s.options.length; });
    var rows = withMeals.reduce(function (n, s) { return n + s.choices.length + s.waiting.length; }, 0);
    window.RPRINT.print({
      report: 'meals_event', title: 'Catering list: ' + event.eventTitle, rows: rows,
      filters: [['When', $('ml-when').textContent], ['Sessions with a meal', String(withMeals.length)]],
      log: { event: event.eventId }
    }).catch(function (e) { UI.toast('Couldn’t print: ' + e.message); });
  }
  $('ml-print').addEventListener('click', printList);
  $('ml-sessions').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b || !event) return;
    var p = b.getAttribute('data-act').split('|'), f = find(p[1]);
    if (p[0] === 'new') editOption(f.session, null);
    else if (p[0] === 'suggest') addSuggested(f.session);
    else if (p[0] === 'edit') editOption(f.session, f.option);
    else if (p[0] === 'closes') editCloses(f.session);
    else if (p[0] === 'delete') {
      UI.confirm({ title: 'Delete ' + f.option.name + '?', message: 'Nobody has chosen it, so nobody is affected.', confirmLabel: 'Delete',
        onConfirm: function () {
          return ML.call('delete_meal_option', { p_id: f.option.id }).then(loadEvent).then(function () {
            refocus('#s-' + f.session.id, 'ml-title'); UI.toast('Meal deleted' + note() + '.');
          });
        } });
    }
  });

  /* ---- Start ------------------------------------------------------------------- */
  (eventId ? loadEvent() : loadMine()).then(function () {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.focus();
  });
})();
