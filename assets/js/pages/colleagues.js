/* ==========================================================================
   MSC Workforce — My Colleagues (colleagues.html)
   Active workers in the signed-in worker's own departments, leaders first.
   Connected: the database action my_colleagues returns names, accepted photos,
   teams and positions only, so no contact or private details ever arrive here.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, WF = window.WF;
  if (!M || !WF || M.denied) return;
  var APP = window.APP, DEMO = window.DEMO, me = DEMO.currentWorker || {};
  var esc = M.esc, icon = window.icon, box = document.getElementById('groups'), find = document.getElementById('find');
  var mine = [me.departmentId].concat(me.secondaryDepartments || []).filter(Boolean);
  var people = [];

  function positionName(key) { return ((APP.positions || []).filter(function (p) { return p.key === key; })[0] || {}).label || ''; }

  /** Demo: the same few details, from the made-up workers */
  function demoPeople() {
    return WF.officialWorkers().filter(function (w) { return w.id !== me.id; }).map(function (w) {
      var places = mine.filter(function (d) { return w.departmentId === d || (w.secondaryDepartments || []).indexOf(d) !== -1; }).map(function (id) {
        var d = WF.department(id), key = Object.keys(d.leaders || {}).filter(function (k) { return d.leaders[k] === w.id; })[0] || '';
        return { departmentId: id, position: key, team: w.departmentId === id ? w.team || '' : '', leadsTeam: (d.teams || []).some(function (t) { return t.leaderId === w.id; }) };
      });
      return { id: w.id, title: w.title, firstName: w.firstName, lastName: w.lastName, photo: w.photo, places: places };
    }).filter(function (w) { return w.places.length; });
  }
  function load() {
    var db = window.MSCSave && window.MSCSave.client();
    if (!db) return Promise.resolve(demoPeople());
    return db.rpc('my_colleagues').then(function (r) {
      if (r.error) throw r.error;
      return (r.data || []).map(function (x) {
        return { id: x.id, title: x.title, firstName: x.first_name, lastName: x.last_name, photoPath: x.photo_path, places: x.places || [] };
      });
    });
  }

  function render() {
    var q = find.value.trim().toLowerCase();
    var html = mine.map(function (id) {
      var order = (APP.positions || []).map(function (p) { return p.key; });
      var list = people.map(function (w) { return { w: w, at: w.places.filter(function (p) { return p.departmentId === id; })[0] }; })
        .filter(function (x) { return x.at && (!q || (WF.displayName(x.w) + ' ' + x.at.team).toLowerCase().indexOf(q) !== -1); });
      var rank = function (x) { var i = order.indexOf(x.at.position); return i !== -1 ? i : x.at.leadsTeam ? 8 : 9; };
      list.sort(function (a, b) { return rank(a) - rank(b) || a.w.firstName.localeCompare(b.w.firstName); });
      if (!list.length && q) return '';
      return '<section class="page-section" aria-labelledby="c-' + esc(id) + '"><h2 class="card-title" id="c-' + esc(id) + '">' + esc((WF.department(id) || {}).name || '') +
        ' <span class="card-title-sub">' + list.length + (list.length === 1 ? ' person' : ' people') + '</span></h2>' +
        (list.length ? '<ul class="people" role="list">' + list.map(function (x) {
          var role = positionName(x.at.position) || (x.at.leadsTeam ? 'Team leader' : '');
          var shown = { id: x.w.id, title: x.w.title, firstName: x.w.firstName, lastName: x.w.lastName, photo: x.w.photo, photoPath: x.w.photoPath, departmentId: id, team: x.at.team };
          return '<li class="people-card">' + WF.face(shown) + '<span class="people-name">' + esc(WF.displayName(x.w)) + '</span>' +
            (x.at.team ? '<span class="people-sub">' + esc(x.at.team) + '</span>' : '') + (role ? '<span class="people-role">' + esc(role) + '</span>' : '') + '</li>';
        }).join('') + '</ul>' : '<p class="hint">Nobody else here yet.</p>') + '</section>';
    }).join('');
    box.innerHTML = html || '<div class="card empty-state page-section">' + icon('users') + '<p>' + (q ? 'Nobody by that name.' : 'Your department’s people will show here.') + '</p></div>';
    WF.showFaces();
  }

  load().then(function (list) {
    people = list;
    document.getElementById('find-field').hidden = people.length < 9;
    find.addEventListener('input', render);
    render();
  }).catch(function () {
    box.innerHTML = '<div class="card empty-state page-section" role="alert">' + icon('alert') + '<p>We couldn’t load your colleagues. Check your internet and open this page again.</p></div>';
  });
})();
