/* ==========================================================================
   MSC Workforce — My Profile (profile.html)
   Fills each <dd data-profile="…"> and <dd data-consent="…"> from the
   worker's record. Read only for now, except the title, the photo and how to be notified.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW;
  if (!M) return;
  var w = M.worker;
  var info = M.info;

  var values = {
    position: w.id ? M.positionOf(w) : '',
    name: [w.firstName, w.middleName, w.lastName].filter(Boolean).join(' '),
    preferredName: w.preferredName,
    birthday: info.birthDate, trainedOn: M.trainedOn(w), gender: w.gender, maritalStatus: w.maritalStatus,
    email: w.email,
    phone: w.phone,
    address: window.MSC.addressLine(w),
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

  // Title: Bro., Dcn., Pst.… (saved by set_my_title). It shows wherever their name does, their Worker ID too.
  var pick = document.getElementById('my-title');
  if (pick && w.id) {
    var T = window.APP.titles, list = T[w.gender || (/^(Sis|Dcns)/.test(w.title) ? 'Female' : /^(Bro|Dcn)\./.test(w.title) ? 'Male' : '')] || T.Male.concat(T.Female.filter(function (x) { return !T.Male.some(function (y) { return y[0] === x[0]; }); }));
    if (w.title && !list.some(function (x) { return x[0] === w.title; })) list = [[w.title, w.title]].concat(list);
    pick.innerHTML = list.map(function (x) { return '<option value="' + window.MSC.esc(x[0]) + '">' + window.MSC.esc(x[0] === x[1] ? x[0] : x[0] + ' (' + x[1] + ')') + '</option>'; }).join('') + '<option value="">No title</option>';
    pick.value = w.title || '';
    pick.addEventListener('change', function () {
      var now = pick.value, Save = window.MSCSave, UI = window.MSCAdmin;
      pick.disabled = true;
      Promise.resolve(Save.save(function (db) { return db.rpc('set_my_title', { p_title: now }); }, function () {
        w.title = now;
        document.querySelectorAll('.me-name').forEach(function (el) { el.textContent = [now.replace(/\.$/, ''), w.preferredName || w.firstName].filter(Boolean).join(' '); });
        document.querySelectorAll('[data-worker="fullName"]').forEach(function (el) { el.textContent = [now, w.firstName, w.middleName, w.lastName].filter(Boolean).join(' '); });
        UI.toast('Your title is changed, on your Worker ID too' + Save.note + '.');
      })).catch(function (err) { pick.value = w.title || ''; UI.toast((err && err.message) || 'That couldn’t be saved. Try again.'); })
        .then(function () { pick.disabled = false; pick.focus(); });
    });
  }

  // Privacy choices: words and an icon, so the meaning never relies on colour
  var consents = w.consents || (w.consents = {});
  function showConsents() {
    document.querySelectorAll('[data-consent]').forEach(function (el) {
      var key = el.getAttribute('data-consent'), yes = !!consents[key];
      el.innerHTML = '<span class="consent-value' + (yes ? ' is-yes' : '') + '">' +
        window.icon(yes ? 'check' : 'x') + (yes ? 'Yes' : 'No') + '</span>' +
        // "Allow location check-in" (Step 5.3): also the worker's to change any time
        (key === 'location' && w.id ? ' <button class="btn btn-outline btn-sm consent-change" type="button" id="location-change" data-location-change>' +
          (yes ? 'Turn off' : 'Turn on') + '<span class="sr-only">: Allow location check-in</span></button>' : '');
    });
    // "Show my photo": the worker's to change any time (set_photo_visible)
    var pic = document.querySelector('[data-consent="photo"]');
    if (pic) pic.innerHTML = '<label class="switch"><input type="checkbox" role="switch" id="photo-visible"' + (consents.photo !== false ? ' checked' : '') + ' aria-label="Show my photo to workers in my department"></label>';
  }
  showConsents();
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'photo-visible') return;
    var i = e.target, on = i.checked, Save = window.MSCSave, UI = window.MSCAdmin;
    i.disabled = true;
    Promise.resolve(Save.save(function (db) { return db.rpc('set_photo_visible', { p_given: on }); }, function () {
      consents.photo = on;
      UI.toast((on ? 'Your department can see your photo' : 'Your photo is hidden from your department') + Save.note + '.');
    })).catch(function (err) { i.checked = !on; UI.toast((err && err.message) || 'That couldn’t be saved. Try again.'); })
      .then(function () { i.disabled = false; i.focus(); });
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

  // App or email, for each notification (30 Dec 2026): one row per kind, from
  // APP.notifications.kinds. A switch saves as soon as it's tapped.
  // Connected: set_notification_choices only changes the signed-in person's own.
  var kinds = (window.APP.notifications || {}).kinds || {}, listEl = document.getElementById('notify-list');
  var ways = { app: Object.assign({}, w.notify), email: Object.assign({}, w.notifyEmail) };
  var reviews = M.canSee(M.findModule('registrations') || { roles: [] });
  if (listEl) {
    listEl.innerHTML = Object.keys(kinds).filter(function (k) {
      return kinds[k].choice && (kinds[k].office ? reviews : kinds[k].officeToo || !w.office);
    }).map(function (k) {
      var t = window.MSC.esc(kinds[k].choice), box = function (way, word) {
        return '<td><label class="switch"><input type="checkbox" role="switch" data-way="' + way + '" data-kind="' + k + '"' + (ways[way][k] !== false ? ' checked' : '') +
          ' aria-label="' + t + ': ' + word + '"></label></td>';
      };
      return '<tr><th scope="row">' + t + '</th>' + box('app', 'in the app') + box('email', 'by email') + '</tr>';
    }).join('');
    listEl.addEventListener('change', function (e) {
      var i = e.target, way = i.getAttribute('data-way'), kind = i.getAttribute('data-kind'), on = i.checked, one = {};
      var Save = window.MSCSave, UI = window.MSCAdmin, db = Save.client();
      one[way] = {}; one[way][kind] = on;
      var done = function () {
        ways[way][kind] = on;
        UI.toast((way === 'app' ? 'App' : 'Email') + (on ? ' turned on' : ' turned off') + Save.note + '.');
      };
      if (!db) { done(); return; }
      i.disabled = true;
      db.rpc('set_notification_choices', { p: one }).then(function (r) { if (r.error) throw r.error; done(); }).catch(function (err) {
        i.checked = !on;
        UI.toast(/fetch|network/i.test((err && err.message) || '') ? 'No connection. Check the internet and try again.' : 'Couldn’t save: ' + ((err && err.message) || 'try again') + '.');
      }).then(function () { i.disabled = false; i.focus(); });
    });
  }

  // An office account has no worker record: only its photo, notifications and sign-in
  if (w.office) {
    document.querySelectorAll('[data-worker-only]').forEach(function (el) { el.hidden = true; });
    document.getElementById('profile-who').textContent = info.roleName;
  }

  // Coming from "My Departments" or Notifications: move focus to that section
  if (location.hash === '#service' || location.hash === '#notify' || location.hash === '#privacy') {
    var section = document.getElementById(location.hash.slice(1));
    if (section) section.focus();
  }
})();
