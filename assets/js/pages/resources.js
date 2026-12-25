/* ==========================================================================
   MSC Workforce — Resources and SOPs (resources.html), Step 3.6
   One card per department the person belongs to or leads. Each item is a
   written guide (opens in place) or a link to a document kept elsewhere
   (opens in a new tab). "Leaders only" items show only to the department's
   leaders. Editors (APP.permissions.manageResources) add, edit, archive,
   bring back and see each item's history.
   resources.html#res-<id> opens that item (for links shared between workers).
   Every change goes through RS.call (resources.js): the database checks it
   in the live app; the demo applies the same rules in memory.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, RS = window.RS, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !RS || !UI || M.denied) return;
  var APP = window.APP, esc = M.esc, icon = window.icon, T = APP.resources || {};
  var $ = function (id) { return document.getElementById(id); };
  var data = { departments: [], resources: [] }, opened = {};
  var note = function () { return (Save && Save.note) || ''; };
  var dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: APP.timeZone || undefined });
  function when(iso) { return iso ? dateFmt.format(new Date(iso)) : ''; }

  function problem(text) { $('rs-problem').hidden = !text; $('rs-problem').textContent = text || ''; }
  function refocus(act, fallback) {
    setTimeout(function () {
      var el = act && document.querySelector('[data-act="' + act + '"]');
      (el || $(fallback) || $('main')).focus();
    }, 60);   // after the dialog's own 'close' event, which some browsers deliver a little late
  }
  function byId(id) { return data.resources.filter(function (r) { return r.id === id; })[0]; }
  function dept(id) { return data.departments.filter(function (d) { return d.id === id; })[0] || {}; }

  /* ---- Drawing -------------------------------------------------------------- */
  function itemHTML(r, canManage) {
    var sr = '<span class="sr-only">: ' + esc(r.title) + '</span>';
    var pills = (r.audience === 'leaders' ? ' <span class="status-pill status-pending">' + icon('lock') + ' ' + esc(T.audiences.leaders) + '</span>' : '') +
      (r.archived ? ' <span class="status-pill">Archived</span>' : '');
    var meta = '<span class="unit-row-meta">Updated ' + esc(when(r.updatedAt)) + (r.updatedBy ? ' by ' + esc(r.updatedBy) : '') + '</span>';
    var actions = canManage ? '<div class="row-actions rs-actions">' +
      (r.archived ? '' : '<button class="btn btn-outline btn-sm" type="button" data-act="edit|' + esc(r.id) + '">' + icon('pencil') + ' Edit' + sr + '</button>') +
      '<button class="btn btn-outline btn-sm" type="button" data-act="history|' + esc(r.id) + '">' + icon('clock') + ' History' + sr + '</button>' +
      '<button class="btn btn-outline btn-sm" type="button" data-act="' + (r.archived ? 'restore' : 'archive') + '|' + esc(r.id) + '">' +
        icon(r.archived ? 'repeat' : 'x') + ' ' + (r.archived ? 'Bring back' : 'Archive') + sr + '</button></div>' : '';
    if (r.kind === 'link') {
      return '<li class="rs-item' + (r.archived ? ' is-archived' : '') + '" id="res-' + esc(r.id) + '" tabindex="-1">' +
        '<div class="rs-item-head">' + icon('external') +
          '<a class="rs-title" href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.title) +
          '<span class="sr-only"> (link to ' + esc(RS.host(r.url) || 'another site') + ', opens in a new tab)</span></a>' + pills + '</div>' +
        (r.body ? '<p class="rs-desc">' + esc(r.body) + '</p>' : '') +
        '<span class="unit-row-meta rs-host">' + esc(RS.host(r.url)) + '</span>' + meta + actions + '</li>';
    }
    return '<li class="rs-item' + (r.archived ? ' is-archived' : '') + '" id="res-' + esc(r.id) + '" tabindex="-1">' +
      '<details class="rs-guide" data-id="' + esc(r.id) + '"' + (opened[r.id] ? ' open' : '') + '>' +
        '<summary><span class="rs-item-head">' + icon('book') + '<span class="rs-title">' + esc(r.title) + '</span>' + pills + '</span></summary>' +
        '<div class="mn-text rs-body">' + RS.textHTML(r.body) + '</div>' +
      '</details>' + meta + actions + '</li>';
  }
  function matches(r, q) {
    return !q || r.title.toLowerCase().indexOf(q) !== -1 || (r.body || '').toLowerCase().indexOf(q) !== -1;
  }
  function draw() {
    var only = $('rs-dept').value, q = $('rs-search').value.trim().toLowerCase(), showArchived = $('rs-archived').checked;
    var shown = 0;
    var cards = data.departments.filter(function (d) { return !only || d.id === only; }).map(function (d) {
      var items = data.resources.filter(function (r) {
        return r.departmentId === d.id && (showArchived || !r.archived) && matches(r, q);
      });
      shown += items.length;
      var empty = q ? 'Nothing here matches your search.'
        : d.canManage ? 'No resources yet. Choose “Add resource” to write a guide or add a link.' : 'This department hasn’t added any resources yet.';
      return '<section class="card page-section" aria-labelledby="rs-d-' + esc(d.id) + '">' +
        '<div class="card-head"><h2 class="card-title" id="rs-d-' + esc(d.id) + '" tabindex="-1">' + esc(d.name) + '</h2>' +
          (d.canManage ? '<button class="btn btn-primary btn-sm" type="button" data-act="add|' + esc(d.id) + '">' + icon('plus') +
            ' Add resource<span class="sr-only"> for ' + esc(d.name) + '</span></button>' : '') + '</div>' +
        (items.length ? '<ul class="rs-list" role="list">' + items.map(function (r) { return itemHTML(r, d.canManage); }).join('') + '</ul>'
          : '<p class="empty-state">' + icon('book') + ' ' + esc(empty) + '</p>') +
        '</section>';
    });
    $('rs-departments').innerHTML = cards.length ? cards.join('')
      : '<section class="card page-section"><p class="empty-state">' + icon('book') + ' ' +
        (RS.noWorker() ? 'Resources belong to departments. Your account isn’t linked to a worker record, so there are none to show.'
          : 'You’re not in a department yet, so there are no resources to show.') + '</p></section>';
    $('rs-count').textContent = data.departments.length ? shown + (shown === 1 ? ' resource' : ' resources') + (q ? (shown === 1 ? ' matches' : ' match') + ' your search.' : '.') : '';
  }
  function load() {
    problem('');
    return RS.call('department_resources', { p_department: null }).then(function (d) {
      data = d || { departments: [], resources: [] };
      var choice = $('rs-dept').value;
      $('rs-toolbar').hidden = !data.departments.length;
      $('rs-dept-field').hidden = data.departments.length < 2;
      $('rs-dept').innerHTML = '<option value="">All my departments</option>' + data.departments.map(function (x) {
        return '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>';
      }).join('');
      $('rs-dept').value = data.departments.some(function (x) { return x.id === choice; }) ? choice : '';
      $('rs-archived-field').hidden = !data.departments.some(function (x) { return x.canManage; });
      draw();
    }, function (err) { problem(err.message); });
  }

  /* ---- Changes -------------------------------------------------------------- */
  function edit(r, deptId) {
    var d = dept(r ? r.departmentId : deptId);
    UI.openForm({
      title: r ? 'Edit resource' : 'Add resource',
      intro: (r ? '' : 'For ' + d.name + '. ') + 'A written guide is kept here in the app. A link points to a document kept elsewhere, such as the church’s shared drive. Every change is kept in the history.',
      submitLabel: r ? 'Save changes' : 'Add resource',
      fields: [
        { name: 'title', label: 'Title', type: 'text', required: true, maxlength: 120, value: r ? r.title : '',
          hint: 'For example “How we usher the first service”.' },
        { name: 'kind', label: 'Type', type: 'select', required: true, value: r ? r.kind : 'guide',
          options: Object.keys(T.kinds).map(function (k) { return { value: k, label: T.kinds[k] }; }) },
        { name: 'url', label: 'Link (for a link only)', type: 'url', maxlength: 500, value: r ? r.url : '',
          hint: 'The full address, starting with https://' },
        { name: 'body', label: 'Guide text, or a short description of the link', type: 'textarea', maxlength: 20000, value: r ? r.body : '',
          hint: 'A guide needs at least 10 characters; leave a blank line between paragraphs. A link’s description is up to 500 characters.' },
        { name: 'audience', label: 'Who can see it', type: 'select', required: true, value: r ? r.audience : 'all',
          options: Object.keys(T.audiences).map(function (k) { return { value: k, label: T.audiences[k] }; }),
          hint: 'Leaders only: the department’s heads and team leaders, and the Directorate.' }
      ],
      validate: function (v) {
        var err = {}, title = v.title.trim(), body = v.body.trim(), url = v.url.trim();
        if (title.length < 3) err.title = 'Give it a title of 3 to 120 characters.';
        if (v.kind === 'guide' && body.length < 10) err.body = 'Write the guide in 10 to 20,000 characters.';
        if (v.kind === 'link' && !/^https:\/\/\S+$/.test(url)) err.url = 'Give a full link starting with https://';
        if (v.kind === 'link' && body.length > 500) err.body = 'Keep the description to 500 characters.';
        return err;
      },
      onSave: function (v) {
        return RS.call('save_resource', { p_id: r ? r.id : null, p: { departmentId: d.id, title: v.title, kind: v.kind,
          body: v.body, url: v.kind === 'link' ? v.url : '', audience: v.audience } }).then(function (id) {
          return load().then(function () { refocus('edit|' + id, 'rs-d-' + d.id); UI.toast((r ? 'Saved' : 'Added') + note() + '.'); });
        });
      }
    });
  }
  function archive(r, yes) {
    UI.confirm({
      title: (yes ? 'Archive ' : 'Bring back ') + r.title + '?',
      message: yes ? 'Workers won’t see it any more. Editors can still see it under “Show archived” and bring it back.'
        : 'It will show again to ' + (r.audience === 'leaders' ? 'the department’s leaders.' : 'everyone in the department.'),
      confirmLabel: yes ? 'Archive' : 'Bring back',
      onConfirm: function () {
        return RS.call('archive_resource', { p_id: r.id, p_archive: yes }).then(function () {
          return load().then(function () {
            refocus((yes ? 'restore|' : 'archive|') + r.id, 'rs-d-' + r.departmentId);
            UI.toast((yes ? 'Archived' : 'Brought back') + note() + '.');
          });
        });
      }
    });
  }
  function history(r) {
    RS.call('resource_history', { p_id: r.id }).then(function (list) {
      list = list || [];
      var html = '<ol class="rs-history" role="list">' + list.map(function (v, i) {
        var before = list[i + 1], changed = [];
        if (before) {
          if (v.title !== before.title) changed.push('title');
          if (v.kind !== before.kind) changed.push('type');
          if (v.body !== before.body) changed.push(v.kind === 'link' ? 'description' : 'text');
          if (v.url !== before.url) changed.push('link');
          if (v.audience !== before.audience) changed.push('who can see it (now ' + T.audiences[v.audience].toLowerCase() + ')');
        }
        return '<li class="rs-version"><p class="rs-version-head"><strong>Version ' + esc(String(v.version)) + ' · ' + esc(T.changes[v.change] || v.change) + '</strong></p>' +
          '<p class="unit-row-meta">' + esc(when(v.at)) + (v.by ? ' by ' + esc(v.by) : '') + (changed.length ? ' · changed the ' + esc(changed.join(', ')) : '') + '</p>' +
          (v.change === 'created' || v.change === 'edited'
            ? '<details class="rs-old"><summary>See this version</summary><p class="rs-old-title">' + esc(v.title) + ' · ' + esc(T.kinds[v.kind]) + ' · ' + esc(T.audiences[v.audience]) + '</p>' +
              (v.url ? '<p class="rs-desc">' + esc(v.url) + '</p>' : '') + '<div class="mn-text">' + RS.textHTML(v.body) + '</div></details>' : '') +
          '</li>';
      }).join('') + '</ol>';
      UI.show({ title: 'History: ' + r.title, intro: 'Every saved version, newest first. Only this department’s editors can see this.', html: html,
        onClose: function () { refocus('history|' + r.id, 'rs-d-' + r.departmentId); } });
    }, function (err) { UI.toast(err.message); });
  }

  /* ---- Start ------------------------------------------------------------------ */
  $('rs-departments').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    var p = b.getAttribute('data-act').split('|'), r = byId(p[1]);
    if (p[0] === 'add') edit(null, p[1]);
    else if (r && p[0] === 'edit') edit(r);
    else if (r && p[0] === 'history') history(r);
    else if (r && (p[0] === 'archive' || p[0] === 'restore')) archive(r, p[0] === 'archive');
  });
  // Remember which guides are open, so a redraw after a change keeps them open
  $('rs-departments').addEventListener('toggle', function (ev) {
    var d = ev.target;
    if (d.classList && d.classList.contains('rs-guide')) opened[d.getAttribute('data-id')] = d.open;
  }, true);
  $('rs-dept').addEventListener('change', draw);
  $('rs-search').addEventListener('input', draw);
  $('rs-archived').addEventListener('change', draw);

  load().then(function () {
    var m = /^#res-(.+)$/.exec(location.hash);
    var el = m && document.getElementById('res-' + decodeURIComponent(m[1]));
    if (!el) return;
    var g = el.querySelector('details');
    if (g) { g.open = true; opened[g.getAttribute('data-id')] = true; }
    el.scrollIntoView({ block: 'start' });
    el.focus();
  });
})();
