/* ==========================================================================
   MSC Workforce — Data Call rules (training batches and invitations)
   Shared by datacall.html (admin) and register.html (invitation check), so
   both follow the same rules. Load after config.js and demo-data.js.

   Invitation status is worked out from its dates, never typed in:
     revoked  → it was cancelled          used    → a registration was submitted
     expired  → past its expiry date      opened  → the link was opened
     sent     → emailed or link copied    generated → made, not sent yet
   The worker's code (shared: true) has no name on it and any number of people
   can use it, so it is never "used": it works until it is replaced or turned off.
   An invitation never approves anyone: using one only starts a registration
   that the Workers' Directorate still reviews.

   In the live app the database does this work (and stores only a hashed
   copy of each code). Here it runs on the fictional records in DEMO.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO || {};
  var CFG = APP.dataCall;
  var batches = DEMO.trainingBatches || [];
  var trainees = DEMO.trainees || [];
  var invitations = DEMO.invitations || [];

  /* ---- Dates (kept as 'YYYY-MM-DD') -------------------------------------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return iso(new Date()); }
  function addDays(isoDate, n) {
    var d = new Date(isoDate + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return iso(d);
  }
  /** "YYYY-MM-DD" (local time) from a database timestamp. */
  function fromTimestamp(ts) { return ts ? iso(new Date(ts)) : undefined; }
  function formatDate(isoDate) {
    return isoDate ? new Date(isoDate + 'T12:00:00').toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  }

  // Demo records give dates as "days from today"; turn them into real dates once.
  function fromDays(obj, pairs) {
    pairs.forEach(function (p) {
      if (typeof obj[p[0]] === 'number') obj[p[1]] = addDays(today(), obj[p[0]]);
      delete obj[p[0]];
    });
  }
  batches.forEach(function (b) { fromDays(b, [['startDay', 'startOn'], ['endDay', 'endOn']]); });
  invitations.forEach(function (i) {
    fromDays(i, [['createdDay', 'createdOn'], ['sentDay', 'sentOn'], ['openedDay', 'openedOn'],
      ['usedDay', 'usedOn'], ['revokedDay', 'revokedOn'], ['expiresDay', 'expiresOn']]);
  });

  /* ---- Look-ups ---------------------------------------------------------- */
  function first(list, test) { for (var i = 0; i < list.length; i++) if (test(list[i])) return list[i]; return null; }
  function batch(id) { return first(batches, function (b) { return b.id === id; }); }
  function trainee(id) { return first(trainees, function (t) { return t.id === id; }); }
  function traineesIn(batchId) { return trainees.filter(function (t) { return t.batchId === batchId; }); }
  function byCode(code) { return code ? first(invitations, function (i) { return i.code === code; }) : null; }
  /** The person's most recent invitation (older ones are kept as history). */
  function latest(traineeId) {
    var list = invitations.filter(function (i) { return i.traineeId === traineeId; });
    return list.length ? list[list.length - 1] : null;
  }

  function status(inv) {
    if (!inv) return 'none';
    if (inv.revokedOn) return 'revoked';
    if (inv.usedOn) return 'used';
    if (inv.expiresOn < today()) return 'expired';
    if (inv.openedOn) return 'opened';
    if (inv.sentOn) return 'sent';
    return 'generated';
  }
  /** Still usable: made, sent or opened, and not expired, revoked or used. */
  function isLive(s) { return s === 'generated' || s === 'sent' || s === 'opened'; }
  function personStatus(t) { return status(latest(t.id)); }
  /** Eligible, and has no usable or used invitation: ready for a new one. */
  /** Has this person ever been sent an invitation (used, expired or revoked included)? */
  function wasInvited(t) { return invitations.some(function (i) { return i.traineeId === t.id && !!i.sentOn; }); }
  function canInvite(t) {
    var s = personStatus(t);
    return t.training === 'eligible' && !isLive(s) && s !== 'used';
  }

  /* ---- Changes (demo: in memory only) ------------------------------------ */
  function newCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    var bytes = new Uint8Array(16);
    (window.crypto || window.msCrypto).getRandomValues(bytes);
    return 'demo-' + [].map.call(bytes, function (b) { return chars[b % chars.length]; }).join('');
  }
  function createInvitation(traineeId, send) {
    var inv = {
      id: 'i' + Date.now() + Math.floor(Math.random() * 1000), traineeId: traineeId, code: newCode(),
      createdOn: today(), sentOn: send ? today() : null, expiresOn: addDays(today(), CFG.invitationExpiryDays)
    };
    invitations.push(inv);
    return inv;
  }
  /** The worker's code in use now, or null. */
  function sharedLink() {
    var live = invitations.filter(function (i) { return i.shared && isLive(status(i)); });
    return live.length ? live[live.length - 1] : null;
  }
  /** 'msc 7k4p9xwd' and similar → 'MSC-7K4P-9XWD' (anything else is only trimmed). */
  function tidyCode(text) {
    var s = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^MSC(?=.{8}$)/, '');
    return s.length === 8 ? 'MSC-' + s.slice(0, 4) + '-' + s.slice(4) : String(text || '').trim();
  }
  /** Just the 8 letters and numbers after MSC, however the code was typed or pasted. */
  function codePart(text) {
    var s = String(text || '').toUpperCase().replace(/^\s*MSC\s*[-–—]/, '').replace(/[^A-Z0-9]/g, '');
    if (s.length > 10) s = s.replace(/^MSC/, '');
    return /^MSC/.test(s) && s.length < 11 ? s : s.slice(0, 8);      // MSC typed again without its dash: wait for the rest
  }
  /**
   * The box for typing a code (registration and Data Call pages). MSC- is already
   * there and the dash comes by itself after the fourth character. The box people
   * type in is see-through and .code-face shows the code: phone keyboards mix the
   * letters up when a dash is put into the box while a word is being typed.
   */
  function codeField(id, value, extra) {
    var s = codePart(value);
    return '<span aria-hidden="true">MSC-</span><span class="code-face" aria-hidden="true">' + codeFace(s) + '</span>' +
      '<input id="' + id + '" data-code-part type="text" value="' + s + '" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="16"' + (extra || '') + '>';
  }
  function codeFace(s) { return s ? '<b>' + s.slice(0, 4) + (s.length > 3 ? '-' : '') + s.slice(4) + '</b>' : '<i>ABCD-1234</i>'; }
  function showCode(i, busy) {
    var s = codePart(i.value);
    if (!busy && i.value !== s) i.value = s;
    i.previousElementSibling.innerHTML = codeFace(s);
  }
  if (window.document) {
    ['input', 'compositionend'].forEach(function (n) {
      document.addEventListener(n, function (e) { if (e.target.matches && e.target.matches('[data-code-part]')) showCode(e.target, e.isComposing); }, true);
    });
    // Typing always carries on at the end
    ['focusin', 'click'].forEach(function (n) {
      document.addEventListener(n, function (e) { if (e.target.matches && e.target.matches('[data-code-part]')) e.target.setSelectionRange(99, 99); });
    });
  }
  /** The Generate button: 4 letters and 4 numbers. No vowels (so no words by accident) and no 0, 1 or L: easy to mix up. */
  function newWorkerCode() {
    var letters = 'BCDFGHJKMNPQRSTVWXYZ', numbers = '23456789', n = new Uint32Array(8);
    window.crypto.getRandomValues(n);
    return tidyCode([].map.call(n, function (x, i) { var set = i < 4 ? letters : numbers; return set[x % set.length]; }).join(''));
  }
  /** Whole days until a code ends: 0 on its last day. */
  function daysLeft(inv) { return Math.round((new Date(inv.expiresOn + 'T12:00:00') - new Date(today() + 'T12:00:00')) / 86400000); }
  /** The code that ran out, if the newest one did (not when it was turned off). */
  function endedCode() {
    var all = invitations.filter(function (i) { return i.shared; }), last = all[all.length - 1];
    return last && status(last) === 'expired' ? last : null;
  }
  function codeUsedBefore(code) { return invitations.some(function (i) { return i.shared && i.code === code; }); }
  /** A new worker's code turns the old one off. */
  function addShared(inv, own) {
    invitations.forEach(function (i) { if (i.shared && !i.revokedOn) i.revokedOn = today(); });
    inv = Object.assign({ shared: true, createdOn: today() }, inv || { id: 'i' + Date.now(), code: own || newWorkerCode(), expiresOn: addDays(today(), CFG.workerCodeDays) });
    invitations.push(inv);
    return inv;
  }
  function linkFor(inv) {
    return new URL('register.html?invite=' + encodeURIComponent(inv.code), document.baseURI).href;
  }

  /* ---- Figures (each person counted once, by their latest invitation) ---- */
  function counts(list) {
    var c = { people: list.length, eligible: 0, awaiting: 0, notInvited: 0, generated: 0, waiting: 0, used: 0, expired: 0, revoked: 0 };
    list.forEach(function (t) {
      var s = personStatus(t);
      if (t.training === 'eligible') c.eligible++;
      if (t.training === 'completed') c.awaiting++;
      if (canInvite(t)) c.notInvited++;
      if (s === 'generated') c.generated++;
      if (s === 'sent' || s === 'opened') c.waiting++;
      if (s === 'used') c.used++;
      if (s === 'expired') c.expired++;
      if (s === 'revoked') c.revoked++;
    });
    return c;
  }

  /* ---- Matching ---------------------------------------------------------- */
  var normEmail = window.MSC.normEmail, normPhone = window.MSC.normPhone;   // shared.js
  /** Is this email already on a batch list, or already a registered worker? */
  function emailInUse(email, exceptId) {
    var e = normEmail(email);
    if (!e) return null;
    if (first(trainees, function (t) { return t.id !== exceptId && normEmail(t.email) === e; })) return 'trainee';
    if ((DEMO.existingEmails || []).map(normEmail).indexOf(e) !== -1) return 'worker';
    return null;
  }
  /** Registration form: exact match with a registered worker's email or phone. */
  function alreadyRegistered(email, phone) {
    var e = normEmail(email), p = normPhone(phone);
    return (DEMO.existingEmails || []).map(normEmail).indexOf(e) !== -1 ||
      (!!p && (DEMO.existingPhones || []).map(normPhone).indexOf(p) !== -1);
  }

  window.DC = {
    batches: batches, trainees: trainees, invitations: invitations,
    today: today, addDays: addDays, formatDate: formatDate, isoDate: fromTimestamp,
    batch: batch, trainee: trainee, traineesIn: traineesIn, byCode: byCode, latest: latest,
    status: status, isLive: isLive, personStatus: personStatus, canInvite: canInvite, wasInvited: wasInvited,
    createInvitation: createInvitation, sharedLink: sharedLink, addShared: addShared, tidyCode: tidyCode, codePart: codePart, codeField: codeField, showCode: showCode, newWorkerCode: newWorkerCode, daysLeft: daysLeft, endedCode: endedCode, codeUsedBefore: codeUsedBefore, linkFor: linkFor, counts: counts,
    normEmail: normEmail, emailInUse: emailInUse, alreadyRegistered: alreadyRegistered
  };
})();
