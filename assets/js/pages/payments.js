/* ==========================================================================
   MSC Workforce — Payments (payments.html), Step 4.6
   Recorded, never taken: no card or bank account details are handled.
   payments.html       Every worker: their fees, what's been recorded as paid,
                       and a printable receipt for each payment. People who
                       record or view payments also get the events with a fee.
   payments.html?e=ID  One event, for the people who record payments: the fee
                       and concessions; tiles for due, paid and outstanding
                       that filter the list of people; record a payment or a
                       refund; reverse a mistaken entry with a reason; every
                       entry; CSV and print (each logged in the export log).
   Saved entries never change. Every change goes through PY.call
   (payments.js): the database checks it in the live app; the demo applies
   the same rules in memory.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, PY = window.PY, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !EV || !PY || M.denied) return;
  var APP = window.APP, esc = M.esc, icon = window.icon, T = APP.payments || {};
  var $ = function (id) { return document.getElementById(id); };
  var eventId = new URLSearchParams(location.search).get('e') || '';
  var mine = [], events = [], event = null, filter = 'all';
  var note = function () { return (Save && Save.note) || ''; };
  var methods = T.methods || { cash: 'Cash', transfer: 'Bank transfer' };

  function problem(text) {
    $('py-problem').hidden = !text;
    $('py-problem').textContent = text || '';
  }
  function refocus(selector, fallback) {
    setTimeout(function () { (document.querySelector(selector) || $(fallback) || $('main')).focus(); }, 60);
  }
  function money(n) { return PY.money(n, event ? event.currency : null); }
  function day(date) { return date ? EV.day(date + 'T12:00:00Z') : ''; }
  function today() { return EV.fromISO(new Date().toISOString()).date; }
  function statusPill(due, paid) {
    var s = PY.status(due, paid);
    var cls = s.key === 'paid' ? ' status-active' : s.key === 'none' ? '' : ' status-pending';
    return '<span class="pill status-pill' + cls + '">' + esc(s.label) + '</span>';
  }
  function entryWhat(p) {
    if (p.kind === 'reversal') return 'Reversal: ' + p.reason;
    if (p.kind === 'refund') return 'Refund';
    return 'Payment';
  }
  function methodText(p) { return methods[p.method] + (p.reference ? ' · ' + p.reference : ''); }

  /* ---- Every worker ---------------------------------------------------------- */
  function receiptButton(x, p) {
    if (p.kind !== 'payment' || p.reversed) return '';
    return ' <button class="btn-link no-print" type="button" data-receipt="' + esc(x.eventId + '|' + p.id) + '">Receipt<span class="sr-only"> ' +
      esc(PY.receiptText(p.receiptNo)) + '</span></button>';
  }
  function mineHTML(x) {
    var left = Math.max(x.due - x.paid, 0), cur = null;
    var entries = x.entries.length ? '<ul class="py-entries" role="list">' + x.entries.map(function (p) {
      return '<li class="py-entry' + (p.reversed ? ' is-reversed' : '') + '"><span class="py-entry-main"><strong>' + esc(PY.money(p.amount, cur)) + '</strong> · ' +
        esc(entryWhat(p)) + (p.reversed ? ' <span class="hint">(reversed)</span>' : '') + '</span>' +
        '<span class="hint">' + esc(day(p.paidOn) + ' · ' + methodText(p) + ' · ' + PY.receiptText(p.receiptNo)) + '</span>' + receiptButton(x, p) + '</li>';
    }).join('') + '</ul>' : '<p class="hint">No payments recorded yet.</p>';
    return '<section class="card page-section" aria-labelledby="me-' + esc(x.eventId) + '"><div class="card-head"><h2 class="card-title" id="me-' + esc(x.eventId) + '">' +
      esc(x.eventTitle) + (x.startsAt ? '<span class="card-title-sub">' + esc(EV.day(x.startsAt)) + '</span>' : '') + '</h2>' + statusPill(x.due, x.paid) + '</div>' +
      '<dl class="py-sums"><div><dt>Fee</dt><dd>' + esc(PY.money(x.due)) + (x.concession ? ' <span class="hint">(' + esc(x.concession) + ')</span>' : '') + '</dd></div>' +
      '<div><dt>Paid</dt><dd>' + esc(PY.money(x.paid)) + '</dd></div>' +
      '<div><dt>' + (x.paid > x.due ? 'Paid more than due' : 'Still to pay') + '</dt><dd>' + esc(PY.money(x.paid > x.due ? x.paid - x.due : left)) + '</dd></div></dl>' +
      (x.reply !== 'attending' ? '<p class="hint">You’re not registered as attending, so no fee is due. Speak to the organiser about a refund if you’ve paid.</p>' : '') +
      '<h3 class="bk-session-title">Payments recorded</h3>' + entries + '</section>';
  }
  function renderMine() {
    $('py-howto').textContent = 'Pay the event organiser or the church office in cash or by bank transfer. They record it here, and you can print a receipt. ' +
      'The app never asks for card or bank details.';
    $('py-mine').innerHTML = mine.length ? mine.map(mineHTML).join('')
      : '<section class="card page-section"><div class="empty-state">' + icon('wallet') + '<p>You have no event fees to pay.</p></div></section>';
  }
  function renderEvents() {
    if (!events.length) { $('py-events').innerHTML = ''; return; }
    $('py-events').innerHTML = '<section class="card page-section no-print" aria-labelledby="py-ev-title"><h2 class="card-title" id="py-ev-title">Events with a fee</h2>' +
      '<p class="hint">' + (events.some(function (e) { return e.canRecord; }) ? 'The events whose payments you record.' : 'The events whose payments you can see.') + '</p>' +
      '<ul class="unit-rows" role="list">' + events.map(function (e) {
        return '<li class="unit-row"><div class="unit-row-main"><a class="unit-row-name" href="payments.html?e=' + encodeURIComponent(e.eventId) + '">' + esc(e.eventTitle) + '</a>' +
          '<span class="unit-row-meta">' + esc((e.startsAt ? EV.day(e.startsAt) + ' · ' : '') + 'Fee ' + PY.money(e.fee) + ' · ' + PY.money(e.paid) + ' of ' + PY.money(e.due) + ' paid') +
          (e.status === 'cancelled' ? ' · Cancelled' : '') + '</span></div></li>';
      }).join('') + '</ul><p class="hint">To add a fee to another event, open it under <a href="events.html">Events</a> and choose “Payments”.</p></section>';
  }
  function loadMine() {
    $('py-mine-view').hidden = false;
    var jobs = [];
    if (PY.noWorker()) { $('py-mine').innerHTML = '<p class="hint">Your account has no worker record, so there are no fees of your own.</p>'; }
    else jobs.push(PY.call('my_payments').then(function (list) { mine = list || []; renderMine(); }));
    jobs.push(PY.call('payment_events').then(function (list) { events = list || []; renderEvents(); }));
    return Promise.all(jobs).catch(function (err) { problem(err.message); });
  }
  function printReceipt(eid, pid) {
    var x = mine.filter(function (m) { return m.eventId === eid; })[0], p = x && x.entries.filter(function (y) { return y.id === pid; })[0];
    if (!p) return;
    var w = window.DEMO && window.DEMO.currentWorker || {};
    var name = [w.title, w.firstName, w.lastName].filter(Boolean).join(' ');
    $('py-receipt').innerHTML = '<p class="print-church">' + esc(APP.church.name) + '</p><p class="print-app">' + esc(APP.name || 'MSC Workforce') + '</p>' +
      '<h1 class="print-title">Payment receipt</h1><dl class="py-receipt-list">' +
      [['Receipt', PY.receiptText(p.receiptNo)], ['Received from', name], ['For', x.eventTitle], ['Amount', PY.money(p.amount)],
       ['Method', methodText(p)], ['Date paid', day(p.paidOn)]].map(function (r) {
        return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
      }).join('') + '</dl><p class="hint">Recorded in the church’s workers app. This receipt confirms a payment recorded by the church; it isn’t a tax document.</p>';
    $('py-receipt').hidden = false;
    document.body.classList.add('py-printing-receipt');
    var done = function () { document.body.classList.remove('py-printing-receipt'); $('py-receipt').hidden = true; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  }
  $('py-mine').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-receipt]');
    if (!b) return;
    var p = b.getAttribute('data-receipt').split('|');
    printReceipt(p[0], p[1]);
  });

  /* ---- One event, for the people who record payments ----------------------------- */
  function people() {
    return event.people.filter(function (x) {
      var s = PY.status(x.due, x.paid).key;
      return filter === 'all' || (filter === 'outstanding' ? x.outstanding > 0 : filter === 'paid' ? x.paid > 0 : filter === s);
    });
  }
  function tile(key, n, label, extra) {
    return '<button class="rp-tile' + (filter === key ? ' is-on' : '') + '" type="button" data-filter="' + esc(key) + '" aria-pressed="' + (filter === key) + '">' +
      '<span class="rp-tile-n">' + esc(n) + '</span><span class="rp-tile-label">' + esc(label) + '</span>' +
      (extra ? '<span class="rp-tile-extra">' + esc(extra) + '</span>' : '') + '</button>';
  }
  function count(fn) { return event.people.filter(fn).length; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  var LIST_TITLES = { all: 'Everyone', outstanding: 'Still to pay', paid: 'Paid something', over: 'Paid more than due' };
  function renderPeople() {
    var t = event.totals, list = people();
    $('py-tiles').innerHTML =
      tile('all', money(t.due), 'Expected', plural(event.people.length, 'person', 'people')) +
      tile('paid', money(t.paid), 'Paid', plural(count(function (x) { return x.paid > 0; }), 'person', 'people')) +
      tile('outstanding', money(t.outstanding), 'Outstanding', plural(count(function (x) { return x.outstanding > 0; }), 'person', 'people')) +
      (t.over > 0 ? tile('over', money(t.over), 'Paid more than due', plural(count(function (x) { return x.outstanding < 0; }), 'person', 'people')) : '');
    $('py-people-title').textContent = LIST_TITLES[filter] + ' (' + list.length + ')';
    $('py-people').innerHTML = list.length ? '<div class="table-wrap"><table class="rp-table py-table"><caption class="sr-only">' + esc(LIST_TITLES[filter]) + '</caption>' +
      '<thead><tr><th scope="col">Name</th><th scope="col">Due</th><th scope="col">Paid</th><th scope="col">Outstanding</th><th scope="col" class="no-print"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
      list.map(function (x) {
        var con = x.concession && event.fee ? event.fee.concessions.filter(function (c) { return c.key === x.concession; })[0] : null;
        var who = '<span class="sr-only"> for ' + esc(x.name) + '</span>';
        return '<tr id="p-' + esc(x.workerId) + '" tabindex="-1"><th scope="row">' + esc(x.name) + '<span class="rp-reg">' + esc(x.department) +
          (con ? ' · ' + esc(con.name) : '') + (x.reply !== 'attending' ? ' · Not registered' : '') + '</span></th>' +
          '<td><span class="py-cell-label">Due </span>' + esc(money(x.due)) + '</td><td><span class="py-cell-label">Paid </span>' + esc(money(x.paid)) + '</td>' +
          '<td><span class="py-cell-label">Outstanding </span>' + esc(money(Math.max(x.outstanding, 0))) + ' ' + statusPill(x.due, x.paid) + '</td>' +
          '<td class="py-actions no-print">' + (event.canRecord ? '<button class="btn ' + (x.outstanding > 0 ? 'btn-primary' : 'btn-outline') + ' btn-sm" type="button" data-act="pay|' + esc(x.workerId) + '">Record payment' + who + '</button>' +
            (x.paid > 0 ? ' <button class="btn-link" type="button" data-act="refund|' + esc(x.workerId) + '">Refund' + who + '</button>' : '') +
            (event.fee.concessions.length && x.reply === 'attending' ? ' <button class="btn-link" type="button" data-act="concession|' + esc(x.workerId) + '">Concession' + who + '</button>' : '') : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="hint">Nobody in this list.</p>';
  }
  function renderEntries() {
    var list = event.entries;
    $('py-entries-card').hidden = !list.length;
    $('py-entries').innerHTML = '<ul class="py-entries" role="list">' + list.map(function (p) {
      var canRev = event.canRecord && p.kind !== 'reversal' && !p.reversed;
      return '<li class="py-entry' + (p.reversed ? ' is-reversed' : '') + '"><span class="py-entry-main"><strong>' + esc(money(p.amount)) + '</strong> · ' + esc(p.name) + ' · ' +
        esc(entryWhat(p)) + (p.reversed ? ' <span class="hint">(reversed)</span>' : '') + '</span>' +
        '<span class="hint">' + esc(PY.receiptText(p.receiptNo) + ' · ' + day(p.paidOn) + ' · ' + methodText(p) + ' · recorded by ' + p.recordedBy) + '</span>' +
        (canRev ? ' <button class="btn-link" type="button" data-act="reverse|' + esc(p.id) + '">Reverse<span class="sr-only"> ' + esc(PY.receiptText(p.receiptNo)) + '</span></button>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function renderFee() {
    var f = event.fee;
    var setsFee = !!(APP.permissions.recordPayments || {})[M.role];      // the Directorate only
    $('py-fee-actions').innerHTML = setsFee && event.status !== 'cancelled'
      ? '<button class="btn ' + (f ? 'btn-outline' : 'btn-primary') + ' btn-sm" type="button" data-act="fee|">' + icon(f ? 'pencil' : 'plus') + (f ? ' Change the fee' : ' Set a fee') + '</button>' : '';
    $('py-fee').innerHTML = f
      ? '<p class="py-fee-amount"><strong>' + esc(money(f.amount)) + '</strong> for each person registered</p>' +
        (f.concessions.length ? '<ul class="py-concessions" role="list">' + f.concessions.map(function (c) {
          return '<li>' + esc(c.name) + ': ' + esc(money(c.amount)) + '</li>';
        }).join('') + '</ul>' : '<p class="hint">No concessions.</p>')
      : '<p class="hint">This event has no fee. ' + (setsFee ? 'Set one to start recording payments.' : 'Only the Workers’ Directorate can set one.') + '</p>';
  }
  function renderEvent() {
    var e = event;
    document.title = e.eventTitle + ' · Payments · MSC Workforce';
    $('py-title').textContent = e.eventTitle;
    $('py-when').textContent = (e.fee ? 'Fee ' + money(e.fee.amount) : 'No fee') + ' · amounts in ' + (e.currency || '') + (e.status === 'cancelled' ? ' · Cancelled' : '');
    $('py-viewonly').hidden = e.canRecord;
    $('py-viewonly').textContent = e.canRecord ? '' : 'You can see these payments. The organiser and the Workers’ Directorate record them.';
    renderFee();
    $('py-people-card').hidden = !e.fee;
    if (e.fee) { renderPeople(); renderEntries(); } else $('py-entries-card').hidden = true;
  }
  function loadEvent() {
    $('py-event-view').hidden = false;
    return PY.call('event_payments', { p_event: eventId }).then(function (e) { event = e; renderEvent(); })
      .catch(function (err) { $('py-event-view').hidden = true; problem(err.message); });
  }
  function person(id) { return event.people.filter(function (x) { return x.workerId === id; })[0]; }
  function after(msg, focus) {
    return loadEvent().then(function () { refocus(focus, 'py-title'); UI.toast(msg + note() + '.'); });
  }

  function editFee() {
    var f = event.fee, cons = f ? f.concessions : [];
    var fields = [{ name: 'amount', label: 'Fee for each person (' + event.currency + ')', type: 'text', required: true, maxlength: 12, value: f ? String(f.amount) : '',
      hint: 'Numbers only, for example 5000. Everyone registered owes this unless they have a concession.' }];
    var rows = Math.min(Math.max(cons.length + 1, 2), T.maxConcessions || 10);
    for (var i = 0; i < rows; i++) {
      var c = cons[i] || {};
      fields.push({ name: 'cn' + i, label: 'Concession ' + (i + 1) + ': name', type: 'text', maxlength: 40, value: c.name || '',
        hint: i === 0 ? 'For example “Student” or “Waived”. Leave blank for none.' : '' });
      fields.push({ name: 'ca' + i, label: 'Concession ' + (i + 1) + ': amount', type: 'text', maxlength: 12, value: c.name ? String(c.amount) : '',
        hint: i === 0 ? 'What they pay instead. 0 means nothing to pay.' : '' });
    }
    function read(v) {
      var list = [];
      for (var j = 0; j < rows; j++) {
        var nm = (v['cn' + j] || '').trim();
        if (nm) list.push({ key: (cons[j] && cons[j].name === nm) ? cons[j].key : undefined, name: nm, amount: (v['ca' + j] || '').trim() });
      }
      return list;
    }
    UI.openForm({
      title: f ? 'Change the fee' : 'Set a fee',
      intro: event.eventTitle + '. Payments already recorded stay as they are; what each person owes follows the new fee.',
      submitLabel: 'Save fee',
      fields: fields,
      validate: function (v) {
        var err = {}, amt = Number(v.amount);
        if (!/^\d+(\.\d{1,2})?$/.test(v.amount.trim()) || !(amt > 0)) err.amount = 'Enter a fee greater than 0, in numbers only.';
        for (var j = 0; j < rows; j++) {
          var nm = (v['cn' + j] || '').trim(), a = (v['ca' + j] || '').trim();
          if (!nm && a) err['cn' + j] = 'Name this concession, or clear its amount.';
          if (nm && nm.length < 2) err['cn' + j] = 'Use 2 to 40 characters.';
          if (nm && (!/^\d+(\.\d{1,2})?$/.test(a) || Number(a) >= amt)) err['ca' + j] = 'Enter an amount from 0 up to less than the fee.';
        }
        return err;
      },
      onSave: function (v) {
        var list = read(v).map(function (c) { return { key: c.key, name: c.name, amount: Number(c.amount) }; });
        return PY.call('set_event_fee', { p_event: event.eventId, p: { amount: Number(v.amount), concessions: list } }).then(function () {
          return after('Fee saved', '#py-fee-title');
        });
      }
    });
  }
  function moneyFields(x, kind) {
    var left = Math.max(x.outstanding, 0);
    return [
      { name: 'amount', label: 'Amount (' + event.currency + ')', type: 'text', required: true, maxlength: 12,
        value: kind === 'payment' && left > 0 ? String(left) : '', hint: kind === 'refund' ? 'Up to ' + money(x.paid) + ', what they have paid.' : 'Numbers only.' },
      { name: 'method', label: kind === 'refund' ? 'Given back by' : 'Paid by', type: 'select', required: true, value: 'cash',
        options: Object.keys(methods).map(function (k) { return { value: k, label: methods[k] }; }) },
      { name: 'reference', label: 'Bank transfer reference', type: 'text', maxlength: 60, value: '',
        hint: 'Needed for a bank transfer: the reference on the bank statement. Never a card or account number.' },
      { name: 'paidOn', label: kind === 'refund' ? 'Date given back' : 'Date paid', type: 'date', required: true, value: today() }
    ];
  }
  function checkMoney(v, max) {
    var err = {};
    if (!/^\d+(\.\d{1,2})?$/.test((v.amount || '').trim()) || !(Number(v.amount) > 0)) err.amount = 'Enter an amount greater than 0, in numbers only.';
    else if (max !== undefined && Number(v.amount) > max) err.amount = 'A refund can’t be more than they have paid.';
    if (v.method === 'transfer' && (v.reference || '').trim().length < 3) err.reference = 'Enter the bank transfer reference.';
    if (/\d{12,}/.test((v.reference || '').replace(/\s/g, ''))) err.reference = 'This looks like a card or account number. Enter only the transfer reference.';
    if (!v.paidOn) err.paidOn = 'Enter the date.';
    else if (v.paidOn > today()) err.paidOn = 'The date can’t be in the future.';
    return err;
  }
  function recordMoney(x, kind) {
    UI.openForm({
      title: (kind === 'refund' ? 'Record a refund: ' : 'Record a payment: ') + x.name,
      intro: 'Due ' + money(x.due) + ' · paid ' + money(x.paid) + '. Once saved, an entry can’t be changed; a mistake is reversed instead.',
      submitLabel: kind === 'refund' ? 'Record refund' : 'Record payment',
      fields: moneyFields(x, kind),
      validate: function (v) { return checkMoney(v, kind === 'refund' ? x.paid : undefined); },
      onSave: function (v) {
        var p = { amount: Number(v.amount), method: v.method, reference: v.method === 'transfer' ? v.reference.trim() : (v.reference || '').trim(), paidOn: v.paidOn };
        return PY.call(kind === 'refund' ? 'record_refund' : 'record_payment', { p_event: event.eventId, p_worker: x.workerId, p: p }).then(function () {
          return after((kind === 'refund' ? 'Refund of ' : 'Payment of ') + money(p.amount) + ' recorded for ' + x.name, '#p-' + x.workerId);
        });
      }
    });
  }
  function setConcession(x) {
    UI.openForm({
      title: 'Concession: ' + x.name,
      intro: 'What ' + x.name + ' owes for ' + event.eventTitle + '.',
      submitLabel: 'Save',
      fields: [{ name: 'c', label: 'Concession', type: 'select', required: true, value: x.concession || '',
        options: [{ value: '', label: 'None: the full fee, ' + money(event.fee.amount) }].concat(event.fee.concessions.map(function (c) {
          return { value: c.key, label: c.name + ': ' + money(c.amount) };
        })) }],
      onSave: function (v) {
        return PY.call('set_fee_concession', { p_event: event.eventId, p_worker: x.workerId, p_concession: v.c || null }).then(function () {
          return after('Concession saved for ' + x.name, '#p-' + x.workerId);
        });
      }
    });
  }
  function reverse(p) {
    UI.openForm({
      title: 'Reverse ' + PY.receiptText(p.receiptNo),
      intro: entryWhat(p) + ' of ' + money(p.amount) + ' for ' + p.name + ', ' + day(p.paidOn) + '. A new entry for ' + money(-p.amount) +
        ' cancels it out. The original stays in the list, marked “reversed”.',
      submitLabel: 'Reverse entry',
      fields: [{ name: 'reason', label: 'Why', type: 'select', required: true, value: '',
        options: [{ value: '', label: 'Choose a reason' }].concat((T.reasons || []).map(function (r) { return { value: r, label: r }; })) }],
      validate: function (v) { return v.reason ? {} : { reason: 'Choose the reason for the reversal.' }; },
      onSave: function (v) {
        return PY.call('reverse_payment', { p_id: p.id, p_reason: v.reason }).then(function () {
          return after(PY.receiptText(p.receiptNo) + ' reversed', '#py-entries-title');
        });
      }
    });
  }
  function exportRows() {
    return people().map(function (x) {
      var con = x.concession ? event.fee.concessions.filter(function (c) { return c.key === x.concession; })[0] : null;
      return [x.name, x.department, con ? con.name : '', x.due, x.paid, Math.max(x.outstanding, 0), PY.status(x.due, x.paid).label];
    });
  }
  function downloadCSV() {
    if (!event || !event.fee) return;
    var rows = exportRows();
    if (!window.RPRINT || !rows.length) { UI.toast('Nobody in this list to download.'); return; }
    window.RPRINT.log('payments_event', 'csv', { event: event.eventId, list: filter }, rows.length).then(function (logged) {
      window.RPRINT.csv('payments-' + window.RPRINT.slug(event.eventTitle) + '-' + today() + '.csv', T.csvColumns, rows);
      UI.toast('CSV saved (' + rows.length + (rows.length === 1 ? ' row' : ' rows') + ').' + (logged ? ' The download is recorded in the export log.' : ' In the live app the download is recorded in the export log.'));
    }, function (e) { UI.toast('Couldn’t download: ' + e.message); });
  }
  function printList() {
    if (!event || !window.RPRINT) return;
    window.RPRINT.print({
      report: 'payments_event', title: 'Payments: ' + event.eventTitle, rows: people().length,
      filters: [['List', LIST_TITLES[filter]], ['Expected', money(event.totals.due)], ['Paid', money(event.totals.paid)], ['Outstanding', money(event.totals.outstanding)]],
      log: { event: event.eventId, list: filter }
    }).catch(function (e) { UI.toast('Couldn’t print: ' + e.message); });
  }
  $('py-csv').addEventListener('click', downloadCSV);
  $('py-print').addEventListener('click', printList);
  $('py-tiles').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-filter]');
    if (!b) return;
    filter = b.getAttribute('data-filter');
    renderPeople();
    $('py-people-title').focus();
  });
  $('py-event-view').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b || !event) return;
    var p = b.getAttribute('data-act').split('|');
    if (p[0] === 'fee') editFee();
    else if (p[0] === 'pay') recordMoney(person(p[1]), 'payment');
    else if (p[0] === 'refund') recordMoney(person(p[1]), 'refund');
    else if (p[0] === 'concession') setConcession(person(p[1]));
    else if (p[0] === 'reverse') reverse(event.entries.filter(function (x) { return x.id === p[1]; })[0]);
  });

  /* ---- Start ------------------------------------------------------------------- */
  (eventId ? loadEvent() : loadMine()).then(function () {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.focus();
  });
})();
