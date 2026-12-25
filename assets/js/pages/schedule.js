/* ==========================================================================
   MSC Workforce — My Schedule (schedule.html), Step 3.5
   * Coming up: the worker's duties on published rosters. They can confirm a
     duty, ask to swap it (with a reason; a leader must approve and choose
     who takes it) or cancel a swap request, until the session starts.
     Swap requests can be turned off in Settings (duty_swaps).
   * Past duties: the latest APP.duties.pastShown, with "Present" when they
     checked in (the Phase 2 check-in).
   * My action items: from meetings (Step 3.4, MN.mine()).
   * Volunteering: accepted volunteer places still to come (Step 4.1,
     VO.upcomingAccepted()); changes are made on the Volunteer page.
   Connected: DU.call('respond_duty') — the database checks it is their own
   duty, writes the audit log and keeps the reason.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, DU = window.DU, MN = window.MN, VO = window.VO, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !DU || M.denied) return;
  var APP = window.APP, esc = M.esc, icon = window.icon, T = APP.duties || {};
  var $ = function (id) { return document.getElementById(id); };
  var duties = [];
  var note = function () { return (Save && Save.note) || ''; };

  function dutyHTML(d) {
    var buttons = '', what = '<span class="sr-only">: ' + esc(d.positionName) + ', ' + esc(d.eventTitle) + '</span>';
    if (d.open && d.status !== 'swapped') {
      if (d.status !== 'confirmed' && d.status !== 'swap_requested') {
        buttons += '<button class="btn btn-primary btn-sm" type="button" data-act="confirm|' + esc(d.id) + '">' + icon('check') + ' Confirm' + what + '</button>';
      }
      if (d.status === 'swap_requested') {
        buttons += '<button class="btn btn-outline btn-sm" type="button" data-act="cancel_swap|' + esc(d.id) + '">Cancel swap request' + what + '</button>';
      } else if (DU.swapsAllowed()) {
        buttons += '<button class="btn btn-outline btn-sm" type="button" data-act="swap|' + esc(d.id) + '">' + icon('repeat') + ' Ask to swap' + what + '</button>';
      }
    }
    var extra = '';
    if (d.status === 'swap_requested') extra = 'Waiting for your leader. Your reason: ' + d.swapReason;
    else if (d.status === 'swapped') extra = 'Your leader approved the swap. Someone else is on this duty.' + (d.decisionNote ? ' Note: ' + d.decisionNote : '');
    else if (d.decisionNote) extra = 'Swap not approved: ' + d.decisionNote;
    var past = !d.open && d.status !== 'swapped';
    return '<li class="unit-row sc-duty' + (d.status === 'swapped' ? ' is-inactive' : '') + '" id="d-' + esc(d.id) + '" tabindex="-1">' +
      '<div class="unit-row-main"><span class="unit-row-name">' + esc(d.positionName) + '</span> ' +
        (past ? (d.present ? '<span class="status-pill status-active">' + icon('check') + ' Present</span>'
                           : '<span class="status-pill">No check-in recorded</span>') : DU.statusHTML(d.status)) +
        '<span class="unit-row-meta">' + icon('calendar') + ' ' + esc(DU.sessionText(d)) + '</span>' +
        '<span class="unit-row-meta">' + icon('users') + ' ' + esc(d.group) + (d.location ? ' · ' + esc(d.location) : '') + '</span>' +
        (extra ? '<span class="unit-row-meta">' + esc(extra) + '</span>' : '') +
      '</div>' + (buttons ? '<div class="row-actions">' + buttons + '</div>' : '') + '</li>';
  }
  function render() {
    var next = duties.filter(function (d) { return d.open; });
    var past = duties.filter(function (d) { return !d.open; }).reverse().slice(0, T.pastShown || 10);
    var waiting = next.filter(function (d) { return d.status === 'assigned'; }).length;
    $('sc-swap-hint').hidden = !next.length;
    $('sc-swap-hint').textContent = (waiting ? waiting + (waiting === 1 ? ' duty needs' : ' duties need') + ' your confirmation. ' : '') +
      (DU.swapsAllowed() ? 'Can’t make one? Ask to swap: your leader approves it and chooses who takes it.' : 'To change a duty, speak to your leader.');
    $('sc-next').innerHTML = next.length ? next.map(dutyHTML).join('')
      : '<li class="empty-state">' + icon('clipboard') + '<p>No duties coming up. When a leader puts you on a published roster, it shows here.</p></li>';
    $('sc-past').innerHTML = past.length ? past.map(dutyHTML).join('')
      : '<li class="empty-state"><p>No past duties yet.</p></li>';

    var acts = MN ? MN.mine() : [];
    $('sc-actions').innerHTML = acts.length ? acts.map(function (a) {
      return '<li class="unit-row mn-action' + (a.status === 'open' ? '' : ' is-inactive') + '"><div class="unit-row-main">' +
        '<a class="unit-row-name" href="meeting-notes.html?e=' + encodeURIComponent(a.eventId) + '#actions">' + esc(a.description) + '</a> ' +
        MN.statusHTML(a) + '<span class="unit-row-meta">' + esc(a.eventTitle) + (a.dueOn ? ' · ' + esc(MN.dueText(a.dueOn)) : '') + '</span>' +
        '</div></li>';
    }).join('') : '<li class="empty-state">' + icon('check-square') + '<p>No action items. Anything a meeting gives you appears here.</p></li>';
  }
  function load() {
    if (DU.noWorker()) {
      $('sc-problem').hidden = false;
      $('sc-problem').textContent = 'Your account has no worker record, so there are no duties or action items to show.';
      [].forEach.call(document.querySelectorAll('main section.card'), function (el) { el.hidden = true; });
      return Promise.resolve();
    }
    if (VO) {
      VO.upcomingAccepted().then(function (list) {
        $("sc-vol").innerHTML = (list || []).length ? list.map(function (v) {
          return "<li class=\"unit-row sc-duty\" id=\"v-" + esc(v.id) + "\" tabindex=\"-1\"><div class=\"unit-row-main\">" +
            "<a class=\"unit-row-name\" href=\"volunteer.html#v-" + esc(v.id) + "\">" + esc(v.title) + "</a> " + VO.statusHTML(v.status) +
            "<span class=\"unit-row-meta\">" + icon("calendar") + " " + esc(VO.timeText(v)) + "</span>" +
            "<span class=\"unit-row-meta\">" + icon("ticket") + " " + esc(VO.eventText(v)) + (v.location ? " · " + esc(v.location) : "") + "</span>" +
            "</div></li>";
        }).join("") : "<li class=\"empty-state\">" + icon("heart") + "<p>No volunteering coming up. When an organiser accepts your offer, it shows here.</p></li>";
      }, function (err) { $("sc-vol").innerHTML = "<li class=\"empty-state\"><p>" + esc(err.message) + "</p></li>"; });
    }
    return DU.mine().then(function (list) { duties = list || []; render(); }, function (err) {
      $('sc-problem').hidden = false;
      $('sc-problem').textContent = err.message;
    });
  }

  function respond(d, action, reason) {
    return DU.call('respond_duty', { p_assignment: d.id, p_action: action, p_reason: reason || '' }).then(load).then(function () {
      var el = document.querySelector('[data-act="' + (action === 'swap' ? 'cancel_swap' : 'swap') + '|' + d.id + '"]') || $('d-' + d.id);
      if (el) el.focus();
      UI.toast({ confirm: 'Duty confirmed', swap: 'Swap requested. Your leader will decide', cancel_swap: 'Swap request cancelled' }[action] + note() + '.');
    });
  }
  function askSwap(d) {
    UI.openForm({
      title: 'Ask to swap: ' + d.positionName,
      intro: 'You stay on duty until your leader approves the swap and chooses who takes it. You’ll get a notification either way.',
      submitLabel: 'Ask to swap',
      fields: [{ name: 'reason', label: 'Why can’t you make it?', type: 'textarea', required: true, maxlength: 300, value: '',
        hint: 'Only your leaders see this. 3 to 300 characters.' }],
      validate: function (v) { return v.reason.length < 3 ? { reason: 'Give a short reason (3 to 300 characters).' } : {}; },
      onSave: function (v) { return respond(d, 'swap', v.reason); }
    });
  }

  $('sc-next').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    var p = b.getAttribute('data-act').split('|');
    var d = duties.filter(function (x) { return x.id === p[1]; })[0];
    if (!d) return;
    if (p[0] === 'swap') { askSwap(d); return; }
    respond(d, p[0]).catch(function (err) { UI.toast(err.message); });
  });

  load().then(function () {
    // Opened from a notification (#d-<id>): bring that duty into view
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.focus();
  });
})();
