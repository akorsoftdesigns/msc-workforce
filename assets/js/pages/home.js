/* ==========================================================================
   MSC Workforce — Home page
   Fills in the status, quick-action tiles, "My service", the
   profile checklist, the next meetings (Step 2.2, from events.js) and the
   latest announcements (Step 3.2), this week's birthdays (Step 3.3) and my
   open action items (Step 3.4), and "Volunteers needed" (Step 4.1).
   Tiles and their order are set in APP.quickActions (config.js).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW;
  if (!M) return;
  var w = M.worker;
  var info = M.info;

  // (Name, registration number etc. marked data-worker are filled by app.js.)

  // A church picture behind the blue card: the next one each time Home opens or the app comes back
  var hero = document.getElementById('hero-photo'), pictures = window.APP.heroPictures || [], HERO = 'mscw.hero';
  function nextPicture() {
    var i = -1;
    try { i = parseInt(localStorage.getItem(HERO), 10); } catch (e) { /* not remembered */ }
    i = i >= 0 ? (i + 1) % pictures.length : Math.floor(Math.random() * pictures.length);
    try { localStorage.setItem(HERO, i); } catch (e) { /* not remembered */ }
    var img = new Image();
    img.alt = ''; img.style.objectPosition = pictures[i][1];
    img.onload = function () {
      hero.appendChild(img); void img.offsetWidth;
      hero.querySelectorAll('img').forEach(function (x) { x.classList.toggle('is-on', x === img); if (x !== img) setTimeout(function () { x.remove(); }, 1000); });
    };
    img.src = 'assets/images/hero-' + pictures[i][0] + '.webp';     // no picture (offline): the plain blue stays
  }
  if (hero && pictures.length) {
    nextPicture();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) nextPicture(); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) nextPicture(); });
  }

  // Photo taken down, or the Worker ID still with the Directorate
  var noticeEl = document.getElementById('home-notice');
  if (noticeEl && (w.photoStatus === 'removed' || w.idPending)) {
    noticeEl.innerHTML = window.icon(w.photoStatus === 'removed' ? 'camera' : 'id-card') + '<span>' + (w.photoStatus === 'removed'
      ? '<strong>We need a new photo from you.</strong> The Workers’ Directorate said: “' + M.esc(w.photoNote) + '” <a href="register.html#photo">Add a new photo</a>'
      : '<strong>Your Worker ID is on its way.</strong> The Workers’ Directorate is taking a last look at your details, then they’ll release it.') + '</span>';
    noticeEl.hidden = false;
  } else if (noticeEl && M.waitingCount()) {
    var waiting = M.waitingCount();
    noticeEl.innerHTML = window.icon('clipboard') + '<span><strong>' + (waiting === 1 ? '1 person is' : waiting + ' people are') +
      ' waiting for you.</strong> <a href="registrations.html">Open Registrations</a></span>';
    noticeEl.hidden = false;
  }

  // Status pill on the summary banner
  var statusEl = document.getElementById('worker-status');
  if (statusEl) {
    statusEl.textContent = (window.APP.workerId.statusText || {})[info.status] || '';
    statusEl.className = 'pill pill-on-blue status-' + info.status;
  }

  // An office account has no worker record, so no number or Worker ID: its role, and its first job
  if (w.office) {
    statusEl.textContent = 'Administrator';
    document.getElementById('id-banner-name').textContent = info.roleName;
    document.getElementById('id-banner-number').hidden = true;
    var link = document.getElementById('id-banner-link'), regs = M.findModule('registrations');
    link.hidden = !regs || !M.canSee(regs);
    if (w.officeCard) {                                      // the Directorate has a Worker ID too (id.js)
      link.hidden = false;
      if (w.officeCard.number) {
        var num = document.getElementById('id-banner-number'); num.hidden = false; num.querySelector('strong').textContent = w.officeCard.number;
      }
    } else if (!link.hidden) { link.href = M.hrefFor(regs); link.innerHTML = window.icon('clipboard') + ' Open Registrations'; }
  }

  // No photo, no Worker ID (id.js): the button leads to adding one
  if ((!w.office || w.officeCard) && !info.hasPhoto) {
    var add = document.getElementById('id-banner-link');
    add.href = 'register.html#photo';
    add.innerHTML = window.icon('camera') + ' Add my photo';
  }

  // "My service" card, and "Your profile" below: not for an office account (it has no department, and keeps its own details on My Profile)
  var service = document.getElementById('my-service');
  if (w.office) ['my-service', 'profile-checklist'].forEach(function (id) { var el = document.getElementById(id); if (el) el.closest('.card').hidden = true; });
  if (service) {
    var rows = [
      ['Department', w.department],
      ['Team', w.team],
      ['Other departments', info.secondaryDepartments.join(', ')],
      ['Ministries', (w.ministries || []).join(', ')]
    ].filter(function (r) { return r[1]; });
    service.innerHTML = rows.map(function (r) {
      return '<div class="detail-row"><dt>' + M.esc(r[0]) + '</dt><dd>' + M.esc(r[1]) + '</dd></div>';
    }).join('');
  }

  // "Your profile" checklist: optional details the worker may still add
  var checklist = document.getElementById('profile-checklist');
  if (checklist) {
    var items = [
      { done: true, text: 'Registration approved' },
      { done: !!w.photo || (!!w.photoStatus && w.photoStatus !== 'removed'), text: w.photo || (w.photoStatus && w.photoStatus !== 'removed') ? 'Photo added' : 'Add a photo to open your Worker ID', link: 'register.html#photo' },
      { done: !!info.birthday, text: info.birthday ? 'Date of birth added' : 'Tell the Workers’ Directorate your date of birth' },
      { done: !!(w.consents && w.consents.processing), text: 'Privacy choices made' }
    ];
    if (info.status === 'pending') items[0] = { done: false, text: 'Waiting for approval by the Workers’ Directorate' };
    if (w.registrationStatus === 'info_needed') {
      items[0] = { done: false, text: 'The Workers’ Directorate needs more information before approving your registration: “' +
        w.infoRequest + '” Please reply to their email.' };
    }
    if (info.status === 'suspended') items[0] = { done: false, text: 'Your worker status is not active. Please contact the Workers’ Directorate.' };
    checklist.innerHTML = items.map(function (i) {
      return '<li class="check-item' + (i.done ? ' is-done' : '') + '">' +
        '<span class="check-mark">' + window.icon(i.done ? 'check' : 'arrow-right') + '</span>' +
        '<span>' + (i.link && !i.done && window.MSCSave.connected ? '<a href="' + i.link + '">' + M.esc(i.text) + '</a>' : M.esc(i.text)) + (i.done ? '<span class="sr-only"> (done)</span>' : '') + '</span></li>';
    }).join('');
  }

  // "Upcoming meetings": the next three this worker is invited to (Step 2.2)
  var meetings = document.getElementById('home-meetings');
  if (meetings && window.EV) {
    var next = window.EV.myEvents('upcoming').slice(0, 3);
    meetings.innerHTML = next.length
      ? next.map(function (e) { return window.EV.meetingHTML(e, false); }).join('')
      : '<li class="empty-state">' + window.icon('calendar-check') + '<p>No upcoming meetings for you yet.</p></li>';
  }

  // "Recent announcements": the latest two showing for this worker, pinned
  // first (Step 3.2). Connected: the database marked them (forMe).
  var anns = document.getElementById('home-announcements');
  if (anns && window.EV) {
    var nowMs = Date.now(), connected = !!(window.MSCSave && window.MSCSave.client());
    var latest = (window.DEMO.announcements || []).filter(function (a) {
      if (a.withdrawnAt || new Date(a.startsAt).getTime() > nowMs || new Date(a.endsAt).getTime() <= nowMs) return false;
      return connected ? !!a.forMe : window.EV.isInvited(a, w);
    }).sort(function (a, b) { return (b.pinned - a.pinned) || (new Date(b.startsAt) - new Date(a.startsAt)); }).slice(0, 2);
    anns.innerHTML = latest.length ? latest.map(function (a) {
      return '<li class="ann"><div class="ann-head"><h3 class="ann-title"><a href="announcements.html#a-' + M.esc(a.id) + '">' + M.esc(a.title) + '</a></h3>' +
        (a.pinned ? ' <span class="pill ann-pin">' + window.icon('pin') + ' Pinned</span>' : '') + '</div>' +
        '<p class="ann-meta"><time datetime="' + M.esc(a.startsAt) + '">' + M.esc(window.EV.day(a.startsAt)) + '</time></p>' +
        '<div class="ann-body"><p>' + M.esc(a.body) + '</p></div></li>';
    }).join('') : '<li class="empty-state">' + window.icon('megaphone') + '<p>No announcements for you right now.</p></li>';
  }

  // Birthdays (Step 3.3): a greeting on my own day, and today and the next 7 days
  if (window.BD) {
    var greet = window.BD.greetingHTML(w.preferredName || w.firstName);
    var greetEl2 = document.getElementById('home-greeting');
    if (greetEl2 && greet) { greetEl2.innerHTML = greet; greetEl2.hidden = false; }
    // Today's birthdays, for everyone (30 Dec 2026)
    var todays = window.BD.within(0, 0).filter(function (b) { return !b.isMe; }), strip = document.getElementById('home-birthday-today');
    if (strip && todays.length) {
      var paint = function (list) {
        strip.innerHTML = '<span class="bd-faces">' + list.slice(0, 3).map(function (p) { return p.face; }).join('') + '</span><span class="bd-today-text"><b>' +
          M.esc(list.length === 1 ? 'It’s ' + list[0].name + '’s birthday!' : list.length === 2 ? 'Happy birthday, ' + list[0].name + ' and ' + list[1].name + '!' : list.length + ' birthdays today!') + '</b><span>' +
          (list.some(function (p) { return p.wish; }) ? 'Tap to write a birthday wish' : 'Tap to celebrate') + '</span></span>' + window.icon('arrow-right');
        strip.hidden = false;
        // A picture here only opens the page, never the larger photo
        window.WF.showFaces();
      };
      window.BD.posts().then(function (posts) {
        var list = posts.filter(function (p) { return window.BD.isToday(p) && !p.isMe; });
        if (list.length) paint(list.map(function (p) { return { name: [String(p.title || '').replace(/\.$/, ''), p.firstName].filter(Boolean).join(' '), wish: p.canComment, face: window.WF.face(Object.assign({}, p, { id: p.workerId })) }; }));
      }).catch(function () {});
    }
    var bds = document.getElementById('home-birthdays');
    if (bds) bds.innerHTML = window.BD.listHTML(window.BD.within(0, 7).slice(0, 6), 'No birthdays this week.');
  }

  // "My action items" (Step 3.4): open ones, overdue and soonest first
  var acts = document.getElementById('home-actions');
  if (acts && window.MN) {
    var MN = window.MN, open = MN.mine().filter(function (a) { return a.status === 'open'; })
      .sort(function (a, b) { return (b.overdue - a.overdue) || MN.order(a, b); })
      .slice(0, (window.APP.meetingNotes || {}).homeItems || 5);
    acts.innerHTML = open.length ? open.map(function (a) {
      return '<li class="unit-row mn-action"><div class="unit-row-main">' +
        '<a class="unit-row-name" href="meeting-notes.html?e=' + encodeURIComponent(a.eventId) + '#actions">' + M.esc(a.description) + '</a> ' +
        MN.statusHTML(a) + '<span class="unit-row-meta">' + M.esc(a.eventTitle) + (a.dueOn ? ' · ' + M.esc(MN.dueText(a.dueOn)) : '') + '</span>' +
        '</div></li>';
    }).join('') : '<li class="empty-state">' + window.icon('check-square') + '<p>No open action items. Anything a meeting gives you appears here.</p></li>';
  }

  // "Volunteers needed" (Step 4.1): open slots I can offer to help with.
  // Shown only while there are some, and only if Settings allows (volunteers_home).
  var vols = document.getElementById('home-volunteers'), VO = window.VO;
  if (vols && VO && VO.homeCard() && !VO.noWorker()) {
    VO.call('volunteer_board').then(function (list) {
      var open = (list || []).filter(function (x) { return x.open && !x.mine && x.accepted < x.needed; })
        .slice(0, (window.APP.volunteers || {}).homeItems || 3);
      if (!open.length) return;
      vols.innerHTML = open.map(function (x) {
        return '<li class="unit-row sc-duty"><div class="unit-row-main">' +
          '<a class="unit-row-name" href="volunteer.html#s-' + M.esc(x.id) + '">' + M.esc(x.title) + '</a>' +
          '<span class="unit-row-meta">' + window.icon('calendar') + ' ' + M.esc(VO.timeText(x)) + '</span>' +
          '<span class="unit-row-meta">' + window.icon('ticket') + ' ' + M.esc(VO.eventText(x)) + ' · ' + M.esc(VO.placesText(x)) + '</span>' +
          '</div></li>';
      }).join('');
      document.getElementById('home-volunteers-card').hidden = false;
    }, function () {});
  }

  // Quick-action tiles
  var list = document.getElementById('quick-actions');
  if (list) {
    list.innerHTML = (window.APP.quickActions || [])
      .map(M.findModule)
      .filter(function (m) { return m && M.canSee(m) && !(w.office && m.key === 'my-departments'); })
      .map(function (m) {
        return '<li><a class="quick-action" href="' + M.esc(M.hrefFor(m)) + '">' +
          '<span class="quick-icon">' + window.icon(m.icon) + '</span>' +
          '<span>' + M.esc(m.label) + '</span></a></li>';
      }).join('');
  }

  // "Check in by location" (Step 5.3): shown only while a session is open for it
  if (window.LC) window.LC.card(document.querySelector('[data-location-card]'), { pop: true });
})();
