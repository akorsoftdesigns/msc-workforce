/* ==========================================================================
   MSC Workforce — "Coming soon" placeholder
   Shows which screen was requested, when it's planned, or that the current
   role can't open it. Wording for each case is set in TEXT below.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW;
  if (!M) return;

  var TEXT = {
    phase1: 'This screen is being built in Phase 1 (step {step}). It will appear here once it’s ready for review.',
    later: 'This screen is planned for Phase {phase}. Until then, this page is a placeholder.',
    noAccessTitle: 'You don’t have access to this screen',
    noAccess: 'Your current role can’t open this screen. In the live app, the database also blocks access, not just the menu.',
    notFoundTitle: 'Page not found',
    notFound: 'We couldn’t find that screen. Use the menu to choose another one.'
  };

  var m = M.currentModule;
  var fill = function (name, text) {
    var el = document.querySelector('[data-fill="' + name + '"]');
    if (el) el.textContent = text;
  };
  var setIcon = function (name) {
    var el = document.querySelector('[data-fill="icon"]');
    if (el) el.innerHTML = window.icon(name);
  };
  var pillEl = document.querySelector('[data-fill="pill"]');
  var pill = pillEl ? pillEl.parentNode : null;   // hide the whole line when not needed

  if (!m) {
    setIcon('help');
    fill('title', TEXT.notFoundTitle);
    fill('message', TEXT.notFound);
    if (pill) pill.hidden = true;
    document.title = TEXT.notFoundTitle + ' · ' + window.APP.name;
  } else if (!M.canSee(m)) {
    setIcon('lock');
    fill('title', TEXT.noAccessTitle);
    fill('message', TEXT.noAccess);
    if (pill) pill.hidden = true;
  } else {
    setIcon(m.icon);
    fill('pill', m.phase === 1 ? 'Coming soon · Phase 1' : 'Planned · Phase ' + m.phase);
    fill('title', m.label);
    fill('message', (m.phase === 1 ? TEXT.phase1 : TEXT.later)
      .replace('{step}', m.step || '').replace('{phase}', m.phase || ''));
  }
})();
