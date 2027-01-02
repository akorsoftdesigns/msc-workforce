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

  // Under their name: "HoD, Multimedia". A position held elsewhere already names the place.
  var job = values.position, place = job === window.APP.cardPositions.teamLead ? w.team : w.department;
  document.getElementById('profile-job').textContent = w.id ? job + (place && job.indexOf(',') < 0 ? ', ' + place : '') : info.roleName;
  if (!info.fullName) document.getElementById('profile-name').textContent = 'My Profile';   // an office account that hasn't added its name yet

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
        return '<td><label class="way"><input type="checkbox" role="switch" data-way="' + way + '" data-kind="' + k + '"' + (ways[way][k] !== false ? ' checked' : '') +
          ' aria-label="' + t + ': ' + word + '"><span class="way-box">' + window.icon(way === 'app' ? 'smartphone' : 'mail') + '</span></label></td>';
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

  // Text messages (31 Dec 2026): hidden until the church switches them on. Off for everyone until they say yes.
  var textRow = document.getElementById('text-choice'), textBox = document.getElementById('text-ok');
  if (textRow && w.id && !w.office && ((window.DEMO || {}).settings || {}).text_messages === true) {
    textRow.hidden = false;
    textBox.checked = w.textOk === true;
    textBox.disabled = !w.phone;
    document.getElementById('text-hint').textContent = w.phone ? 'One message a year, to ' + w.phone + '. Message and data rates may apply. Reply STOP to stop.' : 'Add your phone number first.';
    textBox.addEventListener('change', function () {
      var on = textBox.checked, Save = window.MSCSave, UI = window.MSCAdmin, db = Save.client();
      var done = function () { w.textOk = on; UI.toast('Text messages' + (on ? ' turned on' : ' turned off') + Save.note + '.'); };
      if (!db) { done(); return; }
      textBox.disabled = true;
      db.rpc('set_text_choice', { p_on: on }).then(function (r) { if (r.error) throw r.error; done(); }).catch(function () {
        textBox.checked = !on;
        UI.toast('Couldn’t save. Check the internet and try again.');
      }).then(function () { textBox.disabled = false; textBox.focus(); });
    });
  }

  // An office account has no worker record: only its photo, notifications and sign-in
  if (w.office) {
    document.querySelectorAll('[data-worker-only]').forEach(function (el) { el.hidden = !el.hasAttribute('data-office-too'); });
    officeDetails();
  }

  /** The office account's own name, date of birth, phone, address… (my_office_details, save_my_office_details).
      Keys are the database's column names. */
  function officeDetails() {
    var d = w.officeDetails, UI = window.MSCAdmin, Save = window.MSCSave, T = window.APP.titles, btn = document.getElementById('office-edit');
    if (Save.client() && !d) {                                 // couldn't be fetched: no empty rows that look like lost details
      document.querySelectorAll('[data-office-too]').forEach(function (el) { el.hidden = true; });
      return;
    }
    d = d || {};
    function day(iso) { return iso ? new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''; }
    function draw() {
      var now = { name: [d.first_name, d.middle_name, d.last_name].filter(Boolean).join(' '), preferredName: d.preferred_name, birthday: day(d.birth_on), trainedOn: day(d.worker_since),
        gender: d.gender, maritalStatus: d.marital_status, email: w.email, phone: d.phone, address: window.MSC.addressLine(d) };
      Object.keys(now).forEach(function (k) {
        document.querySelectorAll('[data-profile="' + k + '"]').forEach(function (el) { el.textContent = now[k] || 'Not given'; el.classList.toggle('is-empty', !now[k]); });
      });
      var t = document.querySelector('[data-office-title]') || document.getElementById('my-title').parentNode;
      t.setAttribute('data-office-title', ''); t.textContent = d.title || 'Not given'; t.classList.toggle('is-empty', !d.title);
      if (d.first_name) document.getElementById('profile-name').textContent = [d.title, d.first_name, d.last_name].filter(Boolean).join(' ');
      document.getElementById('office-edit-label').textContent = d.first_name ? 'Edit my details' : 'Add my details';
    }
    function pick(list, none) { return [{ value: '', label: none }].concat(list.map(function (x) { return { value: x[0], label: x[1] }; })); }
    function same(l) { return l.map(function (x) { return [x, x]; }); }
    var titles = T.Male.concat(T.Female.filter(function (x) { return !T.Male.some(function (y) { return y[0] === x[0]; }); }));
    var states = window.APP.usStates;
    var today = new Date().toISOString().slice(0, 10);
    function text(name, label, max, more) { return Object.assign({ name: name, label: label, value: d[name] || '', maxlength: max }, more); }
    btn.hidden = false;
    document.querySelectorAll('[data-office-words]').forEach(function (el) { el.textContent = el.getAttribute('data-office-words'); });
    draw();
    btn.addEventListener('click', function () {
      UI.openForm({
        title: 'My details', submitLabel: 'Save my details',
        fields: [
          { name: 'title', label: 'Title', type: 'select', value: d.title, options: pick(titles.map(function (x) { return [x[0], x[0] === x[1] ? x[0] : x[0] + ' (' + x[1] + ')']; }), 'No title') },
          text('first_name', 'First name', 60, { required: true }), text('middle_name', 'Middle name', 60), text('last_name', 'Last name', 60, { required: true }),
          text('preferred_name', 'What should we call you?', 60),
          text('birth_on', 'Date of birth', 0, { type: 'date', required: true }),
          { name: 'gender', label: 'Male or female', type: 'select', required: true, value: d.gender, options: pick(same(['Male', 'Female']), 'Choose') },
          { name: 'marital_status', label: 'Marital status', type: 'select', value: d.marital_status, options: pick(same(['Single', 'Married', 'Widowed', 'Divorced', 'Separated']), 'Choose') },
          text('worker_since', 'When did you become a worker?', 0, { type: 'date', hint: 'Your best guess is fine.' }),
          text('phone', 'Phone', 0, { type: 'phone' }),
          text('address', 'Street address', 160), text('city', 'City', 80),
          { name: 'state', label: 'State', type: 'select', value: d.state, options: pick(states, 'Not in the United States') },
          text('zip', 'ZIP or postal code', 12), text('country', 'Country', 60, d.country ? {} : { value: 'United States' }),
          text('profession', 'Profession', 80)
        ],
        onReady: function (form) { ['birth_on', 'worker_since'].forEach(function (k) { form.elements[k].max = today; form.elements[k].min = '1900-01-01'; }); },
        validate: function (v) {
          var e = {};
          if (!v.first_name) e.first_name = 'Type your first name.';
          if (!v.last_name) e.last_name = 'Type your last name.';
          if (!v.birth_on) e.birth_on = 'Choose your date of birth.';
          if (!v.gender) e.gender = 'Choose male or female.';
          if (v.birth_on > today) e.birth_on = 'The date can’t be in the future.';
          if (v.worker_since > today) e.worker_since = 'The date can’t be in the future.';
          return e;
        },
        onSave: function (v) {
          return Save.save(function (db) { return db.rpc('save_my_office_details', { p: v }); }, function () {
            d = w.officeDetails = v; draw(); document.querySelector('.me-name').textContent = M.callName(w); UI.toast('Your details are saved' + Save.note + '.');
          });
        }
      });
    });
  }

  // Coming from "My Departments" or Notifications: move focus to that section
  if (location.hash === '#service' || location.hash === '#notify' || location.hash === '#privacy') {
    var section = document.getElementById(location.hash.slice(1));
    if (section) section.focus();
  }
})();
