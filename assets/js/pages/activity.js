/* ==========================================================================
   MSC Workforce — Activity History (activity.html), the Workers' Directorate only
   Who did what, and when, newest first. The database writes a line for every
   action as it happens (audit_log); nobody can change or delete one. This page
   only reads them (activity_history).
     - KINDS: the choices under "Show" and which actions each holds (an action's
       first word: "worker.status" belongs to "worker").
     - WORDS: how each action reads. {p} = the person, {t} = the event, item or
       department; the words after | are used when it has no name any more.
       A function gets the line's small facts (from, to, role, amount…).
   A new action needs its words here; until then it reads as its plain name.
   Demo: SAMPLE below.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, Save = window.MSCSave;
  if (!M || !WF || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, esc = M.esc, icon = window.icon;
  var PAGE = 30;

  var KINDS = [
    { key: 'people',   label: 'People and registrations', icon: 'user',     of: ['registration', 'worker', 'worker_id', 'worker_code', 'invitation', 'photo', 'consent', 'office', 'duplicate', 'duplicates', 'trainee', 'training_batch'] },
    { key: 'access',   label: 'Leaders and access',       icon: 'shield',   of: ['access', 'role', 'department', 'team'] },
    { key: 'groups',   label: 'Departments and teams',    icon: 'building', of: ['departments', 'teams', 'ministries'] },
    { key: 'events',   label: 'Events and meetings',      icon: 'ticket',   of: ['event', 'series', 'event_categories', 'agenda', 'minutes', 'action', 'breakout', 'meal'] },
    { key: 'service',  label: 'Duties and volunteers',    icon: 'list-checks', of: ['duty', 'volunteer'] },
    { key: 'came',     label: 'Attendance',               icon: 'check-square', of: ['attendance'] },
    { key: 'words',    label: 'Announcements and messages', icon: 'megaphone', of: ['announcement', 'comment', 'message', 'birthday', 'resource'] },
    { key: 'money',    label: 'Shop and payments',        icon: 'wallet',   of: ['payment', 'merch'] },
    { key: 'settings', label: 'Settings and downloads',   icon: 'settings', of: ['settings', 'export'] }
  ];

  /* ---- Small words ----------------------------------------------------------- */
  function plain(k) { return String(k === null || k === undefined ? '' : k).replace(/_/g, ' '); }
  function roleName(k) {
    var own = { dept_head: 'Head of Department', asst_dept_head: 'Assistant Head of Department', team_leader: 'Team Leader' };
    return own[k] || ((APP.access || {})[k] || {}).name || plain(k);
  }
  function position(k) { return ((APP.positions || []).filter(function (p) { return p.key === k; })[0] || {}).label || roleName(k); }
  function money(n) {
    if (n === undefined || n === null) return 'an amount';
    var c = (DEMO.settings || {}).currency || (APP.payments || {}).currency || 'USD', v = Math.abs(Number(n) || 0);
    try { return v.toLocaleString('en-US', { style: 'currency', currency: c }); } catch (e) { return c + ' ' + v.toFixed(2); }
  }
  function value(v) { return v === undefined || v === null ? '' : v === true ? 'On' : v === false ? 'Off' : typeof v === 'object' ? '' : String(v); }
  function onOff(what) { return function (m) { return 'turned ' + (m.given ? 'on ' : 'off ') + what; }; }
  function change(what) { return function (m) { return (m.active === false ? 'deactivated ' : 'changed ') + what; }; }

  var WORDS = {
    'registration.submit': 'registered as a worker', 'registration.update': 'updated {p}’s registration', 'registration.finish': 'finished {p}’s registration',
    'registration.approve': 'approved {p}’s registration', 'registration.under_review': 'started reviewing {p}’s registration', 'registration.info_needed': 'asked {p} for more information',
    'registration.rejected': 'didn’t approve {p}’s registration', 'registration.link': 'linked {p}’s registration to their worker record',
    'worker.status': function (m) { return m.to === 'suspended' ? 'suspended {p}' : m.to === 'on_leave' ? 'marked {p} on leave' : 'changed {p}’s status to ' + plain(m.to); },
    'worker.title': function (m) { return 'changed {p}’s title' + (m.from ? ' from ' + m.from : '') + (m.to ? ' to ' + m.to : ''); },
    'worker.activated': 'signed in for the first time', 'worker.merge': 'merged two records of {p}', 'worker.merge_undo': 'undid the merge of {p}’s records',
    'worker_id.release': function (m) { return 'released {p}’s Worker ID' + (m.number ? ', ' + m.number : ''); },
    'worker_id.new_code': 'replaced {p}’s QR code',
    'worker_id.change': function (m) { return 'changed {p}’s ID number' + (m.from ? ' from ' + m.from : '') + (m.to ? ' to ' + m.to : ''); },
    'departments.code': function (m) { return 'changed the code of {t|a department}' + (m.from ? ' from ' + m.from : '') + (m.to ? ' to ' + m.to : ''); },
    'departments.renumber': function (m) { return 'moved ' + (m.people || 'the') + (m.people === 1 ? ' ID number' : ' ID numbers') + ' in {t|a department} to the new code' + (m.to ? ', ' + m.to : ''); },
    'worker_code.create': 'made a new workforce code', 'invitation.create': 'made an invitation', 'invitation.sent': 'sent an invitation', 'invitation.revoke': 'stopped an invitation',
    'photo.add': 'added a photo', 'photo.delete': 'deleted their own photo', 'photo.accept': 'accepted {p}’s photo', 'photo.remove': 'took down {p}’s photo',
    'consent.birthday': onOff('sharing their birthday'), 'consent.location': onOff('location check-in'), 'consent.photo': onOff('showing their photo'),
    'office.details': 'updated their own details', 'office.name': 'changed the name on their Worker ID',
    'duplicate.same_person': 'decided two records are both {p}', 'duplicate.different_people': 'decided {p} isn’t a duplicate', 'duplicate.dismissed': 'dismissed a possible duplicate of {p}',
    'duplicates.scan': 'checked everyone for duplicates', 'duplicates.recheck': 'checked {p}’s registration for duplicates',
    'trainee.add': 'added {p} to the training list', 'trainee.change': 'changed {p}’s training record', 'trainee.eligible': 'confirmed {p} can register', 'trainee.import': 'imported people into {t|a training group}',
    'training_batch.add': 'added the training group {t|}', 'training_batch.change': 'changed the training group {t|}',

    'access.give': function (m) { return 'gave {p} ' + roleName(m.role) + ' access{d}'; }, 'access.remove': function (m) { return 'removed {p}’s ' + roleName(m.role) + ' access{d}'; },
    'role.grant': function (m) { return 'gave {p} ' + roleName(m.role) + ' access'; }, 'role.revoke': function (m) { return 'removed {p}’s ' + roleName(m.role) + ' access'; },
    'department.leader': function (m) { return m.worker_id ? 'made {p} ' + position(m.position) + ' of {t|a department}' : 'left the position of ' + position(m.position) + ' in {t|a department} vacant'; },
    'team.leader': function (m) { return m.worker_id ? 'made {p} the leader of {t|a team}' : 'left {t|a team} without a leader'; },
    'departments.add': 'added the department {t|}', 'departments.change': change('the department {t|}'), 'teams.add': 'added the team {t|}', 'teams.change': change('the team {t|}'),
    'ministries.add': 'added the ministry {t|}', 'ministries.change': change('the ministry {t|}'),

    'event.add': 'created {t|an event}', 'event.change': 'changed {t|an event}', 'event.cancel': 'canceled {t|an event}', 'event.audience': 'changed who is invited to {t|an event}',
    'event.checkin': 'changed the check-in times of {t|an event}', 'event.location_checkin': 'changed location check-in for {t|an event}', 'event.registration': 'changed registration for {t|an event}',
    'series.add': 'created the repeating event {t|}', 'series.change': 'changed the repeating event {t|}', 'series.cancel': 'canceled the repeating event {t|}',
    'event_categories.add': 'added the event category {t|}', 'event_categories.change': change('the event category {t|}'),
    'agenda.save': 'saved the agenda of {t|a meeting}', 'minutes.save': 'saved the minutes of {t|a meeting}', 'minutes.publish': 'published the minutes of {t|a meeting}', 'minutes.unpublish': 'took down the minutes of {t|a meeting}',
    'minutes.minute_taker': 'chose who writes the minutes of {t|a meeting}', 'action.create': 'gave {p} an action from {t|a meeting}', 'action.edit': 'changed {p}’s action from {t|a meeting}',
    'action.status': function (m) { return (m.after === 'done' ? 'finished' : m.after === 'dropped' ? 'dropped' : 'reopened') + ' {p}’s action from {t|a meeting}'; },
    'breakout.assign': 'put {p} in a group at {t|an event}', 'breakout.remove': 'took {p} out of a group at {t|an event}', 'breakout.group_add': 'added a group: {t|}', 'breakout.group_edit': 'changed a group: {t|}',
    'breakout.group_delete': 'deleted a group: {t|}', 'breakout.mode': 'changed how groups are chosen at {t|an event}',
    'meal.option_add': 'added a meal: {t|}', 'meal.option_edit': 'changed a meal: {t|}', 'meal.option_delete': 'deleted a meal: {t|}', 'meal.deadline': 'changed the meal deadline of {t|an event}',

    'duty.assign': 'gave {p} a duty at {t|an event}', 'duty.unassign': 'took {p} off a duty at {t|an event}', 'duty.confirm': 'confirmed a duty at {t|an event}', 'duty.swap': 'asked to swap a duty at {t|an event}',
    'duty.cancel_swap': 'canceled a duty swap request at {t|an event}', 'duty.swap_approve': 'approved a duty swap at {t|an event}', 'duty.swap_decline': 'declined a duty swap at {t|an event}',
    'duty.position_save': 'saved a duty for {t|an event}', 'duty.position_delete': 'deleted a duty for {t|an event}', 'duty.roster_create': 'started the duty roster for {t|an event}',
    'duty.roster_edit': 'changed the duty roster for {t|an event}', 'duty.roster_delete': 'deleted the duty roster for {t|an event}', 'duty.roster_publish': 'published the duty roster for {t|an event}',
    'volunteer.apply': 'applied to volunteer: {t|a volunteer slot}', 'volunteer.withdraw': 'withdrew from volunteering: {t|a volunteer slot}', 'volunteer.accept': 'accepted {p} as a volunteer: {t|a volunteer slot}',
    'volunteer.decline': 'declined {p} as a volunteer: {t|a volunteer slot}', 'volunteer.slot_create': 'asked for volunteers: {t|a volunteer slot}', 'volunteer.slot_edit': 'changed a volunteer slot: {t|}',
    'volunteer.slot_delete': 'deleted a volunteer slot: {t|}', 'volunteer.external_add': 'added an outside helper to {t|an event}', 'volunteer.external_remove': 'removed an outside helper from {t|an event}',
    'volunteer.external_present': 'marked an outside helper present at {t|an event}', 'volunteer.external_not_present': 'marked an outside helper not present at {t|an event}',

    'attendance.add': 'added {p}’s check-in to {t|a meeting}', 'attendance.change': 'corrected {p}’s check-in at {t|a meeting}', 'attendance.remove': 'removed {p}’s check-in from {t|a meeting}',
    'attendance.mark': function (m) { return 'marked {p} ' + (plain(m.status) || 'on the list') + ' at {t|a meeting}'; }, 'attendance.unmark': 'took back {p}’s mark at {t|a meeting}', 'attendance.location': 'checked in by location at {t|a meeting}',

    'announcement.post': 'posted the announcement {t|}', 'announcement.edit': 'changed the announcement {t|}', 'announcement.audience': 'changed who sees the announcement {t|}', 'announcement.withdraw': 'withdrew the announcement {t|}',
    'comment.remove': 'removed a comment by {p}', 'message.remove': 'removed a message by {p}', 'birthday.wish_remove': 'removed a birthday wish to {p}',
    'resource.create': 'added the guide {t|}', 'resource.edit': 'changed the guide {t|}', 'resource.archive': 'put away the guide {t|}', 'resource.restore': 'brought back the guide {t|}',

    'payment.fee_set': function (m) { return 'set the fee for {t|an event} to ' + money(m.amount); }, 'payment.fee_remove': 'removed the fee for {t|an event}', 'payment.concession': 'changed what {p} pays for {t|an event}',
    'payment.record': function (m) { return 'recorded ' + money(m.amount) + ' from {p}'; }, 'payment.refund': function (m) { return 'refunded ' + money(m.amount) + ' to {p}'; }, 'payment.reverse': function (m) { return 'reversed a payment of ' + money(m.amount) + ' by {p}'; },
    'merch.item_save': 'saved the shop item {t|}', 'merch.item_delete': 'deleted the shop item {t|}', 'merch.order': function (m) { return 'placed a shop order of ' + money(m.total); },
    'merch.cancel': 'canceled {p}’s shop order', 'merch.collect': 'handed over {p}’s shop order', 'merch.uncollect': 'marked {p}’s shop order not collected',

    'settings.change': function (m) { var a = value(m.before), b = value(m.after); return 'changed the setting “{t|}”' + (a && b && b.length < 40 && a.length < 40 ? ' from ' + a + ' to ' + b : ''); },
    'export': function (m) { return 'downloaded or printed the {t|} report' + (m.rows ? ' (' + m.rows + (m.rows === 1 ? ' row)' : ' rows)') : ''); }
  };
  // Things a person does to their own record: "their own", never their name twice
  var LINKED = 'directory.html?w=';

  function kindOf(action) { var first = action.split('.')[0]; return KINDS.filter(function (k) { return k.of.indexOf(first) !== -1; })[0] || { label: 'Other', icon: 'clock' }; }

  /** The line as HTML. Names are escaped here; the words above hold no HTML. */
  function sentence(x) {
    var a = x.about || {}, w = WORDS[x.action], own = a.personId ? a.personId === x.actorWorker : !!a.person && a.person === x.actor;
    var text = typeof w === 'function' ? w(x.more || {}) : w || plain(x.action.replace('.', ': '));
    var who = a.person ? (a.personId && WF.byId(a.personId) ? '<a href="' + LINKED + encodeURIComponent(a.personId) + '">' + esc(a.person) + '</a>' : '<b>' + esc(a.person) + '</b>') : '';
    var thing = x.action === 'settings.change' ? plain(a.thing) : a.thing;
    return esc(text)
      .replace(/\{p\}’s/g, function () { return own ? 'their own' : who ? who + '’s' : 'someone’s'; })
      .replace(/\{p\}/g, function () { return own ? 'themselves' : who || 'someone'; })
      .replace(/ ?\{d\}/g, function () { return a.department ? ' in ' + esc(a.department) : ''; })
      .replace(/\{t\|([^}]*)\}/g, function (all, none) { return thing ? '<b>' + esc(thing) + '</b>' : none; })
      .replace(/[:\s]+$/, '');
  }

  /* ---- The list ---------------------------------------------------------------- */
  var F = { q: document.getElementById('a-search'), kind: document.getElementById('a-kind'), time: document.getElementById('a-time') };
  var listEl = document.getElementById('a-list'), moreBtn = document.getElementById('a-more'), sayEl = document.getElementById('a-say');
  F.kind.innerHTML = '<option value="">Everything</option>' + KINDS.map(function (k) { return '<option value="' + k.key + '">' + esc(k.label) + '</option>'; }).join('');
  var lines = [], asked = 0;

  function since() {
    var d = new Date(); d.setHours(0, 0, 0, 0);
    if (F.time.value === '') return null;
    d.setDate(d.getDate() - Number(F.time.value));
    return d;
  }
  function dayOf(at) { return new Date(at).toLocaleDateString('en-CA'); }
  function dayName(at) {
    var d = new Date(at), now = new Date(), yes = new Date(); yes.setDate(now.getDate() - 1);
    if (dayOf(d) === dayOf(now)) return 'Today';
    if (dayOf(d) === dayOf(yes)) return 'Yesterday';
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
  }
  function face(x) {
    var w = x.actorWorker && WF.byId(x.actorWorker), me = DEMO.currentWorker || {};
    if (w) return WF.face(w);
    if (!x.actor) return '<span class="avatar act-app" aria-hidden="true">' + icon('settings') + '</span>';
    var mine = me.office && x.actorProfile === (me.profileId || 'office');
    return WF.face({ id: 'o-' + x.actorProfile, firstName: x.actor.replace(/^\S+\.\s+/, ''), lastName: '', photo: mine ? me.photoSmall || me.photo || APP.officePhoto : '' });
  }
  function draw(more) {
    var day = '', html = '';
    lines.forEach(function (x) {
      var d = dayOf(x.at), k = kindOf(x.action), office = x.actor === APP.church.name ? 'Workers’ Directorate' : x.actor;
      if (d !== day) { html += (day ? '</ul></section>' : '') + '<section class="act-day"><h2 class="act-date">' + esc(dayName(x.at)) + '</h2><ul class="card act-list" role="list">'; day = d; }
      html += '<li class="act-row">' + face(x) + '<div class="act-main"><p class="act-text"><b>' + esc(office || 'The app') + '</b> ' + sentence(x).replace(/\.?$/, '.') + '</p>' +
        '<p class="act-sub">' + icon(k.icon) + '<span>' + esc(k.label) + '</span><time datetime="' + esc(x.at) + '">' + esc(new Date(x.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })) + '</time></p></div></li>';
    });
    listEl.innerHTML = html ? html + '</ul></section>' : '<div class="card act-none"><p>' + (F.q.value.trim() || F.kind.value || F.time.value !== '' ? 'Nothing matches. Try another name, kind or time.' : 'Nothing yet. What people do in the app shows here.') + '</p></div>';
    moreBtn.hidden = !more;
    WF.showFaces();
  }

  function load(next) {
    var turn = ++asked, last = next && lines.length ? lines[lines.length - 1].id : null, kind = KINDS.filter(function (k) { return k.key === F.kind.value; })[0], from = since();
    listEl.setAttribute('aria-busy', 'true'); moreBtn.disabled = true;
    var db = Save.client();
    (db ? db.rpc('activity_history', { p_kinds: kind ? kind.of : null, p_search: F.q.value.trim(), p_from: from ? from.toISOString() : null, p_before: last, p_limit: PAGE + 1 }).then(function (r) {
      if (r.error) throw r.error;
      return (r.data || []).map(function (x) { return { id: x.id, at: x.at, action: x.action, actorWorker: x.actor_worker, actorProfile: x.actor_profile, actor: x.actor, about: x.about, more: x.more }; });
    }) : Promise.resolve(sample(kind, F.q.value.trim().toLowerCase(), from, last))).then(function (got) {
      if (turn !== asked) return;                    // a newer search is on its way
      var more = got.length > PAGE;
      lines = (next ? lines : []).concat(got.slice(0, PAGE));
      draw(more);
      sayEl.textContent = lines.length + (more ? ' newest lines shown' : lines.length === 1 ? ' line' : ' lines');
    }).catch(function (e) {
      if (turn !== asked) return;
      if (window.console) console.error(e);
      sayEl.textContent = '';
      if (!next) { lines = []; listEl.innerHTML = '<p class="note">' + icon('help') + '<span>We couldn’t load the activity. Check your connection and try again.</span></p>'; moreBtn.hidden = true; }
      else window.MSCAdmin.toast('We couldn’t load more. Try again.');
    }).then(function () { if (turn === asked) { listEl.removeAttribute('aria-busy'); moreBtn.disabled = false; } });
  }

  /* ---- Demo lines (made up) ----------------------------------------------------- */
  function sample(kind, q, from, last) {
    var name = function (id) { var w = WF.byId(id); return w ? WF.displayName(w) : ''; }, ev = (DEMO.events || [])[0] || {}, dep = (DEMO.departments || [])[0] || {};
    // [minutes ago, who (worker id, '' = the Directorate's account, null = the app), action, person, thing, facts]
    var all = [
      [6, '', 'registration.approve', 'w06'], [14, 'w02', 'announcement.post', null, 'Sound check moves to 7 AM'], [52, 'w05', 'photo.add'], [95, '', 'department.leader', 'w04', dep.name, { position: 'hod', worker_id: 'w04' }],
      [96, '', 'access.give', 'w04', null, { role: 'dept_head' }], [180, 'w03', 'duty.swap', null, ev.title], [1500, 'w02', 'event.add', null, ev.title], [1560, '', 'worker.status', 'w08', null, { from: 'active', to: 'on_leave' }],
      [1640, 'w09', 'payment.record', 'w07', null, { amount: 25 }], [1700, '', 'settings.change', null, 'reminder_hours', { before: 24, after: 12 }], [1810, 'w07', 'worker.title', 'w07', null, { from: 'Bro.', to: 'Dcn.' }],
      [2900, 'w02', 'attendance.mark', 'w10', ev.title, { status: 'excused' }], [3000, '', 'worker_id.release', 'w11', null, { number: 'MSC-MUL-0011' }], [3100, 'w11', 'registration.submit', 'w11'], [4400, '', 'worker_code.create'],
      [4500, 'w09', 'merch.item_save', null, 'MSC mug'], [5900, null, 'departments.add', null, dep.name], [7300, '', 'export', null, 'attendance', { rows: 128 }], [8800, 'w02', 'minutes.publish', null, 'Workers’ monthly meeting'], [10300, '', 'worker.status', 'w12', null, { from: 'active', to: 'suspended' }]
    ].concat([].concat.apply([], [0, 1].map(function (n) { return ['w03', 'w05', 'w06', 'w08', 'w10', 'w12', 'w13', 'w14'].map(function (id, i) { return [11800 + n * 9000 + i * 700, id, i % 2 ? 'registration.submit' : 'worker.activated', id]; }); })));
    return all.map(function (r, i) {
      return { id: 1000 - i, at: new Date(Date.now() - r[0] * 60000).toISOString(), action: r[2], actorWorker: r[1] || null, actorProfile: r[1] === null ? null : r[1] || 'office',
        actor: r[1] === null ? '' : r[1] ? name(r[1]) : 'Pst. Samuel Adeyemi', about: { personId: r[3] || undefined, person: r[3] ? name(r[3]) : undefined, thing: r[4] || undefined }, more: r[5] || {} };
    }).filter(function (x) {
      return (!last || x.id < last) && (!kind || kind.of.indexOf(x.action.split('.')[0]) !== -1) && (!from || new Date(x.at) >= from) &&
        (!q || [x.actor, x.about.person, x.about.thing].join(' · ').toLowerCase().indexOf(q) !== -1);
    }).slice(0, PAGE + 1);
  }

  var wait;
  F.q.addEventListener('input', function () { clearTimeout(wait); wait = setTimeout(load, 300, false); });
  F.kind.addEventListener('change', function () { load(false); });
  F.time.addEventListener('change', function () { load(false); });
  moreBtn.addEventListener('click', function () { load(true); });
  load(false);
})();
