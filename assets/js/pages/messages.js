/* ==========================================================================
   MSC Workforce — Messages (messages.html, 30 Dec 2026)
   The list of messages; one message (?m=<id>); writing a new one (?new=1, or
   ?to=<worker id> from a person's page).
   A group message shows Noted, comments and replies (talk.js). A message to
   one person is a conversation only the two of them can read.
   Who may start one: APP.permissions.postAnnouncements, for their own
   department or team (the Directorate: anyone). The database decides
   (send_message, my_messages, read_message, edit_words, remove_message).
   Demo: DEMO.messages, until the page is reloaded.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF, EV = window.EV, UI = window.MSCAdmin, TALK = window.TALK, DEMO = window.DEMO;
  if (!M || !WF || !TALK || M.denied) return;
  var esc = M.esc, icon = window.icon, role = M.role, me = DEMO.currentWorker || {}, PERM = 'postAnnouncements';
  var canWrite = !!WF.scopeOf(role, PERM), view = document.getElementById('msg-view');
  var list = null, chosen = {}, body = '', EVERY = 20000, FIRST = 30, MOST = 20;

  /* ---- The messages --------------------------------------------------------- */
  function demoList() {
    return (DEMO.messages || []).filter(function (m) {
      if (m.fromId === me.id || m.toId === me.id) return true;
      if (m.kind === 'person') return false;
      return EV.isInvited({ audience: [{ kind: m.kind, refId: m.teamId || m.departmentId }] }, me) || EV.canManage(role, m.departmentId, m.teamId, PERM);
    }).map(function (m) {
      var mine = m.fromId === me.id, tidy = m.kind !== 'person' && (mine || EV.canManage(role, m.departmentId, m.teamId, PERM)), t = TALK.demoTalk('message', m.id, tidy);
      var team = m.teamId && EV.team(m.teamId), dept = WF.department(m.departmentId);
      return Object.assign(t, { id: m.id, kind: m.kind, departmentId: m.departmentId, teamId: m.teamId, group: team ? team.team.name : dept ? dept.name : '',
        from: TALK.card(m.fromId), to: m.toId ? TALK.card(m.toId) : null, body: m.body, at: m.at, editedAt: m.editedAt || '', mine: mine, canRemove: mine || tidy, unread: !!m.unread && !mine,
        lastAt: t.comments.reduce(function (x, c) { return c.at > x ? c.at : x; }, m.at) });
    }).sort(function (a, b) { return a.lastAt < b.lastAt ? 1 : -1; });
  }
  function load() { return TALK.ask('my_messages', {}, demoList).then(function (l) { list = l || []; return list; }); }
  function one(id) { return (list || []).filter(function (m) { return m.id === id; })[0]; }
  function other(m) { return m.mine ? m.to : m.from; }
  function called(p) { return p.office ? p.firstName : [String(p.title || '').replace(/\.$/, ''), p.firstName].filter(Boolean).join(' '); }
  /** One conversation as lines, oldest first */
  function lines(m) {
    return (m.body ? [{ id: '', by: m.from, body: m.body, at: m.at, editedAt: m.editedAt, mine: m.mine, canRemove: m.mine }] : []).concat(m.comments);
  }

  /* ---- Moving between the list, a message and a new one (the back button works) ---- */
  function where() { var q = new URLSearchParams(location.search); return { m: q.get('m'), to: q.get('to'), fresh: q.has('new') }; }
  function url(add) {
    var q = new URLSearchParams(location.search); ['m', 'to', 'new'].forEach(function (k) { q.delete(k); });
    Object.keys(add || {}).forEach(function (k) { q.set(k, add[k]); });
    var s = q.toString(); return 'messages.html' + (s ? '?' + s : '');
  }
  function go(add, swap) { history[swap ? 'replaceState' : 'pushState'](null, '', url(add)); draw(); window.scrollTo(0, 0); }
  window.addEventListener('popstate', draw);
  view.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-go]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault(); go(JSON.parse(a.getAttribute('data-go')));
  });
  function link(add, cls, html) { return '<a class="' + cls + '" href="' + esc(url(add)) + '" data-go="' + esc(JSON.stringify(add)) + '">' + html + '</a>'; }
  function back() { return link({}, 'back-link', icon('arrow-left') + ' Messages'); }
  function groupFace() { return '<span class="avatar msg-group" aria-hidden="true">' + icon('users') + '</span>'; }

  /* ---- The list --------------------------------------------------------------- */
  function rowHTML(m) {
    var pair = m.kind === 'person', all = pair ? lines(m) : m.comments, last = all[all.length - 1];
    var who = pair ? TALK.name(other(m)) : m.group;
    var text = last ? (last.mine ? 'You: ' : pair ? '' : called(last.by) + ': ') + last.body : pair ? 'Message deleted' : (m.mine ? 'You: ' : called(m.from) + ': ') + m.body;
    return '<li>' + link({ m: m.id }, 'msg-row' + (m.unread ? ' is-unread' : ''), (pair ? TALK.face(other(m)) : groupFace()) +
      '<span class="msg-row-main"><span class="msg-row-top"><b>' + esc(who) + '</b><time datetime="' + esc(m.lastAt) + '">' + esc(TALK.ago(m.lastAt)) + '</time></span>' +
      '<span class="msg-row-text"><span>' + esc(text) + '</span>' + (m.unread ? '<i class="msg-dot"><span class="sr-only">New</span></i>' : '') + '</span></span>') + '</li>';
  }
  function drawList() {
    view.innerHTML = '<div class="page-head"><p class="eyebrow">My workspace</p><div class="msg-head"><h1 class="page-title">Messages</h1>' +
      (canWrite ? link({ 'new': 1 }, 'btn btn-primary', icon('pencil') + ' New message') : '') + '</div>' +
      '<p class="lead">' + (canWrite ? 'Write to your people, and read their answers.' : 'From your leaders. Open one to answer.') + '</p></div>' +
      '<section class="card page-section msg-card" aria-label="Your messages">' + (list.length ? '<ul class="msg-list" role="list">' + list.map(rowHTML).join('') + '</ul>'
        : '<div class="empty-state">' + icon('message-circle') + '<p>No messages yet.</p></div>') + '</section>';
  }

  /* ---- One message ---------------------------------------------------------------- */
  /** Edit and Delete, behind a press and hold (said.js). c: a line of a conversation, or the message itself (id '') */
  function held(id, c, group) {
    return window.SAID.on('m|' + (c.id || id), { what: 'message', at: c.at, mine: c.mine, canRemove: c.canRemove, body: c.body, max: 1000,
      warn: group ? 'It’s removed for everyone, with its comments.' : 'It’s removed for both of you.',
      edit: function (t) { return (c.id ? TALK.edit('message', id, c.id, t) : editMessage(id, t)).then(function () { return group ? load().then(draw) : redrawPair(id); }); },
      remove: function () {
        return (c.id ? TALK.remove('message', id, c.id) : removeMessage(id)).then(load).then(function () {
          if (one(id)) return redrawPair(id);
          go({}, true); UI.toast('Message deleted.');
        });
      } });
  }
  function lineHTML(c, i, all) {
    var id = where().m, mark = c.mine ? held(id, c) : '', next = all[i + 1], lastOfRun = !next || next.mine !== c.mine;
    return '<li class="msg-line' + (c.mine ? ' is-mine' : '') + (lastOfRun ? ' is-last' : '') + '"><div class="msg-bubble"' + mark + '><span class="sr-only">' + esc(c.mine ? 'You' : TALK.name(c.by)) + ': </span>' + TALK.words(c.body) + (mark ? window.SAID.arrow('m|' + (c.id || id)) : '') + '</div>' +
      (lastOfRun || c.editedAt ? '<p class="tk-foot">' + window.SAID.edited(c) + '<time datetime="' + esc(c.at) + '">' + esc(TALK.ago(c.at)) + '</time></p>' : '') + '</li>';
  }
  function pairLines(m) { return lines(m).map(lineHTML).join(''); }
  function drawPair(m) {
    var p = other(m), key = 'pair|' + m.id, all = lines(m), last = all[all.length - 1];
    view.innerHTML = back() + '<section class="card msg-pair" aria-labelledby="msg-name"><header class="msg-who">' + TALK.face(p) + '<div><h1 id="msg-name" tabindex="-1">' + esc(TALK.name(p)) + '</h1>' +
      '<p class="hint">' + icon('lock') + ' Only the two of you can read this</p></div></header>' +
      '<ul class="msg-lines" role="list" aria-live="polite">' + pairLines(m) + '</ul>' +
      '<div class="msg-write">' + (last && !last.mine ? '<div class="bd-quick">' + ['Noted 👍', 'Thank you 🙏'].map(function (q) { return '<button type="button" class="bd-chip" data-quick="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' : '') +
      TALK.form(key, 'msg-text', 'Your message to ' + TALK.name(p), 'Write a message') + '</div></section>';
  }
  function drawGroup(m) {
    var mark = held(m.id, Object.assign({}, m, { id: '' }), true);
    view.innerHTML = back() + '<article class="card msg-post"><div' + mark + '><header class="msg-who">' + TALK.face(m.from) + '<div><h1 id="msg-name" tabindex="-1">' + esc(m.mine ? 'You' : TALK.name(m.from)) + '</h1>' +
      '<p class="hint">To ' + esc(m.group) + ' · <time datetime="' + esc(m.at) + '">' + esc(TALK.ago(m.at)) + '</time>' + (m.editedAt ? ' · Edited' : '') + '</p></div>' + window.SAID.arrow('m|' + m.id, true) + '</header>' +
      '<div class="msg-body">' + TALK.words(m.body) + '</div></div>' + TALK.slot('message', m.id, m) + '</article>';
  }
  function drawOne(id) {
    var m = one(id);
    if (!m) {
      view.innerHTML = back() + '<section class="card"><div class="empty-state">' + icon('message-circle') + '<p>This message was deleted, or it isn’t for you.</p></div></section>';
      return;
    }
    if (m.kind === 'person') drawPair(m); else drawGroup(m);
    if (m.unread) {
      m.unread = false;
      TALK.ask('read_message', { p_id: id }, function () { DEMO.messages.forEach(function (x) { if (x.id === id) x.unread = false; }); }).then(M.refreshUnread, function () {});
    }
    if (m.kind === 'person') end();
  }
  /** The newest line in view */
  function end() { var w = view.querySelector('.msg-write'); if (w) w.scrollIntoView({ block: 'end' }); }
  function redrawPair(id) {
    return load().then(function () { var m = one(id), ul = view.querySelector('.msg-lines'); if (m && ul) { ul.innerHTML = pairLines(m); end(); } });
  }
  function answer(id, text) {
    return TALK.comment('message', id, null, text).then(function () { TALK.drafts['pair|' + id] = ''; return redrawPair(id); });
  }
  TALK.wire(view, 'message', function (id) { return load().then(function () { return one(id); }); });
  view.addEventListener('submit', function (e) {
    var f = e.target.closest('.msg-write form');
    if (!f) return;
    e.preventDefault();
    var t = f.querySelector('textarea'), b = f.querySelector('.tk-send'), id = where().m;
    if (b.disabled) return;
    b.disabled = true;
    answer(id, t.value).then(function () { t.value = ''; TALK.fit(t); var q = view.querySelector('.bd-quick'); if (q) q.remove(); }).catch(function (err) { UI.toast(err.message); }).then(function () { b.disabled = false; t.focus(); });
  });
  view.addEventListener('click', function (e) {
    var id = where().m, q = e.target.closest('[data-quick]');
    if (q) { q.disabled = true; answer(id, q.getAttribute('data-quick')).then(function () { var r = view.querySelector('.bd-quick'); if (r) r.remove(); }).catch(function (err) { q.disabled = false; UI.toast(err.message); }); }
  });
  function editMessage(id, text) {
    return TALK.ask('edit_words', { p_on: 'message', p_id: id, p_body: text }, function () {
      DEMO.messages.forEach(function (x) { if (x.id === id) { x.body = text; x.editedAt = new Date().toISOString(); } });
    });
  }
  function removeMessage(id) {
    return TALK.ask('remove_message', { p_id: id }, function () {
      var m = DEMO.messages.filter(function (x) { return x.id === id; })[0];
      if (m.kind === 'person' && TALK.store('message', id).comments.length) m.body = ''; else DEMO.messages = DEMO.messages.filter(function (x) { return x !== m; });
    });
  }

  /* ---- A new message ------------------------------------------------------------------ */
  function plain(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f.'’]/g, '').toLowerCase(); }
  function groups() {
    return EV.groupChoices(role, PERM).filter(function (c) { return c.value !== 'church'; }).map(function (c) {
      var g = EV.parseGroup(c.value), t = g.team && EV.team(g.team);
      return t ? { kind: 'team', id: g.team, label: t.team.name, sub: 'Team in ' + t.department.name } : { kind: 'department', id: g.dept, label: 'Everyone in ' + c.label, sub: 'Department' };
    });
  }
  function people() {
    var seen = {};
    return (DEMO.workers || []).filter(function (w) {
      if (seen[w.id] || w.id === me.id || w.setupPending || w.registration !== 'approved' || w.status !== 'active' || !WF.covers(role, PERM, w)) return false;
      return (seen[w.id] = true);
    }).sort(function (a, b) { return (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName); }).map(function (w) {
      var d = WF.department(w.departmentId);
      return { kind: 'person', id: w.id, label: WF.displayName(w), sub: [d && d.name, w.team].filter(Boolean).join(' · '), w: w };
    });
  }
  function keyOf(x) { return x.kind + '|' + x.id; }
  function pickHTML(x) {
    return '<li><label class="msg-pick">' + (x.w ? WF.face(x.w) : groupFace()) + '<span class="msg-pick-name"><b>' + esc(x.label) + '</b><span>' + esc(x.sub) + '</span></span>' +
      '<input type="checkbox" value="' + esc(keyOf(x)) + '"' + (chosen[keyOf(x)] ? ' checked' : '') + '></label></li>';
  }
  function drawPicks() {
    var q = plain(view.querySelector('#msg-find').value).split(/\s+/).filter(Boolean), g = groups(), p = people(), wide = WF.scopeOf(role, PERM) === 'all';
    var hit = function (x) { var w = plain(x.label + ' ' + x.sub).split(/[\s-]+/); return q.every(function (t) { return w.some(function (y) { return y.indexOf(t) === 0; }); }); };
    var gs = q.length ? g.filter(hit) : wide ? g.filter(function (x) { return x.kind === 'department'; }) : g, ps = q.length ? p.filter(hit) : p, more = ps.length - FIRST;
    view.querySelector('#msg-picks').innerHTML = (gs.length ? '<h3 class="msg-sub">Groups</h3><ul class="msg-pick-list" role="list">' + gs.map(pickHTML).join('') + '</ul>' : '') +
      (ps.length ? '<h3 class="msg-sub">People</h3><ul class="msg-pick-list" role="list">' + ps.slice(0, FIRST).map(pickHTML).join('') + '</ul>' + (more > 0 ? '<p class="hint">Type a name to find ' + more + ' more.</p>' : '') : '') ||
      '<p class="hint">Nobody found. Check the spelling.</p>';
    WF.showFaces();
  }
  function drawChosen() {
    var keys = Object.keys(chosen), solo = keys.length && keys.every(function (k) { return chosen[k].kind === 'person'; });
    view.querySelector('#msg-chosen').innerHTML = keys.map(function (k) { return '<button type="button" class="bd-chip msg-chip" data-drop="' + esc(k) + '">' + esc(chosen[k].label) + ' ' + icon('x') + '<span class="sr-only">Remove</span></button>'; }).join('');
    view.querySelector('#msg-note').textContent = !keys.length ? '' : solo ? (keys.length > 1 ? 'Each person gets their own private message.' : 'Only the two of you can read this.') : 'Everyone in the group sees it and the comments.';
    view.querySelector('#msg-send').disabled = !keys.length || !body.trim();
  }
  function drawNew() {
    view.innerHTML = back() + '<div class="page-head"><h1 class="page-title" tabindex="-1">New message</h1></div>' +
      '<form class="card msg-new" id="msg-new" novalidate><div class="field"><label class="label" for="msg-find">To</label><div class="msg-chosen" id="msg-chosen" aria-live="polite"></div>' +
      '<input class="input" id="msg-find" type="search" autocomplete="off" placeholder="Search for a group or a person"></div><div class="msg-picks" id="msg-picks" tabindex="0" aria-label="Groups and people"></div>' +
      '<div class="field"><label class="label" for="msg-body">Message</label><div class="tk-field"><textarea class="textarea" id="msg-body" rows="4" maxlength="1000" placeholder="Write your message">' + esc(body) + '</textarea>' + window.EMO.button('msg-body') + '</div>' +
      '<p class="hint" id="msg-note" aria-live="polite"></p></div><button class="btn btn-primary btn-block" id="msg-send" type="submit" disabled>' + icon('send') + ' Send</button></form>';
    drawPicks(); drawChosen();
  }
  view.addEventListener('input', function (e) {
    if (e.target.id === 'msg-find') drawPicks();
    if (e.target.id === 'msg-body') { body = e.target.value; drawChosen(); }
  });
  view.addEventListener('change', function (e) {
    var k = e.target.closest('.msg-pick') && e.target.value;
    if (!k) return;
    if (e.target.checked && Object.keys(chosen).length >= MOST) { e.target.checked = false; UI.toast('Choose up to ' + MOST + ' at a time, or a whole group.'); return; }
    if (e.target.checked) chosen[k] = groups().concat(people()).filter(function (x) { return keyOf(x) === k; })[0]; else delete chosen[k];
    drawChosen();
  });
  view.addEventListener('click', function (e) {
    var d = e.target.closest('[data-drop]');
    if (d) { delete chosen[d.getAttribute('data-drop')]; drawChosen(); drawPicks(); view.querySelector('#msg-find').focus(); }
  });
  function send(x, text) {
    return TALK.ask('send_message', { p_kind: x.kind, p_to: x.id, p_body: text }, function () {
      var old = x.kind === 'person' && DEMO.messages.filter(function (m) { return m.kind === 'person' && [m.fromId, m.toId].sort().join() === [me.id, x.id].sort().join(); })[0];
      if (old) return TALK.comment('message', old.id, null, text).then(function () { return old.id; });
      var t = x.kind === 'team' && EV.team(x.id), id = 'm' + Date.now() + Math.random().toString(36).slice(2, 6);
      DEMO.messages.push({ id: id, kind: x.kind, departmentId: t ? t.department.id : x.kind === 'department' ? x.id : '', teamId: t ? x.id : '', toId: x.kind === 'person' ? x.id : '', fromId: me.id, body: text, at: new Date().toISOString() });
      return id;
    });
  }
  view.addEventListener('submit', function (e) {
    if (e.target.id !== 'msg-new') return;
    e.preventDefault();
    var btn = view.querySelector('#msg-send'), keys = Object.keys(chosen), text = body.trim(), first = '', sent = 0;
    if (btn.disabled) return;
    btn.disabled = true; btn.innerHTML = 'Sending…';
    // One after the other; each that went is ticked off, so trying again never sends twice
    keys.reduce(function (p, k) { return p.then(function () { return send(chosen[k], text).then(function (id) { first = first || id; sent++; delete chosen[k]; }); }); }, Promise.resolve())
      .then(load).then(function () {
        body = ''; go(keys.length === 1 ? { m: first } : {}, true);
        UI.toast(keys.length === 1 ? 'Message sent.' : sent + ' messages sent.');
      }).catch(function (err) { btn.innerHTML = icon('send') + ' Send'; drawChosen(); drawPicks(); UI.toast((sent ? sent + ' sent. ' : '') + err.message); });
  });

  /* ---- Start ------------------------------------------------------------------------------ */
  function draw() {
    var at = where(), heading;
    if (!list) return;
    if (at.to && canWrite) {
      var had = list.filter(function (m) { return m.kind === 'person' && other(m).id === at.to; })[0], w = people().filter(function (x) { return x.id === at.to; })[0];
      if (had) { history.replaceState(null, '', url({ m: had.id })); at = where(); }
      else if (w) { chosen = {}; chosen[keyOf(w)] = w; at.fresh = true; }
    }
    if (at.m) drawOne(at.m); else if (at.fresh && canWrite) drawNew(); else { drawList(); }
    view.querySelectorAll('.tk-field textarea').forEach(function (t) { if (t.value) TALK.fit(t); });
    WF.showFaces();
    heading = view.querySelector('h1[tabindex]'); if (heading) heading.focus({ preventScroll: true });
    if (at.to && at.fresh) view.querySelector('#msg-body').focus({ preventScroll: true });
  }
  load().then(draw).catch(function (e) {
    view.innerHTML = '<div class="page-head"><h1 class="page-title">Messages</h1></div><section class="card"><div class="empty-state" role="alert">' + icon('alert') + '<p>' + esc(e.message) + '</p></div></section>';
  });
  // New ones come in by themselves while this page is open
  if (window.MSCSave.client()) setInterval(function () {
    var at = where(), typing = document.activeElement && document.activeElement.tagName === 'TEXTAREA';
    if (document.hidden || !list || at.fresh || at.to || document.querySelector('dialog[open]')) return;
    var before = JSON.stringify(at.m ? one(at.m) : list), m;
    load().then(function () {
      m = at.m && one(at.m);
      if (JSON.stringify(at.m ? m : list) === before || where().m !== at.m) return;
      if (m && m.kind === 'person') { redrawPair(at.m).then(WF.showFaces); TALK.ask('read_message', { p_id: at.m }).catch(function () {}); }
      else if (!typing) draw();
    }).catch(function () {});
  }, EVERY);
})();
