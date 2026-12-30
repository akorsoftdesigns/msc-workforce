/* ==========================================================================
   MSC Workforce — counting rules and lookups (one place for all figures)
   Every number on the Departments, Teams and Ministries screens (and later
   the dashboard) comes from these functions, never typed in by hand.

   COUNTING RULES (v2.1 plan, section 5)
   - Official figures count only workers whose registration is approved AND
     whose status is active. Pending, on leave, suspended etc. are left out.
   - Merged duplicate records (marked mergedInto) are never counted.
   - A worker counts ONCE as a unique worker, however many departments they
     serve in. Each department counts its primary and secondary members
     separately; their sum is "memberships", never "unique workers".
   In the live app the database runs the same rules.
   Load after demo-data.js.
   ========================================================================== */
(function () {
  'use strict';
  var DEMO = window.DEMO || {};
  var APP = window.APP;

  /** Every worker record: the signed-in demo worker plus the others. */
  function allWorkers() {
    return [DEMO.currentWorker].concat(DEMO.workers || []).filter(Boolean);
  }
  /** Approved and active: the only workers in official figures. A record that
      was merged into another (Duplicate Records) is kept but never counted. */
  function isOfficial(w) { return w.registration === 'approved' && w.status === 'active' && !w.mergedInto; }
  function officialWorkers() { return allWorkers().filter(isOfficial); }

  function byId(id) {
    return allWorkers().filter(function (w) { return w.id === id; })[0] || null;
  }
  function department(id) {
    return (DEMO.departments || []).filter(function (d) { return d.id === id; })[0] || null;
  }
  function displayName(w) {
    return w ? [w.title, w.firstName, w.lastName].filter(Boolean).join(' ') : '';
  }

  /** A worker's face for lists: their photo, or their initials until it arrives.
      Call showFaces() after putting the list on the page. */
  function face(w, size) {
    var letters = ((w.firstName || '?').charAt(0) + (w.lastName || '').charAt(0)).toUpperCase();
    return '<span class="avatar' + (size ? ' ' + size : '') + '" aria-hidden="true" data-face="' + String(w.id).replace(/"/g, '') + '">' + letters.replace(/[&<>"]/g, '') + '</span>';
  }
  /** Fills in the photos. Connected, the database only gives them to people who may
      see them (the Directorate, or the worker's own); anyone else keeps seeing initials. */
  function showFaces() {
    var wanted = {};
    document.querySelectorAll('[data-face]').forEach(function (el) {
      var w = byId(el.getAttribute('data-face'));
      if (!w || w.photoStatus === 'removed') return;
      if (w.photo || w.photoLink) paintFace(el, w.photo || w.photoLink);
      else if (w.photoPath) wanted[w.photoPath] = w;
    });
    var db = window.MSCSave && window.MSCSave.client(), paths = Object.keys(wanted);
    if (!db || !paths.length) return;
    db.storage.from('worker-photos').createSignedUrls(paths, 3600).then(function (r) {
      (r.data || []).forEach(function (x) { if (x.signedUrl && wanted[x.path]) wanted[x.path].photoLink = x.signedUrl; });
      document.querySelectorAll('[data-face]').forEach(function (el) {
        var w = byId(el.getAttribute('data-face'));
        if (w && w.photoLink) paintFace(el, w.photoLink);
      });
    }).catch(function () {});                  // no pictures: the initials stay
  }
  function paintFace(el, src) {
    if (el.querySelector('img')) return;
    var letters = el.textContent, img = new Image();
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    img.onerror = function () { el.textContent = letters; };
    img.src = src;
    el.textContent = '';
    el.appendChild(img);
  }

  /** Members of one department, split into primary and secondary. */
  function departmentMembers(deptId) {
    var primary = [], secondary = [];
    officialWorkers().forEach(function (w) {
      if (w.departmentId === deptId) primary.push(w);
      else if ((w.secondaryDepartments || []).indexOf(deptId) !== -1) secondary.push(w);
    });
    return { primary: primary, secondary: secondary, unique: primary.concat(secondary) };
  }

  /** Members of a team (teams belong to the worker's primary department). */
  function teamMembers(deptId, teamName) {
    return officialWorkers().filter(function (w) { return w.departmentId === deptId && w.team === teamName; });
  }

  function ministryMembers(name) {
    return officialWorkers().filter(function (w) { return (w.ministries || []).indexOf(name) !== -1; });
  }

  /** Leadership positions of a department: [{ position, worker|null }]. */
  function leadership(dept) {
    return (APP.positions || []).map(function (p) {
      var id = dept.leaders && dept.leaders[p.key];
      return { position: p, worker: id ? byId(id) : null };
    });
  }

  /** Church-wide summary, used for the figures at the top of Departments. */
  function summary() {
    var depts = DEMO.departments || [];
    var active = depts.filter(function (d) { return d.active !== false; });
    var official = officialWorkers();
    var primaryTotal = 0, secondaryTotal = 0, vacancies = 0, teams = 0, teamsNoLeader = 0;
    active.forEach(function (d) {
      var m = departmentMembers(d.id);
      primaryTotal += m.primary.length;
      secondaryTotal += m.secondary.length;
      vacancies += leadership(d).filter(function (l) { return !l.worker; }).length;
      d.teams.forEach(function (t) {
        if (t.active === false) return;
        teams++;
        if (!t.leaderId) teamsNoLeader++;
      });
    });
    return {
      departments: depts.length,
      activeDepartments: active.length,
      uniqueWorkers: official.length,
      primaryMemberships: primaryTotal,
      secondaryMemberships: secondaryTotal,
      totalMemberships: primaryTotal + secondaryTotal,
      multiDepartment: official.filter(function (w) { return (w.secondaryDepartments || []).length > 0; }).length,
      leadershipVacancies: vacancies,
      activeTeams: teams,
      teamsWithoutLeader: teamsNoLeader
    };
  }

  /* ---- What the current demo role may see and change -------------------- */
  /** Departments this role can see: all (Directorate) or their own. */
  function scopeDepartments(role) {
    var depts = DEMO.departments || [];
    if (role === 'directorate' || role === 'it_admin') return depts;
    var own = DEMO.currentWorker && DEMO.currentWorker.departmentId;
    return depts.filter(function (d) { return d.id === own; });
  }
  function can(role, action, deptId) {
    var rule = (APP.permissions || {})[action];
    if (!rule) return false;
    if (Array.isArray(rule)) return rule.indexOf(role) !== -1;
    var scope = rule[role];
    if (scope === 'all') return true;
    if (scope === 'own') return deptId === (DEMO.currentWorker && DEMO.currentWorker.departmentId);
    return false;
  }

  /** How far a permission reaches for a role: 'all', 'dept', 'team' or null. */
  function scopeOf(role, action) {
    var rule = (APP.permissions || {})[action];
    if (!rule) return null;
    if (Array.isArray(rule)) return rule.indexOf(role) !== -1 ? 'all' : null;
    return rule[role] || null;
  }
  /** Does this permission cover this worker? 'dept' = the signed-in leader's
      department (primary or secondary members); 'team' = their own team. */
  function covers(role, action, w) {
    var scope = scopeOf(role, action), me = DEMO.currentWorker || {};
    if (scope === 'all') return true;
    if (scope === 'dept') return w.departmentId === me.departmentId || (w.secondaryDepartments || []).indexOf(me.departmentId) !== -1;
    if (scope === 'team') return !!me.team && w.departmentId === me.departmentId && w.team === me.team;
    return false;
  }

  window.WF = {
    scopeOf: scopeOf,
    covers: covers,
    allWorkers: allWorkers,
    officialWorkers: officialWorkers,
    isOfficial: isOfficial,
    byId: byId,
    department: department,
    displayName: displayName,
    face: face,
    showFaces: showFaces,
    departmentMembers: departmentMembers,
    teamMembers: teamMembers,
    ministryMembers: ministryMembers,
    leadership: leadership,
    summary: summary,
    scopeDepartments: scopeDepartments,
    can: can
  };
})();
