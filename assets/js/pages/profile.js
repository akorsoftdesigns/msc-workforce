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
  var consents = w.consents || (w.consents = {});
  function showConsents() {
    document.querySelectorAll('[data-consent]').forEach(function (el) {
      var key = el.getAttribute('data-consent'), yes = !!consents[key];
      el.innerHTML = '<span class="consent-value' + (yes ? ' is-yes' : '') + '">' +
        window.icon(yes ? 'check' : 'x') + (yes ? 'Yes' : 'No') + '</span>' +
        // "Celebrate my birthday" (Step 3.3): the worker can change it any time
        (key === 'birthday' && w.id ? ' <button class="btn btn-outline btn-sm consent-change" type="button" id="birthday-change" data-birthday-change>' +
          (yes ? 'Turn off' : 'Turn on') + '<span class="sr-only">: Celebrate my birthday</span></button>' : '') +
        // "Allow location check-in" (Step 5.3): also the worker's to change any time
        (key === 'location' && w.id ? ' <button class="btn btn-outline btn-sm consent-change" type="button" id="location-change" data-location-change>' +
          (yes ? 'Turn off' : 'Turn on') + '<span class="sr-only">: Allow location check-in</span></button>' : '');
    });
  }
  showConsents();

  // Saved by set_birthday_publicity, which only changes the signed-in worker's
  // own choice and keeps a record of each change.
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-birthday-change]')) return;
    var Save = window.MSCSave, UI = window.MSCAdmin, give = !consents.birthday;
    UI.confirm({
      title: give ? 'Celebrate my birthday' : 'Stop celebrating my birthday',
      message: give
        ? 'Your name, department and birthday (day and month only, never the year) will show to other workers on the Birthdays page, and your department will be told on the day.'
        : 'You’ll be taken off the Birthdays page, and your department won’t be told on the day. You can turn this back on at any time.',
      confirmLabel: give ? 'Turn on' : 'Turn off',
      onConfirm: function () {
        return Save.save(function (db) { return db.rpc('set_birthday_publicity', { p_given: give }); }, function () {
          consents.birthday = give;
          showConsents();
          UI.toast((give ? 'Birthday celebrations turned on' : 'Birthday celebrations turned off') + Save.note + '.');
        });
      }
    });
  });

  // Saved by set_location_checkin, which only changes the signed-in worker's
  // own choice and keeps a record of each change (Step 5.3).
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-location-change]')) return;
    var Save = window.MSCSave, UI = window.MSCAdmin, L = window.APP.location || {}, give = !consents.location;
    UI.confirm({
      title: give ? L.turnOnTitle : L.turnOffTitle,
      message: give ? L.turnOnText : L.turnOffText,
      confirmLabel: give ? 'Turn on' : 'Turn off',
      onConfirm: function () {
        return Save.save(function (db) { return db.rpc('set_location_checkin', { p_given: give }); }, function () {
          consents.location = give;
          showConsents();
          UI.toast((give ? 'Location check-in turned on' : 'Location check-in turned off') + Save.note + '.');
        });
      }
    });
  });

  // Notification choices (Step 2.8): one tick box per kind, from
  // APP.notifications.kinds. Connected: saved by set_notification_choices,
  // which only changes the signed-in worker's own choices.
  var kinds = (window.APP.notifications || {}).kinds || {}, notify = w.notify || {};
  var listEl = document.getElementById('notify-list'), form = document.getElementById('notify-form');
  if (listEl && form) {
    listEl.innerHTML = Object.keys(kinds).filter(function (k) { return kinds[k].choice; }).map(function (k) {
      return '<label class="check"><input type="checkbox" name="' + k + '"' + (notify[k] !== false ? ' checked' : '') + '>' +
        '<span><span class="check-title">' + window.MSC.esc(kinds[k].choice) + '</span></span></label>';
    }).join('');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var choices = {}, Save = window.MSCSave, UI = window.MSCAdmin, db = Save && Save.client();
      Object.keys(kinds).forEach(function (k) { if (form.elements[k]) choices[k] = form.elements[k].checked; });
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
  if (location.hash === '#service' || location.hash === '#notify' || location.hash === '#privacy') {
    var section = document.getElementById(location.hash.slice(1));
    if (section) section.focus();
  }
})();
