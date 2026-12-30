/* ==========================================================================
   MSC Workforce — "Use as an app" (Step 5.1)
   - On the app's https address, links the manifest (manifest.webmanifest) so
     phones and computers can install the app. Opened as a local file it does
     nothing: installing needs a web address.
   - Fills every element marked data-install-panel with what fits this device:
       an "Install the app" button  (Android, Chrome or Edge on a computer)
       the Add to Home Screen steps (iPhone and iPad, which have no button)
       "You're using the installed app" once it is installed
       a short note for other browsers or a local file
   - data-install-dismissible (the Home card): shown only when there is
     something to do, and hidden for good after "Not now" or installing.
     That choice is the only thing remembered (localStorage
     'mscw.installTipDismissed'); no personal data is stored.
   Wording: APP.install in config.js.
   ========================================================================== */
(function () {
  'use strict';

  var APP = window.APP;
  var T = APP.install || {};
  var esc = window.MSC.esc;
  var icon = window.icon || function () { return ''; };
  var STORE_DISMISSED = 'mscw.installTipDismissed';

  var onWeb = location.protocol === 'https:' || location.protocol === 'http:';
  var deferredPrompt = null;   // the browser's install offer, kept until the button is pressed
  var justInstalled = false;

  if (onWeb && !document.querySelector('link[rel="manifest"]')) {
    var link = document.createElement('link');
    link.rel = 'manifest';
    link.href = 'manifest.webmanifest';
    document.head.appendChild(link);
  }

  function store(value) {
    try {
      if (value === undefined) return localStorage.getItem(STORE_DISMISSED);
      localStorage.setItem(STORE_DISMISSED, value);
    } catch (e) { /* storage blocked */ }
    return null;
  }

  function isInstalled() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
  }

  function isIOS() {
    var ua = navigator.userAgent || '';
    // iPadOS reports itself as a Mac, but with a touch screen.
    return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  /** What this device can do right now. */
  function mode() {
    if (justInstalled) return 'done';
    if (isInstalled()) return 'installed';
    if (!onWeb) return 'local';
    if (deferredPrompt) return 'prompt';
    if (isIOS()) return 'ios';
    return 'other';
  }

  function bodyHTML(m, dismissible) {
    var lead = '<p class="install-lead">' + esc(T.lead) + '</p>';
    var notNow = dismissible
      ? '<button class="btn-link" type="button" data-install-dismiss>' + esc(T.dismiss) + '</button>' : '';
    if (m === 'prompt') {
      return lead + '<div class="install-actions"><button class="btn btn-primary btn-sm" type="button" data-install-go>' +
        icon('download') + ' ' + esc(T.button) + '</button>' + notNow + '</div>';
    }
    if (m === 'ios') {
      return lead + '<ol class="install-steps">' + (T.iosSteps || []).map(function (s) {
        return '<li>' + esc(s).replace('{share}', '<span class="install-share" role="img" aria-label="Share">' + icon('share') + '</span>') + '</li>';
      }).join('') + '</ol>' + (notNow ? '<div class="install-actions">' + notNow + '</div>' : '');
    }
    if (m === 'installed') return '<p class="install-lead">' + icon('check-circle') + ' ' + esc(T.installed) + '</p>';
    if (m === 'done') return '<p class="install-lead" role="status">' + icon('check-circle') + ' ' + esc(T.done) + '</p>';
    if (m === 'local') return lead + '<p class="hint">' + esc(T.localFile) + '</p>';
    var list = steps();
    if (list.length) return lead + '<ol class="install-steps">' + list.map(function (s) { return '<li>' + esc(s).replace('{menu}', '<b>⋮</b>') + '</li>'; }).join('') + '</ol>';
    return lead + '<p class="hint">' + esc(T.otherBrowser) + '</p>';
  }

  /** A phone or tablet (a computer may carry on without installing). */
  function isPhone() { return isIOS() || /Android|Mobile/i.test(navigator.userAgent || ''); }

  /** Which Android browser this is, for the right steps (APP.install.androidSteps) */
  function browser() {
    var ua = navigator.userAgent || '';
    if (/FBAN|FBAV|Instagram|WhatsApp|; wv\)/.test(ua)) return 'inside';
    if (/OPR\/|OPX\/|Opera/.test(ua)) return 'opera';
    if (/SamsungBrowser/.test(ua)) return 'samsung';
    if (/Firefox/.test(ua)) return 'firefox';
    return 'other';
  }
  function steps() { return isIOS() ? T.iosSteps || [] : isPhone() ? (T.androidSteps || {})[browser()] || [] : []; }

  /** They told us they added the icon (browsers that open it as an ordinary page) */
  var STORE_ADDED = 'mscw.iconAdded';
  function sayAdded() { try { localStorage.setItem(STORE_ADDED, '1'); } catch (e) { /* storage blocked */ } }
  function ready() {
    var said = false;
    try { said = localStorage.getItem(STORE_ADDED) === '1'; } catch (e) { /* storage blocked */ }
    return isInstalled() || (said && !isIOS());
  }

  function render() {
    var m = mode();
    document.dispatchEvent(new Event('mscw:install'));   // register.js redraws its install page
    document.querySelectorAll('[data-install-panel]').forEach(function (panel) {
      var dismissible = panel.hasAttribute('data-install-dismissible');
      var body = panel.querySelector('[data-install-body]') || panel;
      if (dismissible) {
        // The Home card: only when there's something to do and it wasn't dismissed.
        var show = m === 'done' || ((m === 'prompt' || m === 'ios') && !store());
        panel.hidden = !show;
        if (!show) return;
      }
      body.innerHTML = bodyHTML(m, dismissible && m !== 'done');
    });
  }

  // For the last page of registration (register.js) and the Home check (data.js)
  window.MSC.install = { mode: mode, isPhone: isPhone, isInstalled: isInstalled, steps: steps, browser: browser, ready: ready, sayAdded: sayAdded };

  document.addEventListener('click', function (e) {
    var go = e.target.closest('[data-install-go]');
    if (go && deferredPrompt) {
      var offer = deferredPrompt;
      deferredPrompt = null;   // the browser allows each offer to be used once
      offer.prompt();
      offer.userChoice.then(function (choice) {
        if (choice && choice.outcome === 'accepted') { justInstalled = true; store('1'); }
        render();
      });
      return;
    }
    if (e.target.closest('[data-install-dismiss]')) {
      store('1');
      render();
    }
  });

  // Chrome and Edge offer installing through this event (not Safari or Firefox).
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();        // show our own button instead of the browser's banner
    deferredPrompt = e;
    render();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    justInstalled = true;
    store('1');                // no need for the Home tip any more
    render();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();
