/* ==========================================================================
   MSC Workforce — sign-in (Step 1.9c)
   The one place that talks to the sign-in service (Supabase Auth).
   Needs, in this order: config.js, assets/vendor/supabase-*.js, this file.

   What it stores in the browser: only the sign-in session that Supabase
   creates (key "mscw.auth"). APP.connection.rememberSignIn decides whether
   it survives closing the browser. No other personal data is stored.

   Every function returns a Promise of { ok: true, ... } or { ok: false, message }.
   Messages are written for people, not developers.
   ========================================================================== */
(function () {
  'use strict';

  var C = (window.APP && window.APP.connection) || {};
  var client = null;

  /** True when the address, public key and library are all present. */
  function configured() {
    return !!(C.url && C.publishableKey && window.supabase && window.supabase.createClient);
  }

  /** The shared connection, made on first use. */
  function db() {
    if (!client && configured()) {
      var storage;
      try { storage = C.rememberSignIn ? window.localStorage : window.sessionStorage; } catch (e) { storage = undefined; }
      client = window.supabase.createClient(C.url, C.publishableKey, {
        auth: { storage: storage, storageKey: 'mscw.auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
    }
    return client;
  }

  /** Turns a sign-in service error into plain words. Never says whether an email exists. */
  function friendly(error) {
    var raw = String((error && (error.message || error.error_description)) || error || '');
    var m = raw.toLowerCase();
    if (m.indexOf('invalid login') !== -1 || m.indexOf('invalid credentials') !== -1) {
      return 'That email address and password don’t match our records. Check them and try again.';
    }
    if (m.indexOf('email not confirmed') !== -1) {
      return 'Please confirm your email address first, using the code we emailed you: open the registration page to type it in.';
    }
    if (m.indexOf('rate limit') !== -1 || m.indexOf('too many') !== -1 || m.indexOf('security purposes') !== -1) {
      return 'Too many attempts in a short time. Please wait a few minutes and try again.';
    }
    if (m.indexOf('invalid totp') !== -1 || m.indexOf('invalid code') !== -1 || (m.indexOf('code') !== -1 && m.indexOf('expired') !== -1)) {
      return 'That code didn’t work. Codes change every 30 seconds: enter the one showing now.';
    }
    if (m.indexOf('same password') !== -1 || m.indexOf('different from the old') !== -1) {
      return 'Choose a password you haven’t used for this account before.';
    }
    if (m.indexOf('password') !== -1 && (m.indexOf('weak') !== -1 || m.indexOf('at least') !== -1 || m.indexOf('characters') !== -1)) {
      return 'That password is too short or too easy to guess. Try a longer one.';
    }
    if (m.indexOf('already registered') !== -1 || m.indexOf('already been registered') !== -1) {
      return 'Please sign in with your existing account instead, or reset your password if you’ve forgotten it.';
    }
    if (m.indexOf('signups not allowed') !== -1 || m.indexOf('signup is disabled') !== -1 || m.indexOf('signups are disabled') !== -1) {
      return 'New accounts can’t be created at the moment. Please contact the Workers’ Directorate.';
    }
    if (/error sending|sending .*email/.test(m)) {      // the app's mailbox refused: nothing the person did
      return 'Your password is fine, but we couldn’t send your confirmation email. Please try again later.';
    }
    if (m.indexOf('failed to fetch') !== -1 || m.indexOf('network') !== -1 || m.indexOf('load failed') !== -1) {
      return 'We can’t reach the sign-in service. Check your internet connection and try again.';
    }
    return 'Something went wrong. Please try again, or contact the Workers’ Directorate if it keeps happening.';
  }

  function fail(error) { return { ok: false, message: friendly(error) }; }
  function notReady() { return Promise.resolve({ ok: false, message: 'Sign-in isn’t available on this copy of the app.' }); }

  /* ---- Sessions ---------------------------------------------------------- */
  function session() {
    if (!db()) return notReady();
    return db().auth.getSession().then(function (r) {
      return r.error ? fail(r.error) : { ok: true, session: r.data.session };
    }, fail);
  }

  function signIn(email, password) {
    if (!db()) return notReady();
    return db().auth.signInWithPassword({ email: String(email).trim(), password: password }).then(function (r) {
      return r.error ? fail(r.error) : { ok: true, session: r.data.session };
    }, fail);
  }

  /**
   * Creates an account (registration page, Step 1.9e part 3). Supabase emails
   * a link to confirm the address; it opens returnTo (a full web address),
   * already signed in. An account on its own gives no access: a registration
   * still needs a valid invitation and the Directorate's approval.
   * The answer is the same whether or not the email already has an account.
   * { ok, session } (session is null until the email is confirmed)
   */
  function signUp(email, password, returnTo) {
    if (!db()) return notReady();
    return db().auth.signUp({ email: String(email).trim(), password: password, options: { emailRedirectTo: returnTo } }).then(function (r) {
      return r.error ? fail(r.error) : { ok: true, session: r.data.session };
    }, fail);
  }

  /** Confirms a new account with the code from the email: { ok, session }, signed in. */
  function verifyEmailCode(email, code) {
    if (!db()) return notReady();
    return db().auth.verifyOtp({ email: String(email).trim(), token: String(code).replace(/\s/g, ''), type: 'email' }).then(function (r) {
      if (!r.error && r.data.session) return { ok: true, session: r.data.session };
      var m = String((r.error && r.error.message) || '');
      if (/rate limit|too many|security purposes|fetch|network/i.test(m)) return fail(r.error);
      return { ok: false, message: 'That code didn’t work, or it’s too old. Use the one in the newest email, or ask for a new code.' };
    }, fail);
  }

  /** Sends the confirmation email again. Same answer whether or not the account exists. */
  function resendConfirmation(email, returnTo) {
    if (!db()) return notReady();
    return db().auth.resend({ type: 'signup', email: String(email).trim(), options: { emailRedirectTo: returnTo } }).then(function (r) {
      if (r.error && /rate limit|too many|security purposes|sending|fetch|network/i.test(r.error.message || '')) return fail(r.error);
      return { ok: true };
    }, fail);
  }

  function signOut() {
    if (window.MSC && window.MSC.clearOffline) window.MSC.clearOffline();   // Step 5.2
    if (!db()) return notReady();
    return forgetDevice().then(function () { return db().auth.signOut(); }).then(function () { return { ok: true }; }, fail);
  }

  /**
   * Step 5.4: stop alerts on this device before signing out, while still
   * signed in (remove_push_subscription only removes the worker's own), then
   * make the browser forget the address. Never holds sign-out up for long.
   */
  function forgetDevice() {
    try { sessionStorage.removeItem('mscw.push.seen'); } catch (e) { /* no storage */ }   // the next person gets their own (push.js)
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !navigator.serviceWorker.controller) return Promise.resolve();
    var done = navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return null;
      var gone = function () { return sub.unsubscribe(); };
      return db().rpc('remove_push_subscription', { p_endpoint: sub.endpoint }).then(gone, gone);
    }).catch(function () {});
    return Promise.race([done, new Promise(function (r) { setTimeout(r, 2000); })]);
  }

  /** Emails a reset link that opens resetPage (a full web address). Always answers the same way. */
  function sendReset(email, resetPage) {
    if (!db()) return notReady();
    return db().auth.resetPasswordForEmail(String(email).trim(), { redirectTo: resetPage }).then(function (r) {
      // Rate limits are worth reporting; "no such account" never is.
      if (r.error && /rate limit|too many|security purposes/i.test(r.error.message || '')) return fail(r.error);
      return { ok: true };
    }, fail);
  }

  function setPassword(password) {
    if (!db()) return notReady();
    return db().auth.updateUser({ password: password }).then(function (r) {
      return r.error ? fail(r.error) : { ok: true };
    }, fail);
  }

  /** Calls fn('PASSWORD_RECOVERY' | 'SIGNED_IN' | 'SIGNED_OUT' | …) when the sign-in state changes. */
  function onChange(fn) {
    if (db()) db().auth.onAuthStateChange(function (event) { fn(event); });
  }

  /* ---- Who is signed in --------------------------------------------------
     Reads only the person's own rows; the database's access rules allow
     nothing else at this point. */
  function whoAmI() {
    if (!db()) return notReady();
    return db().auth.getUser().then(function (u) {
      if (u.error || !u.data.user) return fail(u.error || 'not signed in');
      var user = u.data.user;
      return Promise.all([
        db().from('user_roles').select('role_key, roles(label, requires_mfa)').eq('profile_id', user.id).is('revoked_at', null),
        db().from('workers').select('first_name, preferred_name, last_name, status').eq('profile_id', user.id).maybeSingle()
      ]).then(function (res) {
        if (res[0].error) return fail(res[0].error);
        var roles = (res[0].data || []).map(function (r) {
          return { key: r.role_key, label: (r.roles && r.roles.label) || r.role_key, needsTwoStep: !!(r.roles && r.roles.requires_mfa) };
        });
        return {
          ok: true,
          email: user.email,
          worker: res[1].data || null,
          roles: roles,
          needsTwoStep: roles.some(function (r) { return r.needsTwoStep; })
        };
      });
    }, fail);
  }

  /* ---- Two-step sign-in (authenticator app codes) ------------------------ */
  /** { ok, level: 'aal1'|'aal2', verified: [factors] } */
  function twoStepStatus() {
    if (!db()) return notReady();
    return Promise.all([db().auth.mfa.getAuthenticatorAssuranceLevel(), db().auth.mfa.listFactors()]).then(function (res) {
      if (res[0].error) return fail(res[0].error);
      if (res[1].error) return fail(res[1].error);
      var all = (res[1].data && res[1].data.all) || [];
      return {
        ok: true,
        level: res[0].data.currentLevel,
        verified: all.filter(function (f) { return f.factor_type === 'totp' && f.status === 'verified'; }),
        unverified: all.filter(function (f) { return f.factor_type === 'totp' && f.status !== 'verified'; })
      };
    }, fail);
  }

  /** Starts setting up an authenticator app: { ok, factorId, qr (image address), secret }. */
  function startTwoStepSetup(label) {
    if (!db()) return notReady();
    // Clear any half-finished set-up first, so a fresh code can be made
    return twoStepStatus().then(function (st) {
      var tidy = st.ok ? st.unverified.map(function (f) { return db().auth.mfa.unenroll({ factorId: f.id }); }) : [];
      return Promise.all(tidy);
    }).then(function () {
      return db().auth.mfa.enroll({ factorType: 'totp', friendlyName: label || 'Authenticator app' });
    }).then(function (r) {
      if (r.error) return fail(r.error);
      return { ok: true, factorId: r.data.id, qr: r.data.totp.qr_code, secret: r.data.totp.secret };
    }, fail);
  }

  /** Checks a 6-digit code for a factor (set-up or normal sign-in). */
  function verifyCode(factorId, code) {
    if (!db()) return notReady();
    return db().auth.mfa.challengeAndVerify({ factorId: factorId, code: String(code).replace(/\s/g, '') }).then(function (r) {
      return r.error ? fail(r.error) : { ok: true };
    }, fail);
  }

  window.MSCAuth = {
    configured: configured,
    db: db,
    session: session,
    signIn: signIn,
    signUp: signUp,
    verifyEmailCode: verifyEmailCode,
    resendConfirmation: resendConfirmation,
    signOut: signOut,
    sendReset: sendReset,
    setPassword: setPassword,
    onChange: onChange,
    whoAmI: whoAmI,
    twoStepStatus: twoStepStatus,
    startTwoStepSetup: startTwoStepSetup,
    verifyCode: verifyCode
  };
})();
