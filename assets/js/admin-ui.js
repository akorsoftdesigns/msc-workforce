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
  /**
   * fields: [{ name, label, type: 'text' | 'textarea' | 'email' | 'tel' | 'date' | 'select' | 'checkbox', value,
   *            options: [{ value, label }], hint, required, readonly, maxlength }]
   * validate(values) → { fieldName: 'message' } for any problems
   * onSave(values) runs when every check passes; the pop-up then closes.
   */
  function openForm(opts) {
    var fieldsHTML = opts.fields.map(function (f) {
      var id = 'mf-' + f.name;
      var hintId = f.hint ? id + '-hint' : '';
      var describedBy = hintId ? ' aria-describedby="' + hintId + '"' : '';
      var tag = f.required || f.type === 'checkbox' || f.readonly ? '' : ' <span class="optional">Optional</span>';
      var hint = f.hint ? '<p class="hint" id="' + hintId + '">' + esc(f.hint) + '</p>' : '';
      if (f.type === 'checkbox') {
        return '<div class="field" data-name="' + f.name + '"><label class="check" for="' + id + '">' +
          '<input type="checkbox" id="' + id + '" name="' + f.name + '"' + (f.value ? ' checked' : '') + describedBy + '>' +
          '<span><span class="check-title">' + esc(f.label) + '</span>' + (f.hint ? '<span class="check-desc" id="' + hintId + '">' + esc(f.hint) + '</span>' : '') + '</span></label></div>';
      }
      var control = f.type === 'textarea'
        ? '<textarea class="textarea" id="' + id + '" name="' + f.name + '" rows="4"' + (f.maxlength ? ' maxlength="' + f.maxlength + '"' : '') +
            (f.required ? ' required' : '') + describedBy + '>' + esc(f.value || '') + '</textarea>'
        : f.type === 'select'
        ? '<select class="select" id="' + id + '" name="' + f.name + '"' + describedBy + (f.readonly ? ' disabled' : '') + '>' +
            f.options.map(function (o) {
              return '<option value="' + esc(o.value) + '"' + (String(o.value) === String(f.value || '') ? ' selected' : '') + '>' + esc(o.label) + '</option>';
            }).join('') + '</select>'
        : '<input class="input" type="' + (/^(date|email|tel)$/.test(f.type) ? f.type : 'text') + '" id="' + id + '" name="' + f.name + '" value="' + esc(f.value || '') + '"' +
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
    var first = form.querySelector('input:not([readonly]), select:not([disabled]), textarea');
    if (first) first.focus();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var values = {};
      opts.fields.forEach(function (f) {
        var el = form.elements[f.name];
        values[f.name] = f.type === 'checkbox' ? el.checked : el.value.trim();
      });
      var errors = opts.validate ? opts.validate(values) || {} : {};
      var firstBad = null;
      opts.fields.forEach(function (f) {
        var wrap = form.querySelector('[data-name="' + f.name + '"]');
        var el = form.elements[f.name];
        var old = wrap.querySelector('.field-error');
        if (old) old.remove();
        wrap.classList.toggle('has-error', !!errors[f.name]);
        el.removeAttribute('aria-invalid');
        var base = f.hint ? 'mf-' + f.name + '-hint' : '';
        if (base) el.setAttribute('aria-describedby', base); else el.removeAttribute('aria-describedby');
        if (errors[f.name]) {
          var errId = 'mf-' + f.name + '-error';
          wrap.insertAdjacentHTML('beforeend', '<p class="field-error" id="' + errId + '">' + icon('alert') + '<span>' + esc(errors[f.name]) + '</span></p>');
          el.setAttribute('aria-invalid', 'true');
          el.setAttribute('aria-describedby', (base ? base + ' ' : '') + errId);
          if (!firstBad) firstBad = el;
        }
      });
      if (firstBad) { firstBad.focus(); return; }
      opts.onSave(values);
      close();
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
    ok.addEventListener('click', function () { opts.onConfirm(); close(); });
  }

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

  window.MSCAdmin = { openForm: openForm, confirm: confirm, toast: toast };
})();
