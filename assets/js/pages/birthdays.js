/* ==========================================================================
   MSC Workforce — Birthdays (birthdays.html), Step 3.3
   Today's birthdays with wishes, the next 7 days, and any month, from
   window.BD (birthdays.js).
   Everyone signed in as a worker sees the same church-wide list; it only
   holds every active worker (the church celebrates everyone, 27 Dec 2026).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, BD = window.BD;
  if (!M || !BD || M.denied) return;
  var icon = window.icon;
  var t = BD.today();

  function fill(el, list, empty, opts) { el.innerHTML = BD.listHTML(list, empty, opts); }

  /* ---- Posts: everyone sees the birthday, the person's department the wishes ---- */
  var esc = M.esc, WF = window.WF, UI = window.MSCAdmin, box = document.getElementById('bd-posts'), shown = [];
  function named(p) { return WF.displayName(p); }
  function called(p) { return [String(p.title || '').replace(/\.$/, ''), p.firstName].filter(Boolean).join(' '); }
  function agoText(iso) {
    var min = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
    return min < 1 ? 'Just now' : min < 60 ? min + ' min' : min < 1440 ? Math.floor(min / 60) + ' hr' : Math.floor(min / 1440) + (min < 2880 ? ' day' : ' days');
  }
  function onText(p) {
    if (BD.isToday(p)) return 'Today';
    return new Date(p.on + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  }
  function commentHTML(c, p) {
    var held = window.SAID.on('w|' + c.id, { what: 'wish', at: c.at, mine: c.mine, canRemove: c.canRemove, body: c.body, max: BD.MAX,      // Edit and Delete: press and hold (said.js)
      edit: function (t) { return BD.rewish(c.id, t).then(function () { return reload(); }); },
      remove: function () { return BD.unwish(c.id).then(function () { return reload(); }); } });
    return '<li class="bd-wish"><span class="bd-wish-face">' + WF.face(Object.assign({}, c, { id: c.authorId })) + '</span><div class="bd-wish-main"><div class="bd-bubble"' + held + '><b>' + esc(named(c)) + '</b><p' + (/^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{1F1E6}-\u{1F1FF}\u200D\uFE0F\s]){1,14}$/u.test(c.body) ? ' class="is-emoji"' : '') + '>' + esc(c.body) + '</p>' + window.SAID.arrow('w|' + c.id) + '</div>' +
      '<p class="bd-wish-foot"><span>' + esc(agoText(c.at)) + '</span>' + window.SAID.edited(c) + '</p></div></li>';
  }
  function postHTML(p) {
    var name = called(p), id = 'bp-' + esc(p.workerId), today = BD.isToday(p);
    return '<article class="card bd-post" aria-labelledby="' + id + '" data-post="' + esc(p.workerId) + '"><div class="bd-hero">' +
      WF.face(Object.assign({}, p, { id: p.workerId })) + '<p class="bd-when">' + icon('cake') + ' ' + esc(onText(p)) + '</p>' +
      '<h2 class="bd-title" id="' + id + '">' + (p.isMe ? 'Happy birthday, ' + esc(p.firstName) + '!' : today ? 'It’s ' + esc(name) + '’s birthday!' : esc(name) + ' had a birthday') + '</h2>' +
      '<p class="bd-sub">' + esc([named(p), p.department].filter(Boolean).join(' · ')) + '</p></div>' +
      (!p.comments ? '' : '<div class="bd-talk">' +
        (p.comments.length ? '<ul class="bd-wishes" role="list">' + p.comments.map(function (c) { return commentHTML(c, p); }).join('') + '</ul>' : '<p class="hint">' + (p.canComment && !p.isMe ? 'Be the first to celebrate ' + esc(name) + '.' : 'No wishes yet.') + '</p>') +
        (!p.canComment ? '' : (p.isMe ? '' : '<div class="bd-quick">' + (window.APP.birthdays.quick || []).map(function (q) { return '<button type="button" class="bd-chip" data-quick="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>') +
          '<form class="bd-form" novalidate><label class="sr-only" for="w-' + esc(p.workerId) + '">' + (p.isMe ? 'Your reply' : 'Your wish for ' + esc(name)) + '</label>' +
          '<div class="bd-field"><input class="input" id="w-' + esc(p.workerId) + '" type="text" maxlength="' + BD.MAX + '" autocomplete="off" placeholder="' + (p.isMe ? 'Say thank you' : 'Write a birthday wish') + '">' + window.EMO.button('w-' + p.workerId) + '</div>' +
          '<button class="btn btn-primary" type="submit" aria-label="Post your ' + (p.isMe ? 'reply' : 'wish') + '">' + icon('send') + '</button></form>') +
        '<p class="hint bd-who">' + icon('users') + ' Only ' + esc(p.department || 'the same department') + ' can see and write here.</p></div>') + '</article>';
  }
  function draw(list) {
    shown = list;
    box.innerHTML = (list.some(BD.isToday) ? '' : '<section class="card"><div class="empty-state">' + icon('cake') + '<p>No birthdays today.</p></div></section>') + list.map(postHTML).join('');
    WF.showFaces();
  }
  function reload(focus) {
    return BD.posts().then(function (l) { draw(l); if (focus) { var f = document.getElementById(focus); if (f) f.focus({ preventScroll: true }); } });
  }
  function send(card, words) {
    var id = card.getAttribute('data-post'), all = card.querySelectorAll('button, input');
    all.forEach(function (x) { x.disabled = true; });
    BD.wish(id, words).then(function () { return reload('w-' + id); }).catch(function (e) {
      all.forEach(function (x) { x.disabled = false; });
      UI.toast(e.message);
    });
  }
  box.addEventListener('submit', function (e) { e.preventDefault(); send(e.target.closest('[data-post]'), e.target.querySelector('input').value); });
  box.addEventListener('click', function (e) {
    var q = e.target.closest('[data-quick]');
    if (q) send(q.closest('[data-post]'), q.getAttribute('data-quick'));
  });
  reload().catch(function () { box.innerHTML = '<section class="card"><div class="empty-state" role="alert">' + icon('alert') + '<p>We couldn’t load today’s birthdays. Check your internet and open this page again.</p></div></section>'; });

  fill(document.getElementById('bd-week'), BD.within(1, 7), 'No birthdays in the next 7 days.');

  var pick = document.getElementById('bd-month-pick');
  var monthList = document.getElementById('bd-month');
  var monthCount = document.getElementById('bd-month-count');
  pick.innerHTML = BD.MONTHS.map(function (m, i) {
    return '<option value="' + (i + 1) + '"' + (i + 1 === t.m ? ' selected' : '') + '>' + m + '</option>';
  }).join('');
  function showMonth() {
    var m = +pick.value, list = BD.inMonth(m);
    monthCount.textContent = list.length + (list.length === 1 ? ' birthday' : ' birthdays') + ' in ' + BD.MONTHS[m - 1];
    fill(monthList, list, 'No birthdays in ' + BD.MONTHS[m - 1] + '.', { dateOnly: true });
  }
  pick.addEventListener('change', showMonth);
  showMonth();
})();
