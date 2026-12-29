/* ==========================================================================
   MSC Workforce — Sign in page (signin.html). Step 1.9c.
   Screens: sign in · forgot password · link sent · choose a new password ·
   set up two-step sign-in · enter a two-step code · signed in.
   All talking to the sign-in service goes through window.MSCAuth (auth.js).
   ========================================================================== */
(function () {
  'use strict';

  var APP = window.APP;
  // Real sign-in is the app's normal mode (APP.connection.mode): no test notes
  if ((APP.connection || {}).mode === 'connected') {
    document.querySelectorAll('[data-demo-only]').forEach(function (el) { el.hidden = true; });
  }
  var S = window.MSC;
  var A = window.MSCAuth;
  var icon = window.icon;
  var MIN = (APP.registration && APP.registration.passwordMinLength) || 12;

  // Read the address before the sign-in library tidies it away
  var hash = location.hash || '';
  var params = new URLSearchParams(location.search);
  // Where to go after signing in: only a page of this app (e.g. "datacall.html?b=1"), never another site
  var next = params.get('next') || '';
  if (!/^[\w-]+\.html([?#][^:]*)?$/.test(next)) next = '';
  var signingOut = params.get('signout') === '1';
  var arrivedFromReset = /type=recovery/.test(hash);
  var linkError = /error_description=([^&]+)/.exec(hash);

  /** Email and password are typed on register.html#signin. This page does the rest:
      forgotten passwords, two-step codes and signing out. Its own form shows only with a message. */
  function toFront() {
    location.replace('register.html' + (next ? '?next=' + encodeURIComponent(next) : '') + '#signin');
  }

  var screens = document.querySelectorAll('[data-screen]');
  var statusEl = document.getElementById('signin-status');
  var factorId = null;     // the authenticator being set up or used

  S.fillPage();
  document.querySelectorAll('[data-brand]').forEach(function (el) { el.innerHTML = S.brandHTML('white'); });

  /* ---- Showing screens -------------------------------------------------- */
  var shown = '';
  // The arrow at the top: which screen (or page) comes before this one
  var BACK = { forgot: 'signin', 'forgot-sent': 'forgot', 'new-password': 'signin', 'twostep-setup': 'signout', 'twostep-code': 'signout' };
  function show(name, message) {
    if (name === 'signin' && !message) { toFront(); return; }
    screens.forEach(function (s) { s.hidden = s.getAttribute('data-screen') !== name; });
    var screen = document.querySelector('[data-screen="' + name + '"]');
    clearErrors(screen);
    // The white sheet slides in again when the screen changes (register.css)
    if (shown && shown !== 'loading' && shown !== name) { var sheet = document.getElementById('main'); sheet.style.animation = 'none'; void sheet.offsetWidth; sheet.style.animation = ''; }
    shown = name;
    document.getElementById('side-back').hidden = !BACK[name];
    if (message) showSummary(screen, [], message);
    var heading = screen.querySelector('[tabindex="-1"]');
    if (heading && !message) heading.focus();
    window.scrollTo(0, 0);
  }
  function announce(text) { statusEl.textContent = ''; setTimeout(function () { statusEl.textContent = text; }, 50); }

  /* ---- Field errors and the summary box (same pattern as register.js) --- */
  function setError(input, msg) {
    var wrap = input.closest('.field');
    var err = wrap.querySelector('.field-error');
    if (!err) {
      err = document.createElement('p');
      err.className = 'field-error';
      err.id = input.id + '-error';
      wrap.appendChild(err);
    }
    err.hidden = !msg;
    err.innerHTML = msg ? icon('alert') + '<span>' + S.esc(msg) + '</span>' : '';
    wrap.classList.toggle('has-error', !!msg);
    if (msg) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', err.id); }
    else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
  }
  function clearErrors(screen) {
    screen.querySelectorAll('.input').forEach(function (i) { if (i.closest('.field')) setError(i, ''); });
    var box = screen.querySelector('[data-summary]');
    if (box) { box.hidden = true; box.innerHTML = ''; }
  }
  /** problems: [{ input, msg }] for field errors; or a single plain message from the service. */
  function showSummary(screen, problems, message) {
    var box = screen.querySelector('[data-summary]');
    if (!box) return;
    if (message) {
      box.innerHTML = '<h2 class="error-summary-title">' + icon('alert') + 'That didn’t work</h2><p>' + S.esc(message) + '</p>';
    } else {
      var n = problems.length;
      box.innerHTML = '<h2 class="error-summary-title">' + icon('alert') +
        'Please check ' + (n === 1 ? '1 thing' : n + ' things') + '</h2><ul>' +
        problems.map(function (p) { return '<li><a href="#' + p.input.id + '">' + S.esc(p.msg) + '</a></li>'; }).join('') + '</ul>';
    }
    box.hidden = false;
    box.focus();
  }
  document.querySelectorAll('[data-summary]').forEach(function (box) {
    box.addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="#"]');
      if (!link) return;
      e.preventDefault();
      document.getElementById(link.getAttribute('href').slice(1)).focus();
    });
  });

  function checkRequired(form, extra) {
    var problems = [];
    form.querySelectorAll('.input[required]').forEach(function (input) {
      var msg = input.value.trim() ? (extra ? extra(input) : '') : input.getAttribute('data-required-msg');
      setError(input, msg);
      if (msg) problems.push({ input: input, msg: msg });
    });
    return problems;
  }

  function busy(form, on) {
    var btn = form.querySelector('[type="submit"]');
    btn.disabled = on;
    form.setAttribute('aria-busy', String(on));
  }

  /* ---- Show / hide password -------------------------------------------- */
  document.querySelectorAll('.password-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = document.getElementById(btn.getAttribute('aria-controls'));
      var reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(reveal));
      btn.firstChild.textContent = reveal ? 'Hide' : 'Show';
    });
  });

  /* ---- After a password sign-in: two-step, then done -------------------- */
  function afterSignIn() {
    return A.whoAmI().then(function (me) {
      if (!me.ok) { show('signin', me.message); return; }
      return A.twoStepStatus().then(function (st) {
        if (!st.ok) { show('signin', st.message); return; }
        if (me.needsTwoStep && st.level !== 'aal2') {
          if (st.verified.length) { factorId = st.verified[0].id; show('twostep-code'); return; }
          return startSetup();
        }
        showDone(me, st);
      });
    });
  }

  function startSetup() {
    return A.startTwoStepSetup(APP.name).then(function (r) {
      if (!r.ok) { show('signin', r.message); return; }
      factorId = r.factorId;
      document.getElementById('setup-qr').src = r.qr;
      document.getElementById('setup-secret').textContent = r.secret.replace(/(.{4})/g, '$1 ').trim();
      document.getElementById('setup-code').value = '';
      show('twostep-setup');
    });
  }

  function showDone(me, st) {
    // Came here from a page of the app: go straight back to it
    if (next) { location.replace(next); return; }
    var w = me.worker;
    document.getElementById('done-email').textContent = me.email;
    document.getElementById('done-worker').textContent = w
      ? [w.preferred_name || w.first_name, w.last_name].join(' ') + ' (' + ((APP.workerStatus || {})[w.status] || w.status) + ')'
      : 'Not linked yet. This happens when a registration is approved.';
    document.getElementById('done-roles').textContent = me.roles.length
      ? me.roles.map(function (r) { return r.label; }).join(', ')
      : 'None yet';
    document.getElementById('done-twostep').textContent = st.level === 'aal2'
      ? 'On, and used to sign in this time'
      : (st.verified.length ? 'On' : (me.needsTwoStep ? 'Needed for your role' : 'Not needed for your role'));
    show('done');
    announce('You’re signed in.');
  }

  /* ---- Forms -------------------------------------------------------------- */
  var signinForm = document.getElementById('signin-form');
  signinForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var problems = checkRequired(signinForm);
    if (problems.length) { showSummary(signinForm, problems); return; }
    busy(signinForm, true);
    A.signIn(document.getElementById('signin-email').value, document.getElementById('signin-password').value).then(function (r) {
      document.getElementById('signin-password').value = '';
      if (!r.ok) { showSummary(signinForm, [], r.message); return; }
      return afterSignIn();
    }).then(function () { busy(signinForm, false); });
  });

  var forgotForm = document.getElementById('forgot-form');
  forgotForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var problems = checkRequired(forgotForm);
    if (problems.length) { showSummary(forgotForm, problems); return; }
    var email = document.getElementById('forgot-email').value.trim();
    busy(forgotForm, true);
    // The email link comes back to this page
    var back = location.origin + location.pathname;
    A.sendReset(email, back).then(function (r) {
      busy(forgotForm, false);
      if (!r.ok) { showSummary(forgotForm, [], r.message); return; }
      document.getElementById('sent-email').textContent = email;
      show('forgot-sent');
    });
  });

  var passwordForm = document.getElementById('password-form');
  passwordForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = document.getElementById('new-password');
    var problems = checkRequired(passwordForm, function (input) {
      if (input === first && input.value.length < MIN) return 'Use at least ' + MIN + ' characters.';
      if (input.id === 'new-password-confirm' && input.value !== first.value) return 'The two passwords don’t match.';
      return '';
    });
    if (problems.length) { showSummary(passwordForm, problems); return; }
    busy(passwordForm, true);
    A.setPassword(first.value).then(function (r) {
      busy(passwordForm, false);
      if (!r.ok) { showSummary(passwordForm, [], r.message); return; }
      passwordForm.reset();
      announce('Your new password is saved.');
      return afterSignIn();
    });
  });

  function codeCheck(input) {
    return /^\d{6}$/.test(input.value.replace(/\s/g, '')) ? '' : 'Enter the 6 digits shown in your authenticator app.';
  }
  [['setup-form', 'setup-code'], ['code-form', 'code-input']].forEach(function (pair) {
    var form = document.getElementById(pair[0]);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var problems = checkRequired(form, codeCheck);
      if (problems.length) { showSummary(form, problems); return; }
      busy(form, true);
      var input = document.getElementById(pair[1]);
      A.verifyCode(factorId, input.value).then(function (r) {
        busy(form, false);
        input.value = '';
        if (!r.ok) { showSummary(form, [], r.message); return; }
        return afterSignIn();
      });
    });
  });

  /* ---- Buttons that move between screens --------------------------------- */
  document.addEventListener('click', function (e) {
    if (e.target.closest('#side-back')) {
      var to = BACK[shown];
      if (to === 'signout') document.querySelector('[data-screen="' + shown + '"] [data-action="signout"]').click();
      else show(to);
      return;
    }
    var go = e.target.closest('[data-go]');
    if (go) { show(go.getAttribute('data-go')); return; }
    if (e.target.closest('[data-action="signout"]')) {
      A.signOut().then(function () {
        factorId = null;
        show('signin');
      });
    }
  });

  /* ---- Start ------------------------------------------------------------- */
  function unavailable(reason) {
    if (reason) document.getElementById('unavailable-reason').textContent = reason;
    show('unavailable');
  }

  if (location.protocol === 'file:') {
    unavailable('Sign-in only works when the app is opened from its web address, not from a file on this computer.');
    return;
  }
  if (!A || !A.configured()) { unavailable(); return; }

  A.onChange(function (event) {
    if (event === 'PASSWORD_RECOVERY') show('new-password');
  });

  if (signingOut) {
    A.signOut().then(function () {
      show('signin');
    });
    return;
  }

  A.session().then(function (r) {
    if (arrivedFromReset && r.ok && r.session) { show('new-password'); return; }
    if (linkError) {
      show('signin', 'That email link has expired or was already used. Request a new one with “Forgot your password?”.');
      return;
    }
    if (!r.ok || !r.session) { show(hash === '#forgot' ? 'forgot' : 'signin'); return; }
    afterSignIn();
  });
})();
