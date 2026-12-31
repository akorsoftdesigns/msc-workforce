/* ==========================================================================
   MSC Workforce — shared app shell
   Builds the parts every page shares, around the page's own <main id="main">:
     - sidebar menu (desktop), collapsible
     - top header (notifications, profile)
     - bottom navigation bar + "More" menu (phone and tablet)
     - demo notice with a "Viewing as" role switcher (while APP.demoMode is on)
   Menu items, their order and who sees them come from APP.nav (config.js).
   The only things remembered in the browser (localStorage) are the demo role
   and whether the sidebar is collapsed. No personal data is stored.
   ========================================================================== */
(function () {
  'use strict';

  var APP = window.APP;
  var DEMO = window.DEMO || {};
  var icon = window.icon;
  var STORE_ROLE = 'mscw.demoRole';
  var STORE_COLLAPSED = 'mscw.sidebarCollapsed';
  var STORE_ASKED = 'mscw.theme-asked';         // the dark mode question was answered on this device

  /* ---- Small helpers ---------------------------------------------------- */
  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) { /* storage blocked: fall back to defaults */ }
    return null;
  }
  // From shared.js
  var esc = window.MSC.esc;
  var findModule = window.MSC.findModule;
  var hrefFor = window.MSC.hrefFor;
  var brandHTML = window.MSC.brandHTML;

  /* ---- Current role (demo) and page ------------------------------------- */
  var roleKeys = APP.roles.map(function (r) { return r.key; });
  // Connected mode: the role comes from the database (data.js). Demo: the switcher.
  // ?role=… in the address does the same as the switcher (made-up data only)
  var askedRole = APP.dataMode === 'connected' ? '' : new URLSearchParams(location.search).get('role');
  if (roleKeys.indexOf(askedRole) !== -1) store(STORE_ROLE, askedRole);
  var role = DEMO.connectedRole || store(STORE_ROLE);
  if (roleKeys.indexOf(role) === -1) role = DEMO.defaultRole || roleKeys[0];

  function canSee(item) {
    return item.roles === 'all' || (item.roles || []).indexOf(role) !== -1;
  }

  var pageKey = document.body.getAttribute('data-page');
  var currentKey = pageKey === 'coming-soon'
    ? (new URLSearchParams(location.search).get('m') || '')
    : pageKey;
  var currentModule = findModule(currentKey);
  var activeKey = currentModule && currentModule.nav ? currentModule.nav : currentKey;

  var worker = DEMO.currentWorker || {};
  var unread = DEMO.unreadNotifications || 0;

  // Demo only: add ?status=pending, ?status=info or ?status=suspended to a page
  // address to preview how it looks for a worker who isn't active yet.
  // 'info' = still pending, and the Directorate has asked for more information.
  var statusParam = new URLSearchParams(location.search).get('status');
  if (APP.dataMode !== 'connected' && ['active', 'pending', 'suspended'].indexOf(statusParam) !== -1) worker.status = statusParam;
  if (APP.dataMode !== 'connected' && statusParam === 'nophoto') { worker.photo = ''; worker.photoPath = ''; }
  // ?role=directorate&status=office: the Directorate's own account (no worker record)
  if (APP.dataMode !== 'connected' && statusParam === 'office') {
    worker = DEMO.currentWorker = { id: null, office: true, status: 'active', registration: 'pending', regNo: '', notify: {}, notifyEmail: {}, secondaryDepartments: [], ministries: [], consents: {},
      photo: APP.officePhoto, photoPath: 'demo', officeDetails: { title: 'Pst.', first_name: 'Samuel', last_name: 'Adeyemi' }, officeCard: { name: 'Samuel Adeyemi', number: 'MSC-DIR-0001', token: 'demo-directorate-0001' } };
  }
  if (APP.dataMode !== 'connected' && statusParam === 'info') {
    worker.status = 'pending';
    worker.registrationStatus = 'info_needed';
    worker.infoRequest = DEMO.infoRequestExample || '';
  }

  /** Their position, as on the Worker ID. The one in their own department comes first;
      one held in another department or team names it: "HoD, Evangelism". */
  function positionOf(w) {
    var names = APP.cardPositions, found = '';
    var depts = (DEMO.departments || []).slice().sort(function (a, b) { return (b.id === w.departmentId) - (a.id === w.departmentId); });
    if (!w.id) return '';
    depts.forEach(function (d) {
      (APP.positions || []).forEach(function (p) {
        if (!found && (d.leaders || {})[p.key] === w.id) found = p.card + (d.id === w.departmentId ? '' : ', ' + d.name);
      });
    });
    if (!found) depts.forEach(function (d) {
      (d.teams || []).forEach(function (t) {
        if (t.leaderId === w.id && (!found || t.name === w.team)) found = names.teamLead + (t.name === w.team ? '' : ', ' + t.name);
      });
    });
    return found || names.member;
  }

  /** The top bar's name: title and first name, "Sis Grace"; never a role. An office account (no worker
      record) uses the name saved on My Profile, or on its Worker ID. */
  function callName(w) {
    var d = w.officeDetails || {}, first = w.preferredName || w.firstName || d.preferred_name || d.first_name;
    if (first) return [String(w.title || d.title || '').replace(/\.$/, ''), first].filter(Boolean).join(' ');
    return (w.officeCard && w.officeCard.name) || (w.office && w.officeDetails ? 'Add your name' : 'Welcome');
  }

  /** Ready-made display values for the worker, shared by all pages. */
  function workerInfo(w) {
    var depts = DEMO.departments || [];
    function deptName(id) {
      for (var i = 0; i < depts.length; i++) if (depts[i].id === id) return depts[i].name;
      return id;
    }
    var roleObj = APP.roles.filter(function (r) { return r.key === role; })[0] || {};
    var birthday = w.birthMonth && w.birthDay
      ? new Date(2000, w.birthMonth - 1, w.birthDay).toLocaleDateString('en-US', { day: 'numeric', month: 'long' })
      : '';
    return {
      displayName: w.preferredName || w.firstName || 'there',
      callName: callName(w),
      fullName: [w.title, w.firstName, w.middleName, w.lastName].filter(Boolean).join(' '),
      cardName: [w.title, w.firstName, w.lastName].filter(Boolean).join(' '),
      initials: ((w.firstName || '?').charAt(0) + (w.lastName || '').charAt(0)).toUpperCase(),
      // The registration number is issued when the registration is approved
      regNo: w.status === 'pending' ? 'Given once approved' : w.idPending ? 'On its way' : (w.regNo || ''),
      unit: [w.department, w.team].filter(Boolean).join(' · '),
      roleLabel: roleObj.label || '',
      roleName: (roleObj.label || '').replace(/ \(.*\)$/, '').replace(/'/g, '’'),
      status: w.status || 'pending',
      birthday: birthday,
      // For the worker and the Directorate only
      birthDate: birthday && w.birthYear ? birthday + ', ' + w.birthYear : birthday,
      secondaryDepartments: (w.secondaryDepartments || []).map(deptName),
      approvedOn: w.approvedOn
        ? new Date(w.approvedOn + 'T12:00:00').toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
        : ''
    };
  }
  var info = workerInfo(worker);
  /** The Worker ID opens only with a photo on it (the database holds back the QR code too) */
  info.hasPhoto = worker.photoStatus !== 'removed' && !!(worker.photo || worker.photoPath);
  if (APP.dataMode === 'connected' && !info.hasPhoto) try { localStorage.removeItem('mscw.offline.id'); } catch (e) { /* no storage: no offline copy either */ }

  /* ---- Markup builders --------------------------------------------------- */
  function countBadge() {
    return unread ? '<span class="count-badge">' + unread + '<span class="sr-only"> unread</span></span>' : '';
  }
  /** People waiting for the Directorate: to approve, to release a Worker ID, or a new photo to check */
  function waitingCount() {
    if (!canSee(findModule('registrations') || { roles: [] })) return 0;
    return (DEMO.registrations || []).filter(function (r) { return ['submitted', 'under_review', 'duplicate_review'].indexOf(r.status) !== -1; }).length +
      [DEMO.currentWorker].concat(DEMO.workers || []).filter(function (w) {
        return w && !w.mergedInto && w.status === 'active' && !w.setupPending && (w.idPending ? w.photoStatus !== 'removed' : w.photoStatus === 'waiting');
      }).length;
  }
  /* The bell at the top right is the only counter in the app (30 Dec 2026). The app's icon on
     the phone follows it: alerts already read leave the phone's tray, because Android counts
     those on the icon, and an iPhone gets the same number as the bell. */
  function phoneIcon(n) {
    try {
      if (n && navigator.setAppBadge) navigator.setAppBadge(n).catch(function () {});
      if (!n && navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {});
      if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(function (reg) {
        if (!reg || !reg.getNotifications) return;
        return reg.getNotifications().then(function (shown) {
          if (!shown.length) return;
          var db = window.MSCSave && window.MSCSave.client();
          if (!n || !db) { if (!n) shown.forEach(function (x) { x.close(); }); return; }
          return db.rpc('my_notifications', { p_limit: 200 }).then(function (r) {   // an alert's tag is its notification's id
            var open = (r.data || []).filter(function (x) { return !x.read_at; }).map(function (x) { return x.id; });
            if (!r.error) shown.forEach(function (x) { if (open.indexOf(x.tag) === -1) x.close(); });
          });
        });
      }).catch(function () {});
    } catch (e) { /* not on this device */ }
  }
  /** The bell shows n unread; the phone's icon follows */
  function setUnread(n) {
    unread = n; DEMO.unreadNotifications = n;
    document.querySelectorAll('.header-bell').forEach(function (a) {
      var b = a.querySelector('.count-badge');
      if (b) b.remove();
      if (n) a.insertAdjacentHTML('beforeend', countBadge());
    });
    phoneIcon(n);
  }
  /** Asks the database again: when the app comes back on screen, or something was read elsewhere */
  function refreshUnread() {
    var db = window.MSCSave && window.MSCSave.client();
    if (db) db.rpc('unread_notifications').then(function (r) { if (!r.error) setUnread(Number(r.data) || 0); }, function () {});
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refreshUnread(); });
  if (window.MSCSave && window.MSCSave.client()) phoneIcon(unread);

  // Which menu item is lit: every page has one. A page for one event (meals.html?e=…) belongs to Events for the
  // people who manage events; an item this person doesn't have gives way to the next one, and at last to Home.
  var menuKey = [new URLSearchParams(location.search).get('e') && document.body.getAttribute('data-menu-event'), activeKey, currentModule && currentModule.navElse, 'home']
    .filter(function (k) { var m = k && findModule(k); return m && APP.nav.indexOf(m) !== -1 && canSee(m); })[0];

  function navLinkHTML(item) {
    var current = item.key === menuKey ? ' aria-current="page"' : '';
    var soon = item.href ? '' : '<span class="soon-tag">Soon</span>';
    return '<a class="nav-link" href="' + esc(hrefFor(item)) + '" data-label="' + esc(item.label) + '"' + current + '>' +
      icon(item.icon) + '<span class="nav-label">' + esc(item.label) + '</span>' + soon + '</a>';
  }

  function navGroupsHTML(items, idPrefix) {
    return APP.navGroups.map(function (group) {
      // groupFor lets one item sit in a different menu section for some roles
      var list = items.filter(function (i) { return ((i.groupFor && i.groupFor[role]) || i.group) === group.key; });
      if (!list.length) return '';
      var titleId = idPrefix + '-' + group.key;
      return '<div class="nav-group"><p class="nav-group-title" id="' + titleId + '">' + esc(group.label) + '</p>' +
        '<ul role="list" aria-labelledby="' + titleId + '">' +
        list.map(function (i) { return '<li>' + navLinkHTML(i) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
  }

  var visibleNav = APP.nav.filter(canSee);
  var home = findModule('home');

  /* ---- Build the shell --------------------------------------------------- */
  var app = document.getElementById('app');
  var main = document.getElementById('main');
  if (!app || !main) return;

  // Sidebar (desktop)
  var sidebar = document.createElement('div');
  sidebar.className = 'sidebar';
  sidebar.innerHTML =
    '<div class="sidebar-top">' +
      '<a class="brand" href="' + esc(hrefFor(home)) + '">' + brandHTML('white') + '<span class="sr-only"> home</span></a>' +
      '<button class="sidebar-toggle" type="button" aria-expanded="true" aria-controls="sidebar-nav">' +
        icon('panel-left') + '<span class="sr-only">Collapse menu</span></button>' +
    '</div>' +
    '<nav id="sidebar-nav" aria-label="Main menu">' + navGroupsHTML(visibleNav, 'side') + '</nav>';

  // Header
  var notifications = findModule('notifications');
  var profile = findModule('profile');
  var header = document.createElement('header');
  header.className = 'app-header';
  header.innerHTML =
    '<a class="me-link" href="' + esc(hrefFor(profile)) + '">' +
      '<span class="avatar" aria-hidden="true" data-worker="initials"></span>' +
      '<span class="me-words"><span class="me-greeting" data-greeting></span><span class="me-name">' + esc(info.callName) + '</span></span>' +
      '<span class="sr-only">, my profile</span></a>' +
    '<div class="header-spacer"></div>' +
    '<button class="icon-btn header-help" type="button" aria-haspopup="dialog" aria-controls="help-sheet">' + icon('help') + '<span class="sr-only">Help</span></button>' +
    '<a class="icon-btn header-bell" href="' + esc(hrefFor(notifications)) + '"' + (activeKey === 'notifications' ? ' aria-current="page"' : '') + '>' + icon('bell') +
      '<span class="sr-only">Notifications</span>' + countBadge() + '</a>';

  // Demo notice + role switcher
  var demo = null;
  if (APP.demoMode) {
    demo = document.createElement('div');
    demo.className = 'demo-banner';
    demo.setAttribute('role', 'note');
    demo.innerHTML =
      '<p><strong>Demo</strong> · Fictional data. Nothing is saved. ' +
        '<a href="' + esc(hrefFor(findModule('register'))) + '">Preview registration</a></p>' +
      '<label for="demo-role">Viewing as <select id="demo-role">' +
      APP.roles.map(function (r) {
        return '<option value="' + esc(r.key) + '"' + (r.key === role ? ' selected' : '') + '>' + esc(r.label) + '</option>';
      }).join('') + '</select></label>';
  }

  // Connected: "Sign out" at the end of the menu (sidebar and the phone's More sheet)
  var signOutHTML = APP.dataMode === 'connected'
    ? '<div class="nav-group"><ul role="list"><li><a class="nav-link" href="' +
        esc(((APP.connection && APP.connection.signInPage) || 'signin.html') + '?signout=1') +
        '" data-label="Sign out">' + icon('log-out') + '<span class="nav-label">Sign out</span></a></li></ul></div>'
    : '';
  // Light, Dark or Same as device: on the Settings page (theme.js keeps the choice on this device)
  function themeHTML() {
    return '<fieldset class="theme-pick"><legend>Theme</legend><div class="theme-opts">' +
      [['light', 'Light', 'sun'], ['dark', 'Dark', 'moon'], ['auto', 'Same as device', 'devices']].map(function (o) {
        return '<label><input type="radio" name="theme" value="' + o[0] + '">' + icon(o[2]) + '<span>' + o[1] + '</span></label>';
      }).join('') + '</div></fieldset>';
  }
  function showTheme() {
    document.querySelectorAll('.theme-pick input').forEach(function (i) { i.checked = i.value === window.MSCTheme.choice(); });
  }
  document.addEventListener('change', function (e) {
    if (!e.target.closest || !e.target.closest('.theme-pick')) return;
    window.MSCTheme.choose(e.target.value);
    store(STORE_ASKED, '1');                                 // they know where it is: no need to ask
    showTheme();
  });
  if (signOutHTML) sidebar.querySelector('#sidebar-nav').insertAdjacentHTML('beforeend', signOutHTML);

  // Bottom navigation (phone and tablet)
  var mobileKeys = APP.mobileNav || [];
  var bottomItems = mobileKeys.map(findModule).filter(function (i) { return i && canSee(i); });
  var moreItems = visibleNav.filter(function (i) { return mobileKeys.indexOf(i.key) === -1 && i.key !== 'notifications'; });   // the bell opens those
  var moreActive = moreItems.some(function (i) { return i.key === activeKey; });
  var bottom = document.createElement('nav');
  bottom.className = 'bottom-nav';
  bottom.setAttribute('aria-label', 'Main menu');
  bottom.innerHTML = '<div class="bottom-track"><span class="bottom-indicator" aria-hidden="true"></span><ul role="list">' +
    bottomItems.map(function (item) {
      var current = item.key === activeKey ? ' aria-current="page"' : '';
      return '<li><a class="bottom-link" href="' + esc(hrefFor(item)) + '"' + current + '>' +
        '<span class="bottom-icon">' + icon(item.icon) + '</span>' +
        '<span>' + esc(item.label.replace(/^My /, '')) + '</span></a></li>';
    }).join('') +
    '<li><button class="bottom-link' + (moreActive ? ' is-active' : '') + '" type="button" aria-haspopup="dialog" aria-controls="more-sheet">' +
      '<span class="bottom-icon">' + icon('menu') + '</span><span>More</span></button></li></ul></div>';

  /* Main screens vs inner screens (phone and tablet).
     Main screens are the ones in the bottom bar (APP.mobileNav), opened at their
     own file. Every other screen is an inner screen: no bottom bar, and a back
     arrow in the header instead. Desktop keeps the sidebar on every screen. */
  var thisFile = location.pathname.split('/').pop() || 'index.html';
  function fileOf(href) { return String(href || '').split(/[?#]/)[0]; }
  var tabIndex = -1;
  bottomItems.forEach(function (item, i) {
    if (item.key === currentKey && fileOf(item.href) === thisFile) tabIndex = i;
  });
  var isInner = tabIndex === -1;
  if (isInner) document.body.classList.add('is-inner-page');

  // Back arrow: goes back to the screen you came from (MSC.goBack, shared.js). If you opened this screen
  // directly (no earlier screen of this app to go back to), it goes to its parent
  // screen instead, so it never leads nowhere. On phones and tablets it is the only
  // back button: a page's own .back-link ("← All departments") is for desktop, and
  // the arrow uses its address when there's no earlier screen.
  if (isInner) {
    var parent = (currentModule && fileOf(currentModule.href) && fileOf(currentModule.href) !== thisFile)
      ? currentModule : home;                         // e.g. Meals → Meetings; others → Home
    var pageTitle = pageKey === 'coming-soon' && currentModule
      ? currentModule.label
      : document.title.split(' · ')[0];
    header.insertAdjacentHTML('afterbegin',
      '<a class="icon-btn header-back" href="' + esc(hrefFor(parent)) + '">' + icon('arrow-left') +
        '<span class="sr-only">Back</span></a>' +
      '<span class="header-title">' + esc(pageTitle) + '</span>');
    header.querySelector('.header-back').addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (window.MSC.goBack()) { e.preventDefault(); return; }
      var own = Array.prototype.filter.call(document.querySelectorAll('.back-link'), function (a) { return !a.closest('[hidden]'); })[0];
      if (own) { e.preventDefault(); location.href = own.href; }
    });
  }
  // A page's own back link (computers) does the same. When you came from another
  // screen than the one it names, it just says "Back".
  function nameBackLinks() {
    var from = window.MSC.cameFrom();
    document.querySelectorAll('.back-link').forEach(function (a) {
      if (!from || a.hasAttribute('data-named')) return;
      a.setAttribute('data-named', '');
      var to = new URL(from, location.origin), its = new URL(a.href), plain = function (u) {
        var q = new URLSearchParams(u.search); ['mode', 'role', 'status'].forEach(function (k) { q.delete(k); });
        return u.pathname.replace(/\/index\.html$/, '/') + '?' + q;
      };
      if (plain(to) !== plain(its)) a.innerHTML = icon('arrow-left') + ' Back';
    });
  }
  nameBackLinks();
  new MutationObserver(nameBackLinks).observe(main, { childList: true, subtree: true });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.back-link');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || !window.MSC.goBack()) return;
    e.preventDefault(); e.stopPropagation();
  }, true);

  // Sliding red marker: on a main screen it slides from the tab you were on
  // to this one. Remembered for this visit only (sessionStorage), no personal data.
  var STORE_TAB = 'mscw.lastTab';
  var indicator = bottom.querySelector('.bottom-indicator');
  var tabCount = bottomItems.length + 1;               // + "More"
  bottom.style.setProperty('--tab-count', tabCount);
  var markIndex = tabIndex !== -1 ? tabIndex : (moreActive ? tabCount - 1 : -1);
  if (markIndex === -1) {
    indicator.hidden = true;
  } else {
    var lastTab = -1;
    try { lastTab = parseInt(sessionStorage.getItem(STORE_TAB), 10); } catch (err) { /* blocked */ }
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var startAt = (!reduceMotion && lastTab >= 0 && lastTab < tabCount) ? lastTab : markIndex;
    indicator.style.setProperty('--tab', startAt);
    var settle = function () { bottom.classList.add('is-settled'); };   // icon rises into the circle
    if (startAt !== markIndex) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          bottom.classList.add('is-sliding');
          indicator.style.setProperty('--tab', markIndex);
          indicator.addEventListener('transitionend', settle, { once: true });
          setTimeout(settle, 450);                                       // in case no transitionend
        });
      });
    } else {
      settle();
    }
    // Going to another tab: the circle just slides. The tab you're on bounces when touched and goes back to the top.
    bottom.addEventListener('pointerdown', function (e) { var tab = e.target.closest('.bottom-link'); if (tab && tab.matches('[aria-current="page"], .is-active')) bounce(tab); });
    bottom.addEventListener('click', function (e) {
      var tab = e.target.closest('a[aria-current="page"]');
      if (!tab || isInner) return;
      e.preventDefault();
      if (e.detail === 0) bounce(tab);                                   // keyboard: no touch came first
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    try { if (tabIndex !== -1) sessionStorage.setItem(STORE_TAB, String(tabIndex)); } catch (err) { /* blocked */ }
  }

  function bounce(tab) {
    [tab].concat(tab.matches('[aria-current="page"], .is-active') ? [bottom] : []).forEach(function (el) {
      el.classList.remove('is-bouncing'); void el.offsetWidth; el.classList.add('is-bouncing');
    });
  }

  // "More" sheet (native <dialog>: handles focus and the Esc key)
  var sheet = document.createElement('dialog');
  sheet.className = 'sheet';
  sheet.id = 'more-sheet';
  sheet.setAttribute('aria-labelledby', 'more-title');
  sheet.innerHTML =
    '<div class="sheet-head"><h2 id="more-title">More</h2>' +
      '<button class="icon-btn" type="button" data-close>' + icon('x') + '<span class="sr-only">Close menu</span></button></div>' +
    '<nav class="sheet-body" aria-label="More">' + navGroupsHTML(moreItems, 'more') + signOutHTML + '</nav>';

  // "Help" sheet (words and links: APP.help)
  var H = APP.help || {}, reach = APP.support || {};
  var help = document.createElement('dialog');
  help.className = 'sheet help-sheet';
  help.id = 'help-sheet';
  help.setAttribute('aria-labelledby', 'help-title');
  help.innerHTML =
    '<div class="sheet-head"><h2 id="help-title">' + esc(H.title || 'Help') + '</h2>' +
      '<button class="icon-btn" type="button" data-close>' + icon('x') + '<span class="sr-only">Close help</span></button>' +
      '<div class="help-search"><label class="sr-only" for="help-find">Search help</label>' + icon('search') +
        '<input class="input" id="help-find" type="search" autocomplete="off" enterkeyhint="search" placeholder="' + esc(H.search || 'Search') + '"></div></div>' +
    '<div class="sheet-body"><p class="sr-only" id="help-count" role="status"></p><div id="help-list"></div>' +
    '<p class="help-contact">' + esc((reach.email || reach.phone ? H.contactReach : H.contact) || '') + '</p>' +
    (reach.phone ? '<a class="btn btn-primary" href="tel:' + esc(reach.phone.replace(/[^+\d]/g, '')) + '">' + icon('phone') + ' Call ' + esc(reach.phone) + '</a>' : '') +
    (reach.email ? '<a class="btn btn-outline" href="mailto:' + esc(reach.email) + '">' + icon('mail') + ' Send an email</a>' : '') + '</div>';

  /** The questions this person can use: their role, and the screens in their menu */
  function helpTopics() {
    return (window.HELP_TOPICS || []).map(function (g) {
      return { group: g.group, icon: g.icon, items: g.items.filter(function (i) {
        var m = i.open && findModule(i.open);
        return (!i.open || (m && canSee(m))) && (!i.worker || !worker.office) && (!i.roles || i.roles.indexOf(role) !== -1) &&
          (!i.can || i.can.split('|').some(function (k) { var p = APP.permissions[k] || {}; return Array.isArray(p) ? p.indexOf(role) !== -1 : !!p[role]; }));
      }) };
    }).filter(function (g) { return g.items.length; });
  }
  function bold(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function plainWords(t) { return window.MSC.normName(String(t).replace(/[’'@*?.,-]/g, ' ')).split(' ').filter(Boolean); }
  var SMALL = 'a an and am are at be by can do does for from how i in is it me my of on or some someone something the this to up what when where who with you your'.split(' ');
  /** One letter wrong, missing or extra: "pasword" still finds password */
  function nearly(x, w) {
    if (Math.abs(x.length - w.length) > 1) return false;
    var i = 0, a = x.length, b = w.length;
    while (i < a && x[i] === w[i]) i++;
    while (a > i && b > i && x[a - 1] === w[b - 1]) { a--; b--; }
    return a - i <= 1 && b - i <= 1;
  }
  function helpRow(i) {
    var to = i.href || (i.open && hrefFor(findModule(i.open)));
    return '<details class="help-item" name="help"><summary>' + esc(i.q) + icon('chevron-down') + '</summary><div class="help-answer">' +
      '<ol>' + i.a.map(function (x) { return '<li>' + bold(x) + '</li>'; }).join('') + '</ol>' +
      (i.note ? '<p class="help-note">' + icon('info') + '<span>' + bold(i.note) + '</span></p>' : '') +
      (to ? '<a class="btn btn-primary" href="' + esc(to) + '">Open it for me ' + icon('arrow-right') + '</a>' : '') + '</div></details>';
  }
  function drawHelp() {
    var box = help.querySelector('#help-list'), typed = help.querySelector('#help-find').value, all = plainWords(typed);
    var words = all.filter(function (w) { return SMALL.indexOf(w) === -1; }), groups = helpTopics();
    if (!words.length) {
      help.querySelector('#help-count').textContent = '';
      box.innerHTML = groups.map(function (g) { return '<section class="help-group"><h3>' + icon(g.icon) + esc(g.group) + '</h3>' + g.items.map(helpRow).join('') + '</section>'; }).join('');
      return;
    }
    // Every word must begin a word of the question, its other words or its answer; the question counts most
    var found = [];
    groups.forEach(function (g) { g.items.forEach(function (i) {
      var q = plainWords(i.q), also = plainWords((i.also || '') + ' ' + g.group), a = plainWords(i.a.join(' ') + ' ' + (i.note || '')), score = 0;
      var has = function (list, w) { return list.some(function (x) { return x.indexOf(w) === 0 || (w.length > 4 && x.length > 3 && w.indexOf(x) === 0) || (w.length > 4 && nearly(x, w)); }); };
      if (words.every(function (w) { var n = has(q, w) ? 5 : has(also, w) ? 3 : has(a, w) ? 1 : 0; score += n; return n; })) found.push({ i: i, n: score });
    }); });
    found.sort(function (x, y) { return y.n - x.n; });
    help.querySelector('#help-count').textContent = found.length === 1 ? '1 answer' : found.length + ' answers';
    box.innerHTML = found.length ? '<section class="help-group">' + found.map(function (x) { return helpRow(x.i); }).join('') + '</section>'
      : '<div class="empty-state">' + icon('search') + '<p>' + esc(H.none || 'Nothing found.') + '</p></div>';
  }
  help.addEventListener('input', function (e) { if (e.target.id === 'help-find') { drawHelp(); help.scrollTop = 0; } });
  // One open at a time (older browsers don't know the name on <details>), and its question stays in sight
  help.addEventListener('toggle', function (e) {
    var d = e.target;
    if (!d.open || !d.matches('.help-item')) return;
    help.querySelectorAll('.help-item[open]').forEach(function (o) { if (o !== d) o.open = false; });
    var top = d.getBoundingClientRect().top, head = help.querySelector('.sheet-head').getBoundingClientRect().bottom;
    if (top < head) help.scrollTop += top - head - 8;
  }, true);
  // Same screen: nothing loads, so just close
  help.addEventListener('click', function (e) { if (e.target.closest('.help-answer a')) help.close(); });

  // Assemble: [sidebar] [content: demo, header, main] + bottom nav + sheets
  var content = document.createElement('div');
  content.className = 'app-content';
  main.parentNode.insertBefore(content, main);
  if (demo) content.appendChild(demo);
  content.appendChild(header);
  content.appendChild(main);
  app.insertBefore(sidebar, content);
  app.appendChild(bottom);
  app.appendChild(sheet);
  app.appendChild(help);
  var themeSpot = main.querySelector('[data-theme-pick]');
  if (themeSpot) themeSpot.innerHTML = themeHTML();
  showTheme();

  /* ---- Behaviour --------------------------------------------------------- */
  /** The side menu stays where it was from page to page, and the lit item always comes well into view */
  function showActive() {
    var link = sidebar.querySelector('[aria-current="page"]'), room = sidebar.clientHeight;
    if (!link || !room) return;                               // phones: no side menu
    var top = link.getBoundingClientRect().top - sidebar.getBoundingClientRect().top, head = sidebar.querySelector('.sidebar-top').offsetHeight;
    if (top < head + 8 || top + link.offsetHeight > room * 0.85) sidebar.scrollTop += top - room * 0.4;
  }
  function keepMenuPlace() { try { sessionStorage.setItem('mscw.menuTop', String(sidebar.scrollTop)); } catch (e) { /* blocked */ } }
  window.addEventListener('pagehide', keepMenuPlace);
  window.addEventListener('resize', showActive);
  // Collapse / expand the sidebar (remembered between visits)
  var toggle = sidebar.querySelector('.sidebar-toggle');
  function setCollapsed(collapsed) {
    app.classList.toggle('is-collapsed', collapsed);
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.querySelector('.sr-only').textContent = collapsed ? 'Expand menu' : 'Collapse menu';
    toggle.title = collapsed ? 'Expand menu' : 'Collapse menu';
    // Tooltips show the hidden labels while collapsed
    sidebar.querySelectorAll('.nav-link').forEach(function (link) {
      if (collapsed) link.title = link.getAttribute('data-label'); else link.removeAttribute('title');
    });
  }
  setCollapsed(store(STORE_COLLAPSED) === '1');
  try { sidebar.scrollTop = Number(sessionStorage.getItem('mscw.menuTop')) || 0; } catch (e) { /* blocked */ }
  showActive();
  toggle.addEventListener('click', function () {
    var collapsed = !app.classList.contains('is-collapsed');
    setCollapsed(collapsed);
    showActive();
    store(STORE_COLLAPSED, collapsed ? '1' : '0');
  });

  // The sheets: More, and Help
  slidingSheet(sheet, bottom.querySelector('[aria-controls="more-sheet"]'));
  slidingSheet(help, header.querySelector('.header-help'));
  // The answers load the first time Help is opened; each time it starts with nothing typed
  header.querySelector('.header-help').addEventListener('click', function () {
    help.querySelector('#help-find').value = '';
    if (window.HELP_TOPICS) { drawHelp(); return; }
    var js = document.createElement('script');
    js.src = 'assets/js/help-topics.js';
    js.onload = drawHelp;
    js.onerror = function () { js.remove(); help.querySelector('#help-list').innerHTML = '<p class="empty-state">Help couldn’t load. Check your internet connection and try again.</p>'; };
    document.head.appendChild(js);
  });
  function slidingSheet(sheet, moreBtn) {
  moreBtn.addEventListener('click', function () {
    if (typeof sheet.showModal === 'function') sheet.showModal(); else sheet.setAttribute('open', '');
  });
  // Close with a slide-down (the slide-up on opening is CSS: .sheet[open])
  function closeSheet() {
    if (!sheet.open || sheet.classList.contains('is-closing')) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { sheet.close(); return; }
    sheet.classList.add('is-closing');
    var done = function () {
      if (!sheet.classList.contains('is-closing')) return;
      sheet.classList.remove('is-closing');
      sheet.close();
    };
    sheet.addEventListener('animationend', done, { once: true });
    setTimeout(done, 300);                                   // in case no animationend
  }
  sheet.querySelector('[data-close]').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); }); // tap outside
  sheet.addEventListener('cancel', function (e) { e.preventDefault(); closeSheet(); });      // Esc / phone back
  sheet.addEventListener('close', function () { sheet.style.transform = ''; moreBtn.focus(); });
  dragDown(sheet, closeSheet);
  }
  /** Pull a sheet down with a finger, from anywhere on it: it follows the finger, and closes when
      pulled far enough or flicked. A list that is scrolled down goes back to its top first. */
  function dragDown(sheet, close) {
    var y0 = 0, x0 = 0, last = 0, at = 0, speed = 0, by = 0, mode = '';       // mode: '' not known yet, 'drag', 'no'
    function scrolled(el) {
      for (; el && el !== sheet.parentNode; el = el.parentNode) if (el.scrollTop > 0) return true;
      return false;
    }
    sheet.addEventListener('touchstart', function (e) {
      mode = e.touches.length > 1 || sheet.classList.contains('is-closing') || e.target.closest('input, textarea, select') ? 'no' : '';
      y0 = last = e.touches[0].clientY; x0 = e.touches[0].clientX; at = e.timeStamp; speed = by = 0;
    }, { passive: true });
    sheet.addEventListener('touchmove', function (e) {
      var y = e.touches[0].clientY, dy = y - y0;
      if (mode === '') {
        if (Math.abs(dy) < 4 && Math.abs(e.touches[0].clientX - x0) < 4) {     // too little to tell: keep the phone from starting its own scroll
          if (dy > 0 && e.cancelable && !scrolled(e.target)) e.preventDefault();
          return;
        }
        mode = dy > 0 && dy > Math.abs(e.touches[0].clientX - x0) && !scrolled(e.target) ? 'drag' : 'no';
        if (mode === 'drag') { y0 = y; dy = 0; sheet.style.animation = 'none'; sheet.style.transition = 'none'; }
      }
      if (mode !== 'drag') return;
      if (e.cancelable) e.preventDefault();
      speed = 0.6 * speed + 0.4 * (y - last) / Math.max(1, e.timeStamp - at); last = y; at = e.timeStamp;   // smoothed, px per ms
      by = Math.max(0, dy);
      sheet.style.transform = 'translateY(' + by + 'px)';
    }, { passive: false });
    function end() {
      if (mode !== 'drag') return;
      mode = 'no';
      if (by > Math.min(140, sheet.offsetHeight / 4) || (speed > 0.3 && by > 24)) { sheet.style.animation = ''; close(); return; }
      sheet.style.transition = 'transform 0.22s ease-out';                      // not far enough: back up
      sheet.style.transform = '';
    }
    sheet.addEventListener('touchend', end);
    sheet.addEventListener('touchcancel', function () { speed = 0; end(); });
    sheet.addEventListener('close', function () { sheet.style.animation = sheet.style.transition = ''; });
  }

  /* ---- Dark mode, the first time (30 Dec 2026) -----------------------------
     Light until the worker is in and sees their Worker ID (Home or My Worker ID).
     Then the app follows the device and, if that is dark, asks once. */
  var inside = worker.office || (info.status === 'active' && !worker.idPending && !worker.setupPending);
  if (inside && (pageKey === 'home' || pageKey === 'id') && store(STORE_ASKED) !== '1') {
    var first = !window.MSCTheme.started();
    if (first || window.MSCTheme.choice() === 'auto') setTimeout(function () {
      if (first) fadeTheme('auto');
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) setTimeout(askDark, first ? 900 : 0);
    }, 900);
  }
  function fadeTheme(c) {
    var go = function () { window.MSCTheme.choose(c); showTheme(); };
    if (document.startViewTransition && !document.hidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go();
  }
  function askDark() {
    if (document.querySelector('dialog[open]') || store(STORE_ASKED) === '1' || window.MSCTheme.choice() !== 'auto') return;   // busy: next time
    var light = false, ask = document.createElement('dialog'), back = document.createElement('button');
    ask.className = 'sheet help-sheet theme-ask';
    ask.setAttribute('aria-labelledby', 'theme-ask-title');
    ask.innerHTML =
      '<div class="sheet-head"><h2 id="theme-ask-title">Do you like dark mode?</h2>' +
        '<button class="icon-btn" type="button" data-close>' + icon('x') + '<span class="sr-only">Close</span></button></div>' +
      '<div class="sheet-body"><p>Your device is on dark mode, so we matched it. You can change this anytime in Settings.</p>' +
        '<button class="btn btn-primary" type="button" data-keep>Keep dark mode</button>' +
        '<button class="btn btn-outline" type="button" data-light>Return to light mode</button></div>';
    app.appendChild(ask);
    slidingSheet(ask, back);
    ask.addEventListener('close', function () { store(STORE_ASKED, '1'); ask.remove(); if (light) fadeTheme('light'); });
    ask.querySelector('[data-keep]').addEventListener('click', function () { ask.querySelector('[data-close]').click(); });
    ask.querySelector('[data-light]').addEventListener('click', function () { light = true; ask.querySelector('[data-close]').click(); });
    back.click();
    ask.querySelector('[data-keep]').focus({ focusVisible: false });
  }

  // Demo role switcher: remember the choice and redraw
  if (demo && demo.querySelector('select')) {
    demo.querySelector('select').addEventListener('change', function (e) {
      store(STORE_ROLE, e.target.value);
      location.reload();
    });
  }

  /* ---- Pages the current role may not open ------------------------------ */
  // Opening a page by its address must not show it to the wrong role.
  // (The live database also refuses the data, so this is only the first guard.)
  var denied = pageKey !== 'coming-soon' && currentModule && !canSee(currentModule);
  if (denied) {
    main.innerHTML = '<div class="page"><section class="card status-card" aria-labelledby="status-title">' +
      '<span class="status-icon">' + icon('lock') + '</span>' +
      '<h1 class="page-title" id="status-title">You don’t have access to this screen</h1>' +
      '<p>Your current role can’t open this screen. In the live app, the database also blocks access, not just the menu.</p>' +
      '<a class="btn btn-secondary" href="' + esc(hrefFor(home)) + '">' + icon('arrow-left') + ' Back to Home</a></section></div>';
  }

  /* ---- Fill page placeholders ------------------------------------------- */
  // Icons, screen links and APP values marked in the page (see shared.js)
  window.MSC.fillPage();
  // Worker details marked data-worker="fullName" etc. (values from workerInfo above)
  document.querySelectorAll('[data-worker]').forEach(function (el) {
    var value = info[el.getAttribute('data-worker')];
    el.textContent = Array.isArray(value) ? value.join(', ') : (value || '');
  });
  // Their photo in place of their initials: in the top bar, on Home and on My Profile.
  // Connected, a small copy arrives just after the page (data.js: mscw:photo).
  function showMyPhoto() {
    var pic = worker.photoSmall || worker.photo || (worker.office && !worker.photoPath && APP.officePhoto);
    if (!pic && worker.firstName) return;                    // the initials stay
    document.querySelectorAll('.avatar[data-worker="initials"]:not(#card-photo)').forEach(function (el) {
      el.innerHTML = !pic ? icon('user') : '<img src="' + esc(el.classList.contains('avatar-xl') && worker.photo || pic) + '" alt="">';
    });
  }
  showMyPhoto();
  document.addEventListener('mscw:photo', showMyPhoto);
  // "Good morning", by the clock (shared.js), in the top bar
  window.MSC.keepGreeting(function () { header.querySelector('[data-greeting]').textContent = window.MSC.greeting(); });
  // Page title in the browser tab
  if (currentModule) document.title = currentModule.label + ' · ' + APP.name;

  // Shared helpers for page scripts
  /** When someone finished their training: "12 May 2024", or just "2024" when that is all they know */
  function trainedOn(p) {
    if (!p || !p.trainedYear) return '';
    if (!p.trainedMonth || !p.trainedDay) return String(p.trainedYear);
    return new Date(p.trainedYear, p.trainedMonth - 1, p.trainedDay).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  // Alerts: keep this device's address alive, ask once on Home (push.js), and count as soon as one arrives
  if (APP.dataMode === 'connected' || /[?&]alerts=ask/.test(location.search)) {
    var alertsOn = function () { window.PUSH.keep().then(function () { window.PUSH.ask(document.getElementById('home-alerts')); }); };
    if (window.PUSH || document.querySelector('[data-push-card]')) window.addEventListener('load', function () { if (window.PUSH) alertsOn(); });
    else { var pushJs = document.createElement('script'); pushJs.src = 'assets/js/push.js'; pushJs.onload = alertsOn; document.head.appendChild(pushJs); }
    if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.type === 'alert') refreshUnread(); });
  }

  window.MSCW = {
    trainedOn: trainedOn,
    positionOf: positionOf,
    callName: callName,
    role: role,
    worker: worker,
    info: info,
    denied: !!denied,      // page scripts stop when true
    canSee: canSee,
    waitingCount: waitingCount,
    setUnread: setUnread,          // the bell shows this many unread
    refreshUnread: refreshUnread,
    findModule: findModule,
    hrefFor: hrefFor,
    esc: esc,
    currentKey: currentKey,
    currentModule: currentModule
  };
})();
