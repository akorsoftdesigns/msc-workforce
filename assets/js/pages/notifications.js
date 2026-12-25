/* ============================================================================
   MSC Workforce · Notifications page (Step 2.8)
   Lists the signed-in worker's notifications, newest first: All or Unread,
   mark one read or unread, mark all as read. Opening one marks it read.
   Connected: the database makes them (invitations, new times, cancellations,
   reminders) and only lets each worker read and mark their own
   (my_notifications, mark_notifications). Demo: DEMO.notifications.
   Words and icons: APP.notifications in config.js.
   ============================================================================ */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, esc = window.MSC.esc, icon = window.icon;
  var Save = window.MSCSave, UI = window.MSCAdmin, T = APP.notifications || {}, K = T.kinds || {};
  var list = [], show = 'all';
  var body = document.getElementById('nt-body'), countEl = document.getElementById('nt-count');

  function problem(err) {
    var m = (err && err.message) || '';
    return /fetch|network/i.test(m) ? 'No connection. Check the internet and try again.' : (m || 'Something went wrong. Try again.');
  }

  /* ---- Reading and marking ------------------------------------------------- */
  function load() {
    var db = Save.client();
    if (!db) return Promise.resolve((DEMO.notifications || []).slice());
    return db.rpc('my_notifications', { p_limit: T.show || 50 }).then(function (r) {
      if (r.error) throw r.error;
      return (r.data || []).map(function (x) {
        return { id: x.id, kind: x.kind, eventId: x.event_id || '', title: x.title, body: x.body || '', link: x.link || '',
          createdAt: x.created_at, readAt: x.read_at || '' };
      });
    });
  }

  /** ids: array, or null for all. read: true or false. */
  function mark(ids, read) {
    var db = Save.client(), now = new Date().toISOString();
    var apply = function () {
      list.forEach(function (n) { if (!ids || ids.indexOf(n.id) !== -1) n.readAt = read ? (n.readAt || now) : ''; });
    };
    if (!db) { apply(); return Promise.resolve(); }
    return db.rpc('mark_notifications', { p_ids: ids, p_read: read }).then(function (r) {
      if (r.error) throw r.error;
      apply();
    });
  }

  /* ---- Showing ------------------------------------------------------------- */
  function unreadCount() { return list.filter(function (n) { return !n.readAt; }).length; }

  // The bell and menu badges (drawn by app.js) follow the unread count
  function updateBadges() {
    var n = unreadCount();
    DEMO.unreadNotifications = n;
    document.querySelectorAll('.header-bell, .nav-link[href="notifications.html"]').forEach(function (a) {
      var b = a.querySelector('.count-badge');
      if (!n) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('span'); b.className = 'count-badge'; a.appendChild(b); }
      b.innerHTML = n + '<span class="sr-only"> unread</span>';
    });
  }

  function when(iso) {
    var t = new Date(iso), mins = Math.round((Date.now() - t.getTime()) / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return mins + (mins === 1 ? ' minute ago' : ' minutes ago');
    if (mins < 60 * 24) { var h = Math.round(mins / 60); return h + (h === 1 ? ' hour ago' : ' hours ago'); }
    var opts = { timeZone: APP.timeZone, weekday: 'short', day: 'numeric', month: 'short' };
    if (Date.now() - t.getTime() > 300 * 86400000) opts.year = 'numeric';
    return t.toLocaleDateString('en-GB', opts) + ', ' + t.toLocaleTimeString('en-GB', { timeZone: APP.timeZone, hour: '2-digit', minute: '2-digit' });
  }

  function itemHTML(n) {
    var k = K[n.kind] || { label: n.kind, icon: 'bell' }, unread = !n.readAt;
    return '<li class="nt-item' + (unread ? ' is-unread' : '') + '">' +
      '<span class="nt-icon nt-' + esc(n.kind) + '" aria-hidden="true">' + icon(k.icon) + '</span>' +
      '<div class="nt-main">' +
        '<p class="nt-kind">' + esc(k.label) + (unread ? ' <span class="nt-new">New</span>' : '') + '</p>' +
        (n.link ? '<a class="nt-title" href="' + esc(n.link) + '" data-open="' + esc(n.id) + '">' + esc(n.title) + '</a>'
                : '<p class="nt-title">' + esc(n.title) + '</p>') +
        (n.body ? '<p class="nt-text">' + esc(n.body) + '</p>' : '') +
        '<p class="nt-time"><time datetime="' + esc(n.createdAt) + '">' + esc(when(n.createdAt)) + '</time></p>' +
      '</div>' +
      '<button class="btn btn-outline btn-sm nt-toggle" type="button" data-act="toggle|' + esc(n.id) + '">' +
        (unread ? 'Mark as read' : 'Mark as unread') + '<span class="sr-only">: ' + esc(n.title) + '</span></button>' +
    '</li>';
  }

  function render() {
    var shown = list.filter(function (n) { return show === 'all' || !n.readAt; }), u = unreadCount();
    countEl.textContent = list.length
      ? (u ? u + ' unread' : 'All read') + ' · ' + list.length + (list.length === 1 ? ' notification' : ' notifications')
      : '';
    document.getElementById('nt-all-read').disabled = !u;
    body.innerHTML = shown.length
      ? '<ul class="nt-list" role="list">' + shown.map(itemHTML).join('') + '</ul>'
      : '<div class="empty-state"><p>' + (show === 'unread' && list.length ? 'No unread notifications.' : 'No notifications yet. When you’re invited to a meeting, or one changes, it shows here.') + '</p></div>';
    updateBadges();
  }

  /* ---- Actions ------------------------------------------------------------- */
  document.querySelectorAll('[data-show]').forEach(function (b) {
    b.addEventListener('click', function () {
      show = b.getAttribute('data-show');
      document.querySelectorAll('[data-show]').forEach(function (x) {
        x.setAttribute('aria-pressed', String(x === b));
        x.className = 'btn btn-sm ' + (x === b ? 'btn-primary' : 'btn-outline');
      });
      render();
    });
  });

  document.getElementById('nt-all-read').addEventListener('click', function () {
    mark(null, true).then(function () { render(); UI.toast('All marked as read' + Save.note + '.'); }, function (e) { UI.toast(problem(e)); });
  });

  body.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act], [data-open]');
    if (!t) return;
    if (t.hasAttribute('data-open')) {
      // Opening one marks it read first, then follows the link
      var id = t.getAttribute('data-open'), n = list.filter(function (x) { return x.id === id; })[0];
      if (n && !n.readAt) {
        e.preventDefault();
        var go = function () { location.href = t.getAttribute('href'); };
        mark([id], true).then(go, go);
      }
      return;
    }
    var nid = t.getAttribute('data-act').split('|')[1], item = list.filter(function (x) { return x.id === nid; })[0];
    if (!item) return;
    var read = !item.readAt;
    mark([nid], read).then(function () {
      render();
      var again = body.querySelector('[data-act="toggle|' + nid + '"]');
      if (again) again.focus(); else document.querySelector('[data-show][aria-pressed="true"]').focus();   // it left the Unread list
      UI.toast((read ? 'Marked as read' : 'Marked as unread') + Save.note + '.');
    }, function (err) { UI.toast(problem(err)); });
  });

  body.innerHTML = '<p class="hint">Loading…</p>';
  load().then(function (rows) { list = rows; render(); }, function (e) {
    body.innerHTML = '<div class="empty-state"><p>' + esc(problem(e)) + '</p></div>';
  });

  // Alerts on this device (Step 5.4)
  if (window.PUSH) window.PUSH.card(document.querySelector('[data-push-card]'));
})();
