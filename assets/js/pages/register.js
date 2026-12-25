/* ==========================================================================
   MSC Workforce — Workers' registration wizard (register.html)

   What it does
   - Invitation check: the form opens only with a valid personal link
     (register.html?invite=<code>). Used, expired, revoked or unknown links
     get a friendly message instead. Rules: assets/js/datacall.js.
   - Welcome screen → 6 steps → review → "Check your email" → "Thank you".
   - Already registered (same email or phone as a worker): a neutral message
     that never says which detail matched.
   - Checks each step before moving on, with a message by each field and a
     list of problems at the top.
   - Required / optional / hidden fields come from APP.registration.fields.

   Privacy (demo)
   - Everything stays in this page's memory only. Nothing is saved in the
     browser or sent anywhere, and the form is cleared after "Submit".

   Connected mode (Step 1.9e part 3)
   - The invitation is checked by the database (check_invitation).
   - "Begin registration" asks the person to create an account first (or sign
     in). Supabase emails a link to confirm the address, which brings them
     back here signed in. Only then is the form shown, so no answers wait in
     the browser. The password goes to the sign-in service only.
   - The form's "Account" step is left out (the account exists already) and
     the email is the account's. The photo isn't collected yet.
   - "Submit" sends the answers to the database (submit_registration), which
     checks the invitation again, uses it up, flags possible duplicates for
     the Directorate and records the privacy choices.
   ========================================================================== */
(function () {
  'use strict';

  var APP = window.APP;
  var CFG = APP.registration;
  var DEMO = window.DEMO || {};
  var DC = window.DC;
  var S = window.MSC;
  var icon = window.icon;

  var STEPS = ['personal', 'contact', 'workforce', 'account', 'privacy', 'review'];
  var CONNECTED = APP.dataMode === 'connected';
  var A = window.MSCAuth;
  var db = CONNECTED && A && A.configured() ? A.db() : null;
  var accountEmail = '';            // connected: the signed-in account's email
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  var form = document.getElementById('register-form');
  var F = form.elements;            // form fields by name, e.g. F.email
  var inviteScreen = document.querySelector('[data-screen="invite"]');
  var welcome = document.querySelector('[data-screen="welcome"]');
  var verify = document.querySelector('[data-screen="verify"]');
  var duplicate = document.querySelector('[data-screen="duplicate"]');
  var done = document.querySelector('[data-screen="done"]');
  var accountScreen = document.querySelector('[data-screen="account"]');
  var invitedDepartment = '';       // connected: the department on the Data Call list
  var inviteCode = new URLSearchParams(window.location.search).get('invite');
  var invitation = null;            // the valid invitation in use, if any
  var submittedEmail = '';
  var summary = document.getElementById('error-summary');
  var current = 0;
  var returnToReview = false;
  var photoURL = null;

  /* ---- Page setup -------------------------------------------------------- */
  document.querySelectorAll('[data-brand]').forEach(function (el) {
    el.innerHTML = S.brandHTML('white') + '<span class="sr-only"> home</span>';
  });
  if (!APP.demoMode) document.querySelectorAll('[data-demo-only]').forEach(function (el) { el.hidden = true; });
  S.fillPage();

  function fillOptions(select, items) {
    items.forEach(function (item) {
      var opt = document.createElement('option');
      opt.value = item.value; opt.textContent = item.label;
      select.appendChild(opt);
    });
  }
  fillOptions(F.title, CFG.titles.map(function (t) { return { value: t, label: t }; }));
  fillOptions(F.professionCategory, (CFG.professionCategories || []).map(function (c) { return { value: c, label: c }; }));
  fillOptions(F.birthMonth, MONTHS.map(function (m, i) { return { value: String(i + 1), label: m }; }));
  for (var d = 1; d <= 31; d++) fillOptions(F.birthDay, [{ value: String(d), label: String(d) }]);

  function isActive(x) { return x.active !== false; }
  function checkboxHTML(name, value, label) {
    var id = name + '-' + value.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    return '<label class="check" for="' + id + '"><input type="checkbox" id="' + id + '" name="' + name +
      '" value="' + S.esc(value) + '"><span><span class="check-title">' + S.esc(label) + '</span></span></label>';
  }

  // Only active departments and ministries can be chosen (Departments / Ministries screens)
  var departments = [];
  function fillLists(depts, ministries) {
    departments = depts.filter(isActive);
    F.primaryDepartment.querySelectorAll('option:not([value=""])').forEach(function (o) { o.remove(); });
    fillOptions(F.primaryDepartment, departments.map(function (dep) { return { value: dep.id, label: dep.name }; }));
    document.getElementById('secondary-list').innerHTML = departments.map(function (dep) {
      return checkboxHTML('secondaryDepartments', dep.id, dep.name);
    }).join('');
    document.getElementById('ministry-list').innerHTML = ministries.filter(isActive).map(function (m) {
      return checkboxHTML('ministries', m.name, m.name);
    }).join('');
  }
  fillLists(DEMO.departments || [], DEMO.ministries || []);

  /** Connected: the lists come from the database once the person is signed in. */
  function loadLists() {
    var q = function (query) { return query.then(function (r) { if (r.error) throw r.error; return r.data || []; }); };
    return Promise.all([
      q(db.from('departments').select('id, name, abbr, active').order('name')),
      q(db.from('teams').select('id, department_id, name, active').order('name')),
      q(db.from('ministries').select('id, name, active').order('name')),
      // Step 3.1: the profession categories kept on the Settings page
      q(db.from('settings').select('value').eq('key', 'profession_categories'))
    ]).then(function (r) {
      var prof = r[3][0] && Array.isArray(r[3][0].value) ? r[3][0].value : null;
      if (prof && prof.length) {
        var keep = F.professionCategory.value;
        while (F.professionCategory.options.length > 1) F.professionCategory.remove(1);
        fillOptions(F.professionCategory, prof.map(function (c) { return { value: c, label: c }; }));
        F.professionCategory.value = keep;
      }
      var depts = r[0].map(function (d) {
        return { id: d.id, name: d.name, abbr: d.abbr, active: d.active,
          teams: r[1].filter(function (t) { return t.department_id === d.id; }) };
      });
      fillLists(depts, r[2]);
      updateDepartment();
    });
  }

  /* ---- Apply field settings (required / optional / hidden) -------------- */
  Object.keys(CFG.fields).forEach(function (key) {
    var wrap = form.querySelector('[data-field="' + key + '"]');
    if (!wrap) return;
    var mode = CFG.fields[key];
    wrap.querySelectorAll('input, select, textarea').forEach(function (c) {
      if (mode === 'hidden') c.disabled = true;
      else if (c.type !== 'checkbox') c.required = (mode === 'required');
    });
    wrap.hidden = (mode === 'hidden');
  });
  // Add an "Optional" tag to every field that isn't required
  form.querySelectorAll('.field').forEach(function (wrap) {
    var label = wrap.querySelector('.label');
    if (!label || wrap.hasAttribute('data-no-tag')) return;
    var required = [].some.call(wrap.querySelectorAll('input, select, textarea'), function (c) { return c.required; });
    if (!required) label.insertAdjacentHTML('beforeend', ' <span class="optional">Optional</span>');
  });

  /* ---- Connected mode: the account exists before the form ---------------- */
  if (CONNECTED) {
    // No "Account" step: the password was set when the account was made
    STEPS.splice(STEPS.indexOf('account'), 1);
    var accountItem = [].filter.call(document.querySelectorAll('#wizard-steps li'), function (li) { return li.textContent.trim() === 'Account'; })[0];
    if (accountItem) accountItem.remove();
    form.querySelector('[data-step="account"]').querySelectorAll('input').forEach(function (c) { c.disabled = true; });
    // The email is the account's (the database uses that one)
    F.email.readOnly = true;
    document.getElementById('email-hint').textContent = 'This is your sign-in email. To use another one, create an account with it.';
    // Photos need file storage, which isn't set up yet
    var photoField = document.getElementById('photo').closest('.field');
    photoField.hidden = true;
    document.getElementById('photo').disabled = true;
    var photoLine = welcome.querySelector('[data-icon="camera"]');
    if (photoLine) photoLine.closest('li').hidden = true;
  }

  /* ---- Department → teams and secondary departments --------------------- */
  function updateDepartment() {
    var dep = departments.filter(function (x) { return x.id === F.primaryDepartment.value; })[0];
    var team = F.team;
    var teams = dep ? dep.teams.filter(isActive) : [];
    team.innerHTML = '';
    if (!dep) {
      fillOptions(team, [{ value: '', label: 'Choose your department first' }]);
      team.disabled = true;
    } else if (!teams.length) {
      fillOptions(team, [{ value: '', label: 'This department has no teams' }]);
      team.disabled = true;
    } else {
      fillOptions(team, [{ value: '', label: 'Choose a team…' }].concat(teams.map(function (t) { return { value: t.name, label: t.name }; })));
      team.disabled = CFG.fields.team === 'hidden';
    }
    // Primary department can't also be a secondary one
    form.querySelectorAll('input[name="secondaryDepartments"]').forEach(function (box) {
      var isPrimary = dep && box.value === dep.id;
      box.disabled = isPrimary;
      if (isPrimary) box.checked = false;
      box.closest('.check').querySelector('.check-desc') && box.closest('.check').querySelector('.check-desc').remove();
      if (isPrimary) box.nextElementSibling.insertAdjacentHTML('beforeend', '<span class="check-desc">Your primary department</span>');
    });
    document.getElementById('number-example').textContent = numberPrefix(dep) + '0001';
  }
  function numberPrefix(dep) {
    return APP.church.shortName + '-' + (dep ? dep.abbr : 'MNC') + '-';
  }
  F.primaryDepartment.addEventListener('change', updateDepartment);

  /* ---- Photo (preview only, never uploaded in the demo) ------------------ */
  var photo = F.photo;
  var preview = document.getElementById('photo-preview');
  var removeBtn = document.getElementById('photo-remove');
  function clearPhoto() {
    if (photoURL) URL.revokeObjectURL(photoURL);
    photoURL = null;
    preview.innerHTML = icon('user');
    removeBtn.hidden = true;
    document.getElementById('photo-choose-text').textContent = 'Choose a photo';
  }
  photo.addEventListener('change', function () {
    var msg = messageFor(photo);
    clearPhoto();
    setError(fieldOf(photo), msg);
    if (msg) { photo.value = ''; return; }
    if (!photo.files.length) return;
    photoURL = URL.createObjectURL(photo.files[0]);
    preview.innerHTML = '<img src="' + photoURL + '" alt="Your photo">';
    removeBtn.hidden = false;
    document.getElementById('photo-choose-text').textContent = 'Change photo';
  });
  removeBtn.addEventListener('click', function () {
    photo.value = '';
    clearPhoto();
    photo.focus();
  });

  /* ---- Show / hide password --------------------------------------------- */
  form.querySelectorAll('.password-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = document.getElementById(btn.getAttribute('aria-controls'));
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(show));
      btn.firstChild.textContent = show ? 'Hide' : 'Show';
    });
  });

  /* ---- Checking answers -------------------------------------------------- */
  function messageFor(c) {
    if (c.disabled || c.readOnly) return '';
    var raw = c.value;
    var v = c.type === 'checkbox' ? c.checked : c.type === 'file' ? c.files.length : raw.trim();
    if (c.required && !v) return c.getAttribute('data-required-msg') || 'Please fill this in.';
    if (!v) return '';

    if (c.type === 'email') {
      // An email that's already registered is caught on submit, with a neutral message
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter an email address like name@example.com.';
    }
    if (c.type === 'tel' && (!/^[+()\-.\s\d]+$/.test(v) || v.replace(/\D/g, '').length < 7)) {
      return 'Enter a phone number using numbers, spaces and + only.';
    }
    if (c.id === 'birthDay' || c.id === 'birthMonth') {
      var m = +F.birthMonth.value, day = +F.birthDay.value;
      if ((m && !day) || (!m && day)) return 'Choose both the month and the day, or leave both empty.';
      if (m && day > DAYS_IN_MONTH[m - 1]) return MONTHS[m - 1] + ' has only ' + DAYS_IN_MONTH[m - 1] + ' days.';
    }
    if (c.id === 'photo') {
      var f = c.files[0];
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return 'Choose a JPG, PNG or WebP image.';
      if (f.size > CFG.photoMaxMB * 1024 * 1024) return 'Choose an image smaller than ' + CFG.photoMaxMB + ' MB.';
    }
    if (c.id === 'password') {
      if (raw.length < CFG.passwordMinLength) return 'Use at least ' + CFG.passwordMinLength + ' characters.';
      if (raw.trim().toLowerCase() === F.email.value.trim().toLowerCase()) return 'Your password can’t be your email address.';
    }
    if (c.id === 'passwordConfirm' && raw !== F.password.value) return 'The two passwords don’t match.';
    return '';
  }

  function fieldOf(c) { return c.closest('.field'); }

  /** Shows (or clears) the message for one field and links it for screen readers. */
  function setError(wrap, msg) {
    if (!wrap) return;
    var err = wrap.querySelector('.field-error');
    if (!err) {
      err = document.createElement('p');
      err.className = 'field-error';
      err.id = (wrap.id || wrap.querySelector('input, select, textarea').id) + '-error';
      wrap.appendChild(err);
    }
    err.hidden = !msg;
    err.innerHTML = msg ? icon('alert') + '<span>' + S.esc(msg) + '</span>' : '';
    wrap.classList.toggle('has-error', !!msg);
    wrap.querySelectorAll('input, select, textarea').forEach(function (c) {
      var base = c.getAttribute('data-describedby');
      if (base === null) { base = c.getAttribute('aria-describedby') || ''; c.setAttribute('data-describedby', base); }
      var ids = msg ? (base + ' ' + err.id).trim() : base;
      if (ids) c.setAttribute('aria-describedby', ids); else c.removeAttribute('aria-describedby');
      if (msg) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
    });
  }

  /** Checks one field (all its controls); returns { control, msg } or null. */
  function checkField(wrap) {
    var controls = wrap.querySelectorAll('input, select, textarea');
    for (var i = 0; i < controls.length; i++) {
      var msg = messageFor(controls[i]);
      if (msg) { setError(wrap, msg); return { control: controls[i], msg: msg }; }
    }
    setError(wrap, '');
    return null;
  }

  function checkStep(index) {
    var section = form.querySelector('[data-step="' + STEPS[index] + '"]');
    var problems = [];
    section.querySelectorAll('.field').forEach(function (wrap) {
      if (wrap.hidden) return;
      var p = checkField(wrap);
      if (p) problems.push(p);
    });
    return problems;
  }

  function showSummary(problems) {
    if (!problems.length) { summary.hidden = true; summary.innerHTML = ''; return; }
    var n = problems.length;
    summary.innerHTML = '<h2 class="error-summary-title">' + icon('alert') +
      'Please check ' + (n === 1 ? '1 thing' : n + ' things') + ' before you continue</h2><ul>' +
      problems.map(function (p) {
        return '<li><a href="#' + p.control.id + '" data-focus="' + p.control.id + '">' + S.esc(p.msg) + '</a></li>';
      }).join('') + '</ul>';
    summary.hidden = false;
    summary.focus();
  }
  summary.addEventListener('click', function (e) {
    var link = e.target.closest('[data-focus]');
    if (!link) return;
    e.preventDefault();
    var c = document.getElementById(link.getAttribute('data-focus'));
    c.focus();
    c.scrollIntoView({ block: 'center' });
  });

  // Once a field shows a problem, re-check it as it's corrected
  ['change', 'input'].forEach(function (type) {
    form.addEventListener(type, function (e) {
      var wrap = fieldOf(e.target);
      if (wrap && e.target.id !== 'photo' && wrap.classList.contains('has-error')) checkField(wrap);
    });
  });
  // Check text fields when leaving them (not while typing)
  form.addEventListener('focusout', function (e) {
    var wrap = fieldOf(e.target);
    if (wrap && e.target.matches('input:not([type=checkbox]):not([type=file]), textarea') && e.target.value) checkField(wrap);
  });

  /* ---- Moving between steps --------------------------------------------- */
  var count = document.getElementById('wizard-count');
  var fill = document.getElementById('progress-fill');
  var stepItems = document.querySelectorAll('#wizard-steps li');
  var stepNames = [].map.call(stepItems, function (li) { return li.textContent; });
  var nextText = document.getElementById('next-text');

  function showStep(index) {
    current = index;
    STEPS.forEach(function (key, n) {
      form.querySelector('[data-step="' + key + '"]').hidden = n !== index;
    });
    count.textContent = 'Step ' + (index + 1) + ' of ' + STEPS.length + ' · ' + stepNames[index];
    fill.style.width = ((index + 1) / STEPS.length * 100) + '%';
    stepItems.forEach(function (li, n) {
      li.className = n < index ? 'is-done' : n === index ? 'is-current' : '';
      li.innerHTML = (n < index ? icon('check') : '') + S.esc(stepNames[n]) +
        (n < index ? '<span class="sr-only"> (done)</span>' : '');
      if (n === index) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    var last = index === STEPS.length - 1;
    nextText.textContent = last ? 'Submit registration' : returnToReview ? 'Save and go to review' : 'Continue';

    if (STEPS[index] === 'account') F.signinEmail.value = F.email.value.trim();
    if (STEPS[index] === 'review') buildReview();

    showSummary([]);
    window.scrollTo(0, 0);
    document.getElementById('h-' + STEPS[index]).focus();
  }

  function goNext() {
    var problems = checkStep(current);
    if (problems.length) { showSummary(problems); return; }
    if (STEPS[current] === 'review') { submit(); return; }
    if (returnToReview) { returnToReview = false; showStep(STEPS.length - 1); return; }
    showStep(current + 1);
  }

  function goBack() {
    returnToReview = false;
    if (current === 0) { form.hidden = true; welcome.hidden = false; focusHeading(welcome); return; }
    showStep(current - 1);
  }

  function focusHeading(screen) {
    window.scrollTo(0, 0);
    screen.querySelector('h1').focus();
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); goNext(); });
  form.querySelector('[data-action="back"]').addEventListener('click', goBack);
  function openForm() {
    welcome.hidden = true;
    form.hidden = false;
    showStep(0);
  }
  welcome.querySelector('[data-action="start"]').addEventListener('click', function () {
    if (!CONNECTED) { openForm(); return; }
    var btn = this;
    btn.disabled = true;
    // Signed in (for example back from the confirmation email): straight to the form
    A.session().then(function (s) {
      if (!s.ok || !s.session) { btn.disabled = false; show(accountScreen); return; }
      accountEmail = s.session.user.email;
      return loadLists().then(function () {
        btn.disabled = false;
        F.email.value = accountEmail;
        if (invitedDepartment && departments.some(function (x) { return x.id === invitedDepartment; }) && !F.primaryDepartment.value) {
          F.primaryDepartment.value = invitedDepartment;
          updateDepartment();
        }
        openForm();
      });
    }).catch(function (err) {
      btn.disabled = false;
      if (window.console) console.error(err);
      document.getElementById('invite-valid').textContent = 'We can’t reach the workforce database. Check your internet connection and try again.';
    });
  });

  /* ---- Review ------------------------------------------------------------ */
  function val(name) {
    var c = form.elements[name];
    if (!c || c.disabled) return null;          // hidden by settings
    return (c.value || '').trim();
  }
  function checkedLabels(name) {
    return [].filter.call(form.querySelectorAll('input[name="' + name + '"]'), function (b) { return b.checked; })
      .map(function (b) { return b.closest('.check').querySelector('.check-title').textContent; });
  }
  function yesNo(name) { return form.elements[name].checked ? 'Yes' : 'No'; }

  function buildReview() {
    var dep = departments.filter(function (x) { return x.id === F.primaryDepartment.value; })[0];
    var month = +F.birthMonth.value;
    var address = ['address', 'city', 'state', 'zip', 'country'].map(val).filter(Boolean).join(', ');
    var sections = [
      { step: 'personal', title: 'Personal information', rows: [
        ['Title', val('title')],
        ['Name', [val('firstName'), val('middleName'), val('lastName')].filter(Boolean).join(' ')],
        ['Preferred name', val('preferredName')],
        ['Birthday', F.birthMonth.disabled ? null : (month ? MONTHS[month - 1] + ' ' + F.birthDay.value : '')],
        ['Profile photo', photo.disabled ? null : (photo.files.length ? 'Added' : '')]
      ] },
      { step: 'contact', title: 'Contact information', rows: [
        ['Email', val('email')],
        ['Phone', val('phone')],
        ['Home address', CFG.fields.address === 'hidden' ? null : address]
      ] },
      { step: 'workforce', title: 'Where you serve', rows: [
        ['Primary department', dep ? dep.name : ''],
        ['Team', F.team.disabled ? (CFG.fields.team === 'hidden' ? null : '') : val('team')],
        ['Other departments', CFG.fields.secondaryDepartments === 'hidden' ? null : checkedLabels('secondaryDepartments').join(', ')],
        ['Ministries', CFG.fields.ministries === 'hidden' ? null : checkedLabels('ministries').join(', ')],
        ['Profession category', val('professionCategory')],
        ['Job title or occupation', val('profession')],
        ['Church responsibilities', val('responsibilities')]
      ] },
      { step: 'account', title: 'Account', rows: [
        ['Sign-in email', val('email')],
        ['Password', 'Created (hidden)']
      ] },
      { step: 'privacy', title: 'Privacy and choices', rows: [
        ['Privacy notice', F.consentProcessing.checked ? 'Agreed' : 'Not agreed'],
        ['Celebrate my birthday', yesNo('consentBirthday')],
        ['Show my photo to other workers', yesNo('consentPhoto')],
        ['Email reminders and announcements', yesNo('consentEmail')],
        ['Location check-in', yesNo('consentLocation')]
      ] }
    ];
    if (CONNECTED) sections = sections.filter(function (s) { return s.step !== 'account'; });   // no such step
    document.getElementById('review-content').innerHTML = sections.map(function (s) {
      var rows = s.rows.filter(function (r) { return r[1] !== null; }).map(function (r) {
        return '<div class="review-row"><dt>' + S.esc(r[0]) + '</dt>' +
          (r[1] ? '<dd>' + S.esc(r[1]) + '</dd>' : '<dd class="is-empty">Not given</dd>') + '</div>';
      }).join('');
      return '<section class="review-section" aria-labelledby="rv-' + s.step + '"><div class="review-head">' +
        '<h2 id="rv-' + s.step + '">' + S.esc(s.title) + '</h2>' +
        '<button class="btn-link" type="button" data-edit="' + s.step + '">Change<span class="sr-only"> ' + S.esc(s.title) + '</span></button>' +
        '</div><dl class="review-list">' + rows + '</dl></section>';
    }).join('');
  }
  document.getElementById('review-content').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-edit]');
    if (!btn) return;
    returnToReview = true;
    showStep(STEPS.indexOf(btn.getAttribute('data-edit')));
  });

  /* ---- Submit (demo: nothing is saved or sent) --------------------------- */
  function show(screen) {
    [inviteScreen, welcome, accountScreen, form, verify, duplicate, done].forEach(function (s) { s.hidden = s !== screen; });
    focusHeading(screen);
  }

  function submit() {
    // Check every step again; go to the first one with a problem
    for (var i = 0; i < STEPS.length - 1; i++) {
      var problems = checkStep(i);
      if (problems.length) { returnToReview = true; showStep(i); showSummary(problems); return; }
    }
    if (CONNECTED) { submitToDatabase(); return; }
    // Same email or phone as a registered worker: neutral message, the form is kept
    if (DC.alreadyRegistered(val('email'), val('phone'))) { show(duplicate); return; }

    var dep = departments.filter(function (x) { return x.id === F.primaryDepartment.value; })[0];
    document.getElementById('done-name').textContent = val('preferredName') || val('firstName');
    document.getElementById('done-message').textContent = CFG.approvalRequired
      ? 'Your email address is confirmed and your registration is waiting for review by the Workers’ Directorate. ' +
        'Once it’s approved, you’ll get an email with your registration number (it will start with ' + numberPrefix(dep) + ') and access to your virtual Worker ID.'
      : 'Your registration is complete. Your registration number starts with ' + numberPrefix(dep) + ' and your virtual Worker ID is ready.';
    submittedEmail = val('email');
    document.getElementById('verify-email').textContent = maskEmail(submittedEmail);
    document.getElementById('verify-resent').textContent = '';
    // The invitation is now used: the same link can't start another registration
    if (invitation) invitation.usedOn = DC.today();
    resetForm();
    show(verify);
  }

  /* ---- Connected: send the answers to the database ----------------------- */
  function checkedValues(name) {
    return [].filter.call(form.querySelectorAll('input[name="' + name + '"]'), function (b) { return b.checked && !b.disabled; })
      .map(function (b) { return b.value; });
  }
  /** Only the answers the database keeps (see private.clean_answers); hidden fields are left out. */
  function answers() {
    var a = {};
    ['title', 'firstName', 'middleName', 'lastName', 'preferredName', 'phone', 'address', 'city', 'state', 'zip', 'country',
      'professionCategory', 'profession', 'responsibilities'].forEach(function (k) {
      var v = val(k);
      if (v !== null) a[k] = v;
    });
    if (!F.birthMonth.disabled && F.birthMonth.value) { a.birthMonth = +F.birthMonth.value; a.birthDay = +F.birthDay.value; }
    a.departmentId = F.primaryDepartment.value;
    a.team = F.team.disabled ? '' : F.team.value;
    a.secondaryDepartments = checkedValues('secondaryDepartments');
    a.ministries = checkedValues('ministries');
    a.consents = { processing: F.consentProcessing.checked, birthday: F.consentBirthday.checked, photo: F.consentPhoto.checked,
      email: F.consentEmail.checked, location: F.consentLocation.checked };
    return a;
  }

  var sending = false;
  function submitToDatabase() {
    if (sending) return;
    sending = true;
    var next = form.querySelector('[data-action="next"]');
    next.disabled = true;
    nextText.textContent = 'Sending…';
    var name = val('preferredName') || val('firstName');
    db.rpc('submit_registration', { p_code: inviteCode, p_answers: answers() }).then(function (r) {
      sending = false;
      next.disabled = false;
      nextText.textContent = 'Submit registration';
      if (r.error) throw r.error;
      document.getElementById('done-name').textContent = name;
      document.getElementById('done-message').textContent =
        'Your registration has been sent to the Workers’ Directorate for review. Once it’s approved, you’ll get your registration number ' +
        'and your virtual Worker ID. You can sign in at any time to see how it’s going.';
      invitation = null;
      resetForm();
      show(done);
    }).catch(function (err) {
      sending = false;
      next.disabled = false;
      nextText.textContent = 'Submit registration';
      if (window.console) console.error(err);
      var msg = err && (err.code === 'P0001' || err.code === '42501') ? err.message
        : /fetch|network/i.test((err && err.message) || '') ? 'We can’t reach the workforce database. Check your internet connection and try again.'
        : 'Your registration couldn’t be sent. Please try again, or contact the Workers’ Directorate.';
      summary.innerHTML = '<h2 class="error-summary-title">' + icon('alert') + 'Your registration wasn’t sent</h2><p>' + S.esc(msg) + '</p>';
      summary.hidden = false;
      summary.focus();
    });
  }

  /** j***@example.org: enough to recognise, without showing the whole address. */
  function maskEmail(email) {
    var at = email.indexOf('@');
    return at > 0 ? email.charAt(0) + '***' + email.slice(at) : email;
  }

  function resetForm() {
    form.reset();
    clearPhoto();
    form.querySelectorAll('.field').forEach(function (wrap) { setError(wrap, ''); });
    form.querySelectorAll('.password-toggle').forEach(function (btn) {
      document.getElementById(btn.getAttribute('aria-controls')).type = 'password';
      btn.setAttribute('aria-pressed', 'false');
      btn.firstChild.textContent = 'Show';
    });
    returnToReview = false;
    updateDepartment();
  }

  verify.querySelector('[data-action="verified"]').addEventListener('click', function () { show(done); });
  verify.querySelector('[data-action="resend"]').addEventListener('click', function () {
    var note = document.getElementById('verify-resent');
    var text = 'We’ve sent the email again to ' + maskEmail(submittedEmail) + '.';
    if (!CONNECTED) { note.textContent = text + (APP.demoMode ? ' (Demo: no email was sent.)' : ''); return; }
    var btn = this;
    btn.disabled = true;
    A.resendConfirmation(submittedEmail, returnAddress()).then(function (r) {
      btn.disabled = false;
      note.textContent = r.ok ? text : r.message;
    });
  });
  duplicate.querySelector('[data-action="back-to-form"]').addEventListener('click', function () {
    form.hidden = false; duplicate.hidden = true;
    showStep(STEPS.indexOf('contact'));
  });
  done.querySelector('[data-action="restart"]').addEventListener('click', checkInvitation);

  /* ---- Connected: create an account first -------------------------------- */
  /** Where the confirmation email brings the person back: this invitation, signed in. */
  function returnAddress() {
    var url = new URL('register.html', document.baseURI);
    url.searchParams.set('invite', inviteCode || '');
    // While testing with ?mode=connected, the link has to ask for it too
    if ((APP.connection || {}).mode !== 'connected') url.searchParams.set('mode', 'connected');
    return url.href;
  }
  function here() { return 'register.html?' + new URL(returnAddress()).search.slice(1); }

  if (CONNECTED) {
    var accForm = accountScreen;
    var problem = document.getElementById('account-problem');
    var signinHref = (APP.connection.signInPage || 'signin.html') + '?next=' + encodeURIComponent(here());
    document.getElementById('account-signin').href = signinHref;
    document.querySelectorAll('.public-header-link[data-module="signin"]').forEach(function (a) { a.href = signinHref; });
    verify.querySelector('p:nth-of-type(2)').textContent = 'The link brings you back here, signed in, to fill in your registration. If you already had an account with this email, sign in instead.';
    var home = document.getElementById('done-home');
    home.textContent = 'Go to MSC Workforce';
    home.href = 'index.html' + ((APP.connection || {}).mode !== 'connected' ? '?mode=connected' : '');
    done.querySelector('[data-action="restart"]').hidden = true;

    accForm.querySelectorAll('.password-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var input = document.getElementById(btn.getAttribute('aria-controls'));
        var showIt = input.type === 'password';
        input.type = showIt ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(showIt));
        btn.firstChild.textContent = showIt ? 'Hide' : 'Show';
      });
    });

    var accEmail = document.getElementById('acc-email');
    var accPw = document.getElementById('acc-password');
    var accPw2 = document.getElementById('acc-password2');
    function accountProblems() {
      var list = [];
      var e = accEmail.value.trim();
      if (!e) list.push([accEmail, 'Enter your email address.']);
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) list.push([accEmail, 'Enter an email address like name@example.com.']);
      if (!accPw.value) list.push([accPw, 'Create a password.']);
      else if (accPw.value.length < CFG.passwordMinLength) list.push([accPw, 'Use at least ' + CFG.passwordMinLength + ' characters.']);
      else if (accPw.value.trim().toLowerCase() === e.toLowerCase()) list.push([accPw, 'Your password can’t be your email address.']);
      if (!accPw2.value) list.push([accPw2, 'Type your password again.']);
      else if (accPw2.value !== accPw.value) list.push([accPw2, 'The two passwords don’t match.']);
      return list;
    }
    function showAccountProblems(list, heading) {
      [accEmail, accPw, accPw2].forEach(function (c) { setError(fieldOf(c), ''); });
      list.forEach(function (p) { if (p[0]) setError(fieldOf(p[0]), p[1]); });
      if (!list.length) { problem.hidden = true; problem.innerHTML = ''; return; }
      problem.innerHTML = '<h2 class="error-summary-title">' + icon('alert') + S.esc(heading || 'Please check this before you continue') + '</h2><ul>' +
        list.map(function (p) {
          return '<li>' + (p[0] ? '<a href="#' + p[0].id + '" data-focus="' + p[0].id + '">' + S.esc(p[1]) + '</a>' : S.esc(p[1])) + '</li>';
        }).join('') + '</ul>';
      problem.hidden = false;
      problem.focus();
    }
    problem.addEventListener('click', function (e) {
      var link = e.target.closest('[data-focus]');
      if (!link) return;
      e.preventDefault();
      document.getElementById(link.getAttribute('data-focus')).focus();
    });

    accForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var list = accountProblems();
      showAccountProblems(list);
      if (list.length) return;
      var btn = document.getElementById('account-submit');
      btn.disabled = true;
      btn.textContent = 'Creating your account…';
      A.signUp(accEmail.value, accPw.value, returnAddress()).then(function (r) {
        btn.disabled = false;
        btn.textContent = 'Create account';
        if (!r.ok) { showAccountProblems([[null, r.message]], 'Your account wasn’t created'); return; }
        submittedEmail = accEmail.value.trim();
        accForm.reset();
        if (r.session) {                         // email confirmation is switched off: carry on
          welcome.querySelector('[data-action="start"]').click();
          return;
        }
        document.getElementById('verify-email').textContent = maskEmail(submittedEmail);
        document.getElementById('verify-resent').textContent = '';
        show(verify);
      });
    });
  }

  /* ---- Invitation check -------------------------------------------------- */
  function showInviteState(state) {
    inviteScreen.querySelectorAll('[data-invite-state]').forEach(function (el) {
      el.hidden = el.getAttribute('data-invite-state') !== state;
    });
    inviteScreen.setAttribute('aria-labelledby', 'invite-' + state);
    show(inviteScreen);
    inviteScreen.querySelector('#invite-' + state).focus();
  }

  /** Connected: the database checks the code (and notes that the link was opened). */
  function checkInDatabase() {
    if (!inviteCode) { showInviteState('none'); return; }
    db.rpc('check_invitation', { p_code: inviteCode }).then(function (r) {
      if (r.error) throw r.error;
      var res = r.data || {};
      if (res.status !== 'valid') {
        showInviteState(['used', 'expired', 'revoked'].indexOf(res.status) !== -1 ? res.status : 'unknown');
        return;
      }
      invitation = { code: inviteCode };
      invitedDepartment = res.department_id || '';
      if (res.first_name) document.getElementById('welcome-title').textContent = 'Welcome, ' + res.first_name;
      document.getElementById('invite-valid').textContent = 'Your invitation is valid until ' + DC.formatDate(DC.isoDate(res.expires_at));
      show(welcome);
    }).catch(function (err) {
      if (window.console) console.error(err);
      document.getElementById('invite-unknown').nextElementSibling.textContent =
        'We can’t reach the workforce database just now. Check your internet connection and open the link again.';
      showInviteState('unknown');
    });
  }

  function checkInvitation() {
    if (CONNECTED) { checkInDatabase(); return; }
    var inv = DC.byCode(inviteCode);
    var state = !inviteCode ? 'none' : !inv ? 'unknown' : DC.status(inv);
    invitation = null;
    if (DC.isLive(state)) {
      invitation = inv;
      if (!inv.openedOn) inv.openedOn = DC.today();
      document.getElementById('invite-valid').textContent = 'Your invitation is valid until ' + DC.formatDate(inv.expiresOn);
      show(welcome);
      return;
    }
    inviteScreen.querySelectorAll('[data-invite-state]').forEach(function (el) {
      el.hidden = el.getAttribute('data-invite-state') !== state;
    });
    inviteScreen.setAttribute('aria-labelledby', 'invite-' + state);
    show(inviteScreen);
    inviteScreen.querySelector('#invite-' + state).focus();
  }

  // Demo only: one sample link for each case
  if (APP.demoMode) {
    var samples = [['sent', 'A valid invitation'], ['opened', 'A valid invitation that was opened before'],
      ['used', 'An invitation already used'], ['expired', 'An expired invitation'], ['revoked', 'A revoked invitation']];
    var links = samples.map(function (s) {
      var inv = DC.invitations.filter(function (i) { return DC.status(i) === s[0]; })[0];
      return inv ? '<li><a href="register.html?invite=' + encodeURIComponent(inv.code) + '">' + S.esc(s[1]) + '</a></li>' : '';
    });
    links.push('<li><a href="register.html?invite=not-a-real-code">A made-up link</a></li>');
    links.push('<li><a href="register.html">No invitation</a></li>');
    document.getElementById('demo-links').innerHTML = links.join('');
  }

  updateDepartment();
  checkInvitation();
})();
