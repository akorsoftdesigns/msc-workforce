/* ==========================================================================
   MSC Workforce — Announcements (announcements.html), Step 3.2
   "For you": the announcements showing now for the signed-in worker, pinned
   first, then newest. Leaders (APP.permissions.postAnnouncements) also get
   "Manage announcements": write one for their group, choose who it is for,
   edit it, or withdraw it with a reason; ended and withdrawn ones stay listed
   there for them.
   Who may post where: the Directorate anyone; department heads and
   assistants their own department; team leaders their own team. The database
   applies the same rule (save_announcement / withdraw_announcement) and sends
   the notifications.
   Demo: changes stay in memory until the page is reloaded.
   Connected: every change goes through the database first (MSCSave).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, EV = window.EV, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !WF || !EV || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO;
  var esc = M.esc, icon = window.icon, role = M.role;
  var PERM = 'postAnnouncements';
  var T = APP.announcements || {};
  var days = T.days || 30, MAX_DAYS = T.maxDays || 365;
  var PICK = { role: role, perm: PERM, prefix: 'For: ' };

  DEMO.announcements = DEMO.announcements || [];
  var canPost = !!WF.scopeOf(role, PERM);
  var forYou = document.getElementById('for-you');
  var forCount = document.getElementById('for-you-count');
  var manageSection = document.getElementById('manage-section');
  var manageList = document.getElementById('manage-list');
  var showSel = document.getElementById('a-show');

  /* ---- Which announcements ------------------------------------------------- */
  function now() { return Date.now(); }
  function state(a) {
    if (a.withdrawnAt) return 'withdrawn';
    if (new Date(a.endsAt).getTime() <= now()) return 'ended';
    if (new Date(a.startsAt).getTime() > now()) return 'later';
    return 'showing';
  }
  function canManage(a) { return canPost && EV.canManage(role, a.departmentId, a.teamId, PERM); }
  /** Showing now and for me. Connected: the database said so; demo: worked out here. */
  function isForMe(a) {
    if (state(a) !== 'showing') return false;
    return Save.client() ? !!a.forMe : EV.isInvited(a, DEMO.currentWorker);
  }
  function newestFirst(a, b) { return new Date(b.startsAt) - new Date(a.startsAt); }
  function mine() {
    return DEMO.announcements.filter(isForMe).sort(function (a, b) { return (b.pinned - a.pinned) || newestFirst(a, b); });
  }
  function byId(id) { return DEMO.announcements.filter(function (a) { return a.id === id; })[0]; }
  /** "Church-wide", a department or "Team (Department)" */
  function groupName(a) {
    if (a.teamId) { var t = EV.team(a.teamId); return t ? t.team.name + ' (' + t.department.name + ')' : 'A team'; }
    if (a.departmentId) { var d = WF.department(a.departmentId); return d ? d.name : 'A department'; }
    return 'Church-wide';
  }
  function lastDay(a) { return EV.day(new Date(new Date(a.endsAt).getTime() - 1).toISOString()); }

  /* ---- Drawing --------------------------------------------------------------- */
  /** The text as paragraphs: blank lines start a new one; line breaks are kept. */
  function bodyHTML(text) {
    return String(text || '').split(/\n\s*\n/).map(function (p) {
      return '<p>' + esc(p.trim()).split('\n').join('<br>') + '</p>';
    }).join('');
  }
  function actionsHTML(a) {
    if (!canManage(a) || a.withdrawnAt) return '';
    var act = function (what, pic, words) { return '<button class="icon-act" type="button" title="' + words + '" data-act="' + what + '|' + esc(a.id) + '">' + icon(pic) + '<span class="sr-only">' + words + ': ' + esc(a.title) + '</span></button>'; };
    return '<div class="row-actions icon-acts">' + act('edit', 'pencil', 'Edit') + act('withdraw', 'eye-off', 'Withdraw') +
      // Step 5.5: tell people on WhatsApp (only once it's showing)
      (window.SHARE && new Date(a.startsAt) <= new Date() ? window.SHARE.button('announcement', {
        title: a.title, text: window.SHARE.short(a.body, 280), link: window.SHARE.appLink('announcements.html')
      }, a.title, true) : '') +
      '</div>';
  }
  function itemHTML(a) {
    return '<li class="ann" id="a-' + esc(a.id) + '" tabindex="-1">' +
      '<div class="ann-head"><h3 class="ann-title">' + esc(a.title) + '</h3>' +
        (a.pinned ? ' <span class="pill ann-pin">' + icon('pin') + ' Pinned</span>' : '') + '</div>' +
      '<p class="ann-meta">' + esc(groupName(a)) + ' · ' + (a.postedBy ? esc(a.postedBy) + ' · ' : '') +
        '<time datetime="' + esc(a.startsAt) + '">' + esc(EV.day(a.startsAt)) + '</time></p>' +
      '<div class="ann-body">' + bodyHTML(a.body) + '</div>' +
      actionsHTML(a) + talkHTML(a) + '</li>';
  }
  /* Noted, comments and replies (talk.js), while it's showing */
  var TALK = window.TALK, talks = {};
  function talkHTML(a) {
    if (state(a) === 'showing') return TALK.slot('announcement', a.id, talks[a.id]);
    // Ended: what it said and what people wrote, to read only
    return state(a) === 'ended' ? '<div class="ann-past"><div class="ann-body">' + bodyHTML(a.body) + '</div>' + TALK.slot('announcement', a.id, talks[a.id], { readOnly: true }) + '</div>' : '';
  }
  function getTalk(ids) { return TALK.announcements(ids, function (id) { return canManage(byId(id)); }).then(function (t) { Object.assign(talks, t); return t; }); }
  var PILL = { showing: ['status-active', 'Showing'], later: ['status-pending', 'Not yet showing'], ended: ['', 'Ended'], withdrawn: ['status-suspended', 'Withdrawn'] };
  function manageRowHTML(a) {
    var st = state(a), pill = PILL[st];
    return '<li class="unit-row' + (st === 'showing' || st === 'later' ? '' : ' is-inactive') + '">' +
      '<div class="unit-row-main"><span class="unit-row-name">' + esc(a.title) + '</span>' +
        '<span class="status-pill ' + pill[0] + '">' + pill[1] + '</span>' + (a.pinned ? '<span class="status-pill">Pinned</span>' : '') +
        '<span class="unit-row-meta">' + esc(groupName(a)) + ' · For: ' + esc(EV.audienceText(EV.audience(a))) + '</span>' +
        '<span class="unit-row-meta">' + (st === 'withdrawn'
          ? 'Withdrawn: ' + esc(a.withdrawnReason || 'no reason given')
          : (st === 'ended' ? 'Ended on ' : 'Shows until the end of ') + esc(lastDay(a))) + '</span>' +
      '</div>' + actionsHTML(a) + (isForMe(a) ? '' : talkHTML(a)) + '</li>';
  }
  var EMPTY = {
    showing: 'Nothing showing for your group right now.',
    ended: 'No announcements have ended yet.',
    withdrawn: 'No announcements have been withdrawn.'
  };
  function render() {
    var list = mine();
    forCount.textContent = list.length ? list.length + (list.length === 1 ? ' announcement' : ' announcements') : '';
    forYou.innerHTML = list.length ? list.map(itemHTML).join('')
      : '<li class="empty-state">' + icon('megaphone') + '<p>No announcements for you right now. New ones appear here, and in your notifications.</p></li>';
    drawTalk();
    if (!canPost) return;
    var which = showSel.value;
    var rows = DEMO.announcements.filter(canManage).filter(function (a) {
      var st = state(a); return which === 'showing' ? (st === 'showing' || st === 'later') : st === which;
    }).sort(newestFirst);
    manageList.innerHTML = rows.length ? rows.map(manageRowHTML).join('')
      : '<li class="empty-state">' + icon('megaphone') + '<p>' + esc(EMPTY[which]) + '</p></li>';
    WF.showFaces();
  }
  /** Fetches the talk of what is showing and isn't here yet */
  function drawTalk() {
    var ids = DEMO.announcements.filter(function (a) { return (state(a) === 'showing' || (state(a) === 'ended' && showSel.value === 'ended')) && !(a.id in talks) && (isForMe(a) || canManage(a)); }).map(function (a) { return a.id; });
    ids.forEach(function (id) { talks[id] = null; });
    if (ids.length) getTalk(ids).then(render).catch(function (e) { ids.forEach(function (id) { delete talks[id]; }); UI.toast(e.message); });
    WF.showFaces();
  }

  /* ---- Writing and editing ----------------------------------------------------- */
  function today() { return EV.fromISO(new Date().toISOString()).date; }
  function groupValue(a) { return a.teamId ? 't:' + a.teamId : a.departmentId ? 'd:' + a.departmentId : 'church'; }
  function openEditor(a) {
    var isNew = !a, choices = EV.groupChoices(role, PERM);
    if (!isNew && !choices.some(function (c) { return c.value === groupValue(a); })) choices.unshift({ value: groupValue(a), label: groupName(a) });
    if (!choices.length) { UI.toast('Your role can’t post announcements.'); return; }
    var startGroup = a ? groupValue(a) : choices[0].value;
    var g0 = EV.parseGroup(startGroup);
    var startAudience = a ? EV.audience(a) : EV.defaultAudience(g0.dept, g0.team);
    var startEnd = a ? EV.fromISO(new Date(new Date(a.endsAt).getTime() - 1).toISOString()).date : EV.addDays(today(), days);
    var latest = EV.addDays(today(), MAX_DAYS);

    UI.openForm({
      title: isNew ? 'Write an announcement' : 'Change announcement',
      intro: isNew ? 'The people you choose see it on their Announcements page and get a notification, unless they’ve turned those off.'
                   : 'Saving doesn’t notify people again. Anyone you add gets a notification.',
      submitLabel: isNew ? 'Post announcement' : 'Save changes',
      fields: [
        { name: 'title', label: 'Title', required: true, maxlength: 120, value: a ? a.title : '' },
        { name: 'body', label: 'Announcement', type: 'textarea', required: true, maxlength: 4000, value: a ? a.body : '',
          hint: 'Leave a blank line between paragraphs. Up to 4,000 characters.' },
        { name: 'group', label: 'Whose announcement is it?', type: 'select', required: true, value: startGroup, options: choices,
          hint: 'Decides who can change or withdraw it.' },
        { name: 'audience', label: 'Who is it for?', type: 'custom', required: true,
          hint: 'Only these people see it.', html: EV.audienceField(startGroup, startAudience, PICK) },
        { name: 'endsOn', label: 'Last day it shows', type: 'date', required: true, value: startEnd,
          hint: 'It stops showing at the end of this day. At most a year ahead.' },
        { name: 'pinned', label: 'Pin to the top', type: 'checkbox', value: a ? a.pinned : false,
          hint: 'Pinned announcements are listed first.' }
      ],
      onReady: function (form) {
        form.elements.endsOn.min = today();
        form.elements.endsOn.max = latest;
        EV.wireAudience(form, PICK);
      },
      collect: function (form) { return { audience: EV.readAudience(form) }; },
      validate: function (v) {
        var err = {};
        if (v.title.length < 3) err.title = 'Give the announcement a title of 3 to 120 characters.';
        if (!v.body) err.body = 'Write the announcement.';
        if (!v.audience.length) err.audience = { text: 'Choose who the announcement is for.', focus: 'input[name="aud"]' };
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v.endsOn)) err.endsOn = 'Choose the last day it shows.';
        else if (v.endsOn < today()) err.endsOn = 'The last day can’t be in the past.';
        else if (v.endsOn > latest) err.endsOn = 'Choose a last day within a year.';
        return err;
      },
      onSave: function (v) {
        var g = EV.parseGroup(v.group);
        var aud = v.audience.some(function (p) { return p.kind === 'all'; }) ? [{ kind: 'all', refId: '' }] : v.audience;
        var details = { title: v.title, body: v.body, departmentId: g.dept || null, teamId: g.team || null, pinned: v.pinned, endsOn: v.endsOn };
        var endsAt = EV.toISO(EV.addDays(v.endsOn, 1), '00:00');
        return Save.save(function (db) {
          return db.rpc('save_announcement', { p_id: isNew ? null : a.id, p: details, p_audience: aud });
        }, function (id) {
          var item = a || { id: id || ('a' + Date.now()), startsAt: new Date().toISOString(), postedBy: WF.displayName(DEMO.currentWorker || {}),
            withdrawnAt: '', withdrawnReason: '' };
          Object.assign(item, { title: v.title, body: v.body, departmentId: g.dept, teamId: g.team, pinned: v.pinned,
            endsAt: endsAt, audience: aud, forMe: EV.isInvited({ audience: aud }, DEMO.currentWorker) });
          if (isNew) DEMO.announcements.push(item);
          showSel.value = 'showing';
          render();
          UI.toast((isNew ? 'Announcement posted' : 'Announcement saved') + Save.note + '.');
        });
      }
    });
  }

  function openWithdraw(a) {
    UI.openForm({
      title: 'Withdraw announcement',
      intro: '“' + a.title + '” stops showing straight away and its notifications are removed. This can’t be undone.',
      submitLabel: 'Withdraw',
      fields: [{ name: 'reason', label: 'Reason', type: 'textarea', required: true, maxlength: 300,
        hint: 'Kept with the announcement for leaders. Workers don’t see it.' }],
      validate: function (v) { return v.reason.length < 3 ? { reason: 'Give a short reason (3 to 300 characters).' } : {}; },
      onSave: function (v) {
        return Save.save(function (db) {
          return db.rpc('withdraw_announcement', { p_id: a.id, p_reason: v.reason });
        }, function () {
          a.withdrawnAt = new Date().toISOString(); a.withdrawnReason = v.reason; a.forMe = false;
          render();
          UI.toast('Announcement withdrawn' + Save.note + '.');
        });
      }
    });
  }

  /* ---- Actions ------------------------------------------------------------------ */
  function onAct(e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var p = b.getAttribute('data-act').split('|'), a = byId(p[1]);
    if (!a) return;
    if (p[0] === 'edit') openEditor(a); else openWithdraw(a);
  }
  [forYou, manageList].forEach(function (el) { TALK.wire(el, 'announcement', function (id) { return getTalk([id]).then(function (t) { return t[id]; }); }); });
  forYou.addEventListener('click', onAct);
  manageList.addEventListener('click', onAct);

  /* ---- Start ----------------------------------------------------------------------- */
  manageSection.hidden = !canPost;
  if (canPost) {
    document.getElementById('write-announcement').addEventListener('click', function () { openEditor(null); });
    showSel.addEventListener('change', render);
  }
  function start() {
    render();
    // Opened from a notification (#a-<id>): bring that announcement into view
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) { target.classList.add('is-target'); target.focus(); }
  }
  var db = Save.client();
  if (!db || !canPost) { start(); return; }
  // Connected: the last day offered by default is the church's setting
  db.from('settings').select('value').eq('key', 'announcement_days').then(function (r) {
    var n = r && !r.error && r.data && r.data[0] ? Number(r.data[0].value) : NaN;
    if (n >= 1 && n <= MAX_DAYS) days = n;
  }, function () {}).then(start);
})();
