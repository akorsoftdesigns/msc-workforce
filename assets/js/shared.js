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
  }

  window.MSC = { clearOffline: clearOffline, esc: esc, findModule: findModule, hrefFor: hrefFor, brandHTML: brandHTML, fillPage: fillPage,
    normEmail: normEmail, normPhone: normPhone, normName: normName };
})();
