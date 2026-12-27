/* ==========================================================================
   MSC Workforce — "Alerts on this device" (Step 5.4), window.PUSH
   Used by the Notifications page. A worker can turn phone or computer alerts
   on or off for the device they're using:
   - On: the browser asks permission, then gives a push address for this
     device; it's saved with save_push_subscription (only the worker's own).
   - Off: the address is removed (remove_push_subscription) and the browser
     forgets it. Signing out does the same (forgetDevice in auth.js).
   - "Send a test alert" asks the send-push function to alert only the
     worker's own devices.
   The church switches sending on or off with the setting push_enabled; while
   off, the choice is saved and nothing is sent.
   Needs the https address and a browser that supports push. On iPhone and
   iPad, only once the app is on the Home Screen.
   Demo: nothing is asked or sent; the switch only shows the steps.
   Wording: APP.push in config.js.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, T = APP.push || {};

  function client() { return window.MSCSave && window.MSCSave.client(); }
  function onWeb() { return location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1'; }
  function supported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function installed() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function keyBytes(b64) {
    var s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4));
    return Uint8Array.from(s, function (c) { return c.charCodeAt(0); });
  }
  function b64u(buf) {
    var s = '';
    new Uint8Array(buf).forEach(function (b) { s += String.fromCharCode(b); });
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function rpc(name, args) {
    return client().rpc(name, args || {}).then(function (r) {
      if (r.error) throw new Error(r.error.message || 'That didn’t work. Please try again.');
      return r.data;
    });
  }
  /** This device's push address, or null */
  function current() {
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); });
  }

  /** Why alerts can't be used here, or '' when they can */
  function blocker() {
    if (!client()) return '';                       // demo: shown, never used
    if (!onWeb()) return 'localFile';
    if (isIOS() && !installed()) return 'iosInstall';
    if (!supported() || !T.publicKey) return 'unsupported';
    if (Notification.permission === 'denied') return 'blocked';
    return '';
  }

  /* ---- Turning alerts on and off ----------------------------------------- */
  function turnOn() {
    return Notification.requestPermission().then(function (answer) {
      if (answer !== 'granted') throw new Error(T.blocked);
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (old) {
        return old || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(T.publicKey) });
      });
    }).then(function (sub) {
      return rpc('save_push_subscription', { p_endpoint: sub.endpoint, p_p256dh: b64u(sub.getKey('p256dh')), p_auth: b64u(sub.getKey('auth')) })
        .catch(function (err) { return sub.unsubscribe().then(function () { throw err; }); });
    });
  }
  function turnOff() {
    return current().then(function (sub) {
      if (!sub) return rpc('push_status', { p_endpoint: null });
      return rpc('remove_push_subscription', { p_endpoint: sub.endpoint }).then(function (status) {
        return sub.unsubscribe().then(function () { return status; });
      });
    });
  }
  /* ---- The card ------------------------------------------------------------ */
  /** PUSH.card(el): fills <section data-push-card> on the Notifications page. */
  function card(el) {
    if (!el) return;
    var esc = window.MSC.esc, icon = window.icon, body = el.querySelector('[data-push-body]');
    var demoOn = false, busy = false;

    function msg(text, kind) {
      var m = el.querySelector('[data-push-msg]');
      m.className = 'push-msg' + (kind ? ' is-' + kind : '');
      m.textContent = text || '';
    }
    function draw(state) {
      // state: { on, enabled } or { blocker }
      var html;
      if (state.blocker) {
        html = '<p class="push-note">' + icon('info') + ' <span>' + esc(T[state.blocker]) +
          (state.blocker === 'iosInstall' ? ' <a href="profile.html#install-app">' + esc(T.iosInstallLink) + '</a>' : '') + '</span></p>';
      } else {
        html = '<p class="push-state' + (state.on ? ' is-on' : '') + '">' + icon(state.on ? 'bell' : 'bell-off') + ' <span>' + esc(state.on ? T.on : T.off) + '</span></p>' +
          (state.on && !state.enabled ? '<p class="hint">' + esc(T.notYet) + '</p>' : '') +
          '<div class="push-actions">' +
            '<button class="btn ' + (state.on ? 'btn-outline' : 'btn-primary') + '" type="button" data-push-toggle>' + esc(state.on ? T.turnOff : T.turnOn) + '</button>' +
            (state.on && state.enabled ? '<button class="btn-link" type="button" data-push-test>' + esc(T.test) + '</button>' : '') +
          '</div>' +
          '<p class="push-msg" role="status" aria-live="polite" data-push-msg></p>' +
          (window.APP.demoMode ? '<p class="hint">' + esc(T.demo) + '</p>' : '');
      }
      if (state.blocker) html += '<p class="push-msg" role="status" aria-live="polite" data-push-msg></p>';
      body.innerHTML = html + '<p class="hint push-privacy">' + esc(T.privacy) + '</p>';
    }
    function refresh() {
      if (!client()) { draw({ on: demoOn, enabled: true }); return Promise.resolve(); }
      var why = blocker();
      if (why) { draw({ blocker: why }); return Promise.resolve(); }
      return current().then(function (sub) {
        return rpc('push_status', { p_endpoint: sub ? sub.endpoint : null });
      }).then(function (s) { draw({ on: !!s.thisDevice, enabled: !!s.enabled }); },
              function () { draw({ blocker: 'unsupported' }); });
    }

    el.addEventListener('click', function (e) {
      var toggle = e.target.closest('[data-push-toggle]'), test = e.target.closest('[data-push-test]');
      if ((!toggle && !test) || busy) return;
      busy = true;
      var wasOn = toggle && toggle.textContent === T.turnOff, work;
      if (!client()) {
        if (toggle) { demoOn = !wasOn; }
        work = Promise.resolve(toggle ? (demoOn ? T.turnedOn : T.turnedOff) + window.MSCSave.note : T.testSent + window.MSCSave.note);
      } else if (test) {
        work = window.MSCSave.callFunction(client(), 'send-push', { action: 'test' }).then(function (r) {
          if (r.error) throw new Error(r.error.message || 'The test alert couldn’t be sent.');
          return T.testSent;
        });
      } else {
        if (!wasOn) msg(T.asking);
        work = (wasOn ? turnOff() : turnOn()).then(function () { return wasOn ? T.turnedOff : T.turnedOn; });
      }
      work.then(function (text) {
        return refresh().then(function () {
          msg(text, 'ok');
          var b = el.querySelector(test ? '[data-push-test]' : '[data-push-toggle]') || el.querySelector('[data-push-toggle]');
          if (b) b.focus();
        });
      }, function (err) {
        return refresh().then(function () { msg(err.message, 'error'); });
      }).then(function () { busy = false; });
    });
    el.hidden = false;
    refresh();
  }

  window.PUSH = { card: card };
})();
