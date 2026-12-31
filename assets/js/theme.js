/* ==========================================================================
   MSC Workforce — light or dark
   Loaded in the <head> of every page, before anything is drawn, so a page never
   flashes white first. Follows the phone (or computer) unless the person chose
   Light or Dark; the choice is kept on this device only (mscw.theme).
   Colours: "Dark theme" at the top of assets/css/app.css.
   The Light / Dark / Same as device buttons are drawn by app.js.
   ========================================================================== */
(function () {
  'use strict';
  var KEY = 'mscw.theme';
  var BAR = { light: '#FFFFFF', dark: '#0E1424' };   // the phone's status bar: same as the app's top bar
  var device = window.matchMedia('(prefers-color-scheme: dark)');

  function choice() {
    try { var c = localStorage.getItem(KEY); return c === 'light' || c === 'dark' ? c : 'auto'; } catch (e) { return 'auto'; }
  }
  function apply() {
    var c = choice(), theme = c === 'auto' ? (device.matches ? 'dark' : 'light') : c;
    document.documentElement.setAttribute('data-theme', theme);
    var bar = document.querySelector('meta[name="theme-color"]');
    // Registration and sign-in keep their own blue bar
    if (bar && !/^#1B3068$/i.test(bar.content)) bar.content = BAR[theme];
  }
  function choose(c) {
    try { if (c === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, c); } catch (e) { /* storage blocked: this page only */ }
    apply();
  }
  apply();
  device.addEventListener('change', apply);                 // the phone switched while the app is open
  window.addEventListener('storage', apply);                // changed in another tab
  window.addEventListener('pageshow', apply);               // back to a page kept from before the change
  window.MSCTheme = { choice: choice, choose: choose };
})();
