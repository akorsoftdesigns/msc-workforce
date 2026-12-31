/* ==========================================================================
   MSC Workforce — emoji picker (30 Dec 2026)
   EMO.button('field-id') gives the smiley button for a text box; tapping it
   opens every emoji: a sheet from the bottom on phones, a small box by the
   button on wider screens. Search, groups, skin colour and the ones used
   lately (both remembered on this device only).
   The emojis are in emoji-data.js, fetched the first time it opens. The
   phone draws them itself, so ones it doesn't know are left out.
   ========================================================================== */
(function () {
  'use strict';
  var esc = window.MSC.esc, icon = window.icon, USED = 'mscw.emoji-used', TONE = 'mscw.emoji-tone';
  var TONES = ['', '\u{1F3FF}', '\u{1F3FE}', '\u{1F3FD}', '\u{1F3FC}', '\u{1F3FB}'], TONE_NAMES = ['Yellow', 'Dark', 'Medium dark', 'Medium', 'Medium light', 'Light'];
  var box = null, field = null, groups = null, tone = '', used = [];
  function read(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function keep(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* not remembered */ } }

  function button(id) {
    return '<button class="emo-open" type="button" data-emoji-for="' + esc(id) + '" aria-haspopup="dialog">' + icon('smile') + '<span class="sr-only">Add an emoji</span></button>';
  }

  /* ---- The list ------------------------------------------------------------ */
  var loading = null;
  function load() {
    return loading || (loading = new Promise(function (done, fail) {
      if (window.EMOJI) { done(); return; }
      var s = document.createElement('script');
      s.src = 'assets/js/emoji-data.js'; s.onload = done;
      s.onerror = function () { loading = null; s.remove(); fail(new Error('No connection. Check the internet and try again.')); };
      document.head.appendChild(s);
    }).then(sort));
  }
  /** Leaves out what this device can't draw: a joined emoji shown as two, a flag shown as letters. */
  function sort() {
    var c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!c) { c = { measureText: function () { return { width: 1 }; } }; }
    c.font = '20px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    var one = c.measureText('😀').width;
    function coloured(e) {
      if (!c.getImageData) return true;
      c.canvas.width = 30; c.canvas.height = 30; c.font = '20px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textBaseline = 'top'; c.fillText(e, 0, 2);
      var p = c.getImageData(0, 0, 30, 30).data;
      for (var i = 0; i < p.length; i += 4) if (p[i + 3] > 40 && Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]) > 24) return true;
      return false;
    }
    var flagsOk = coloured('🇳🇬');
    groups = window.EMOJI.map(function (g) {
      return { key: g.key, label: g.label, icon: g.icon, list: g.list.split('|').map(function (x) {
        var i = x.indexOf(','), t = x.charAt(i + 1) === '*';
        return { e: x.slice(0, i), words: x.slice(i + (t ? 2 : 1)), tone: t };
      }).filter(function (x) {
        if (/^[\u{1F1E6}-\u{1F1FF}]/u.test(x.e)) return flagsOk;
        return !/\u200D|[\u{E0061}-\u{E007A}]/u.test(x.e) || c.measureText(x.e).width < one * 1.4;
      }) };
    });
  }
  function toned(x) {
    if (!tone || !x.tone) return x.e;
    return x.e.replace(/\p{Emoji_Modifier_Base}/gu, function (m) { return m + tone; }).replace(/([\u{1F3FB}-\u{1F3FF}])\uFE0F/gu, '$1');
  }
  function cell(x) { return '<button type="button" class="emo" data-e="' + esc(x.e) + '" aria-label="' + esc(x.words) + '" title="' + esc(x.words) + '">' + toned(x) + '</button>'; }
  function find(e) { for (var i = 0; i < groups.length; i++) for (var j = 0; j < groups[i].list.length; j++) if (groups[i].list[j].e === e) return groups[i].list[j]; return null; }

  function listHTML(q) {
    q = String(q || '').toLowerCase().trim();
    if (q) {
      var typed = q.split(/\s+/), hits = [];
      groups.forEach(function (g) { g.list.forEach(function (x) {
        var w = x.words.split(' ');
        if (typed.every(function (t) { return w.some(function (y) { return y.indexOf(t) === 0; }); })) hits.push(x);
      }); });
      return hits.length ? '<div class="emo-grid">' + hits.map(cell).join('') + '</div>' : '<p class="hint emo-none">No emoji for “' + esc(q) + '”. Try another word.</p>';
    }
    var late = used.map(find).filter(Boolean);
    return (late.length ? '<h3 class="emo-title" data-g="used">Used lately</h3><div class="emo-grid">' + late.map(cell).join('') + '</div>' : '') +
      groups.map(function (g) { return '<h3 class="emo-title" data-g="' + g.key + '">' + esc(g.label) + '</h3><div class="emo-grid">' + g.list.map(cell).join('') + '</div>'; }).join('');
  }

  /* ---- Opening ------------------------------------------------------------------ */
  function build() {
    box = document.createElement('dialog');
    box.className = 'emo-box'; box.setAttribute('aria-label', 'Choose an emoji');
    document.body.appendChild(box);
    box.addEventListener('click', function (ev) {
      if (ev.target === box) { shut(); return; }
      var b = ev.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-e')) put(b.getAttribute('data-e'));
      else if (b.hasAttribute('data-go')) go(b.getAttribute('data-go'));
      else if (b.hasAttribute('data-tone')) { tone = TONES[+b.getAttribute('data-tone')]; keep(TONE, tone); tones(); var at = body().scrollTop; draw(); body().scrollTop = at; }
      else if (b.hasAttribute('data-back')) back();
      else if (b.hasAttribute('data-done')) shut();
    });
    box.addEventListener('input', function (ev) { if (ev.target.type === 'search') { draw(); body().scrollTop = 0; } });
    box.addEventListener('close', function () { var f = field; field = null; if (f && document.body.contains(f)) f.focus({ preventScroll: true }); });
  }
  function body() { return box.querySelector('.emo-body'); }
  function draw() { body().innerHTML = listHTML(box.querySelector('input').value); lit(); }
  function tones() {
    box.querySelector('.emo-tones').innerHTML = TONES.map(function (t, i) {
      return '<button type="button" data-tone="' + i + '" aria-pressed="' + (t === tone) + '" aria-label="' + TONE_NAMES[i] + ' skin colour">✋' + t + '</button>';
    }).join('');
  }
  function go(key) {
    var s = box.querySelector('input'); if (s.value) { s.value = ''; draw(); }
    var h = body().querySelector('[data-g="' + key + '"]'); if (h) body().scrollTop = h.offsetTop - 14;
  }
  /** Lights the tab of the group being looked at */
  function lit() {
    var top = body().scrollTop + 20, key = '';
    body().querySelectorAll('.emo-title').forEach(function (h) { if (h.offsetTop <= top) key = h.getAttribute('data-g'); });
    var last = body().querySelectorAll('.emo-title'), b = body();   // the last group is too short to reach the top
    if (last.length && b.scrollTop > 0 && b.scrollTop + b.clientHeight >= b.scrollHeight - 2) key = last[last.length - 1].getAttribute('data-g');
    box.querySelectorAll('[data-go]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-go') === key); });
  }
  function showText() { box.querySelector('.emo-text').textContent = field.value || field.placeholder || ''; box.querySelector('.emo-text').classList.toggle('is-empty', !field.value); }

  function open(input, by) {
    load().then(function () {
      if (!box) build();
      field = input; tone = read(TONE, ''); used = read(USED, []);
      box.innerHTML = '<div class="emo-head"><p class="emo-text" aria-live="polite"></p><button type="button" class="icon-btn" data-back>' + icon('delete') + '<span class="sr-only">Delete the last character</span></button><button type="button" class="btn btn-primary btn-sm" data-done>Done</button></div>' +
        '<div class="emo-find"><input class="input" type="search" placeholder="Search: happy, cake, pray…" aria-label="Search emojis" autocomplete="off"><div class="emo-tones" role="group" aria-label="Skin colour"></div></div>' +
        '<div class="emo-tabs" role="group" aria-label="Groups">' + (used.length ? '<button type="button" data-go="used" aria-label="Used lately">🕘</button>' : '') +
        groups.filter(function (g) { return g.list.length; }).map(function (g) { return '<button type="button" data-go="' + g.key + '" aria-label="' + esc(g.label) + '">' + g.icon + '</button>'; }).join('') + '</div><div class="emo-body" tabindex="-1"></div>';
      tones(); box.showModal(); draw(); showText(); body().focus({ preventScroll: true });
      body().addEventListener('scroll', lit, { passive: true });
      place(by);
    }).catch(function (e) { window.MSCAdmin.toast(e.message); });
  }
  /** Wider screens: next to the button, inside the window */
  function place(by) {
    box.style.left = box.style.top = '';
    if (!by || window.innerWidth < 640) return;
    var r = by.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    box.style.left = Math.max(12, Math.min(r.right - w, window.innerWidth - w - 12)) + 'px';
    box.style.top = Math.max(12, r.top - h - 8 > 12 ? r.top - h - 8 : Math.min(r.bottom + 8, window.innerHeight - h - 12)) + 'px';
  }
  function shut() { if (box && box.open) box.close(); }
  function changed(at) { field.setSelectionRange(at, at); field.dispatchEvent(new Event('input', { bubbles: true })); showText(); }
  function put(e) {
    var x = find(e); if (!field || !x) return;
    var t = toned(x), a = field.selectionStart, z = field.selectionEnd, max = field.maxLength;
    if (max > 0 && field.value.length - (z - a) + t.length > max) { window.MSCAdmin.toast('That’s as long as it can be.'); return; }
    field.value = field.value.slice(0, a) + t + field.value.slice(z);
    used = [e].concat(used.filter(function (u) { return u !== e; })).slice(0, 24); keep(USED, used);
    changed(a + t.length);
  }
  function back() {
    var a = field.selectionStart, z = field.selectionEnd;
    if (a === z) {
      var before = field.value.slice(0, a);
      var last = window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(before)).pop() : null;
      a = last ? last.index : before.length - (Array.from(before).pop() || '').length;
    }
    field.value = field.value.slice(0, a) + field.value.slice(z); changed(a);
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-emoji-for]'), f = b && document.getElementById(b.getAttribute('data-emoji-for'));
    if (f) { ev.preventDefault(); open(f, b); }
  });
  window.EMO = { button: button };
})();
