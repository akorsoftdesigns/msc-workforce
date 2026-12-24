/* ==========================================================================
   MSC Workforce — My Profile (profile.html)
   Fills each <dd data-profile="…"> and <dd data-consent="…"> from the
   worker's record. Read only for now; editing arrives with sign-in (1.7).
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW;
  if (!M) return;
  var w = M.worker;
  var info = M.info;

  var values = {
    title: w.title,
    name: [w.firstName, w.middleName, w.lastName].filter(Boolean).join(' '),
    preferredName: w.preferredName,
    birthday: info.birthday,
    email: w.email,
    phone: w.phone,
    address: [w.address, w.city, w.state, w.zip, w.country].filter(Boolean).join(', '),
    regNo: info.regNo,
    department: w.department,
    team: w.team,
    secondaryDepartments: info.secondaryDepartments.join(', '),
    ministries: (w.ministries || []).join(', '),
    profession: w.profession,
    responsibilities: w.responsibilities,
    approvedOn: info.status === 'active' ? info.approvedOn : 'Awaiting approval'
  };

  document.querySelectorAll('[data-profile]').forEach(function (el) {
    var value = values[el.getAttribute('data-profile')];
    el.textContent = value || 'Not given';
    el.classList.toggle('is-empty', !value);
  });

  // Privacy choices: words and an icon, so the meaning never relies on colour
  var consents = w.consents || {};
  document.querySelectorAll('[data-consent]').forEach(function (el) {
    var yes = !!consents[el.getAttribute('data-consent')];
    el.innerHTML = '<span class="consent-value' + (yes ? ' is-yes' : '') + '">' +
      window.icon(yes ? 'check' : 'x') + (yes ? 'Yes' : 'No') + '</span>';
  });

  // Coming from "My Departments": move focus to the "Where I serve" section
  if (location.hash === '#service') {
    var section = document.getElementById('service');
    if (section) section.focus();
  }
})();
