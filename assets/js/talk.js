/* ==========================================================================
   MSC Workforce — Noted, comments and replies (30 Dec 2026), shared by
   Announcements and Messages.
   A post is 'announcement' or 'message' and its id. Everyone the post is for
   sees the comments; replies go one level deep, as on Facebook.
   Connected: the database decides who may read, write and delete
   (announcement_talk, add_comment, set_noted, edit_words, remove_comment).
   Edit and Delete are behind a press and hold (said.js).
   Typing @ lists the people who can open the post; the one picked is told
   (talk_people). @everyone is for whoever may post to that group.
   Demo: DEMO.talk, until the page is reloaded.
   Page: put TALK.slot(on, id, talk) in the post, call TALK.wire(box) once.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, WF = window.WF, UI = window.MSCAdmin, EMO = window.EMO, esc = window.MSC.esc, icon = window.icon;
  var MAX = 1000, SHOWN = 3, talks = {}, all = {}, replyTo = {}, drafts = {};
  function db() { return window.MSCSave && window.MSCSave.client(); }
  function me() { return DEMO.currentWorker || {}; }

  /* ---- Asking the database, or the demo ------------------------------------- */
  function ask(name, args, demo) {
    var c = db();
    if (!c) { try { return Promise.resolve(demo()); } catch (e) { return Promise.reject(e); } }
    return c.rpc(name, args).then(function (r) {
      if (!r.error) return r.data;
      throw new Error(/fetch|network/i.test(r.error.message || '') ? 'No connection. Check the internet and try again.' : r.error.message || 'That didn’t work. Please try again.');
    });
  }
  function card(id) {
    var w = id === me().id ? me() : WF.byId(id) || {};
    return { id: w.id || id, title: w.title || '', firstName: w.preferredName || w.firstName || 'Someone', lastName: w.lastName || '', photo: w.photo || '' };
  }
  function store(on, id) { DEMO.talk = DEMO.talk || {}; var k = on + '|' + id; return DEMO.talk[k] || (DEMO.talk[k] = { noted: [], comments: [] }); }
  function demoTalk(on, id, tidy) {
    var s = store(on, id);
    return { tagAll: !!tidy, noted: s.noted.map(card), iNoted: s.noted.indexOf(me().id) !== -1, comments: s.comments.map(function (c) {
      return { id: c.id, parentId: c.parentId || null, by: card(c.authorId), body: c.body, tags: c.tags || [], at: c.at, editedAt: c.editedAt || '', mine: c.authorId === me().id, canRemove: tidy || c.authorId === me().id };
    }) };
  }
  /** {id: talk} for these announcements. tidy(id): demo only, may this person delete others' comments there? */
  function announcements(ids, tidy) {
    if (!ids.length) return Promise.resolve({});
    return ask('announcement_talk', { p_ids: ids }, function () { var o = {}; ids.forEach(function (id) { o[id] = demoTalk('announcement', id, tidy(id)); }); return o; });
  }
  /** tags: [{ id, name }], or { all: true, name: 'everyone' } */
  function comment(on, id, parent, body, tags) {
    body = String(body || '').trim();
    if (!body) return Promise.reject(new Error('Write something first.'));
    tags = (tags || []).filter(function (t) { return body.indexOf('@' + t.name) !== -1; });
    return ask('add_comment', { p_on: on, p_id: id, p_parent: parent || null, p_body: body, p_tags: tags.filter(function (t) { return t.id; }).map(function (t) { return t.id; }), p_all: tags.some(function (t) { return t.all; }) }, function () {
      var s = store(on, id), up = s.comments.filter(function (c) { return c.id === parent; })[0], cid = 'c' + Date.now();
      s.comments.push({ id: cid, parentId: up ? up.parentId || up.id : null, authorId: me().id, body: body, tags: tags, at: new Date().toISOString() });
      return cid;
    });
  }

  /* ---- Drawing ------------------------------------------------------------------ */
  function name(p) { return [p.title, p.firstName, p.lastName].filter(Boolean).join(' '); }
  function face(p) { return WF.face(p.office && p.directorate ? Object.assign({}, p, { photo: APP.officePhoto }) : p); }
  function ago(iso) {
    var min = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
    if (min < 1) return 'Just now';
    if (min < 60) return min + ' min';
    if (min < 1440) return Math.floor(min / 60) + ' hr';
    if (min < 10080) return Math.floor(min / 1440) + (min < 2880 ? ' day' : ' days');
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  /** Only a few emojis: shown bigger */
  function big(s) { return /^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{1F1E6}-\u{1F1FF}\u200D\uFE0F\s]){1,14}$/u.test(s); }
  function words(s, tags) {
    var html = esc(s), names = (tags || []).map(function (t) { return esc('@' + t.name); }).sort(function (a, b) { return b.length - a.length; });
    if (names.length) html = html.replace(new RegExp(names.map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g'), function (n) { return '<strong class="tk-tag">' + n + '</strong>'; });
    return '<p' + (big(s) ? ' class="is-emoji"' : '') + '>' + html.split('\n').join('<br>') + '</p>';
  }
  function people(n) { return n === 1 ? '1 person' : n + ' people'; }

  function formHTML(key, id, label, hint, extra) {
    return '<form class="tk-form" data-form="' + esc(key) + '" novalidate>' + (extra || '') + '<div class="tk-line"><div class="tk-field"><label class="sr-only" for="' + id + '">' + esc(label) + '</label>' +
      '<textarea class="textarea" id="' + id + '" rows="1" maxlength="' + MAX + '" placeholder="' + esc(hint) + '">' + esc(drafts[key] || '') + '</textarea>' + EMO.button(id) + '</div>' +
      '<button class="btn btn-primary tk-send" type="submit" aria-label="Send">' + icon('send') + '</button></div></form>';
  }
  function commentHTML(c, kids, key, canWrite) {
    var on = replyTo[key], p = key.split('|'), k = 'c|' + c.id, held = window.SAID.on(k, { what: 'comment', at: c.at, mine: c.mine && canWrite, canRemove: c.canRemove, body: c.body, max: MAX,
      warn: kids && kids.length ? 'Its replies are deleted too.' : '',
      edit: function (t) { return edit(p[0], p[1], c.id, t).then(function () { return reload(key); }); },
      remove: function () { return remove(p[0], p[1], c.id).then(function () { return reload(key); }); } });
    return '<li class="tk-item">' + face(c.by) + '<div class="tk-main"><div class="tk-bubble"' + held + '><b>' + esc(name(c.by)) + '</b>' + words(c.body, c.tags) + window.SAID.arrow(k) + '</div>' +
      '<p class="tk-foot"><time datetime="' + esc(c.at) + '">' + esc(ago(c.at)) + '</time>' + window.SAID.edited(c) +
        (canWrite ? '<button class="btn-link" type="button" data-reply="' + esc(c.id) + '">Reply<span class="sr-only"> to ' + esc(name(c.by)) + '</span></button>' : '') + '</p>' +
      (kids && kids.length ? '<ul class="tk-list tk-kids" role="list">' + kids.map(function (k) { return commentHTML(k, null, key, canWrite); }).join('') + '</ul>' : '') +
      (kids && on && (on.id === c.id || kids.some(function (k) { return k.id === on.id; }))
        ? formHTML(key + '|r', 'tr-' + key.split('|')[1], 'Your reply to ' + on.name, 'Reply to ' + on.name, '<p class="tk-to">Replying to <b>' + esc(on.name) + '</b> <button class="btn-link" type="button" data-noreply>Cancel</button></p>') : '') + '</div></li>';
  }
  function inside(key, t, opts) {
    var write = !opts.readOnly, tops = t.comments.filter(function (c) { return !c.parentId; }), n = t.comments.length, id = key.split('|')[1];
    var cut = all[key] ? 0 : Math.max(0, tops.length - SHOWN);
    if (cut === 1) cut = 0;
    return (t.noted.length || n ? '<p class="tk-sum">' + (t.noted.length ? '<button class="tk-who" type="button" data-who>' + icon('check-circle') + ' ' + t.noted.length + ' noted<span class="sr-only">: see who</span></button>' : '<span></span>') +
        (n ? '<span>' + n + (n === 1 ? ' comment' : ' comments') + '</span>' : '') + '</p>' : '') +
      (write ? '<div class="tk-acts"><button type="button" data-noted aria-pressed="' + !!t.iNoted + '">' + icon('check-circle') + ' Noted</button><button type="button" data-write>' + icon('message-circle') + ' Comment</button></div>' : '') +
      (cut ? '<button class="btn-link tk-more" type="button" data-all>See ' + cut + ' earlier comments</button>' : '') +
      (tops.length ? '<ul class="tk-list" role="list">' + tops.slice(cut).map(function (c) {
        return commentHTML(c, t.comments.filter(function (k) { return k.parentId === c.id; }), key, write);
      }).join('') + '</ul>' : '') +
      (write ? formHTML(key, 'tc-' + id, 'Your comment. Type @ to tag someone', 'Comment, or @ to tag') : '');
  }
  /** The place for a post's talk. talk null = still on its way. opts: { readOnly, tidy } */
  function slot(on, id, talk, opts) {
    var key = on + '|' + id;
    if (talk) talks[key] = { t: talk, opts: opts || {} };
    return '<div class="tk" data-talk="' + esc(key) + '">' + (talks[key] ? inside(key, talks[key].t, talks[key].opts) : '') + '</div>';
  }
  function redraw(key) {
    var el = document.querySelector('[data-talk="' + CSS.escape(key) + '"]');
    if (el && talks[key]) { el.innerHTML = inside(key, talks[key].t, talks[key].opts); grow(el); WF.showFaces(); }
    return el;
  }
  /** The boxes grow with what is typed */
  function fit(x) { x.style.height = 'auto'; x.style.height = Math.min(x.scrollHeight + 2, 160) + 'px'; }
  function grow(root) { root.querySelectorAll('.tk-field textarea').forEach(function (x) { if (x.value) fit(x); }); }

  /* ---- Tagging: @ and a name --------------------------------------------------- */
  var taggers = {}, picked = {}, at = null;   // at: the open list { area, form, start, items, on }
  function taggable(key) {
    var p = key.split('|');
    if (!taggers[key]) {
      taggers[key] = ask('talk_people', { p_on: p[0], p_id: p[1] }, function () {
        var post = ((p[0] === 'message' ? DEMO.messages : DEMO.announcements) || []).filter(function (x) { return x.id === p[1]; })[0];
        var aud = p[0] === 'message' ? { audience: [{ kind: post.kind, refId: post.teamId || post.departmentId }] } : post;
        return WF.officialWorkers().filter(function (w) { return w.id !== me().id && window.EV.isInvited(aud, w); }).map(function (w) { var c = card(w.id); c.name = name(c); return c; });
      }).then(function (l) { return (l || []).sort(function (a, b) { return a.firstName.localeCompare(b.firstName); }); });
      taggers[key].catch(function () { delete taggers[key]; });
    }
    return taggers[key];
  }
  function closeTags() {
    if (!at) return;
    var l = document.getElementById('tk-tags');
    if (l) l.remove();
    ['aria-controls', 'aria-activedescendant'].forEach(function (a) { at.area.removeAttribute(a); });
    at = null;
  }
  /** What is being typed after an @, just before the cursor */
  function typing(area) {
    var m = /(?:^|[\s(])@([\p{L}\p{M}'’.\- ]{0,40})$/u.exec(area.value.slice(0, area.selectionStart));
    return m && { word: m[1], start: area.selectionStart - m[1].length - 1 };
  }
  function openTags(area) {
    var t = typing(area), el = area.closest('[data-talk]');
    if (!t || !el) return closeTags();
    var key = el.getAttribute('data-talk');
    taggable(key).then(function (list) {
      t = typing(area);
      if (!t || !area.isConnected || document.activeElement !== area) return closeTags();
      var want = t.word.toLowerCase().split(/\s+/).filter(Boolean);
      var hit = function (s) { var has = s.toLowerCase().split(/\s+/); return want.every(function (w) { return has.some(function (h) { return h.indexOf(w) === 0; }); }); };
      var items = (talks[key].t.tagAll && list.length && hit('everyone') ? [{ all: true, name: 'everyone' }] : []).concat(list.filter(function (p) { return hit(p.name); }));
      // A finished name and more words after it: they have moved on
      if (!items.length) return closeTags();
      closeTags();
      at = { area: area, form: area.form.getAttribute('data-form'), start: t.start, items: items, on: 0 };
      area.closest('.tk-field').insertAdjacentHTML('beforeend', '<ul class="tk-tags" id="tk-tags" role="listbox" aria-label="People to tag">' + items.map(function (p, i) {
        return '<li id="tk-tag-' + i + '" role="option" data-tag="' + i + '">' + (p.all ? '<span class="avatar msg-group" aria-hidden="true">' + icon('users') + '</span><span><b>Everyone</b><small>Tell the whole group</small></span>' : face(p) + '<span><b>' + esc(p.name) + '</b></span>') + '</li>';
      }).join('') + '</ul>');
      var ul = document.getElementById('tk-tags'), r = area.getBoundingClientRect(), v = window.visualViewport, bottom = v ? v.offsetTop + v.height : window.innerHeight;
      var up = r.top - 76, down = bottom - r.bottom - 12, need = Math.min(ul.scrollHeight, 260);
      ul.classList.toggle('is-below', up < need && down > up);
      ul.style.maxHeight = Math.max(110, Math.min(260, up < need && down > up ? down : up)) + 'px';
      area.setAttribute('aria-controls', 'tk-tags');
      light(0); WF.showFaces();
    }).catch(function (err) { closeTags(); UI.toast(err.message); });
  }
  function light(i) {
    at.on = (i + at.items.length) % at.items.length;
    document.querySelectorAll('#tk-tags [data-tag]').forEach(function (li, n) { li.setAttribute('aria-selected', String(n === at.on)); if (n === at.on) li.scrollIntoView({ block: 'nearest' }); });
    at.area.setAttribute('aria-activedescendant', 'tk-tag-' + at.on);
  }
  function pick(i) {
    var p = at.items[i], area = at.area, form = at.form, end = area.selectionStart, start = at.start;
    closeTags();
    (picked[form] = picked[form] || []).push(p.all ? { all: true, name: p.name } : { id: p.id, name: p.name });
    area.focus();
    area.setRangeText('@' + p.name + ' ', start, end, 'end');
    drafts[form] = area.value; fit(area);
  }

  /* ---- Taps ------------------------------------------------------------------------ */
  var fetchAgain = {};
  function reload(key) {
    var p = key.split('|');
    var get = fetchAgain[p[0]] ? fetchAgain[p[0]](p[1]) : Promise.resolve(null);
    return get.then(function (t) { if (t) talks[key].t = t; return redraw(key); });
  }
  function wire(box, on, get) {
    fetchAgain[on] = get;
    box.addEventListener('input', function (e) {
      var f = e.target.closest('[data-form]');
      if (f && e.target.tagName === 'TEXTAREA') { drafts[f.getAttribute('data-form')] = e.target.value; fit(e.target); openTags(e.target); }
    });
    box.addEventListener('focusout', function (e) { if (at && e.target === at.area) closeTags(); });
    box.addEventListener('mousedown', function (e) { if (e.target.closest('#tk-tags')) e.preventDefault(); });   // the keyboard stays up
    // Enter sends on a computer; Shift+Enter, or Enter on a phone, starts a new line
    box.addEventListener('keydown', function (e) {
      if (at && e.target === at.area && !e.isComposing) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); light(at.on + (e.key === 'ArrowDown' ? 1 : -1)); return; }
        if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(at.on); return; }
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTags(); return; }
      }
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.closest('[data-form]') && e.target.tagName === 'TEXTAREA' && window.matchMedia('(pointer: fine)').matches) { e.preventDefault(); e.target.form.requestSubmit(); }
    });
    box.addEventListener('submit', function (e) {
      var f = e.target.closest('[data-form]'), slotEl = f && f.closest('[data-talk]');
      if (!slotEl) return;
      e.preventDefault();
      var key = slotEl.getAttribute('data-talk'), p = key.split('|'), form = f.getAttribute('data-form'), isReply = form !== key, area = f.querySelector('textarea'), btn = f.querySelector('.tk-send');
      if (btn.disabled) return;
      btn.disabled = true;
      comment(p[0], p[1], isReply ? (replyTo[key] || {}).id : null, area.value, picked[form]).then(function () {
        drafts[form] = ''; delete picked[form]; if (isReply) delete replyTo[key];
        return reload(key);
      }).catch(function (err) { btn.disabled = false; UI.toast(err.message); area.focus(); });
    });
    box.addEventListener('click', function (e) {
      var tag = at && e.target.closest('#tk-tags [data-tag]');
      if (tag) { pick(Number(tag.getAttribute('data-tag'))); return; }
      var b = e.target.closest('button'), el = b && b.closest('[data-talk]');
      if (!el) return;
      var key = el.getAttribute('data-talk'), p = key.split('|'), T = talks[key].t;
      if (b.hasAttribute('data-noted')) {
        var yes = !T.iNoted; b.disabled = true;
        ask('set_noted', { p_on: p[0], p_id: p[1], p_yes: yes }, function () {
          var s = store(p[0], p[1]); s.noted = s.noted.filter(function (x) { return x !== me().id; }); if (yes) s.noted.push(me().id);
        }).then(function () { return reload(key); }).then(function (x) { x.querySelector('[data-noted]').focus(); }).catch(function (err) { b.disabled = false; UI.toast(err.message); });
      } else if (b.hasAttribute('data-write')) el.querySelector('#tc-' + CSS.escape(p[1])).focus();
      else if (b.hasAttribute('data-all')) { all[key] = true; redraw(key).querySelector('.tk-list').setAttribute('tabindex', '-1'); el.querySelector('.tk-list').focus(); }
      else if (b.hasAttribute('data-reply')) {
        var c = T.comments.filter(function (x) { return x.id === b.getAttribute('data-reply'); })[0];
        replyTo[key] = { id: c.id, name: c.mine ? 'yourself' : name(c.by) };
        redraw(key).querySelector('#tr-' + CSS.escape(p[1])).focus();
      } else if (b.hasAttribute('data-noreply')) { delete replyTo[key]; delete drafts[key + '|r']; delete picked[key + '|r']; redraw(key); }
      else if (b.hasAttribute('data-who')) {
        UI.show({ title: 'Noted by ' + people(T.noted.length), html: '<ul class="tk-names" role="list">' + T.noted.map(function (x) { return '<li>' + face(x) + '<span>' + esc(name(x)) + '</span></li>'; }).join('') + '</ul>' });
        WF.showFaces();
      }
    });
  }
  function edit(on, id, cid, text) {
    return ask('edit_words', { p_on: 'comment', p_id: cid, p_body: text }, function () {
      store(on, id).comments.forEach(function (c) { if (c.id === cid) { c.body = text; c.editedAt = new Date().toISOString(); } });
    });
  }
  function remove(on, id, cid) {
    return ask('remove_comment', { p_id: cid }, function () { var s = store(on, id); s.comments = s.comments.filter(function (c) { return c.id !== cid && c.parentId !== cid; }); });
  }

  window.TALK = { slot: slot, wire: wire, announcements: announcements, demoTalk: demoTalk, store: store, comment: comment, edit: edit, remove: remove, MAX: MAX, ask: ask, card: card, name: name, face: face, ago: ago, words: words, form: formHTML, fit: fit, drafts: drafts };
})();
