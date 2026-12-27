/* ==========================================================================
   MSC Workforce — My Worker ID (id.html)
   Fills the card, draws the QR code and opens the full-screen QR view.
   The QR code holds APP.workerId.qrPrefix + the worker's random code
   (idToken), never personal details. Leaders' scanning arrives in Phase 2.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW;
  if (!M) return;
  var APP = window.APP;
  var w = M.worker;
  var info = M.info;
  var settings = APP.workerId || {};
  var $ = function (id) { return document.getElementById(id); };

  // Brand on the card (logo once supplied, otherwise the app name)
  var brand = document.querySelector('[data-brand]');
  if (brand) brand.innerHTML = window.MSC.brandHTML('white');

  // Photo, if the worker added one (initials otherwise)
  if (w.photo) {
    $('card-photo').innerHTML = '<img src="' + M.esc(w.photo) + '" alt="">';
  }

  $('card-department').textContent = w.department || '—';
  $('card-team').textContent = w.team || '—';

  // Status
  var status = info.status;
  var statusEl = $('card-status');
  statusEl.textContent = (settings.statusText || {})[status] || status;
  statusEl.classList.add('status-' + status);
  $('worker-card').classList.add('is-' + status);

  var openBtn = $('qr-open');
  if (status === 'active' && w.idToken) {
    // Draw the QR code twice: on the card and in the full-screen view
    var text = (settings.qrPrefix || '') + w.idToken;
    $('qr-small').innerHTML = window.QR.svg(text, { label: 'QR code for ' + info.cardName + '’s Worker ID' });
    $('qr-large').innerHTML = window.QR.svg(text, { label: 'QR code for ' + info.cardName + '’s Worker ID, full screen' });
    $('card-qr').hidden = false;
  } else {
    $('card-message-text').textContent = status === 'active' && w.idPending
      ? (w.photoStatus === 'removed' ? 'Your ID needs a new photo first. See Home for what to change.'
        : 'You’ve finished! The Workers’ Directorate is taking a last look, then your QR code appears here.')
      : status === 'suspended'
      ? 'This ID is not active at the moment. Please contact the Workers’ Directorate.'
      : w.registrationStatus === 'info_needed'
        ? 'The Workers’ Directorate needs more information before approving your registration. See Home for what they asked.'
        : 'Your QR code appears here once the Workers’ Directorate approves your registration.';
    $('card-message').hidden = false;
    openBtn.hidden = true;
  }

  // Full-screen QR view (native <dialog>: handles focus and the Esc key)
  var dialog = $('qr-dialog');
  openBtn.addEventListener('click', function () {
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  });
  dialog.querySelector('[data-close]').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', function () { openBtn.focus(); });
})();
