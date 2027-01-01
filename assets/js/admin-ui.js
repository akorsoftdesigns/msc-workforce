/* ==========================================================================
   MSC Workforce — small helpers for admin screens
   - MSCAdmin.openForm({...})  a pop-up form with checks (add / edit screens)
   - MSCAdmin.confirm({...})   "Are you sure?" pop-up
   - MSCAdmin.toast('text')    short message that screen readers announce
   Both pop-ups use the browser's own <dialog>, which handles focus and Esc.
   Load after shared.js and icons.js.
   ========================================================================== */
(function () {
  'use strict';
  var esc = window.MSC.esc;
  var icon = window.icon;

  /* ---- One reusable dialog --------------------------------------------- */
  var dialog = document.createElement('dialog');
  dialog.className = 'modal';
  dialog.setAttribute('aria-labelledby', 'modal-title');
  document.body.appendChild(dialog);
  var returnFocus = null, returnSelector = '', returnFallback = '';

  // Remembers the button that opened the pop-up. If the page redraws that
  // button while saving, focus goes to its replacement (same data-* value).
  function selectorFor(el) {
    if (!el || !el.getAttribute) return '';
    if (el.id) return '#' + CSS.escape(el.id);
    var attrs = ['data-edit', 'data-toggle', 'data-add', 'data-act'];
    for (var i = 0; i < attrs.length; i++) {
      if (el.hasAttribute(attrs[i])) return '[' + attrs[i] + '="' + CSS.escape(el.getAttribute(attrs[i])) + '"]';
    }
    return '';
  }

  function open(html) {
    // A read-only pop-up being replaced still tidies up (for example stops live updates)
    if (onShowClose) { var f = onShowClose; onShowClose = null; f(); }
    returnFocus = document.activeElement;
    returnSelector = selectorFor(returnFocus);
    // data-act="action|id": if that action's button goes, use another button for the same id
    var act = returnFocus && returnFocus.getAttribute && returnFocus.getAttribute('data-act');
    returnFallback = act && act.indexOf('|') !== -1 ? '[data-act$="|' + CSS.escape(act.split('|')[1]) + '"]' : '';
    dialog.innerHTML = html;
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    dialog.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', close);
    });
  }
  function restoreFocus() {
    var target = returnFocus && document.body.contains(returnFocus)
      ? returnFocus
      : (returnSelector && document.querySelector(returnSelector));
    // If that button is gone (for example "Invite" became "Copy link"), use the
    // same person's next button, or else the page itself
    if (!target && returnFallback) target = document.querySelector(returnFallback);
    if (!target) target = document.getElementById('main');
    if (target) target.focus();
  }
  // Close and put focus back straight away (not relying on the 'close' event,
  // which some browsers deliver late). Esc is handled by the 'close' event.
  function close() {
    if (dialog.open) dialog.close(); else dialog.removeAttribute('open');
    restoreFocus();
  }
  dialog.addEventListener('close', restoreFocus);

  function head(title, intro) {
    return '<div class="modal-head"><h2 id="modal-title">' + esc(title) + '</h2>' +
      '<button class="icon-btn" type="button" data-close>' + icon('x') + '<span class="sr-only">Close</span></button></div>' +
      (intro ? '<p class="modal-intro">' + esc(intro) + '</p>' : '');
  }

  /* ---- Form ------------------------------------------------------------- */
  /* Phone numbers (type: 'phone'; the page must load phone.js): the country's code, then the number.
     The value is the whole international number, "+1 336 555 0123". One nobody touched is saved as it was. */
  function phoneStart(full) {
    if (full && !/^\s*(\+|00)/.test(full)) return { iso: window.MSCPhone.first, national: full };     // saved without a code: shown as it is
    return full ? window.MSCPhone.split(full) : { iso: window.MSCPhone.first, national: '' };
  }
  function phoneReady(input) {
    var dial = input.closest('.phone-box').querySelector('[data-dial]');
    function show() {
      dial.previousElementSibling.textContent = dial.value + ' +' + window.MSCPhone.dial(dial.value);
      var field = input.closest('.field'), old = field.querySelector('.field-error');
      if (old && (!input.value.trim() || window.MSCPhone.check(dial.value, input.value).ok)) {      // put right: the warning goes
        old.remove(); field.classList.remove('has-error'); input.removeAttribute('aria-invalid');
      }
    }
    dial.addEventListener('change', function () { input.dataset.touched = '1'; show(); });
    input.addEventListener('input', function () {
      input.dataset.touched = '1';
      if (/^\s*(\+|00)/.test(input.value)) { dial.value = window.MSCPhone.check(dial.value, input.value).iso; }   // +234 picks Nigeria
      show();
    });
    input.addEventListener('blur', function () {
      var c = window.MSCPhone.check(dial.value, input.value);
      if (input.dataset.touched && c.ok) { dial.value = c.iso; input.value = c.national; show(); }
    });
  }
  function phoneValue(input, was) {
    delete input.dataset.wrong;
    if (!input.dataset.touched) return was || '';
    if (!input.value.trim()) return '';
    var c = window.MSCPhone.check(input.closest('.phone-box').querySelector('[data-dial]').value, input.value);
    if (!c.ok) input.dataset.wrong = '1';
    return c.full || input.value.trim();
  }

  /**
   * fields: [{ name, label, type: 'text' | 'textarea' | 'email' | 'tel' | 'phone' | 'url' | 'date' | 'time' | 'select' | 'checkbox' | 'custom', value,
   *            options: [{ value, label }], hint, required, readonly, maxlength }]
   *   'custom': f.html is placed in a labelled group (for example a list of
   *   sessions); opts.collect(form) adds its values, and an error for it is
   *   shown under the group.
   * onReady(form) runs once the pop-up is open (for example to show or hide
   *   fields as choices change). collect(form) → extra values.
   * validate(values) → { fieldName: 'message' } for any problems
   * onSave(values) runs when every check passes; the pop-up then closes.
   *   If onSave returns a promise (connected mode saves to the database), the
   *   pop-up shows "Saving…" and closes only once it succeeds; if it fails,
   *   the message is shown in the pop-up and nothing is lost.
   */
  function openForm(opts) {
    var PH = window.MSCPhone;
    var fieldsHTML = opts.fields.map(function (f) {
      var id = 'mf-' + f.name;
      var hintId = f.hint ? id + '-hint' : '';
      var describedBy = hintId ? ' aria-describedby="' + hintId + '"' : '';
      var tag = f.required || f.type === 'checkbox' || f.readonly ? '' : ' <span class="optional">Optional</span>';
      var hint = f.hint ? '<p class="hint" id="' + hintId + '">' + esc(f.hint) + '</p>' : '';
      if (f.type === 'custom') {
        return '<fieldset class="field field-group" data-name="' + f.name + '"><legend class="label">' + esc(f.label) + '</legend>' + hint + f.html + '</fieldset>';
      }
      if (f.type === 'checkbox') {
        return '<div class="field" data-name="' + f.name + '"><label class="check" for="' + id + '">' +
          '<input type="checkbox" id="' + id + '" name="' + f.name + '"' + (f.value ? ' checked' : '') + describedBy + '>' +
          '<span><span class="check-title">' + esc(f.label) + '</span>' + (f.hint ? '<span class="check-desc" id="' + hintId + '">' + esc(f.hint) + '</span>' : '') + '</span></label></div>';
      }
      var tel = f.type === 'phone' ? phoneStart(f.value) : null;
      var control = tel
        ? '<div class="phone-box"><div class="phone-code"><span aria-hidden="true">' + tel.iso + ' +' + PH.dial(tel.iso) + '</span>' +
            '<select class="select" data-dial aria-label="Country code">' + PH.countries().map(function (c, i) {
              return '<option value="' + c.iso + '"' + (c.iso === tel.iso ? ' selected' : '') + '>' + esc(c.name) + ' (+' + c.dial + ')</option>' + (i === 4 ? '<option disabled>──────────</option>' : '');
            }).join('') + '</select></div>' +
            '<input class="input" type="tel" id="' + id + '" name="' + f.name + '" value="' + esc(tel.national) + '" maxlength="25" autocomplete="off"' + describedBy + '></div>'
        : f.type === 'textarea'
        ? '<textarea class="textarea" id="' + id + '" name="' + f.name + '" rows="4"' + (f.maxlength ? ' maxlength="' + f.maxlength + '"' : '') +
            (f.required ? ' required' : '') + describedBy + '>' + esc(f.value || '') + '</textarea>'
        : f.type === 'select'
        ? '<select class="select" id="' + id + '" name="' + f.name + '"' + describedBy + (f.readonly ? ' disabled' : '') + '>' +
            f.options.map(function (o) {
              return '<option value="' + esc(o.value) + '"' + (String(o.value) === String(f.value || '') ? ' selected' : '') + '>' + esc(o.label) + '</option>';
            }).join('') + '</select>'
        : '<input class="input" type="' + (/^(date|time|email|tel|url)$/.test(f.type) ? f.type : 'text') + '" id="' + id + '" name="' + f.name + '" value="' + esc(f.value || '') + '"' +
            (f.maxlength ? ' maxlength="' + f.maxlength + '"' : '') + (f.readonly ? ' readonly' : '') +
            (f.required ? ' required' : '') + ' autocomplete="off"' + describedBy + '>';
      return '<div class="field" data-name="' + f.name + '"><label class="label" for="' + id + '">' + esc(f.label) + tag + '</label>' +
        hint + control + '</div>';
    }).join('');

    open(head(opts.title, opts.intro) +
      '<form class="modal-body form-stack" novalidate>' + fieldsHTML +
      '<div class="modal-actions"><button class="btn btn-outline" type="button" data-close>Cancel</button>' +
      '<button class="btn btn-primary" type="submit">' + esc(opts.submitLabel || 'Save') + '</button></div></form>');

    var form = dialog.querySelector('form');
    opts.fields.forEach(function (f) { if (f.type === 'phone') phoneReady(form.elements[f.name]); });
    if (opts.onReady) opts.onReady(form);
    var first = form.querySelector('input:not([readonly]), select:not([disabled]), textarea');
    if (first) first.focus();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var values = {};
      opts.fields.forEach(function (f) {
        if (f.type === 'custom') return;
        var el = form.elements[f.name];
        values[f.name] = f.type === 'checkbox' ? el.checked : f.type === 'phone' ? phoneValue(el, f.value) : el.value.trim();
      });
      if (opts.collect) Object.assign(values, opts.collect(form));
      var errors = opts.validate ? opts.validate(values) || {} : {};
      opts.fields.forEach(function (f) {
        if (f.type === 'phone' && form.elements[f.name].dataset.wrong) errors[f.name] = 'That number doesn’t look right. Check the country and the digits.';
      });
      var firstBad = null;
      opts.fields.forEach(function (f) {
        var wrap = form.querySelector('[data-name="' + f.name + '"]');
        // An error is a message, or for a custom group { text, focus: CSS selector
        // of the control to mark and focus }. The message goes under the group.
        var problem = errors[f.name], text = problem && (problem.text || problem);
        var el = form.elements[f.name];
        if (f.type === 'custom') {
          wrap.querySelectorAll('[aria-invalid]').forEach(function (x) {
            x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby');
          });
          el = (problem && problem.focus && wrap.querySelector(problem.focus)) || wrap.querySelector('input, select, textarea, button') || wrap;
        }
        var old = wrap.querySelector('.field-error');
        if (old) old.remove();
        wrap.classList.toggle('has-error', !!problem);
        el.removeAttribute('aria-invalid');
        var base = f.hint ? 'mf-' + f.name + '-hint' : '';
        if (base) el.setAttribute('aria-describedby', base); else el.removeAttribute('aria-describedby');
        if (problem) {
          var errId = 'mf-' + f.name + '-error';
          wrap.insertAdjacentHTML('beforeend', '<p class="field-error" id="' + errId + '">' + icon('alert') + '<span>' + esc(text) + '</span></p>');
          el.setAttribute('aria-invalid', 'true');
          el.setAttribute('aria-describedby', (base ? base + ' ' : '') + errId);
          if (!firstBad) firstBad = el;
        }
      });
      if (firstBad) { firstBad.focus(); return; }
      settle(form, opts.onSave(values));
    });
  }

  /**
   * Closes the pop-up straight away, or, when result is a promise, once it
   * succeeds. On failure the pop-up stays open with the reason.
   */
  function settle(box, result) {
    if (!result || typeof result.then !== 'function') { close(); return; }
    var buttons = box.querySelectorAll('button');
    var main = box.querySelector('[type="submit"], [data-ok]');
    var label = main.textContent;
    var problem = box.querySelector('.modal-problem');
    if (problem) problem.remove();
    buttons.forEach(function (b) { b.disabled = true; });
    main.textContent = 'Saving…';
    result.then(close, function (err) {
      buttons.forEach(function (b) { b.disabled = false; });
      main.textContent = label;
      box.querySelector('.modal-actions').insertAdjacentHTML('beforebegin',
        '<div class="error-summary modal-problem" role="alert" tabindex="-1"><p class="error-summary-title">' + icon('alert') +
        '<span>' + esc((err && err.message) || 'That couldn’t be saved. Please try again.') + '</span></p></div>');
      box.querySelector('.modal-problem').focus();
    });
  }

  /* ---- Confirm ---------------------------------------------------------- */
  function confirm(opts) {
    open(head(opts.title) +
      '<div class="modal-body"><p>' + esc(opts.message) + '</p>' +
      '<div class="modal-actions"><button class="btn btn-outline" type="button" data-close>Cancel</button>' +
      '<button class="btn btn-primary" type="button" data-ok>' + esc(opts.confirmLabel || 'Confirm') + '</button></div></div>');
    var ok = dialog.querySelector('[data-ok]');
    ok.focus();
    // Update the page first, then close, so focus can return to the redrawn button
    ok.addEventListener('click', function () { settle(dialog.querySelector('.modal-body'), opts.onConfirm()); });
  }

  /* ---- Show (read-only, Step 2.4) --------------------------------------
     MSCAdmin.show({ title, intro, html, onClose }): information in the same
     pop-up, with one Close button. html is built by the page (escape what
     goes in it). Returns the pop-up's body, for the page to update. */
  var onShowClose = null;
  function show(opts) {
    open(head(opts.title, opts.intro) + '<div class="modal-body">' + opts.html +
      '<div class="modal-actions"><button class="btn btn-primary" type="button" data-close>Close</button></div></div>');
    onShowClose = opts.onClose || null;
    var first = dialog.querySelector('.modal-body select, .modal-body input, .modal-body button');
    if (first) first.focus();
    return dialog.querySelector('.modal-body');
  }
  // The page may redraw while closing: focus then goes back to the redrawn button
  dialog.addEventListener('close', function () { if (onShowClose) { var f = onShowClose; onShowClose = null; f(); restoreFocus(); } });

  /* ---- Toast ------------------------------------------------------------ */
  var toastEl = document.createElement('div');
  toastEl.className = 'toast';
  toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);
  var timer;
  function toast(text) {
    toastEl.innerHTML = icon('check-circle') + '<span>' + esc(text) + '</span>';
    toastEl.classList.add('is-visible');
    clearTimeout(timer);
    timer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 5000);
  }

  /* ---- ID number: the fixed part, and a box for the last 4 digits (31 Dec 2026) ---- */
  function numberBox(id, start, digits, describedBy) {
    return '<div class="no-box"><span class="no-start" aria-hidden="true">' + esc(start) + '</span>' +
      '<input class="input" type="text" inputmode="numeric" id="' + id + '" name="' + id + '" value="' + esc(digits) + '" maxlength="4" autocomplete="off" aria-label="Last 4 digits, after ' + esc(start) + '"' +
      (describedBy ? ' aria-describedby="' + describedBy + '"' : '') + '></div>';
  }
  /** The first free numbers of someone's department: a list of full numbers, or [] without a connection */
  function freeNumbers(w) {
    var db = window.MSCSave.client();
    if (db) return db.rpc('free_worker_numbers', { p_worker: w.id }).then(function (r) { return r.data || []; }, function () { return []; });
    var start = window.APP.church.shortName + '-' + (window.WF.department(w.departmentId) || {}).abbr + '-', free = [], used = window.WF.allWorkers().map(function (x) { return x.regNo; });
    for (var n = 1; free.length < 6; n++) if (used.indexOf(start + fourDigits(n)) === -1) free.push(start + fourDigits(n));
    return Promise.resolve(free);
  }
  /** The free numbers as small buttons: a tap puts one in the box */
  function freeHTML(list, digits) {
    return !list.length ? '' : '<div class="no-free" role="group" aria-label="Available numbers"><span class="hint">Available numbers</span>' + list.map(function (n) {
      var d = n.split('-').pop();
      return '<button type="button" data-free="' + esc(d) + '" aria-pressed="' + (d === digits) + '">' + esc(d) + '</button>';
    }).join('') + '</div>';
  }
  function freeReady(box, input) {
    var mark = function () { box.querySelectorAll('[data-free]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.free === fourDigits(input.value))); }); };
    input.addEventListener('input', function () { input.value = input.value.replace(/\D/g, ''); mark(); });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-free]');
      if (!b) return;
      input.value = b.dataset.free;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  /** '7' → '0007' */
  function fourDigits(v) { v = String(v || '').replace(/\D/g, ''); return v ? v.padStart(4, '0') : ''; }
  /** Why this number can't be used ('' = it can). The database checks again, old numbers included. */
  function numberProblem(start, v, worker) {
    var d = fourDigits(v);
    if (!d || d === '0000') return 'Type up to 4 digits, from 0001 to 9999.';
    var has = window.WF.allWorkers().filter(function (w) { return w.regNo === start + d && !w.mergedInto; })[0];
    return !has ? '' : has.id === worker.id ? 'That’s already their number.' : start + d + ' already belongs to ' + window.WF.displayName(has) + '. Choose another number.';
  }

  window.MSCAdmin = { openForm: openForm, confirm: confirm, show: show, toast: toast, numberBox: numberBox, freeNumbers: freeNumbers, freeHTML: freeHTML, freeReady: freeReady, fourDigits: fourDigits, numberProblem: numberProblem };
})();
