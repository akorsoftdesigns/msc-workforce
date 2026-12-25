/* ==========================================================================
   MSC Workforce — Birthdays (birthdays.html), Step 3.3
   Today, the next 7 days, and any month, from window.BD (birthdays.js).
   Everyone signed in as a worker sees the same church-wide list; it only
   holds workers who said yes to "Celebrate my birthday".
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, BD = window.BD;
  if (!M || !BD || M.denied) return;
  var icon = window.icon, w = M.worker || {};
  var t = BD.today();

  function fill(el, list, empty, opts) { el.innerHTML = BD.listHTML(list, empty, opts); }

  // Am I shown? Where to change it
  var mine = BD.mine();
  var meEl = document.getElementById('bd-me');
  meEl.innerHTML = icon('help') + '<span>' + (mine
    ? 'You’re shown here, because you chose “Celebrate my birthday”.'
    : 'You’re not shown here. To share your birthday (day and month only), turn on “Celebrate my birthday”.') +
    ' <a href="profile.html#privacy" data-module="profile">Change this on My Profile</a>.</span>';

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
