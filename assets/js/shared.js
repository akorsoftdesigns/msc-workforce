/* ==========================================================================
   MSC Workforce — shared helpers used by every page (signed in or not).
   Load after config.js and icons.js.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP;

  /** Makes text safe to insert into HTML. */
  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /** Finds a screen by key in APP.nav or APP.extraModules. */
  function findModule(key) {
    var all = APP.nav.concat(APP.extraModules || []);
    for (var i = 0; i < all.length; i++) if (all[i].key === key) return all[i];
    return null;
  }

  /** The link for a screen: its page, or the "Coming soon" page if not built yet. */
  function hrefFor(item) {
    return item.href || 'coming-soon.html?m=' + encodeURIComponent(item.key);
  }

  /** App name / logo block. variant: 'white' (on blue) or 'blue' (on light). */
  function brandHTML(variant) {
    var logo = APP.logo && APP.logo[variant];
    return (logo ? '<img class="brand-logo" src="' + esc(logo) + '" alt="' + esc(APP.church.name) + '">' : '') +
      '<span class="brand-text"><span class="brand-eyebrow">' + esc(APP.parentPlatform) + '</span>' +
      '<span class="brand-app">' + esc(APP.name) + '</span></span>' +
      '<span class="brand-short" aria-hidden="true">' + esc(APP.church.shortName) + '</span>';
  }

  /** Fills common placeholders in the page:
      data-icon="bell"  → icon · data-module="id" → link · data-app="name" → APP value */
  function fillPage(root) {
    root = root || document;
    root.querySelectorAll('[data-icon]').forEach(function (el) {
      el.innerHTML = window.icon(el.getAttribute('data-icon'));
    });
    root.querySelectorAll('a[data-module]').forEach(function (el) {
      var m = findModule(el.getAttribute('data-module'));
      if (m) el.href = hrefFor(m);
    });
    root.querySelectorAll('[data-app]').forEach(function (el) {
      var path = el.getAttribute('data-app').split('.');
      var value = path.reduce(function (o, k) { return o && o[k]; }, APP);
      if (value != null) el.textContent = value;
    });
    // Demo-only notes disappear once APP.demoMode is switched off
    if (!APP.demoMode) root.querySelectorAll('[data-demo-only]').forEach(function (el) { el.hidden = true; });
  }

  /* ---- Normalising before comparing (v2.1 plan, section 5) -------------- */
  /** Email: trimmed and lower-case. */
  function normEmail(v) { return String(v || '').trim().toLowerCase(); }
  /** Phone: digits only, with the country code added (0803… → 234803…). */
  function normPhone(v) {
    var d = String(v || '').replace(/\D/g, '');
    var cc = (APP.duplicates && APP.duplicates.countryCode) || '';
    if (d.indexOf('00') === 0) d = d.slice(2);
    else if (cc && d.charAt(0) === '0') d = cc + d.slice(1);
    return d;
  }
  /** An address on one line: 12 Main Street, Apt 4, Greensboro, NC 27401, United States */
  function addressLine(a) {
    return [a.address, a.city, [a.state, a.zip].filter(Boolean).join(' '), a.country].filter(Boolean).join(', ');
  }
  /** Name: lower-case, accents and full stops removed, single spaces. */
  function normName(v) {
    return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /** Removes this device's offline copies of the worker's own pages (Step 5.2):
      on sign-out, and when the worker is no longer active. */
  function clearOffline() {
    try {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf('mscw.offline.') === 0) localStorage.removeItem(k);
      });
    } catch (e) { /* storage blocked: nothing was saved */ }
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'clear' });   // and what data.js holds in memory
  }

  /** The page is complete: the screen before it can go (app.css: is-drawn). data.js says when;
      a page without data.js is complete as soon as it's read. */
  function drawn() { document.documentElement.classList.add('is-drawn'); }
  document.addEventListener('DOMContentLoaded', function () { if (!document.querySelector('script[src*="js/data.js"]')) drawn(); });

  /** The greeting for the time on this phone or computer, used by every page:
      12:00am-11:59am morning, 12:00pm-3:59pm afternoon, 4:00pm-11:59pm evening. */
  function greeting() {
    var hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 16 ? 'Good afternoon' : 'Good evening';
  }
  /** Runs show() now, then again as time passes, so a page left open never greets wrongly. */
  function keepGreeting(show) {
    show();
    setInterval(show, 15000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) show(); });
    window.addEventListener('pageshow', show);
  }

  /* ---- Back: always to the screen you came from (31 Dec 2026) -----------------
     The app keeps its own list of the screens opened in this tab (sessionStorage:
     addresses only, gone when the tab closes). The browser's "referrer" isn't enough:
     it is lost when a screen draws itself again with fresh information.
     Sign-in and registration are never gone back to. */
  var TRAIL = 'mscw.trail';
  function trail(list) {
    try {
      if (list) sessionStorage.setItem(TRAIL, JSON.stringify(list.slice(-40)));
      return list || JSON.parse(sessionStorage.getItem(TRAIL) || '[]');
    } catch (e) { return list || []; }
  }
  function here() { return location.pathname.replace(/\/index\.html$/, '/') + location.search; }
  function stepTo(back) {                          // a new screen, or one gone back to
    var t = trail(), now = here(), at = t.lastIndexOf(now);
    if (t[t.length - 1] === now) return;
    trail(back && at !== -1 ? t.slice(0, at + 1) : t.concat(now));
  }
  var nav = (window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  stepTo(nav.type === 'back_forward');
  window.addEventListener('pageshow', function (e) { if (e.persisted) stepTo(true); });
  window.addEventListener('popstate', function () { stepTo(true); });
  ['pushState', 'replaceState'].forEach(function (k) {       // screens that change without loading (Messages, Duty rosters)
    var real = history[k];
    history[k] = function () {
      real.apply(history, arguments);
      if (k === 'pushState') { stepTo(); return; }
      var t = trail(); t[Math.max(t.length - 1, 0)] = here(); trail(t);
    };
  });
  /** The address of the screen before this one, or '' */
  function cameFrom() {
    var t = trail(), now = here();
    for (var i = t.length - 2; i >= 0; i--) if (t[i] !== now && !/\/(signin|register)\.html/.test(t[i])) return t[i];
    return '';
  }
  /** Goes back to it. False when there is none: the caller then opens the screen above this one. */
  function goBack() {
    var to = cameFrom(), t = trail();
    if (!to) return false;
    var N = window.navigation, last = N && N.entries && N.currentEntry && N.entries()[N.currentEntry.index - 1];
    if (last && last.url && last.url.split('#')[0] === new URL(to, location.origin).href.split('#')[0].replace(/\/$/, last.url.split('#')[0].slice(-11) === '/index.html' ? '/index.html' : '/')) { history.back(); return true; }   // keeps the place on that screen
    trail(t.slice(0, t.lastIndexOf(to) + 1));
    location.href = to;
    return true;
  }

  window.MSC = { cameFrom: cameFrom, goBack: goBack, drawn: drawn, greeting: greeting, keepGreeting: keepGreeting, clearOffline: clearOffline, esc: esc, findModule: findModule, hrefFor: hrefFor, brandHTML: brandHTML, fillPage: fillPage,
    normEmail: normEmail, normPhone: normPhone, normName: normName, addressLine: addressLine };
})();
