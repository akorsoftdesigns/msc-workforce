/* ==========================================================================
   MSC Workforce — offline (Step 5.2)
   - Registers the offline helper (sw.js) on the app's web address, so the
     app's own files are kept on the device. Opened as a file: does nothing.
   - Shows a banner at the top of the page whenever the device is offline,
     and removes it when the connection returns.
   Saving changes is refused while offline in data.js (connected mode), and
   the saved copies of the worker's own Worker ID and My Schedule are shown
   by data.js too. Wording: APP.offline in config.js.
   ========================================================================== */
(function () {
  'use strict';

  var T = (window.APP && window.APP.offline) || {};
  var onWeb = location.protocol === 'https:' || location.protocol === 'http:';

  if (onWeb && 'serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (err) {
        if (window.console) console.warn('Offline copy not available:', err && err.message);
      });
    });
  }

  var banner = null;
  function update() {
    var offline = navigator.onLine === false;
    document.documentElement.classList.toggle('is-offline', offline);
    if (offline && !banner && !document.querySelector('[data-offline-copy]')) {
      banner = document.createElement('div');
      banner.className = 'offline-banner';
      banner.setAttribute('role', 'status');
      banner.innerHTML = window.icon('alert') + '<span>' + window.MSC.esc((window.APP.dataMode === 'demo' && T.bannerDemo) || T.banner || 'You’re offline.') + '</span>';
      var main = document.getElementById('main');
      (main || document.body).insertBefore(banner, (main || document.body).firstChild);
    } else if (!offline && banner) {
      banner.remove();
      banner = null;
    }
  }

  window.addEventListener('offline', update);
  window.addEventListener('online', update);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', update);
  else update();
})();
