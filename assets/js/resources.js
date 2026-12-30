/* ==========================================================================
   MSC Workforce — department resources and SOPs (Step 3.6), window.RS
   Written guides kept in the app, and links to documents kept elsewhere
   (no file uploads). Each item is for the whole department or its leaders
   only; every save keeps a full copy (the history).
   Who may (APP.permissions in config.js; the database applies the same):
     edit        manageResources: Directorate any department, department
                 heads and assistants their own
     read        the department's members (items for everyone); its leaders
                 (readLeaderResources: also team leaders of a team in it)
                 read leaders-only items too; editors also see archived ones
   Connected: RS.call() asks the database (department_resources,
   save_resource, archive_resource, resource_history). Demo: the same answers
   are worked out here from DEMO.resources; changes last until reload.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, WF = window.WF, M = window.MSCW;
  if (!WF || !M) return;
  DEMO.resources = DEMO.resources || [];

  function client() { return window.MSCSave && window.MSCSave.client(); }
  function noWorker() { return ((APP.meetingNotes || {}).noWorkerRoles || []).indexOf(M.role) !== -1; }
  function need(ok, message) { if (!ok) throw new Error(message); }
  function me() { return DEMO.currentWorker || {}; }
  /** Demo: does this role's permission reach this department? ('team' = a team in it, the demo leader's own department) */
  function reaches(perm, deptId) {
    var sc = WF.scopeOf(M.role, perm);
    if (sc === 'all') return true;
    return (sc === 'dept' || sc === 'team') && !!deptId && deptId === (me().leads || me().departmentId);
  }
  function canManage(deptId) { return reaches('manageResources', deptId); }
  function isLeader(deptId) { return reaches('readLeaderResources', deptId); }
  function isMember(deptId) {
    if (noWorker()) return false;
    var w = me();
    return w.departmentId === deptId || (w.secondaryDepartments || []).indexOf(deptId) !== -1;
  }
  function canRead(r) {
    return canManage(r.departmentId) || (!r.archived && (isLeader(r.departmentId) || (r.audience === 'all' && isMember(r.departmentId))));
  }
  function byId(id) { return DEMO.resources.filter(function (r) { return r.id === id; })[0] || null; }
  function myName() { return noWorker() ? '' : WF.displayName(me()); }
  function keep(r, change) {
    r.versions = r.versions || [];
    r.versions.push({ version: r.version, change: change, title: r.title, kind: r.kind, body: r.body, url: r.url, audience: r.audience,
      by: myName(), at: r.updatedAt });
  }
  function checked(p) {
    var t = String(p.title || '').trim(), k = p.kind, b = String(p.body || '').trim(), u = String(p.url || '').trim(), a = p.audience || 'all';
    need(t.length >= 3 && t.length <= 120, 'Give it a title of 3 to 120 characters.');
    need(k === 'guide' || k === 'link', 'Choose a written guide or a link.');
    need(a === 'all' || a === 'leaders', 'Choose who can see it.');
    if (k === 'guide') { need(b.length >= 10 && b.length <= 20000, 'Write the guide in 10 to 20,000 characters.'); u = ''; }
    else {
      need(/^https:\/\/\S+$/.test(u) && u.length <= 500, 'Give a full link starting with https:// (up to 500 characters).');
      need(b.length <= 500, 'Keep the description to 500 characters.');
    }
    return { title: t, kind: k, body: b, url: u, audience: a };
  }
  var seq = 0;

  var demo = {
    department_resources: function (a) {
      var only = a.p_department || null;
      var depts = (DEMO.departments || []).filter(function (d) {
        return d.active !== false && (!only || d.id === only) && (isMember(d.id) || isLeader(d.id) || canManage(d.id));
      }).map(function (d) { return { id: d.id, name: d.name, canManage: canManage(d.id), leader: isLeader(d.id) }; })
        .sort(function (x, y) { return x.name.localeCompare(y.name); });
      var items = DEMO.resources.filter(function (r) { return (!only || r.departmentId === only) && canRead(r); })
        .map(function (r) {
          var last = (r.versions || [])[(r.versions || []).length - 1] || {};
          return { id: r.id, departmentId: r.departmentId, title: r.title, kind: r.kind, body: r.body, url: r.url, audience: r.audience,
            archived: !!r.archived, version: r.version, updatedAt: r.updatedAt, updatedBy: last.by || '' };
        }).sort(function (x, y) { return (x.archived - y.archived) || x.title.toLowerCase().localeCompare(y.title.toLowerCase()); });
      return { departments: noWorker() && WF.scopeOf(M.role, 'manageResources') !== 'all' ? [] : depts, resources: items };
    },
    save_resource: function (a) {
      var p = a.p || {}, now = new Date().toISOString(), r;
      if (a.p_id) {
        r = byId(a.p_id);
        need(r && canManage(r.departmentId), 'You can’t change this resource.');
        need(!r.archived, 'Bring this resource back before changing it.');
        var v = checked(p);
        if (v.title === r.title && v.kind === r.kind && v.body === r.body && v.url === r.url && v.audience === r.audience) return r.id;
        Object.assign(r, v, { version: r.version + 1, updatedAt: now });
        keep(r, 'edited');
        return r.id;
      }
      need(p.departmentId && (DEMO.departments || []).some(function (d) { return d.id === p.departmentId && d.active !== false; }), 'Choose a department.');
      need(canManage(p.departmentId), 'You can’t add resources for this department.');
      seq += 1;
      r = Object.assign({ id: 'res' + Date.now().toString(36) + seq, departmentId: p.departmentId, archived: false, version: 1, updatedAt: now, versions: [] }, checked(p));
      keep(r, 'created');
      DEMO.resources.push(r);
      return r.id;
    },
    archive_resource: function (a) {
      var r = byId(a.p_id);
      need(r && canManage(r.departmentId), 'You can’t change this resource.');
      need(!r.archived === !!a.p_archive, a.p_archive ? 'This resource is already archived.' : 'This resource isn’t archived.');
      r.archived = !!a.p_archive; r.version += 1; r.updatedAt = new Date().toISOString();
      keep(r, a.p_archive ? 'archived' : 'restored');
    },
    resource_history: function (a) {
      var r = byId(a.p_id);
      need(r && canManage(r.departmentId), 'Only this department’s editors can see the history.');
      return (r.versions || []).slice().reverse();
    }
  };

  /** Ask the database (connected) or the demo: a Promise, rejected with a plain-English Error */
  function call(name, args) {
    var db = client();
    if (!db) {
      try { return Promise.resolve(demo[name](args || {})); } catch (err) { return Promise.reject(err); }
    }
    return db.rpc(name, args || {}).then(function (r) {
      if (r.error) throw new Error(r.error.message || 'That didn’t work. Please try again.');
      return r.data;
    });
  }

  /** Text with its line breaks and blank-line paragraphs kept (escaped) */
  function textHTML(text) {
    return String(text || '').split(/\n\s*\n/).map(function (p) {
      return '<p>' + M.esc(p.trim()).split('\n').join('<br>') + '</p>';
    }).join('');
  }
  /** "example.org" from a link, to show where it goes */
  function host(url) { try { return new URL(url).host; } catch (e) { return ''; } }

  window.RS = { call: call, textHTML: textHTML, host: host, noWorker: noWorker };
})();
