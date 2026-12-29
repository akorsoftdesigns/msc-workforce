/* ==========================================================================
   MSC Workforce — Data Call (datacall.html)
   Who can use it: APP.permissions.manageDataCall (the Workers' Directorate).
   - Overview: the worker's code (no names; make, copy, share, turn off). The
     training lists and personal links show only with APP.dataCall.personalLinks.
   - One batch (?b=id): its people, confirm eligibility, invite one or all.
   - Existing workers (?b=existing): also add people from a pasted list.
   Rules (statuses, expiry, figures) are in assets/js/datacall.js.
   Demo: changes stay in memory until the page is reloaded; no email is sent.
   Connected (Step 1.9e part 3): every change is a database action that
   checks the person's permission itself. Emails (Step 1.9f) go through the
   send-invitation function once APP.connection.emails.invitations is true;
   until then links are copied and sent by hand.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, DC = window.DC, UI = window.MSCAdmin;
  if (!M || !WF || !DC || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, Save = window.MSCSave;
  var CFG = APP.dataCall;
  // Connected mode emails invitations only once the church mailbox is set up
  // (APP.connection.emails.invitations, Step 1.9f); until then links are copied
  // and sent by hand. A code is only known straight after it is made: the
  // database keeps a scrambled copy, so an older link can't be shown again,
  // and "Resend email" sends a new link that replaces the old one.
  var EMAIL = !Save.connected || ((APP.connection || {}).emails || {}).invitations === true;
  var LIVE_EMAIL = Save.connected && EMAIL;
  function hasCode(inv) { return !!(inv && inv.code); }
  var esc = M.esc, icon = window.icon;
  var params = new URLSearchParams(window.location.search);
  var batchId = params.get('b');

  /* ---- Small pieces ------------------------------------------------------ */
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function fullName(t) { return t.firstName + ' ' + t.lastName; }
  function deptName(id) { var d = WF.department(id); return d ? d.name : 'Department not set'; }
  function activeDepts() { return (DEMO.departments || []).filter(function (d) { return d.active !== false; }); }

  // Words are always shown; colour is extra.
  var INVITE_PILL = { none: '', generated: '', sent: 'status-pending', opened: 'status-pending', used: 'status-active', expired: 'status-suspended', revoked: 'status-suspended' };
  var TRAINING_PILL = { completed: 'status-pending', eligible: 'status-active', not_eligible: 'status-suspended' };
  function pill(cls, text) { return '<span class="pill status-pill ' + cls + '">' + esc(text) + '</span>'; }

  function stat(label, value, note) {
    return '<div class="stat"><dt>' + esc(label) + '</dt><dd><span class="stat-value">' + value + '</span>' +
      (note ? '<span class="stat-note">' + esc(note) + '</span>' : '') + '</dd></div>';
  }

  function inviteNote(inv, s) {
    if (!inv) return '';
    var f = DC.formatDate;
    if (s === 'used') return 'Used ' + f(inv.usedOn);
    if (s === 'revoked') return 'Revoked ' + f(inv.revokedOn);
    if (s === 'expired') return 'Expired ' + f(inv.expiresOn);
    if (s === 'opened') return 'Opened ' + f(inv.openedOn) + ' · Expires ' + f(inv.expiresOn);
    if (s === 'sent') return 'Sent ' + f(inv.sentOn) + ' · Expires ' + f(inv.expiresOn);
    return 'Made ' + f(inv.createdOn) + ' · Expires ' + f(inv.expiresOn);
  }

  function btn(cls, act, t, iconName, text) {
    return '<button class="' + cls + '" type="button" data-act="' + act + '|' + esc(t.id) + '">' +
      (iconName ? icon(iconName) : '') + esc(text) + '<span class="sr-only"> for ' + esc(fullName(t)) + '</span></button>';
  }

  /** One person: details, training and invitation status, and what can be done next. */
  function personRow(t, opts) {
    var b = DC.batch(t.batchId);
    var inv = DC.latest(t.id), s = DC.status(inv);
    var acts = [];
    if (t.training === 'completed') acts.push(btn('btn btn-secondary btn-sm', 'confirm', t, 'check', 'Confirm eligible'));
    if (DC.canInvite(t)) acts.push(btn('btn btn-secondary btn-sm', 'invite', t, 'send', s === 'none' ? 'Invite' : 'New invitation'));
    if (DC.isLive(s)) {
      if (hasCode(inv)) acts.push(btn('btn btn-outline btn-sm', 'copy', t, 'copy', 'Copy link'));
      else if (t.training === 'eligible') acts.push(btn('btn btn-outline btn-sm', 'renew', t, 'copy', 'Make a new link'));
      if (EMAIL) acts.push(btn('btn-link', 'send', t, '', s === 'generated' ? 'Send by email' : 'Resend email'));
      acts.push(btn('btn-link', 'revoke', t, '', 'Revoke'));
    }
    if (opts.edit) acts.push(btn('btn-link', 'edit', t, '', 'Edit'));

    var meta = [t.email, deptName(t.departmentId)];
    if (opts.showBatch && b) meta.push(b.name);
    var training = b && b.kind === 'existing' && t.training === 'eligible'
      ? pill('status-active', 'Existing worker')
      : pill(TRAINING_PILL[t.training] || '', CFG.trainingStatus[t.training] || t.training);
    var invitePill = s === 'none' && t.training !== 'eligible' ? '' : pill(INVITE_PILL[s], CFG.invitationStatus[s]);
    var note = inviteNote(inv, s);

    return '<li class="unit-row person-row">' +
      '<div class="unit-row-main"><span class="unit-row-name">' + esc(fullName(t)) + '</span>' + training + invitePill +
        '<span class="unit-row-meta">' + esc(meta.join(' · ')) + '</span>' +
        (note ? '<span class="unit-row-meta">' + esc(note) + '</span>' : '') + '</div>' +
      (acts.length ? '<div class="row-actions">' + acts.join('') + '</div>' : '') + '</li>';
  }

  /* ---- Overview ---------------------------------------------------------- */
  var FILTERS = [
    { value: 'all',       label: 'Everyone' },
    { value: 'eligible',  label: 'Training confirmed (eligible)' },
    { value: 'invited',   label: 'Invitation sent at any time' },
    { value: 'ready',     label: 'Eligible, not invited yet' },
    { value: 'awaiting',  label: 'Training awaiting confirmation' },
    { value: 'generated', label: CFG.invitationStatus.generated },
    { value: 'waiting',   label: 'Sent or opened' },
    { value: 'used',      label: CFG.invitationStatus.used },
    { value: 'expired',   label: CFG.invitationStatus.expired },
    { value: 'revoked',   label: CFG.invitationStatus.revoked }
  ];
  var filterEl = document.getElementById('inv-filter');
  var searchEl = document.getElementById('inv-search');
  filterEl.innerHTML = FILTERS.map(function (f) { return '<option value="' + f.value + '">' + esc(f.label) + '</option>'; }).join('');

  function matchesFilter(t, f) {
    var s = DC.personStatus(t);
    if (f === 'all') return true;
    if (f === 'ready') return DC.canInvite(t);
    if (f === 'eligible') return t.training === 'eligible';
    if (f === 'invited') return DC.wasInvited(t);
    if (f === 'awaiting') return t.training === 'completed';
    if (f === 'waiting') return s === 'sent' || s === 'opened';
    return s === f;
  }

  function renderSummary() {
    var c = DC.counts(DC.trainees);
    document.getElementById('dc-summary').innerHTML =
      stat('Eligible, not invited yet', c.notInvited) +
      stat('Training awaiting confirmation', c.awaiting) +
      stat('Invitations not sent yet', c.generated) +
      stat('Waiting to be used', c.waiting) +
      stat('Used', c.used, 'Registrations started') +
      stat('Expired or revoked', c.expired + c.revoked, 'Need a new invitation');
  }

  function renderBatches() {
    document.getElementById('batch-list').innerHTML = DC.batches.map(function (b) {
      var c = DC.counts(DC.traineesIn(b.id));
      var coord = b.coordinatorId ? WF.byId(b.coordinatorId) : null;
      var when = b.kind === 'existing'
        ? 'Workers already serving at launch. No training record needed.'
        : DC.formatDate(b.startOn) + ' to ' + DC.formatDate(b.endOn);
      return '<article class="card unit-card" aria-labelledby="b-' + esc(b.id) + '">' +
        '<div class="unit-card-head"><h3 class="unit-name" id="b-' + esc(b.id) + '"><a href="datacall.html?b=' + encodeURIComponent(b.id) + '">' + esc(b.name) + '</a></h3></div>' +
        '<p class="unit-row-meta">' + esc(when) + (coord ? '<br>Coordinator: ' + esc(WF.displayName(coord)) : '') + '</p>' +
        '<dl class="unit-counts">' +
          '<div><dt>People</dt><dd>' + c.people + '</dd></div>' +
          '<div><dt>Eligible</dt><dd>' + c.eligible + '</dd></div>' +
          '<div><dt>Open links</dt><dd>' + (c.generated + c.waiting) + '</dd></div>' +
          '<div><dt>Used</dt><dd>' + c.used + '</dd></div>' +
        '</dl>' +
        '<div class="unit-actions"><a class="btn btn-outline btn-sm" href="datacall.html?b=' + encodeURIComponent(b.id) + '">Open<span class="sr-only"> ' + esc(b.name) + '</span></a>' +
        (b.kind === 'training' ? '<button class="btn-link" type="button" data-edit="' + esc(b.id) + '">Edit<span class="sr-only"> ' + esc(b.name) + '</span></button>' : '') +
        '</div></article>';
    }).join('');
  }

  function renderPeople() {
    var f = filterEl.value, q = searchEl.value.trim().toLowerCase();
    var list = DC.trainees.filter(function (t) {
      return matchesFilter(t, f) && (!q || (fullName(t) + ' ' + t.email).toLowerCase().indexOf(q) !== -1);
    });
    document.getElementById('inv-count').textContent = 'Showing ' + plural(list.length, 'person').replace('persons', 'people') + '.';
    document.getElementById('inv-list').innerHTML = list.map(function (t) { return personRow(t, { showBatch: true }); }).join('') ||
      '<li class="hint">No one matches.</li>';
  }

  /* ---- One batch --------------------------------------------------------- */
  function renderBatch() {
    var b = DC.batch(batchId);
    var people = DC.traineesIn(b.id);
    var c = DC.counts(people);
    var coord = b.coordinatorId ? WF.byId(b.coordinatorId) : null;
    document.title = b.name + ' · ' + APP.name;
    document.getElementById('batch-eyebrow').textContent = b.kind === 'existing' ? 'Data Call' : 'Training batch';
    document.getElementById('batch-title').textContent = b.name;
    document.getElementById('batch-lead').textContent = b.kind === 'existing'
      ? 'Workers already serving when the app starts. Each gets their own invitation; their registrations are still checked and approved.'
      : DC.formatDate(b.startOn) + ' to ' + DC.formatDate(b.endOn) + (coord ? ' · Coordinator: ' + WF.displayName(coord) : '') +
        '. Confirm who is eligible once they finish training, then invite them.';
    document.getElementById('batch-stats').innerHTML =
      stat('People', c.people) + stat('Awaiting confirmation', c.awaiting) + stat('Eligible', c.eligible) +
      stat('Not sent yet', c.generated) + stat('Waiting to be used', c.waiting) + stat('Used', c.used);
    var all = document.getElementById('invite-all');
    all.hidden = !c.notInvited || !EMAIL;        // inviting everyone at once sends emails
    document.getElementById('invite-all-text').textContent = 'Invite everyone eligible (' + c.notInvited + ')';
    document.getElementById('people-list').innerHTML = people.map(function (t) { return personRow(t, { edit: true }); }).join('') ||
      '<li class="hint">No one on this list yet.</li>';
    document.getElementById('import-section').hidden = b.kind !== 'existing';
  }

  function render() {
    if (batchId) { renderBatch(); return; }
    renderShared(); renderSummary(); renderBatches(); renderPeople();
  }

  /* ---- The worker's code ----------------------------------------------------- */
  var changing = false;      // the code box is open to change a code that is on
  /** The box for typing a code: MSC- is fixed, the 8 letters or numbers are the Directorate's. */
  function codeForm(inv) {
    var ended = DC.endedCode(), days = APP.dataCall.workerCodeDays;
    return '<form id="code-form" novalidate>' +
      '<p>' + (inv ? 'Type the new code. <strong>' + esc(inv.code) + '</strong> stops working as soon as you save, so give your workers the new one.'
        : (ended ? '<strong>' + esc(ended.code) + '</strong> ended on ' + DC.formatDate(ended.expiresOn) + '. Workers can’t finish registering until you put in a new code.'
          : 'There’s no code at the moment, so no one can finish registering. Put one in and give it to your workers.')) + '</p>' +
      '<div class="field"><label class="label" for="own-code">Your code</label>' +
        '<div class="code-row"><div class="code-box"><span aria-hidden="true">MSC-</span><input id="own-code" type="text" placeholder="ABCD-1234" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="16" aria-describedby="own-code-hint own-code-error"></div>' +
          '<button class="btn btn-outline" type="button" data-shared="generate">' + icon('refresh') + ' Generate</button></div>' +
        '<p class="hint" id="own-code-hint">Type 8 letters or numbers after MSC, or press Generate for an idea. The code lasts ' + days + ' days.</p>' +
        '<p class="field-error" id="own-code-error" role="alert"></p></div>' +
      '<div class="shared-actions"><button class="btn btn-primary" type="submit">Save code</button>' +
        (inv ? '<button class="btn btn-outline" type="button" data-shared="cancel">Cancel</button>' : '') + '</div></form>';
  }
  /** How long the code has left, with a bar that gets shorter each day. */
  function countdown(inv) {
    var n = DC.daysLeft(inv), all = APP.dataCall.workerCodeDays, soon = n <= APP.dataCall.workerCodeWarnDays;
    return '<div class="code-days' + (soon ? ' is-soon' : '') + '"><p><strong>' + (n > 0 ? plural(n, 'day') + ' left' : 'Last day') + '</strong> <span>Ends ' + DC.formatDate(inv.expiresOn) + '</span></p>' +
      '<div class="code-days-bar" aria-hidden="true"><span style="width:' + Math.max(3, Math.min(100, n / all * 100)) + '%"></span></div>' +
      (soon ? '<p>Put in a new code soon, so registration doesn’t stop.</p>' : '') + '</div>';
  }
  /** Capitals, and the dash after the fourth character, as they type. A full code can be pasted in. */
  function shapeCode(e) {
    var i = e.target;
    if (i.id !== 'own-code') return;
    var s = i.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.length > 8) s = s.replace(/^MSC/, '');
    s = s.slice(0, 8);
    var v = s.length > 4 ? s.slice(0, 4) + '-' + s.slice(4) : s;
    if (v !== i.value) {
      var after = i.value.slice(i.selectionStart).replace(/[^A-Za-z0-9]/g, '').length;   // keep the cursor where they are typing
      i.value = v;
      var at = v.length;
      while (after > 0 && at > 0) { at--; if (v[at] !== '-') after--; }
      i.setSelectionRange(at, at);
    }
    codeProblem('');
  }
  function codeProblem(text) {
    var i = document.getElementById('own-code');
    document.getElementById('own-code-error').textContent = text;
    if (text) { i.setAttribute('aria-invalid', 'true'); i.focus(); } else i.removeAttribute('aria-invalid');
  }
  function saveOwn(e) {
    if (e.target.id !== 'code-form') return;
    e.preventDefault();
    var s = document.getElementById('own-code').value.replace(/-/g, ''), code = 'MSC-' + s.slice(0, 4) + '-' + s.slice(4), inv = DC.sharedLink();
    if (s.length !== 8) return codeProblem(s ? 'Add ' + plural(8 - s.length, 'more character') + ', so it looks like MSC-ABCD-1234.' : 'Type 8 letters or numbers, like ABCD-1234.');
    if (inv && inv.code === code) return codeProblem('That’s already your code. Type a different one, or press Cancel.');
    if (DC.codeUsedBefore(code)) return codeProblem('That code has been used before. Please choose a new one.');
    var b = e.target.querySelector('[type="submit"]'), p = makeShared(code);
    if (!p) return;
    b.disabled = true;
    p.catch(function (err) { b.disabled = false; codeProblem(err.message); });
  }
  function renderShared() {
    var box = document.getElementById('shared-link'), inv = DC.sharedLink();
    if (!inv || changing) { box.innerHTML = codeForm(inv); return; }
    var n = (DEMO.registrations || []).filter(function (r) { return r.invitationId === inv.id; }).length;
    box.innerHTML = '<p class="worker-code" id="worker-code">' + esc(inv.code) + '</p>' + countdown(inv) +
      '<p>' + pill('status-active', 'On') + ' ' + esc(n ? plural(n, 'registration') + ' with this code' : 'No registrations with this code yet') + '</p>' +
      '<div class="shared-actions"><button class="btn btn-primary" type="button" data-shared="copy">' + icon('copy') + ' Copy code</button>' +
        (window.SHARE ? window.SHARE.button('registration', { church: APP.church.name, code: inv.code, link: window.SHARE.appLink('register.html') }, 'workforce code') : '') + '</div>' +
      '<p class="hint">Every worker uses this same code. It works until its last day, or until you change it or turn it off. No one becomes a worker until you approve them. <a href="registrations.html">Registrations to review</a></p>' +
      '<div class="shared-actions"><button class="btn-link" type="button" data-shared="change">Change the code</button>' +
        '<button class="btn-link" type="button" data-shared="off">Turn it off</button></div>';
  }
  function sharedDone(text) {
    changing = false;
    renderShared();
    UI.toast(text);
    setTimeout(function () { document.getElementById('shared-title').focus(); }, 0);
  }
  function makeShared(own) {
    return Save.save(function (db) { return db.rpc('create_worker_code', { p_code: own }); }, function (data) {
      DC.addShared(data ? { id: data.invitation_id, code: data.code, expiresOn: DC.isoDate(data.expires_at) } : null, own);
      sharedDone('Workforce code ready' + Save.note + '.');
    });
  }
  function onShared(e) {
    var b = e.target.closest('[data-shared]');
    if (!b || b.disabled) return;
    var inv = DC.sharedLink();
    ({
      change: function () { changing = true; renderShared(); document.getElementById('own-code').focus(); },
      cancel: function () { changing = false; renderShared(); document.getElementById('shared-title').focus(); },
      generate: function () {
        var i = document.getElementById('own-code'), c;
        do { c = DC.newWorkerCode(); } while (DC.codeUsedBefore(c));
        i.value = c.replace('MSC-', '');
        codeProblem('');
        UI.toast('Here’s one. Press Generate again for another, or Save code to use it.');
      },
      copy: function () {
        var said = function () { UI.toast('Code copied. Paste it into a message to your workers.'); };
        var select = function () {
          var range = document.createRange(), s = window.getSelection();
          range.selectNodeContents(document.getElementById('worker-code'));
          s.removeAllRanges(); s.addRange(range);
        };
        var older = function () {
          var ok = false;
          select();
          try { ok = document.execCommand('copy'); } catch (x) { ok = false; }
          if (ok) { window.getSelection().removeAllRanges(); said(); } else UI.toast('Press and hold the code to copy it.');
        };
        if (navigator.clipboard) navigator.clipboard.writeText(inv.code).then(said, older); else older();
      },
      off: function () {
        UI.confirm({ title: 'Turn off the code?', message: 'No one can finish registering until you create a new code. Registrations already sent in are kept.',
          confirmLabel: 'Turn off', onConfirm: function () {
            return Save.save(function (db) { return db.rpc('revoke_invitation', { p_id: inv.id }); },
              function () { inv.revokedOn = DC.today(); sharedDone('The code is turned off' + Save.note + '.'); });
          } });
      }
    })[b.getAttribute('data-shared')]();
  }

  /* ---- Invitations ------------------------------------------------------- */
  function done(text) { render(); UI.toast(text); }

  /** Connected mode: the database makes the invitation (and cancels any older
      link the person still holds). The code is shown once, to be copied. */
  function createInDatabase(t) {
    return Save.save(function (db) {
      return db.rpc('create_invitation', { p_training_record: t.id });
    }, function (data) {
      DC.invitations.forEach(function (i) {
        if (i.traineeId === t.id && !i.usedOn && !i.revokedOn) i.revokedOn = DC.today();
      });
      var inv = { id: data.invitation_id, traineeId: t.id, code: data.code, createdOn: DC.today(), sentOn: null,
        expiresOn: DC.isoDate(data.expires_at) };
      DC.invitations.push(inv);
      render();
      setTimeout(function () { copyLink(t, inv); }, 0);      // once this pop-up has closed
    });
  }

  /** Connected, with emails on: the send-invitation function makes the link
      and emails it. If the email fails, the link exists: offer to copy it. */
  function emailFromDatabase(t) {
    return Save.save(function (db) {
      return Save.callFunction(db, 'send-invitation', { training_record: t.id });
    }, function (data) { recordEmailed(t, data); });
  }
  function recordEmailed(t, data) {
    DC.invitations.forEach(function (i) {
      if (i.traineeId === t.id && !i.usedOn && !i.revokedOn) i.revokedOn = DC.today();
    });
    var inv = { id: data.invitation_id, traineeId: t.id, code: data.code, createdOn: DC.today(),
      sentOn: data.sent ? DC.today() : null, expiresOn: DC.isoDate(data.expires_at) };
    DC.invitations.push(inv);
    if (data.sent) { done('Invitation emailed to ' + fullName(t) + '.'); return inv; }
    render();
    setTimeout(function () { copyLink(t, inv, data.message); }, 0);
    return inv;
  }

  function invite(t) {
    var intro = 'The link works once and expires after ' + CFG.invitationExpiryDays + ' days. Using it only starts a registration; the Workers’ Directorate still reviews and approves it.';
    if (!EMAIL) {
      UI.openForm({
        title: 'Invite ' + fullName(t),
        intro: intro + ' Copy the link and send it yourself, for example on WhatsApp. Sending invitations by email comes later.',
        submitLabel: 'Create invitation link',
        fields: [],
        onSave: function () { return createInDatabase(t); }
      });
      return;
    }
    UI.openForm({
      title: 'Invite ' + fullName(t),
      intro: intro,
      submitLabel: 'Create invitation',
      fields: [{ name: 'how', label: 'How will you send it?', type: 'select', required: true, value: 'email', options: [
        { value: 'email', label: 'Email it to ' + t.email },
        { value: 'copy', label: 'I’ll copy the link and send it myself (for example on WhatsApp)' }
      ] }],
      onSave: function (v) {
        if (LIVE_EMAIL) return v.how === 'email' ? emailFromDatabase(t) : createInDatabase(t);
        var inv = DC.createInvitation(t.id, v.how === 'email');
        if (v.how === 'email') { done('Invitation emailed to ' + fullName(t) + (APP.demoMode ? ' (demo: no email was sent).' : '.')); return; }
        render();
        setTimeout(function () { copyLink(t, inv); }, 0);    // once this pop-up has closed
      }
    });
  }

  /** A live link whose code can't be shown again: replace it with a new one. */
  function renew(t) {
    UI.openForm({
      title: 'Make a new link for ' + fullName(t) + '?',
      intro: 'For safety, an invitation link can only be shown once, when it is made. A new link replaces the old one, which stops working straight away.',
      submitLabel: 'Make a new link',
      fields: [],
      onSave: function () { return createInDatabase(t); }
    });
  }

  function copyLink(t, inv, problem) {
    var link = DC.linkFor(inv);
    UI.openForm({
      title: 'Copy invitation link',
      intro: (problem ? problem + ' ' : '') + 'Paste it into a message to ' + fullName(t) + ' yourself. It works once and expires on ' + DC.formatDate(inv.expiresOn) + '. Copying it marks the invitation as sent.',
      submitLabel: 'Copy link',
      fields: [{ name: 'link', label: 'Invitation link for ' + fullName(t), readonly: true, value: link }].concat(window.SHARE ? [{
        // Step 5.5: or send it on WhatsApp (the leader picks the chat; marks it sent too)
        name: 'whatsapp', label: 'Or send it on WhatsApp', type: 'custom',
        html: window.SHARE.button('invitation', { church: APP.church.name, expires: DC.formatDate(inv.expiresOn), link: link }, 'invitation link for ' + fullName(t))
      }] : []),
      onReady: function (form) {
        var wa = form.querySelector('.share-wa');
        if (!wa) return;
        wa.addEventListener('click', function () {
          var dialog = form.closest('dialog');
          setTimeout(function () {
            if (dialog && dialog.open) dialog.close();
            var message = 'WhatsApp opened with the link. Choose ' + t.firstName + '’s chat and send it.';
            if (inv.sentOn) { done(message); return; }
            var p = Save.save(function (db) { return db.rpc('mark_invitation_sent', { p_id: inv.id }); },
              function () { inv.sentOn = DC.today(); done(message); });
            if (p) p.catch(function (err) { UI.toast(err.message); });
          }, 0);
        });
      },
      onSave: function () {
        var input = document.getElementById('mf-link');
        input.select();
        var copied = false;
        try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
        if (!copied && navigator.clipboard) navigator.clipboard.writeText(link).catch(function () {});
        var message = 'Link copied. Paste it into your message to ' + t.firstName + '.';
        if (inv.sentOn) { done(message); return; }
        return Save.save(function (db) {
          return db.rpc('mark_invitation_sent', { p_id: inv.id });
        }, function () { inv.sentOn = DC.today(); done(message); });
      }
    });
  }

  function resend(t, inv) {
    if (LIVE_EMAIL) {
      // The old code can't be read back, so a new link is emailed instead
      UI.confirm({
        title: 'Email ' + fullName(t) + ' a new link?',
        message: 'For safety, a link can only be shown once, so the email will contain a new link. The old link stops working straight away. It goes to ' + t.email + '.',
        confirmLabel: 'Send new link',
        onConfirm: function () { return emailFromDatabase(t); }
      });
      return;
    }
    inv.sentOn = DC.today();
    done('Invitation emailed to ' + fullName(t) + (APP.demoMode ? ' (demo: no email was sent).' : '.'));
  }

  function revoke(t, inv) {
    UI.confirm({
      title: 'Revoke ' + fullName(t) + '’s invitation?',
      message: 'The link stops working straight away. You can send a new invitation later.',
      confirmLabel: 'Revoke invitation',
      onConfirm: function () {
        return Save.save(function (db) {
          return db.rpc('revoke_invitation', { p_id: inv.id });
        }, function () { inv.revokedOn = DC.today(); done('Invitation revoked' + Save.note + '.'); });
      }
    });
  }

  function confirmEligible(t) {
    UI.confirm({
      title: 'Confirm ' + fullName(t) + ' is eligible?',
      message: 'Confirm only once they have finished the workers’ training and you’re satisfied they can serve. You can then invite them.',
      confirmLabel: 'Confirm eligible',
      onConfirm: function () {
        return Save.save(function (db) {
          return db.rpc('confirm_trainee_eligible', { p_id: t.id });
        }, function () { t.training = 'eligible'; done(fullName(t) + ' is eligible' + Save.note + '.'); });
      }
    });
  }

  function inviteAll() {
    var b = DC.batch(batchId);
    var ready = DC.traineesIn(b.id).filter(DC.canInvite);
    UI.confirm({
      title: 'Invite ' + plural(ready.length, 'person').replace('persons', 'people') + '?',
      message: 'Each person on this list who is eligible and not yet invited gets their own link by email. Each link works once and expires after ' + CFG.invitationExpiryDays + ' days.',
      confirmLabel: 'Create and email invitations',
      onConfirm: function () {
        if (LIVE_EMAIL) return emailEveryone(ready);
        ready.forEach(function (t) { DC.createInvitation(t.id, true); });
        done(plural(ready.length, 'invitation') + ' emailed' + (APP.demoMode ? ' (demo: no emails were sent).' : '.'));
      }
    });
  }

  /** Connected: one email at a time, so the mailbox isn't flooded. Stops at the
      first refusal (for example, no permission); a failed email is counted
      and its link can be copied from the list afterwards. */
  function emailEveryone(list) {
    var sent = 0, failed = 0;
    return list.reduce(function (p, t) {
      return p.then(function () {
        return Save.save(function (db) {
          return Save.callFunction(db, 'send-invitation', { training_record: t.id });
        }, function (data) {
          DC.invitations.forEach(function (i) {
            if (i.traineeId === t.id && !i.usedOn && !i.revokedOn) i.revokedOn = DC.today();
          });
          DC.invitations.push({ id: data.invitation_id, traineeId: t.id, code: data.code, createdOn: DC.today(),
            sentOn: data.sent ? DC.today() : null, expiresOn: DC.isoDate(data.expires_at) });
          if (data.sent) sent++; else failed++;
        });
      });
    }, Promise.resolve()).then(function () {
      done(plural(sent, 'invitation') + ' emailed' + (failed ? '. ' + plural(failed, 'email') + ' couldn’t be sent: copy those links from the list.' : '.'));
    }, function (err) {
      render();
      if (sent || failed) err.message = plural(sent, 'invitation') + ' emailed before this stopped. ' + err.message;
      throw err;
    });
  }

  /* ---- Add / edit a person ----------------------------------------------- */
  function editPerson(t) {
    var b = DC.batch(batchId);
    var isNew = !t;
    var trainingKeys = b.kind === 'existing' ? ['eligible', 'not_eligible'] : ['completed', 'eligible', 'not_eligible'];
    UI.openForm({
      title: isNew ? 'Add a person to ' + b.name : 'Edit ' + fullName(t),
      intro: 'Only what’s needed to invite them. They fill in everything else themselves when they register.',
      submitLabel: isNew ? 'Add person' : 'Save changes',
      fields: [
        { name: 'firstName', label: 'First name', required: true, maxlength: 60, value: t ? t.firstName : '' },
        { name: 'lastName', label: 'Last name', required: true, maxlength: 60, value: t ? t.lastName : '' },
        { name: 'email', label: 'Email address', type: 'email', required: true, maxlength: 120, value: t ? t.email : '', hint: 'The invitation is sent here.' },
        { name: 'phone', label: 'Phone number', type: 'tel', maxlength: 25, value: t ? t.phone : '' },
        { name: 'departmentId', label: 'Department they will join', type: 'select', value: t ? t.departmentId : '',
          options: [{ value: '', label: 'Not decided yet' }].concat(activeDepts().map(function (d) { return { value: d.id, label: d.name }; })),
          hint: 'They confirm it when they register.' },
        { name: 'training', label: b.kind === 'existing' ? 'Status' : 'Training', type: 'select', required: true,
          value: t ? t.training : (b.kind === 'existing' ? 'eligible' : 'completed'),
          options: trainingKeys.map(function (k) { return { value: k, label: b.kind === 'existing' && k === 'eligible' ? 'Existing worker, can be invited' : CFG.trainingStatus[k] }; }) }
      ],
      validate: function (v) {
        var e = {};
        if (!v.firstName) e.firstName = 'Enter the first name.';
        if (!v.lastName) e.lastName = 'Enter the last name.';
        if (!v.email) e.email = 'Enter the email address.';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) e.email = 'Enter an email address like name@example.com.';
        else {
          var used = DC.emailInUse(v.email, t && t.id);
          if (used === 'trainee') e.email = 'This email is already on a Data Call list.';
          if (used === 'worker') e.email = 'A registered worker already uses this email.';
        }
        if (v.phone && (!/^[+()\-.\s\d]+$/.test(v.phone) || v.phone.replace(/\D/g, '').length < 7)) e.phone = 'Enter a phone number using numbers, spaces and + only.';
        return e;
      },
      onSave: function (v) {
        // The database checks the same things again (and that the email isn't used elsewhere)
        return Save.save(function (db) {
          return db.rpc('save_trainee', { p_id: t ? t.id : null, p_batch: b.id, p_first: v.firstName, p_last: v.lastName,
            p_email: v.email, p_phone: v.phone || '', p_department: v.departmentId || null, p_status: v.training });
        }, function (data) {
          var message;
          if (isNew) {
            DC.trainees.push({ id: data ? data.id : 't' + Date.now(), batchId: b.id, firstName: v.firstName, lastName: v.lastName,
              email: v.email.trim().toLowerCase(), phone: v.phone, departmentId: v.departmentId, training: v.training });
            message = fullName(v) + ' added' + Save.note + '.';
          } else {
            ['firstName', 'lastName', 'email', 'phone', 'departmentId', 'training'].forEach(function (k) { t[k] = v[k]; });
            message = 'Changes saved' + Save.note + '.';
            var inv = DC.latest(t.id);
            if (v.training !== 'eligible' && DC.isLive(DC.status(inv))) {
              inv.revokedOn = DC.today();
              message = 'Changes saved. Their invitation was revoked because they’re no longer eligible' + Save.note + '.';
            }
          }
          done(message);
        });
      }
    });
  }

  /* ---- Add / edit a training batch --------------------------------------- */
  function editBatch(b) {
    var isNew = !b;
    UI.openForm({
      title: isNew ? 'New training batch' : 'Edit ' + b.name,
      submitLabel: isNew ? 'Add batch' : 'Save changes',
      fields: [
        { name: 'name', label: 'Batch name', required: true, maxlength: 80, value: b ? b.name : '', hint: 'For example: Workers’ Training · Batch 3' },
        { name: 'startOn', label: 'First day of training', type: 'date', required: true, value: b ? b.startOn : '' },
        { name: 'endOn', label: 'Last day of training', type: 'date', required: true, value: b ? b.endOn : '' },
        { name: 'coordinatorId', label: 'Coordinator', type: 'select', value: b ? b.coordinatorId || '' : '',
          options: [{ value: '', label: 'Not chosen yet' }].concat(WF.officialWorkers().map(function (w) { return { value: w.id, label: WF.displayName(w) }; })) }
      ],
      validate: function (v) {
        var e = {};
        if (!v.name) e.name = 'Enter the batch name.';
        else if (DC.batches.some(function (x) { return x !== b && x.name.toLowerCase() === v.name.toLowerCase(); })) e.name = 'Another batch already has this name.';
        if (!v.startOn) e.startOn = 'Choose the first day.';
        if (!v.endOn) e.endOn = 'Choose the last day.';
        else if (v.startOn && v.endOn < v.startOn) e.endOn = 'The last day can’t be before the first day.';
        return e;
      },
      onSave: function (v) {
        return Save.save(function (db) {
          return db.rpc('save_training_batch', { p_id: b ? b.id : null, p_name: v.name, p_starts: v.startOn, p_ends: v.endOn,
            p_coordinator: v.coordinatorId || null });
        }, function (id) {
          if (isNew) {
            // New batches go before "Existing workers", which stays last
            DC.batches.splice(DC.batches.length - 1, 0, { id: id || 'b' + Date.now(), name: v.name, kind: 'training', startOn: v.startOn, endOn: v.endOn, coordinatorId: v.coordinatorId || null });
          } else {
            b.name = v.name; b.startOn = v.startOn; b.endOn = v.endOn; b.coordinatorId = v.coordinatorId || null;
          }
          done((isNew ? v.name + ' added' : 'Changes to ' + v.name + ' saved') + Save.note + '.');
        });
      }
    });
  }

  /* ---- Existing workers: add from a pasted list -------------------------- */
  var importRows = [];

  function splitLine(line) {
    // Commas separate values; a value in "double quotes" may contain commas.
    var out = [], cur = '', quoted = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i);
      if (ch === '"') { if (quoted && line.charAt(i + 1) === '"') { cur += '"'; i++; } else quoted = !quoted; }
      else if (ch === ',' && !quoted) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  function findDept(text) {
    var x = text.trim().toLowerCase();
    return activeDepts().filter(function (d) { return d.abbr.toLowerCase() === x || d.name.toLowerCase() === x; })[0] || null;
  }

  function checkImport() {
    var lines = document.getElementById('import-text').value.split(/\r?\n/);
    var seen = {};
    importRows = [];
    lines.forEach(function (line, n) {
      if (!line.trim()) return;
      var v = splitLine(line);
      if (n === 0 && /e-?mail/i.test(line)) return;     // skip a heading row
      var row = { line: n + 1, firstName: v[0] || '', lastName: v[1] || '', email: v[2] || '', phone: v[3] || '', deptText: v[4] || '', problems: [] };
      var dept = findDept(row.deptText);
      row.departmentId = dept ? dept.id : '';
      if (!row.firstName || !row.lastName) row.problems.push('First and last name are needed.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(row.email)) row.problems.push('The email address isn’t valid.');
      else {
        var key = DC.normEmail(row.email);
        if (seen[key]) row.problems.push('The same email is on line ' + seen[key] + '.');
        else seen[key] = row.line;
        var used = DC.emailInUse(row.email);
        if (used === 'trainee') row.problems.push('Already on a Data Call list.');
        if (used === 'worker') row.problems.push('Already a registered worker.');
      }
      if (row.phone && row.phone.replace(/\D/g, '').length < 7) row.problems.push('The phone number is too short.');
      if (!row.deptText) row.problems.push('The department is missing.');
      else if (!dept) row.problems.push('No active department called “' + row.deptText + '”.');
      importRows.push(row);
    });
    renderImport();
  }

  function renderImport() {
    var box = document.getElementById('import-result');
    if (!importRows.length) { box.innerHTML = '<p class="hint">The list is empty. Paste one person per line.</p>'; box.focus(); return; }
    var ok = importRows.filter(function (r) { return !r.problems.length; });
    var bad = importRows.length - ok.length;
    box.innerHTML = '<h3 class="group-title">' + esc(plural(ok.length, 'person').replace('persons', 'people') + ' ready to add') +
      (bad ? ', ' + esc(plural(bad, 'line')) + ' to fix' : '') + '</h3>' +
      '<ul class="unit-rows" role="list">' + importRows.map(function (r) {
        return '<li class="unit-row"><div class="unit-row-main"><span class="unit-row-name">Line ' + r.line + ': ' + esc((r.firstName + ' ' + r.lastName).trim() || 'No name') + '</span>' +
          (r.problems.length ? pill('status-suspended', 'Fix this line') : pill('status-active', 'Ready')) +
          '<span class="unit-row-meta">' + esc([r.email, r.departmentId ? deptName(r.departmentId) : r.deptText].filter(Boolean).join(' · ')) + '</span>' +
          r.problems.map(function (p) { return '<span class="vacant">' + icon('alert') + esc(p) + '</span>'; }).join('') +
          '</div></li>';
      }).join('') + '</ul>' +
      (ok.length ? '<div class="btn-row"><button class="btn btn-primary" type="button" id="import-add">Add ' + esc(plural(ok.length, 'person').replace('persons', 'people')) + '</button></div>' +
        (bad ? '<p class="hint">Lines to fix are left out. Correct them in the box above and check again.</p>' : '') : '');
    box.focus();
  }

  var importBusy = false;
  function addImported() {
    if (importBusy) return;
    var ok = importRows.filter(function (r) { return !r.problems.length; });
    var b = DC.batch(batchId);
    var button = document.getElementById('import-add');
    var people = plural(ok.length, 'person').replace('persons', 'people');
    // All or nothing: if the database refuses one line, no one is added
    var result = Save.save(function (db) {
      return db.rpc('import_existing_workers', { p_batch: b.id, p_rows: ok.map(function (r) {
        return { firstName: r.firstName, lastName: r.lastName, email: r.email, phone: r.phone, departmentId: r.departmentId };
      }) });
    }, function () {
      // The database gives each new person an id this page doesn't know yet: read the list again
      if (Save.connected) { location.reload(); return; }
      ok.forEach(function (r, i) {
        DC.trainees.push({ id: 't' + Date.now() + '-' + i, batchId: b.id, firstName: r.firstName, lastName: r.lastName,
          email: r.email, phone: r.phone, departmentId: r.departmentId, training: 'eligible' });
      });
      importRows = [];
      document.getElementById('import-text').value = '';
      document.getElementById('import-result').innerHTML = '';
      render();
      document.getElementById('batch-people-title').setAttribute('tabindex', '-1');
      document.getElementById('batch-people-title').focus();
      UI.toast(people + ' added. Invite them when you’re ready' + Save.note + '.');
    });
    if (!result) return;
    importBusy = true;
    button.disabled = true;
    button.textContent = 'Adding ' + people + '…';
    result.catch(function (err) {
      importBusy = false;
      button.disabled = false;
      button.textContent = 'Add ' + people;
      var box = document.getElementById('import-result');
      var old = box.querySelector('.error-summary');
      if (old) old.remove();
      var p = document.createElement('div');
      p.className = 'error-summary';
      p.setAttribute('role', 'alert');
      p.tabIndex = -1;
      p.textContent = 'No one was added. ' + err.message;
      box.insertBefore(p, box.firstChild);
      p.focus();
    });
  }

  // Fictional sample, including two lines with problems to show the checks
  var SAMPLE = [
    'first name, last name, email, phone, department',
    'Bola, Martins, bola.martins@example.org, 0800 000 0201, MNC',
    'Emeka, Nwankwo, emeka.nwankwo@example.org, , Choir',
    'Halima, Yusuf, halima.yusuf@example, 0800 000 0203, USH',
    'Ruth, Eze, joy.ekpo@example.org, , Protocol',
    '"Okafor, Jnr", Ade, ade.okafor@example.org, 0800 000 0205, DRM'
  ].join('\n');

  /* ---- Wiring ------------------------------------------------------------ */
  function onAction(e) {
    var b = e.target.closest('[data-act], [data-edit]');
    if (!b) return;
    if (b.hasAttribute('data-edit')) return editBatch(DC.batch(b.getAttribute('data-edit')));
    var parts = b.getAttribute('data-act').split('|');
    var t = DC.trainee(parts[1]), inv = DC.latest(t.id);
    ({
      invite: function () { invite(t); }, copy: function () { copyLink(t, inv); }, renew: function () { renew(t); }, send: function () { resend(t, inv); },
      revoke: function () { revoke(t, inv); }, confirm: function () { confirmEligible(t); }, edit: function () { editPerson(t); }
    })[parts[0]]();
  }
  document.getElementById('main').addEventListener('click', onAction);

  if (batchId && !DC.batch(batchId)) batchId = null;     // unknown batch: show the overview
  if (batchId) {
    document.getElementById('list-view').hidden = true;
    document.getElementById('batch-view').hidden = false;
    document.getElementById('add-person').addEventListener('click', function () { editPerson(null); });
    document.getElementById('invite-all').addEventListener('click', inviteAll);
    document.getElementById('import-check').addEventListener('click', checkImport);
    document.getElementById('import-sample').addEventListener('click', function () {
      document.getElementById('import-text').value = SAMPLE;
      document.getElementById('import-text').focus();
    });
    document.getElementById('import-result').addEventListener('click', function (e) {
      if (e.target.closest('#import-add')) addImported();
    });
  } else {
    document.getElementById('personal-links').hidden = !APP.dataCall.personalLinks;
    var codeArea = document.getElementById('shared-link');
    codeArea.addEventListener('click', onShared);
    codeArea.addEventListener('input', shapeCode);
    codeArea.addEventListener('submit', saveOwn);
    // The countdown stays right if the page is left open overnight
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !document.getElementById('code-form')) renderShared(); });
    document.getElementById('add-batch').addEventListener('click', function () { editBatch(null); });
    // ?show=<filter> opens the people list already filtered (used by the Admin dashboard)
    var show = params.get('show');
    if (show && FILTERS.some(function (x) { return x.value === show; })) {
      filterEl.value = show;
      document.getElementById('personal-links').open = true;
    }
    filterEl.addEventListener('change', renderPeople);
    searchEl.addEventListener('input', renderPeople);
  }
  render();
})();
