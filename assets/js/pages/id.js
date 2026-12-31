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

  // The Directorate's own card (an office account, no worker record)
  var office = w.officeCard;

  // No photo, no Worker ID: only the way to add one (30 Dec 2026)
  if (!info.hasPhoto && (!w.office || office)) {
    document.querySelector('.page-head .lead').textContent = 'Your Worker ID opens once your photo is on it.';
    document.querySelector('.id-layout').outerHTML = '<section class="card id-locked"><span class="id-locked-icon">' + window.icon('camera') + '</span>' +
      '<h2 class="card-title">Add your photo to open your Worker ID</h2>' +
      '<p>' + (w.photoStatus === 'removed' && w.photoNote ? 'The Workers’ Directorate said: “' + M.esc(w.photoNote) + '”' : 'Leaders check your face against your ID, so it can’t be shown without one.') + '</p>' +
      '<a class="btn btn-primary" href="register.html#photo">' + window.icon('camera') + ' Add my photo</a></section>';
    $('qr-dialog').remove();
    return;
  }
  if (office) {
    if (!office.token) { askName(); return; }
    w.idToken = office.token;
    info = Object.assign({}, info, { cardName: office.name, regNo: office.number, status: 'active' });
    document.querySelectorAll('[data-worker="cardName"]').forEach(function (el) { el.textContent = office.name; });
    document.querySelectorAll('[data-worker="regNo"]').forEach(function (el) { el.textContent = office.number; });
    $('qr-open').insertAdjacentHTML('afterend', '<button class="btn btn-outline" type="button" id="id-rename">Change the name on it</button>');
    $('id-rename').addEventListener('click', askName);
  }
  /** The office account has no name of its own: typed once for the card */
  function askName() {
    document.querySelector('.id-layout').outerHTML = '<form class="card id-locked" id="id-name"><span class="id-locked-icon">' + window.icon('id-card') + '</span>' +
      '<h2 class="card-title"><label for="id-name-box">What name goes on your Worker ID?</label></h2>' +
      '<input class="input" id="id-name-box" autocomplete="name" maxlength="60" required placeholder="For example Pst. John Bello" value="' + M.esc(office.name || '') + '">' +
      '<button class="btn btn-primary" type="submit" disabled>Show my Worker ID</button><p class="field-error" role="alert" hidden></p></form>';
    var form = $('id-name'), box = $('id-name-box'), go = form.querySelector('button');
    var ready = function () { go.disabled = box.value.trim().length < 2; };
    box.addEventListener('input', ready); ready(); box.focus();
    form.addEventListener('submit', function (e) {
      e.preventDefault(); go.disabled = true;
      Promise.resolve(window.MSCSave.save(function (db) { return db.rpc('set_office_name', { p_name: box.value }); }, function () {}))
        .then(function () { location.reload(); }, function (err) { ready(); var note = form.querySelector('[role=alert]'); note.textContent = err.message; note.hidden = false; });
    });
  }

  // The card: the QR code for an active worker, a message for anyone else
  var status = info.status, openBtn = $('qr-open'), foot;
  if (status === 'active' && w.idToken) {
    var text = (settings.qrPrefix || '') + w.idToken, label = 'QR code for ' + info.cardName + '’s Worker ID';
    foot = '<button class="worker-card-qr" type="button" data-qr data-offline-open="qr-dialog" aria-label="Show the QR code full screen">' + window.QR.svg(text, { label: label }) + '</button>';
    $('qr-large').innerHTML = window.QR.svg(text, { label: label + ', full screen' });
  } else {
    foot = '<p class="worker-card-message">' + M.esc(status === 'active' && w.idPending
      ? 'You’ve finished! The Workers’ Directorate is taking a last look, then your QR code appears here.'
      : status === 'suspended'
      ? 'This ID is not active at the moment. Please contact the Workers’ Directorate.'
      : w.registrationStatus === 'info_needed'
        ? 'The Workers’ Directorate needs more information before approving your registration. See Home for what they asked.'
        : 'Your QR code appears here once the Workers’ Directorate approves your registration.') + '</p>';
    openBtn.hidden = true;
  }
  var stage = $('id-stage');
  stage.innerHTML = window.IDCARD.hanging({
    name: info.cardName, photo: w.photo, position: office ? '' : M.positionOf(w), department: office ? 'Workers’ Directorate' : w.department, team: w.team, number: info.regNo,
    status: status, statusText: (settings.statusText || {})[status] || status, foot: foot
  });
  window.IDCARD.tilt(stage);

  // Full-screen QR view (native <dialog>: handles focus and the Esc key)
  var dialog = $('qr-dialog');
  var small = stage.querySelector('[data-qr]');
  if (small) small.addEventListener('click', function () { openBtn.click(); });
  openBtn.addEventListener('click', function () {
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  });
  dialog.querySelector('[data-close]').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', function () { openBtn.focus(); });
})();
