/* ==========================================================================
   MSC Workforce — offline helper ("service worker", Step 5.2)
   Keeps a copy of the APP'S OWN FILES (pages, styles, scripts, fonts, icons)
   on the device, so the app still opens without a signal.

   - It never stores anything from the workforce database: requests to other
     addresses (the database, sign-in) pass straight through, untouched.
   - Every file opens from the copy at once, so moving between screens doesn't
     wait for the website; the copy is then checked against the website in the
     background (at most every CHECK_EVERY), ready for the next screen.
   - A new version is saved in full in the background, then takes over: phones
     show an update from the second screen opened after it.
   - CORE_FILES (every page and script) are saved when the app is first opened.
     A file that isn't listed is saved the first time it is used.
   - Changing VERSION makes every device drop its old copy and save afresh.
     Change it with every update.
   - On localhost (testing) files always come fresh first.
   - Holds the signed-in person's last database answer in memory for data.js
     (see "Held in memory" there). It is never written to the device.
   Also shows alerts (Step 5.4): see the end of this file.
   Registered by assets/js/offline.js. Works only from the https address.
   ========================================================================== */
'use strict';

var VERSION = 'mscw-ui-46';
var NETWORK_WAIT = 4000;            // testing: milliseconds to wait for the website before using the copy
var CHECK_EVERY = 5 * 60 * 1000;    // milliseconds between checks of the same file
var COPY_FIRST = self.location.hostname !== 'localhost';

var CORE_FILES = [
  './', 'activity.html', 'admin.html', 'admins.html', 'announcements.html', 'attendance.html', 'birthdays.html', 'breakouts.html',
  'calendar.html', 'checkin.html', 'colleagues.html', 'coming-soon.html', 'datacall.html', 'departments.html',
  'directory.html', 'duplicates.html', 'duties.html', 'events.html', 'id.html', 'index.html', 'meals.html',
  'meeting-notes.html', 'meetings.html', 'merchandise.html', 'messages.html', 'ministries.html', 'my-attendance.html',
  'notifications.html', 'payments.html', 'privacy.html', 'profile.html', 'register.html', 'registrations.html', 'reports.html',
  'resources.html', 'schedule.html', 'settings.html', 'signin.html', 'statistics.html', 'teams.html',
  'volunteer.html',
  'manifest.webmanifest', 'assets/css/app.css', 'assets/css/register.css', 'assets/fonts/montserrat-latin.woff2',
  'assets/fonts/dm-sans-latin.woff2', 'assets/icons/icon-192.png', 'assets/icons/badge-96.png', 'assets/icons/favicon-32.png',
  'assets/icons/apple-touch-icon.png', 'assets/images/welcome-worship.webp', 'assets/vendor/supabase-2.121.0.js',
  'assets/js/theme.js', 'assets/js/admin-ui.js', 'assets/js/app.js', 'assets/js/attendance.js', 'assets/js/auth.js',
  'assets/js/birthdays.js', 'assets/js/breakouts.js', 'assets/js/celebrate.js', 'assets/js/charts.js', 'assets/js/help-topics.js', 'assets/js/config.js',
  'assets/js/data.js', 'assets/js/datacall.js', 'assets/js/demo-data.js', 'assets/js/duties.js', 'assets/js/emoji.js',
  'assets/js/emoji-data.js', 'assets/js/said.js', 'assets/js/talk.js', 'assets/js/pages/messages.js',
  'assets/js/events.js', 'assets/js/icons.js', 'assets/js/ics.js', 'assets/js/install.js', 'assets/js/location.js',
  'assets/js/meals.js', 'assets/js/meeting-notes.js', 'assets/js/merch.js', 'assets/js/offline.js',
  'assets/js/payments.js', 'assets/js/phone.js', 'assets/js/privacy.js', 'assets/js/push.js', 'assets/js/qr.js', 'assets/js/idcard.js',
  'assets/js/register-words.js', 'assets/js/report-print.js', 'assets/js/resources.js', 'assets/js/review.js',
  'assets/js/scanner.js', 'assets/js/share.js', 'assets/js/shared.js', 'assets/js/statistics.js',
  'assets/js/volunteers.js', 'assets/js/workforce.js', 'assets/js/pages/activity.js', 'assets/js/pages/admin.js', 'assets/js/pages/admins.js',
  'assets/js/pages/announcements.js', 'assets/js/pages/attendance.js', 'assets/js/pages/birthdays.js',
  'assets/js/pages/breakouts.js', 'assets/js/pages/calendar.js', 'assets/js/pages/checkin.js',
  'assets/js/pages/colleagues.js', 'assets/js/pages/coming-soon.js', 'assets/js/pages/datacall.js',
  'assets/js/pages/departments.js', 'assets/js/pages/directory.js', 'assets/js/pages/duplicates.js',
  'assets/js/pages/duties.js', 'assets/js/pages/events.js', 'assets/js/pages/home.js', 'assets/js/pages/id.js',
  'assets/js/pages/meals.js', 'assets/js/pages/meeting-notes.js', 'assets/js/pages/meetings.js',
  'assets/js/pages/merchandise.js', 'assets/js/pages/ministries.js', 'assets/js/pages/my-attendance.js',
  'assets/js/pages/notifications.js', 'assets/js/pages/payments.js', 'assets/js/pages/profile.js',
  'assets/js/pages/register.js', 'assets/js/pages/registrations.js', 'assets/js/pages/report-arrivals.js', 'assets/js/pages/report-summary.js',
  'assets/js/pages/reports.js', 'assets/js/pages/resources.js', 'assets/js/pages/schedule.js',
  'assets/js/pages/settings.js', 'assets/js/pages/signin.js', 'assets/js/pages/statistics.js',
  'assets/js/pages/teams.js', 'assets/js/pages/volunteer.js'
];

/** Shown offline for a page that was never opened on this device. */
function notSavedPage() {
  var html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
    '<title>Offline · MSC Workforce</title><link rel="stylesheet" href="assets/css/app.css"></head>' +
    '<body><main id="main" class="app-main"><div class="page"><section class="card status-card" role="alert">' +
    '<h1 class="page-title">You’re offline</h1>' +
    '<p>This page hasn’t been saved on this device yet, so it needs a connection. These pages work offline:</p>' +
    '<p class="offline-links"><a href="index.html">Home</a> · <a href="id.html">My Worker ID</a> · <a href="schedule.html">My Schedule</a></p>' +
    '<button class="btn btn-secondary" type="button" onclick="location.reload()">Try again</button>' +
    '</section></div></main></body></html>';
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(VERSION).then(function (cache) {
    // One by one, so a single missing file doesn't stop the rest being saved
    return Promise.all(CORE_FILES.map(function (url) {
      return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;                                  // changes always go to the server
  if (new URL(req.url).origin !== self.location.origin) return;      // database, sign-in: never touched

  var url = new URL(req.url);
  var key = url.origin + url.pathname;                               // one copy, whatever follows the ?
  var cached = caches.open(VERSION);
  function fresh() {
    return fetch(key, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) {
      if (res && res.ok && res.type === 'basic') { var copy = res.clone(); cached.then(function (c) { return c.put(key, copy); }).catch(function () {}); }
      return res;
    });
  }
  function fromCopy() { return cached.then(function (c) { return c.match(key); }); }
  function lastResort(err) {
    return fromCopy().then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return notSavedPage();             // a short note instead of a browser error
      throw err;
    });
  }

  if (!COPY_FIRST) {
    var slow = new Promise(function (resolve) { setTimeout(resolve, NETWORK_WAIT); });
    var net = fresh();
    event.respondWith(Promise.race([net, slow.then(fromCopy).then(function (hit) { return hit || net; })]).catch(lastResort));
    return;
  }
  event.respondWith(fromCopy().then(function (hit) {
    if (!hit) return fresh().catch(lastResort);
    if (!(Date.now() - checked[key] < CHECK_EVERY)) {
      checked[key] = Date.now();
      // a little later, so the check never competes with the screen being opened
      event.waitUntil(new Promise(function (go) { setTimeout(go, 1500); }).then(fresh).catch(function () {}));
    }
    return hit;
  }));
});
var checked = {};

/* ---- Held in memory (data.js) ------------------------------------------------
   One person's last answer from the database. Only in this helper's memory: it
   goes when the browser closes the helper, on signing out and on any change. */
var held = null;
self.addEventListener('message', function (event) {
  var m = event.data || {};
  if (m.type === 'hold') held = { user: m.user, data: m.data, at: m.at, photo: held && held.user === m.user ? held.photo : null };
  else if (m.type === 'hold-photo') { if (held && held.user === m.user) held.photo = m.photo; }
  else if (m.type === 'forget') { if (held) held = { user: held.user, data: null, at: 0, photo: held.photo }; }
  else if (m.type === 'clear') held = null;
  else if (m.type === 'held' && event.ports[0]) event.ports[0].postMessage(held && held.data && held.user === m.user ? held : null);
});

/* ---- Alerts on this device (Step 5.4) ----------------------------------------
   The send-push function sends { title, body, url, tag }, encrypted for this
   device; the browser decrypts it before this runs. Tapping the alert opens
   the page inside the app (or brings an open app window to it). Only pages
   of this app are opened, whatever the alert says. */
self.addEventListener('push', function (event) {
  var d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = {}; }
  // The number on the app's icon (iPhone and computers; Android counts the alerts itself), and the bell of an open app
  var jobs = [self.clients.matchAll({ type: 'window' }).then(function (list) { list.forEach(function (c) { c.postMessage({ type: 'alert' }); }); })];
  if (d.unread && self.navigator.setAppBadge) jobs.push(self.navigator.setAppBadge(d.unread).catch(function () {}));
  jobs.push(self.registration.showNotification(d.title || 'MSC Workforce', {
    body: d.body || '',
    tag: d.tag || undefined,
    icon: 'assets/icons/icon-192.png',
    badge: 'assets/icons/badge-96.png',
    data: { url: d.url || 'notifications.html' }
  }));
  event.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = new URL((event.notification.data || {}).url || 'notifications.html', self.registration.scope);
  if (target.origin !== self.location.origin || target.href.indexOf(self.registration.scope) !== 0) {
    target = new URL('notifications.html', self.registration.scope);
  }
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    var open = list.filter(function (c) { return c.url.indexOf(self.registration.scope) === 0 && 'focus' in c; })[0];
    var fresh = function () { return self.clients.openWindow(target.href); };
    if (!open) return fresh();
    return open.focus().then(function (c) { return (c || open).navigate(target.href); }).then(function (c) { return c || fresh(); }, fresh);   // an old window that can't be moved: a new one
  }));
});
