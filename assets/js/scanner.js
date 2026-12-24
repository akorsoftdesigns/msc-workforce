/* ==========================================================================
   MSC Workforce — QR scanner for the Check In page (Step 2.5)
   Usage:
     Scanner.available()           → '' if the camera can be used, or the reason it can't
     Scanner.start(video, onText)  → Promise; calls onText('…') for each QR read
     Scanner.stop()
   - Uses the browser's own QR reader where there is one (BarcodeDetector,
     for example Chrome and Edge on Android). Elsewhere (iPhone, most
     desktops) it loads jsQR from assets/vendor, only when the camera is
     first opened.
   - The picture never leaves the phone: frames are read on the device and
     nothing is recorded or sent.
   - The camera only works on a secure address (https or localhost), not on
     a file opened from the computer.
   ========================================================================== */
(function () {
  'use strict';
  var JSQR_SRC = 'assets/vendor/jsqr-1.4.0.js';
  var stream = null, timer = null, detector = null, canvas = null, running = false;

  function available() {
    if (!window.isSecureContext) return 'The camera only works when the app is opened from its web address (https), not from a file on this computer. Search by name instead.';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'This browser can’t use the camera. Search by name instead.';
    return '';
  }

  // The browser's own reader, if it reads QR codes
  function nativeDetector() {
    if (!('BarcodeDetector' in window)) return Promise.resolve(null);
    return window.BarcodeDetector.getSupportedFormats().then(function (f) {
      return f.indexOf('qr_code') !== -1 ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
    }, function () { return null; });
  }
  // jsQR, loaded once, only when needed
  function loadJsQR() {
    if (window.jsQR) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = JSQR_SRC;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('The QR reader couldn’t be loaded. Search by name instead.')); };
      document.head.appendChild(s);
    });
  }

  function readFrame(video) {
    if (!video.videoWidth) return Promise.resolve('');
    if (detector) {
      return detector.detect(video).then(function (codes) { return codes.length ? codes[0].rawValue : ''; }, function () { return ''; });
    }
    // jsQR: a smaller copy of the frame is enough and much quicker
    var scale = Math.min(1, 640 / video.videoWidth);
    var w = Math.round(video.videoWidth * scale), h = Math.round(video.videoHeight * scale);
    canvas = canvas || document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, w, h);
    var code = window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
    return Promise.resolve(code ? code.data : '');
  }

  function start(video, onText) {
    var why = available();
    if (why) return Promise.reject(new Error(why));
    stop();
    running = true;
    return nativeDetector().then(function (d) {
      detector = d;
      return d ? null : loadJsQR();
    }).then(function () {
      return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    }).then(function (s) {
      if (!running) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s;
      video.srcObject = s;
      video.setAttribute('playsinline', '');   // iPhone: play inside the page
      video.muted = true;
      return video.play();
    }).then(function () {
      var busy = false;
      timer = setInterval(function () {
        if (busy || !running) return;
        busy = true;
        readFrame(video).then(function (text) { busy = false; if (text && running) onText(text); }, function () { busy = false; });
      }, 250);
    }).catch(function (err) {
      stop();
      var name = err && err.name;
      if (name === 'NotAllowedError' || name === 'SecurityError') throw new Error('Camera permission was refused. Allow the camera for this site in the browser settings, or search by name.');
      if (name === 'NotFoundError' || name === 'OverconstrainedError') throw new Error('No camera was found on this device. Search by name instead.');
      throw err instanceof Error ? err : new Error('The camera couldn’t be started. Search by name instead.');
    });
  }

  function stop() {
    running = false;
    clearInterval(timer); timer = null;
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
  }
  // Let go of the camera when the page is hidden or left
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);

  window.Scanner = { available: available, start: start, stop: stop, isRunning: function () { return running; } };
})();
