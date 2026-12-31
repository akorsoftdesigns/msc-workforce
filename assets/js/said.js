/* ==========================================================================
   MSC Workforce — Edit and Delete the WhatsApp way (31 Dec 2026), window.SAID
   For everything people write: messages, comments, replies, birthday wishes.
   Nothing shows on the words themselves. Press and hold them on a phone, or
   right-click them (or use the small arrow) on a computer: Edit, Copy, Delete.
   Edit is only for the person who wrote it, for MINUTES minutes; the database
   checks this again (edit_words). Edited words say "Edited".
   In a page: put SAID.on(key, {...}) in the bubble's tag and SAID.arrow(key)
   inside it. The {...}: what ('message'), at, mine, canRemove, body, max,
   edit(text) and remove(), which give a promise.
   ========================================================================== */
(function () {
  'use strict';
  var MINUTES = 15, HOLD = 450, UI = window.MSCAdmin, esc = window.MSC.esc, icon = window.icon;
  var said = {}, menu = null, timer = 0, from = null;

  function on(key, o) {
    if (!o.mine && !o.canRemove) { delete said[key]; return ''; }
    said[key] = o;
    return ' data-said="' + esc(key) + '"';
  }
  function arrow(key, always) {
    return said[key] ? '<button class="said-more' + (always ? ' is-always' : '') + '" type="button" data-said-more="' + esc(key) + '" aria-haspopup="menu" aria-expanded="false">' + icon('chevron-down') +
      '<span class="sr-only">Options for this ' + esc(said[key].what) + '</span></button>' : '';
  }
  function edited(o) { return o.editedAt ? '<span class="said-edited">Edited</span>' : ''; }
  function canEdit(o) { return o.mine && Date.now() - new Date(o.at) < MINUTES * 60000; }

  function close(back) {
    if (!menu) return;
    var m = menu; menu = null;
    m.el.remove(); m.bubble.classList.remove('is-held');
    if (m.more) { m.more.setAttribute('aria-expanded', 'false'); if (back) m.more.focus({ preventScroll: true }); }
  }
  /** key, and where the finger or mouse is (none: under the arrow) */
  function open(key, bubble, x, y) {
    var o = said[key];
    close();
    if (!o || !bubble) return;
    var rows = (canEdit(o) ? [['edit', 'pencil', 'Edit']] : []).concat([['copy', 'copy', 'Copy']], o.canRemove ? [['delete', 'trash', 'Delete']] : []);
    var el = document.createElement('div'), more = bubble.querySelector('[data-said-more]'), r = (more || bubble).getBoundingClientRect();
    el.className = 'said-menu'; el.setAttribute('role', 'menu'); el.setAttribute('aria-label', 'Options for this ' + o.what);
    el.innerHTML = rows.map(function (a) { return '<button type="button" role="menuitem" class="is-' + a[0] + '" data-said-act="' + a[0] + '">' + icon(a[1]) + ' ' + a[2] + '</button>'; }).join('');
    document.body.appendChild(el);
    if (x === undefined) { x = r.right - el.offsetWidth; y = r.bottom + 4; }
    el.style.left = Math.max(12, Math.min(x, document.documentElement.clientWidth - el.offsetWidth - 12)) + 'px';
    el.style.top = Math.max(12, y + el.offsetHeight + 84 > window.innerHeight ? y - el.offsetHeight - 8 : y) + 'px';
    bubble.classList.add('is-held');
    if (more) more.setAttribute('aria-expanded', 'true');
    menu = { el: el, key: key, bubble: bubble, more: more };
    el.querySelector('button').focus({ preventScroll: true });
  }
  function act(name, key) {
    var o = said[key];
    close(name === 'copy');
    if (name === 'copy') {
      (navigator.clipboard ? navigator.clipboard.writeText(o.body) : Promise.reject()).then(function () { UI.toast('Copied.'); }, function () { UI.toast('This browser didn’t let the app copy.'); });
    } else if (name === 'edit') {
      UI.openForm({ title: 'Edit ' + o.what, submitLabel: 'Save', fields: [{ name: 'words', label: 'Your ' + o.what, type: 'textarea', value: o.body, required: true, maxlength: o.max }],
        validate: function (v) { return v.words ? {} : { words: 'Write something first.' }; },
        onSave: function (v) { return v.words === o.body ? null : o.edit(v.words); } });
    } else UI.confirm({ title: 'Delete this ' + o.what + '?', message: o.warn || 'It’s removed for everyone.', confirmLabel: 'Delete', onConfirm: function () { return o.remove(); } });
  }

  function stop() { clearTimeout(timer); from = null; }
  document.addEventListener('pointerdown', function (e) {
    stop();
    if (menu && !e.target.closest('.said-menu, [data-said-more]')) close();
    var b = e.target.closest('[data-said]');
    if (!b || e.pointerType === 'mouse' || e.target.closest('button, a')) return;
    from = { x: e.clientX, y: e.clientY };
    timer = setTimeout(function () { var p = from; stop(); if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) { /* no matter */ } open(b.getAttribute('data-said'), b, p.x, p.y + 12); }, HOLD);
  });
  document.addEventListener('pointermove', function (e) { if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) stop(); });
  ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, stop); });
  document.addEventListener('contextmenu', function (e) {
    var b = e.target.closest('[data-said]');
    if (!b) return;
    e.preventDefault();
    if (!menu) { stop(); open(b.getAttribute('data-said'), b, e.clientX, e.clientY + 4); }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-said-act]'), m = e.target.closest('[data-said-more]');
    if (a && menu) { act(a.getAttribute('data-said-act'), menu.key); return; }
    if (m) { if (menu && menu.more === m) close(true); else open(m.getAttribute('data-said-more'), m.closest('[data-said]')); }
  });
  document.addEventListener('keydown', function (e) {
    if (!menu) return;
    var all = [].slice.call(menu.el.querySelectorAll('button')), i = all.indexOf(document.activeElement);
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(true); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus(); }
  });
  window.addEventListener('scroll', function () { close(); }, { passive: true, capture: true });
  window.addEventListener('resize', function () { close(); });

  window.SAID = { on: on, arrow: arrow, edited: edited };
})();
