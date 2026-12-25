/* ==========================================================================
   MSC Workforce — Breakout groups (breakouts.html), Step 4.4
   breakouts.html       Every worker: the groups at events they're invited
                        to, session by session. Where the event lets workers
                        choose (and, with registration on, they registered),
                        they pick a group with places left, change it or leave
                        it until the session starts. Otherwise they see the
                        group the organiser put them in.
   breakouts.html?e=ID  One event, for the people who manage it: how people
                        join (workers choose, or the organiser assigns); add,
                        edit and delete groups (name, room, places); add,
                        move and remove people.
   Every change goes through BK.call (breakouts.js): the database checks it in
   the live app; the demo applies the same rules in memory.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, BK = window.BK, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !EV || !BK || M.denied) return;
  var APP = window.APP, esc = M.esc, icon = window.icon, T = APP.breakouts || {};
  var $ = function (id) { return document.getElementById(id); };
  var eventId = new URLSearchParams(location.search).get('e') || '';
  var mine = [], event = null;
  var note = function () { return (Save && Save.note) || ''; };

  function problem(text) {
    $('bk-problem').hidden = !text;
    $('bk-problem').textContent = text || '';
  }
  function refocus(selector, fallback) {
    setTimeout(function () { (document.querySelector(selector) || $(fallback) || $('main')).focus(); }, 60);
  }
  function future(iso) { return new Date(iso) > new Date(); }
  function people(n) { return n + (n === 1 ? ' person' : ' people'); }
  function fullPill(g) {
    return g.taken >= g.places ? ' <span class="pill status-pill status-active">Full</span>' : '';
  }

  /* ---- Every worker ---------------------------------------------------------- */
  function canChoose(x) {
    return x.choose && x.open && x.how !== 'assigned' && x.reply !== 'not_attending' && (!x.registration || x.attending);
  }
  function mineSessionHTML(x) {
    var mineG = x.groups.filter(function (g) { return g.id === x.myGroupId; })[0], body = '';
    if (mineG) {
      body += '<p class="bk-yours">' + icon('check-circle') + ' <span>Your group: <strong>' + esc(BK.groupText(mineG)) + '</strong>' +
        '<span class="bk-how">' + esc((T.how || {})[x.how] || '') + '</span></span></p>';
    }
    if (canChoose(x)) {
      var name = 'g-' + x.sessionId;
      body += '<form class="bk-choose" data-session="' + esc(x.sessionId) + '"><fieldset><legend class="label">' +
        (mineG ? 'Change your group' : 'Choose your group') + '</legend>' +
        x.groups.map(function (g) {
          var full = g.taken >= g.places && g.id !== x.myGroupId;
          return '<label class="check' + (full ? ' is-disabled' : '') + '"><input type="radio" name="' + esc(name) + '" value="' + esc(g.id) + '"' +
            (g.id === x.myGroupId ? ' checked' : '') + (full ? ' disabled' : '') + '><span><span class="check-title">' + esc(g.name) + '</span>' +
            '<span class="check-desc">' + esc((g.room ? g.room + ' · ' : '') + BK.placesText(g)) + (full ? ' · Full' : '') + '</span></span></label>';
        }).join('') + '</fieldset><div class="row-actions">' +
        '<button class="btn btn-primary btn-sm" type="submit">' + icon('check') + ' Save my choice</button>' +
        (mineG ? '<button class="btn btn-outline btn-sm" type="button" data-leave="' + esc(x.sessionId) + '">Leave this group</button>' : '') +
        '</div></form>';
    } else if (!mineG) {
      var why = !x.open ? 'This session has started.'
        : !x.choose ? 'The organiser will put you in a group. It will show here.'
        : x.reply === 'not_attending' ? 'You’ve said you’re not attending, so there’s no group to choose.'
        : 'Register for this event first, then come back to choose your group.';
      body += '<p class="hint">' + esc(why) + (x.choose && x.open && x.reply !== 'not_attending' && x.registration && !x.attending
        ? ' <a href="meetings.html">Go to Meetings</a>' : '') + '</p>';
      body += '<ul class="bk-glist" role="list">' + x.groups.map(function (g) {
        return '<li>' + esc(BK.groupText(g)) + ' <span class="hint">· ' + esc(BK.placesText(g)) + '</span></li>';
      }).join('') + '</ul>';
    } else if (x.how === 'assigned' && x.open) {
      body += '<p class="hint">To change it, ask the organiser.</p>';
    }
    return '<div class="bk-session" id="s-' + esc(x.sessionId) + '" tabindex="-1"><h3 class="bk-session-title">' + esc(BK.sessionText(x)) + '</h3>' + body + '</div>';
  }
  function renderMine() {
    var byEvent = [], seen = {};
    mine.forEach(function (x) {
      if (!seen[x.eventId]) { seen[x.eventId] = { id: x.eventId, title: x.eventTitle, list: [] }; byEvent.push(seen[x.eventId]); }
      seen[x.eventId].list.push(x);
    });
    $('bk-mine').innerHTML = byEvent.length ? byEvent.map(function (e) {
      return '<section class="card page-section" aria-labelledby="be-' + esc(e.id) + '"><h2 class="card-title" id="be-' + esc(e.id) + '">' + esc(e.title) + '</h2>' +
        e.list.map(mineSessionHTML).join('') + '</section>';
    }).join('') : '<section class="card page-section"><div class="empty-state">' + icon('users') +
      '<p>None of your upcoming meetings or events has breakout groups.</p></div></section>';
  }
  function loadMine() {
    $('bk-mine-view').hidden = false;
    document.title = 'Breakout groups · MSC Workforce';
    if (BK.noWorker()) { problem('Your account has no worker record, so you have no breakout groups.'); $('bk-mine-view').hidden = true; return Promise.resolve(); }
    return BK.call('my_breakouts').then(function (list) { mine = list || []; renderMine(); }, function (err) { problem(err.message); });
  }
  $('bk-mine').addEventListener('submit', function (ev) {
    var form = ev.target.closest('form.bk-choose');
    if (!form) return;
    ev.preventDefault();
    var sid = form.getAttribute('data-session'), x = mine.filter(function (m) { return m.sessionId === sid; })[0];
    var pick = form.querySelector('input[type="radio"]:checked');
    if (!pick) { UI.toast('Choose a group first.'); return; }
    if (pick.value === x.myGroupId) { UI.toast('That’s already your group.'); return; }
    var g = x.groups.filter(function (y) { return y.id === pick.value; })[0];
    BK.call('choose_breakout', { p_group: g.id }).then(loadMine).then(function () {
      refocus('#s-' + sid, 'bk-mine');
      UI.toast('You’re in ' + g.name + note() + '.');
    }, function (err) { UI.toast(err.message); loadMine(); });
  });
  $('bk-mine').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-leave]');
    if (!b) return;
    var sid = b.getAttribute('data-leave');
    UI.confirm({ title: 'Leave this group?', message: 'Your place is given up. You can choose again while there are places left.', confirmLabel: 'Leave group',
      onConfirm: function () {
        return BK.call('leave_breakout', { p_session: sid }).then(loadMine).then(function () {
          refocus('#s-' + sid, 'bk-mine'); UI.toast('You’ve left the group' + note() + '.');
        });
      } });
  });

  /* ---- One event, for the people who manage it ----------------------------------- */
  function memberHTML(s, g, m) {
    var label = '<span class="sr-only">: ' + esc(m.name) + ', ' + esc(g.name) + '</span>';
    return '<li class="unit-row du-person"><div class="unit-row-main"><span class="unit-row-name">' + esc(m.name) + '</span>' +
      '<span class="unit-row-meta">' + esc((T.how || {})[m.how] || m.how) + '</span></div>' +
      (future(s.endsAt) ? '<div class="row-actions"><button class="btn btn-outline btn-sm" type="button" data-act="remove|' + esc(m.id) + '">' +
        icon('x') + ' Remove' + label + '</button></div>' : '') + '</li>';
  }
  function groupHTML(s, g) {
    var name = '<span class="sr-only">: ' + esc(g.name) + '</span>', open = future(s.endsAt) && event.status !== 'cancelled';
    var buttons = !open ? '' :
      (g.taken < g.places ? '<button class="btn btn-outline btn-sm" type="button" data-act="add|' + esc(g.id) + '">' + icon('plus') + ' Add people' + name + '</button>' : '') +
      '<button class="btn btn-outline btn-sm" type="button" data-act="edit|' + esc(g.id) + '">' + icon('pencil') + ' Edit' + name + '</button>' +
      (g.taken ? '' : '<button class="btn btn-outline btn-sm" type="button" data-act="delete|' + esc(g.id) + '">' + icon('x') + ' Delete' + name + '</button>');
    return '<div class="bk-group" id="g-' + esc(g.id) + '" tabindex="-1"><div class="bk-group-head"><div>' +
        '<h3 class="bk-group-title">' + esc(g.name) + fullPill(g) + '</h3>' +
        '<p class="hint">' + (g.room ? icon('map-pin') + ' ' + esc(g.room) + ' · ' : '') + esc(BK.placesText(g)) + '</p></div>' +
        (buttons ? '<div class="row-actions">' + buttons + '</div>' : '') + '</div>' +
      '<ul class="unit-rows du-people" role="list">' + (g.members.length ? g.members.map(function (m) { return memberHTML(s, g, m); }).join('')
        : '<li class="empty-state"><p>Nobody in this group yet.</p></li>') + '</ul></div>';
  }
  function sessionHTML(s) {
    var open = future(s.endsAt) && event.status !== 'cancelled';
    var inGroups = s.groups.reduce(function (n, g) { return n + g.taken; }, 0), places = s.groups.reduce(function (n, g) { return n + g.places; }, 0);
    return '<section class="card page-section" aria-labelledby="s-' + esc(s.id) + '">' +
      '<div class="card-head"><h2 class="card-title" id="s-' + esc(s.id) + '" tabindex="-1">' + esc(s.title || 'Session') +
        '<span class="card-title-sub">' + esc(EV.day(s.startsAt) + ', ' + EV.time(s.startsAt) + '–' + EV.time(s.endsAt) +
          (s.groups.length ? ' · ' + people(inGroups) + ' in ' + s.groups.length + (s.groups.length === 1 ? ' group' : ' groups') + ', ' + places + ' places' : '')) + '</span></h2>' +
        (open ? '<div class="row-actions"><button class="btn btn-primary btn-sm" type="button" data-act="new|' + esc(s.id) + '">' + icon('plus') +
          ' Add a group<span class="sr-only"> to ' + esc(s.title || 'this session') + '</span></button></div>' : '') + '</div>' +
      (s.groups.length ? s.groups.map(function (g) { return groupHTML(s, g); }).join('')
        : '<p class="hint">' + (open ? 'No groups in this session. Add one for each group that runs at the same time.' : 'No groups in this session.') + '</p>') +
      '</section>';
  }
  function renderEvent() {
    var e = event, ss = e.sessions;
    document.title = e.eventTitle + ' · Breakout groups · MSC Workforce';
    $('bk-title').textContent = e.eventTitle;
    $('bk-when').textContent = ss.length ? EV.day(ss[0].startsAt) + (ss.length > 1 && EV.day(ss[ss.length - 1].startsAt) !== EV.day(ss[0].startsAt)
      ? ' to ' + EV.day(ss[ss.length - 1].startsAt) : '') + (e.status === 'cancelled' ? ' · Cancelled' : '') : '';
    $('bk-draft').hidden = e.published;
    $('bk-draft').textContent = e.published ? '' : 'This event is a draft. You can set up groups now; people can be added once it’s published.';
    $('bk-mode-choose').textContent = (T.modes || {}).choose || 'Workers choose their group';
    $('bk-mode-assign').textContent = (T.modes || {}).assign || 'The organiser assigns people';
    document.querySelector('input[name="bk-mode"][value="' + (e.choose ? 'choose' : 'assign') + '"]').checked = true;
    $('bk-sessions').innerHTML = ss.map(sessionHTML).join('');
  }
  function loadEvent() {
    $('bk-event-view').hidden = false;
    return BK.call('event_breakouts', { p_event: eventId }).then(function (e) {
      if (!e.canManage) throw new Error('You can’t manage breakout groups for this event.');
      event = e; renderEvent();
    }, function (err) { throw err; }).catch(function (err) { $('bk-event-view').hidden = true; problem(err.message); });
  }
  function find(id) {
    var out = {};
    event.sessions.forEach(function (s) {
      if (s.id === id) out.session = s;
      s.groups.forEach(function (g) {
        if (g.id === id) { out.session = s; out.group = g; }
        g.members.forEach(function (m) { if (m.id === id) { out.session = s; out.group = g; out.member = m; } });
      });
    });
    return out;
  }
  function editGroup(s, g) {
    var max = T.maxPlaces || 1000;
    UI.openForm({
      title: g ? 'Edit: ' + g.name : 'Add a group',
      intro: (s.title ? s.title + ' · ' : '') + EV.day(s.startsAt) + ', ' + EV.time(s.startsAt) + '–' + EV.time(s.endsAt) +
        '. Groups in a session run at the same time; each person can be in one.',
      submitLabel: g ? 'Save' : 'Add group',
      fields: [
        { name: 'name', label: 'Group name', type: 'text', required: true, maxlength: 80, value: g ? g.name : '',
          hint: 'For example “Track A: Leadership”. 2 to 80 characters.' },
        { name: 'room', label: 'Room', type: 'text', maxlength: 80, value: g ? g.room : '' },
        { name: 'places', label: 'Places', type: 'text', required: true, maxlength: 4, value: g ? String(g.places) : '',
          hint: 'From 1 to ' + max + '. A full group takes nobody else.' }
      ],
      validate: function (v) {
        var err = {}, n = Number(v.places);
        if (v.name.replace(/\s+/g, ' ').length < 2) err.name = 'Give the group a name of 2 to 80 characters.';
        if (!/^\d+$/.test(v.places) || n < 1 || n > max) err.places = 'Enter a whole number from 1 to ' + max + '.';
        else if (g && n < g.taken) err.places = g.taken + ' people are already in this group. Move some first.';
        return err;
      },
      onSave: function (v) {
        return BK.call('save_breakout_group', { p_id: g ? g.id : null, p: { sessionId: s.id, name: v.name, room: v.room, places: Number(v.places) } }).then(function (id) {
          return loadEvent().then(function () { refocus('#g-' + id, 'bk-title'); UI.toast((g ? 'Group saved' : 'Group added') + note() + '.'); });
        });
      }
    });
  }
  /** Add someone not yet in a group, or move someone from another group in the same session */
  function addPeople(s, g) {
    BK.call('breakout_candidates', { p_session: s.id }).then(function (list) {
      var REPLY = { attending: 'registered or attending', maybe: 'maybe', '': 'no reply yet' };
      var others = [];
      s.groups.forEach(function (o) { if (o.id !== g.id) o.members.forEach(function (m) { others.push({ m: m, from: o }); }); });
      var options = [{ value: '', label: 'Choose a person' }].concat((list || []).map(function (c) {
        return { value: c.workerId, label: c.name + (c.department ? ' · ' + c.department : '') + ' (' + (REPLY[c.reply] || c.reply) + ')' };
      })).concat(others.map(function (o) { return { value: o.m.workerId, label: o.m.name + ' (move from ' + o.from.name + ')' }; }));
      if (options.length === 1) { UI.toast('Everyone invited is already in a group, or has said they’re not attending.'); return; }
      UI.openForm({
        title: 'Add people to ' + g.name,
        intro: BK.placesText(g) + '. Listed: people invited to this event who aren’t in a group yet, then people you can move from another group. People who said they’re not attending aren’t listed.',
        submitLabel: 'Add to group',
        fields: [{ name: 'worker', label: 'Person', type: 'select', required: true, value: '', options: options }],
        validate: function (v) { return v.worker ? {} : { worker: 'Choose a person.' }; },
        onSave: function (v) {
          var who = options.filter(function (o) { return o.value === v.worker; })[0];
          return BK.call('assign_breakout', { p_group: g.id, p_worker: v.worker }).then(loadEvent).then(function () {
            refocus('#g-' + g.id, 'bk-title');
            UI.toast(who.label.replace(/ \(.*$/, '').replace(/ · .*$/, '') + ' added to ' + g.name + note() + '.');
          });
        }
      });
    }, function (err) { UI.toast(err.message); });
  }
  $('bk-mode').addEventListener('change', function (ev) {
    var choose = ev.target.value === 'choose';
    BK.call('set_breakout_choose', { p_event: eventId, p_choose: choose }).then(function () {
      event.choose = choose;
      UI.toast((choose ? 'Workers can now choose their group' : 'You now assign people to groups') + note() + '.');
    }, function (err) { UI.toast(err.message); renderEvent(); });
  });
  $('bk-sessions').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b || !event) return;
    var p = b.getAttribute('data-act').split('|'), f = find(p[1]);
    if (p[0] === 'new') editGroup(f.session, null);
    else if (p[0] === 'edit') editGroup(f.session, f.group);
    else if (p[0] === 'add') addPeople(f.session, f.group);
    else if (p[0] === 'delete') {
      UI.confirm({ title: 'Delete ' + f.group.name + '?', message: 'Nobody is in it, so nobody is affected.', confirmLabel: 'Delete',
        onConfirm: function () {
          return BK.call('delete_breakout_group', { p_id: f.group.id }).then(loadEvent).then(function () {
            refocus('#s-' + f.session.id, 'bk-title'); UI.toast('Group deleted' + note() + '.');
          });
        } });
    } else if (p[0] === 'remove') {
      UI.confirm({ title: 'Remove ' + f.member.name + ' from ' + f.group.name + '?', message: 'Their place is freed. They aren’t told.', confirmLabel: 'Remove',
        onConfirm: function () {
          return BK.call('remove_from_breakout', { p_choice: f.member.id }).then(loadEvent).then(function () {
            refocus('#g-' + f.group.id, 'bk-title'); UI.toast(f.member.name + ' removed' + note() + '.');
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
