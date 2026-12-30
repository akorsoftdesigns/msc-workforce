/* ==========================================================================
   MSC Workforce — offline helper ("service worker", Step 5.2)
   Keeps a copy of the APP'S OWN FILES (pages, styles, scripts, fonts, icons)
   on the device, so the app still opens without a signal.

   - It never stores anything from the workforce database: requests to other
     addresses (the database, sign-in) pass straight through, untouched.
   - Online, every file comes fresh from the website (the copy is only
     refreshed), so updates show at once. Offline, or if the website takes
     longer than NETWORK_WAIT, the saved copy is used.
   - CORE_FILES are saved when the app is first opened: Home, My Worker ID,
     My Schedule, My Profile and sign-in, with their scripts. Any other page
     is saved the first time it is opened.
   - Changing VERSION makes every device drop its old copy and save afresh.
     Change it if a file is renamed or removed.
   Also shows alerts (Step 5.4): see the end of this file.
   Registered by assets/js/offline.js. Works only from the https address.
   ========================================================================== */
'use strict';

var VERSION = 'mscw-ui-25';
var NETWORK_WAIT = 4000;   // milliseconds to wait for the website before using the copy

var CORE_FILES = [
  './', 'index.html', 'id.html', 'schedule.html', 'profile.html', 'signin.html', 'register.html',
  'manifest.webmanifest',
  'assets/css/app.css',
  'assets/fonts/montserrat-latin.woff2', 'assets/fonts/dm-sans-latin.woff2',
  'assets/icons/icon-192.png', 'assets/icons/favicon-32.png', 'assets/icons/apple-touch-icon.png',
  'assets/js/config.js', 'assets/js/icons.js', 'assets/js/shared.js', 'assets/js/install.js',
  'assets/js/offline.js', 'assets/js/data.js', 'assets/js/demo-data.js',
  'assets/js/workforce.js', 'assets/js/app.js', 'assets/js/admin-ui.js',
  'assets/js/events.js', 'assets/js/birthdays.js', 'assets/js/meeting-notes.js',
  'assets/js/duties.js', 'assets/js/volunteers.js', 'assets/js/qr.js', 'assets/js/location.js',
  'assets/js/pages/home.js', 'assets/js/pages/id.js', 'assets/js/pages/schedule.js',
  'assets/js/pages/profile.js', 'assets/js/pages/signin.js',
  'assets/images/welcome-worship.webp', 'assets/css/register.css', 'assets/js/phone.js', 'assets/js/register-words.js', 'assets/js/celebrate.js', 'assets/js/datacall.js', 'assets/js/pages/register.js'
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

  event.respondWith(caches.open(VERSION).then(function (cache) {
    var fromNetwork = fetch(req).then(function (res) {
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    });
    var fromCopy = function () {
      return cache.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        // A page never opened before: a short note instead of a browser error
        if (req.mode === 'navigate') return notSavedPage();
        return Promise.reject(new Error('offline'));
      });
    };
    var timer;
    var slow = new Promise(function (resolve) { timer = setTimeout(resolve, NETWORK_WAIT); });
    return Promise.race([fromNetwork, slow.then(function () { return fromCopy().catch(function () { return fromNetwork; }); })])
      .then(function (res) { clearTimeout(timer); return res; },
            function () { clearTimeout(timer); return fromCopy(); });
  }));
});

/* ---- Alerts on this device (Step 5.4) ----------------------------------------
   The send-push function sends { title, body, url, tag }, encrypted for this
   device; the browser decrypts it before this runs. Tapping the alert opens
   the page inside the app (or brings an open app window to it). Only pages
   of this app are opened, whatever the alert says. */
self.addEventListener('push', function (event) {
  var d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = {}; }
  event.waitUntil(self.registration.showNotification(d.title || 'MSC Workforce', {
    body: d.body || '',
    tag: d.tag || undefined,
    icon: 'assets/icons/icon-192.png',
    badge: 'assets/icons/icon-192.png',
    data: { url: d.url || 'notifications.html' }
  }));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = new URL((event.notification.data || {}).url || 'notifications.html', self.registration.scope);
  if (target.origin !== self.location.origin || target.href.indexOf(self.registration.scope) !== 0) {
    target = new URL('notifications.html', self.registration.scope);
  }
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    var open = list.filter(function (c) { return c.url.indexOf(self.registration.scope) === 0 && 'focus' in c; })[0];
    if (open) return open.focus().then(function (c) { return (c || open).navigate ? (c || open).navigate(target.href) : null; });
    return self.clients.openWindow(target.href);
  }));
});
