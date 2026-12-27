/* ==========================================================================
   MSC Workforce — Birthdays (birthdays.html), Step 3.3
   Today, the next 7 days, and any month, from window.BD (birthdays.js).
   Everyone signed in as a worker sees the same church-wide list; it only
   holds every active worker (the church celebrates everyone, 27 Dec 2026).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, BD = window.BD;
  if (!M || !BD || M.denied) return;
  var icon = window.icon, w = M.worker || {};
  var t = BD.today();

  function fill(el, list, empty, opts) { el.innerHTML = BD.listHTML(list, empty, opts); }

  // Happy birthday to me
  var greet = BD.greetingHTML(w.preferredName || w.firstName);
  if (greet) { var g = document.getElementById('bd-greeting'); g.innerHTML = greet; g.hidden = false; }

  fill(document.getElementById('bd-today'), BD.within(0, 0), 'No birthdays today.');
  fill(document.getElementById('bd-week'), BD.within(1, 7), 'No birthdays in the next 7 days.');

  var pick = document.getElementById('bd-month-pick');
  var monthList = document.getElementById('bd-month');
  var monthCount = document.getElementById('bd-month-count');
  pick.innerHTML = BD.MONTHS.map(function (m, i) {
    return '<option value="' + (i + 1) + '"' + (i + 1 === t.m ? ' selected' : '') + '>' + m + '</option>';
  }).join('');
  function showMonth() {
    var m = +pick.value, list = BD.inMonth(m);
    monthCount.textContent = list.length + (list.length === 1 ? ' birthday' : ' birthdays') + ' in ' + BD.MONTHS[m - 1];
    fill(monthList, list, 'No birthdays in ' + BD.MONTHS[m - 1] + '.', { dateOnly: true });
  }
  pick.addEventListener('change', showMonth);
  showMonth();
})();
