/* ==========================================================================
   MSC Workforce — My Profile (profile.html)
   Fills each <dd data-profile="…"> and <dd data-consent="…"> from the
   worker's record. Read only for now, except notification choices (2.8).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW;
  if (!M) return;
  var w = M.worker;
  var info = M.info;

  var values = {
    title: w.title,
    name: [w.firstName, w.middleName, w.lastName].filter(Boolean).join(' '),
    preferredName: w.preferredName,
    birthday: info.birthday,
    email: w.email,
    phone: w.phone,
    address: [w.address, w.city, w.state, w.zip, w.country].filter(Boolean).join(', '),
    regNo: info.regNo,
    department: w.department,
    team: w.team,
    secondaryDepartments: info.secondaryDepartments.join(', '),
    ministries: (w.ministries || []).join(', '),
    profession: w.profession,
    responsibilities: w.responsibilities,
    approvedOn: info.status === 'active' ? info.approvedOn : 'Awaiting approval'
  };

  document.querySelectorAll('[data-profile]').forEach(function (el) {
    var value = values[el.getAttribute('data-profile')];
    el.textContent = value || 'Not given';
    el.classList.toggle('is-empty', !value);
  });

  // Privacy choices: words and an icon, so the meaning never relies on colour
  var consents = w.consents || {};
  document.querySelectorAll('[data-consent]').forEach(function (el) {
    var yes = !!consents[el.getAttribute('data-consent')];
    el.innerHTML = '<span class="consent-value' + (yes ? ' is-yes' : '') + '">' +
      window.icon(yes ? 'check' : 'x') + (yes ? 'Yes' : 'No') + '</span>';
  });

  // Notification choices (Step 2.8): one tick box per kind, from
  // APP.notifications.kinds. Connected: saved by set_notification_choices,
  // which only changes the signed-in worker's own choices.
  var kinds = (window.APP.notifications || {}).kinds || {}, notify = w.notify || {};
  var listEl = document.getElementById('notify-list'), form = document.getElementById('notify-form');
  if (listEl && form) {
    listEl.innerHTML = Object.keys(kinds).map(function (k) {
      return '<label class="check"><input type="checkbox" name="' + k + '"' + (notify[k] !== false ? ' checked' : '') + '>' +
        '<span><span class="check-title">' + window.MSC.esc(kinds[k].choice) + '</span></span></label>';
    }).join('');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var choices = {}, Save = window.MSCSave, UI = window.MSCAdmin, db = Save && Save.client();
      Object.keys(kinds).forEach(function (k) { choices[k] = form.elements[k].checked; });
      var done = function () { w.notify = choices; UI.toast('Notification choices saved' + Save.note + '.'); };
      if (!db) { done(); return; }
      db.rpc('set_notification_choices', { p: choices }).then(function (r) {
        if (r.error) throw r.error;
        done();
      }).catch(function (err) {
        UI.toast(/fetch|network/i.test((err && err.message) || '') ? 'No connection. Check the internet and try again.' : 'Couldn’t save: ' + ((err && err.message) || 'try again') + '.');
      });
    });
  }

  // Coming from "My Departments" or Notifications: move focus to that section
  if (location.hash === '#service' || location.hash === '#notify') {
    var section = document.getElementById(location.hash.slice(1));
    if (section) section.focus();
  }
})();
