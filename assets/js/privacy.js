/* ==========================================================================
   MSC Workforce — the privacy notice (1 Jan 2027), window.PRIVACY
   The words are here once. They show on privacy.html (Settings, My Profile,
   Help) and in a panel on the registration page, before someone agrees.
   Change the words in PARTS; **bold** makes words bold. Change UPDATED too.
   Keep it true: if the app starts to collect or show something else, or the
   companies below change (for example at launch), change it here as well.
   ========================================================================== */
(function () {
  'use strict';

  var UPDATED = 'January 1, 2027';
  var INTRO = 'We keep only what we need to organize our workers and stay in touch with you.';

  // [icon, question, [lines]]
  var PARTS = [
    ['clipboard', 'What do you keep about me?', [
      '**About you:** your name, title, photo, date of birth, whether you’re male or female, and your marital status if you tell us.',
      '**How to reach you:** your phone number, email and home address.',
      '**Your service:** your department, team, position, training, ID number and status.',
      '**What you do in the app:** replies to meetings, attendance, duties, meal choices, shop orders, payments recorded by the church, and what you write in messages and comments.',
      'We never ask for your card or bank account details.'
    ]],
    ['heart', 'What do you use it for?', [
      'To approve you as a worker and make your Worker ID.',
      'To plan meetings, duties and events, and record attendance.',
      'To keep in touch with you, and celebrate your birthday.',
      'To see how the workforce is doing, using totals and charts.'
    ]],
    ['users', 'Who can see my details?', [
      '**Every worker:** your name, department and birthday (month and day only), and your photo in the week of your birthday.',
      '**Workers in your department:** your name, title, photo, team and position.',
      '**Every Head of Department:** your name, title, photo, department, team and position.',
      '**Your own department’s leaders and the Pastor:** your service record too. Your Minister-in-Charge, Head of Department, team leader and the Pastor also see your phone number and email.',
      '**Workers’ Directorate:** your full record. Only they see your home address, year of birth and marital status.',
      'People who run a meeting see who is coming and who attended.'
    ]],
    ['message-circle', 'Who can read my messages?', [
      'A message between you and one leader shows only to the two of you in the app.',
      'Messages and comments in a group show to everyone in that group.',
      'Birthday wishes show to your department, the birthday person and the Workers’ Directorate.'
    ]],
    ['map-pin', 'Do you follow my location?', [
      'No. We ask your phone where you are only when you tap **Check in** or **Check out**, and only if you allowed it.',
      'We keep how far you were from the meeting, not where you were.'
    ]],
    ['lock', 'Who helps you run the app?', [
      '**Supabase** stores the information, **Google** sends our emails, and **GitHub** hosts the app’s pages.',
      'Phone alerts pass through your browser maker, such as Google or Apple, in a form they can’t read.',
      'If you share something to WhatsApp, WhatsApp’s own rules apply.'
    ]],
    ['smartphone', 'What stays on my phone?', [
      'A copy of your Worker ID and schedule, so they open without internet. Signing out removes them.',
      'If you haven’t finished registering, your answers wait on your phone for up to 30 days. Your password is never saved there.'
    ]],
    ['calendar', 'How long do you keep it?', [
      'For as long as you serve. After that, only for as long as the church needs it for its records.',
      'Names and contacts of visiting helpers are deleted 30 days after the event.'
    ]],
    ['check-circle', 'What can I choose?', [
      'On **My Profile** you can change or delete your photo, hide it from other workers, turn location check-in on or off, and choose which emails you get.',
      'Ask the Workers’ Directorate to see, correct or delete what we keep. Some records, such as payments, may have to stay.',
      'If you’re under 18, please read this with a parent or guardian.'
    ]]
  ];

  function rich(t) { return window.MSC.esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }

  /** The whole notice: one question open at a time, as in Help. */
  function html() {
    return '<p class="pv-intro">' + rich(INTRO) + '</p>' + PARTS.map(function (p, i) {
      return '<details class="help-item pv-item" name="privacy"' + (i ? '' : ' open') + '><summary>' + window.icon(p[0]) + '<span>' + rich(p[1]) + '</span>' + window.icon('chevron-down') +
        '</summary><ul class="pv-lines">' + p[2].map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul></details>';
    }).join('') + '<p class="hint pv-date">Last updated ' + UPDATED + '</p>';
  }

  /** In a panel over the page, so nothing typed on the page is lost (registration) */
  var box = null;
  function open() {
    if (!box) {
      box = document.createElement('dialog');
      box.className = 'sheet help-sheet pv-sheet';
      box.setAttribute('aria-labelledby', 'pv-title');
      box.innerHTML = '<div class="sheet-head"><h2 id="pv-title">Privacy notice</h2><button class="icon-btn" type="button" data-pv-close aria-label="Close">' + window.icon('x') + '</button></div><div class="sheet-body">' + html() + '</div>';
      box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('[data-pv-close]')) box.close(); });
      document.body.appendChild(box);
    }
    box.showModal();
    box.scrollTop = 0;
  }

  window.PRIVACY = { html: html, open: open };
  var spot = document.getElementById('privacy-notice');
  if (spot) spot.innerHTML = html();
})();
