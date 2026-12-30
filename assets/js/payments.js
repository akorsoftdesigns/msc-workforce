/* ==========================================================================
   MSC Workforce — payments (Step 4.6), window.PY
   Shared by the Payments page (payments.html).
   Recorded, never taken: no card or bank account details are handled.
   An event can have a fee, with optional concessions (for example
   "Student" or "Waived"). Invited workers who registered ("attending") owe
   the fee or their concession's amount. The event's organiser and
   APP.permissions.recordPayments record payments in cash or by bank
   transfer. Saved entries never change: a mistake is reversed by a new entry
   for minus the same amount, and money given back is a refund (a new,
   negative entry). So the amount paid is always the sum of the entries.
   Workers see their own; APP.permissions.viewAllPayments sees every event.
   Connected: PY.call() asks the database (event_payments, payment_events,
   my_payments, set_event_fee, set_fee_concession, record_payment,
   record_refund, reverse_payment), which checks every rule.
   Demo: the same functions worked out here from DEMO.eventFees,
   DEMO.feeConcessions and DEMO.payments, with the same rules and messages;
   changes last until the page is reloaded.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, M = window.MSCW;
  if (!EV || !WF || !M) return;
  var T = APP.payments || {};
  DEMO.eventFees = DEMO.eventFees || {};          // { eventId: { amount, concessions: [{ key, name, amount }] } }
  DEMO.feeConcessions = DEMO.feeConcessions || {}; // { 'eventId|workerId': key }
  DEMO.payments = DEMO.payments || [];             // [{ id, receiptNo, eventId, workerId, kind, amount, method, reference, paidOn, corrects, reason, recordedBy, recordedAt }]

  function client() { return window.MSCSave && window.MSCSave.client(); }
  function me() { return (DEMO.currentWorker || {}).id || ''; }
  function noWorker() { return ((APP.meetingNotes || {}).noWorkerRoles || []).indexOf(M.role) !== -1; }
  function holds(perm) { return !!((APP.permissions || {})[perm] || {})[M.role]; }

  /* ---- Demo: the database's rules for the fictional data ------------------ */
  function need(ok, message) { if (!ok) throw new Error(message); }
  function eventById(id) { return (DEMO.events || []).filter(function (e) { return e.id === id; })[0] || null; }
  function recorder(e) { return !!e && (holds('recordPayments') || (!!e.organiserId && e.organiserId === me() && !noWorker())); }
  function viewer(e) { return recorder(e) || (!!e && holds('viewAllPayments')); }
  function nameOf(id) { var w = WF.byId(id); return w ? WF.displayName(w) : 'Someone'; }
  function deptOf(id) { var w = WF.byId(id), d = w && WF.department(w.departmentId); return d ? d.name : ''; }
  function invited(e, workerId) {
    var w = WF.byId(workerId);
    return !!w && (!w.status || w.status === 'active') && (!w.registration || w.registration === 'approved') && EV.isInvited(e, w);
  }
  function round2(n) { return Math.round(Number(n) * 100) / 100; }
  function concessionOf(eventId, workerId) { return DEMO.feeConcessions[eventId + '|' + workerId] || null; }
  function due(e, workerId) {
    var f = DEMO.eventFees[e.id];
    if (!f || EV.replyOf(e, workerId) !== 'attending' || !invited(e, workerId)) return 0;
    var key = concessionOf(e.id, workerId), c = f.concessions.filter(function (x) { return x.key === key; })[0];
    return c ? c.amount : f.amount;
  }
  function entriesOf(eventId, workerId) {
    return DEMO.payments.filter(function (p) { return p.eventId === eventId && (!workerId || p.workerId === workerId); });
  }
  function paid(eventId, workerId) { return round2(entriesOf(eventId, workerId).reduce(function (n, p) { return n + p.amount; }, 0)); }
  function reversed(id) { return DEMO.payments.some(function (x) { return x.corrects === id && x.kind === 'reversal'; }); }
  function firstStart(e) { var s = EV.sessions(e)[0]; return s ? s.startsAt : null; }
  function today() { return EV.fromISO(new Date().toISOString()).date; }
  function nextReceipt() { return DEMO.payments.reduce(function (n, p) { return Math.max(n, p.receiptNo); }, 0) + 1; }
  function entryJSON(p) {
    return { id: p.id, receiptNo: p.receiptNo, workerId: p.workerId, name: nameOf(p.workerId), kind: p.kind, amount: p.amount, method: p.method,
      reference: p.reference || '', paidOn: p.paidOn, corrects: p.corrects || null, reason: p.reason || '', reversed: reversed(p.id),
      recordedBy: p.recordedBy ? nameOf(p.recordedBy) : 'Church office', recordedAt: p.recordedAt };
  }
  function fields(p) {
    var amt = round2(p.amount), ref = String(p.reference || '').trim().replace(/\s+/g, ' ');
    need(isFinite(amt) && amt > 0 && amt <= 10000000, 'Enter an amount greater than 0.');
    need(p.method === 'cash' || p.method === 'transfer', 'Choose cash or bank transfer.');
    need(ref.length <= 60, 'Keep the reference to 60 characters.');
    need(p.method === 'cash' || ref.length >= 3, 'Enter the bank transfer reference.');
    need(/^\d{4}-\d{2}-\d{2}$/.test(p.paidOn || ''), 'Enter the date it was paid.');
    need(p.paidOn <= today(), 'The date paid can’t be in the future.');
    return { amount: amt, method: p.method, reference: ref, paidOn: p.paidOn };
  }
  function add(e, workerId, kind, v, extra) {
    var id = 'pay' + Date.now().toString(36) + DEMO.payments.length;
    DEMO.payments.push(Object.assign({ id: id, receiptNo: nextReceipt(), eventId: e.id, workerId: workerId, kind: kind, amount: v.amount, method: v.method,
      reference: v.reference, paidOn: v.paidOn, corrects: null, reason: '', recordedBy: me(), recordedAt: new Date().toISOString() }, extra || {}));
    return id;
  }

  var demo = {
    event_payments: function (a) {
      var e = eventById(a.p_event);
      need(e && viewer(e), 'You can’t see the payments for this event.');
      var f = DEMO.eventFees[e.id], people = [];
      if (f) {
        WF.allWorkers().forEach(function (w) {
          var coming = EV.replyOf(e, w.id) === 'attending' && invited(e, w.id);
          if (!coming && !entriesOf(e.id, w.id).length) return;
          var d = due(e, w.id), pd = paid(e.id, w.id);
          people.push({ workerId: w.id, name: WF.displayName(w), department: deptOf(w.id), reply: EV.replyOf(e, w.id),
            concession: concessionOf(e.id, w.id), due: d, paid: pd, outstanding: round2(d - pd) });
        });
        people.sort(function (p, q) { return p.name.localeCompare(q.name); });
      }
      var sum = function (k, fn) { return round2(people.reduce(function (n, x) { return n + (fn ? fn(x[k]) : x[k]); }, 0)); };
      return { eventId: e.id, eventTitle: e.title, status: e.status, published: e.status !== 'draft', canRecord: recorder(e),
        currency: T.currency || 'USD', fee: f ? { amount: f.amount, concessions: f.concessions.slice() } : null, people: people,
        totals: { due: sum('due'), paid: paid(e.id), outstanding: sum('outstanding', function (v) { return Math.max(v, 0); }),
          over: sum('outstanding', function (v) { return Math.max(-v, 0); }) },
        entries: entriesOf(e.id).slice().sort(function (p, q) { return q.receiptNo - p.receiptNo; }).map(entryJSON) };
    },
    payment_events: function () {
      return (DEMO.events || []).filter(function (e) { return DEMO.eventFees[e.id] && viewer(e); }).map(function (e) {
        return { eventId: e.id, eventTitle: e.title, status: e.status, startsAt: firstStart(e), fee: DEMO.eventFees[e.id].amount, canRecord: recorder(e),
          paid: paid(e.id), due: round2(WF.allWorkers().reduce(function (n, w) { return n + due(e, w.id); }, 0)) };
      }).sort(function (p, q) { return (q.startsAt || '').localeCompare(p.startsAt || ''); });
    },
    my_payments: function () {
      need(me() && !noWorker(), 'Only workers have payments.');
      return (DEMO.events || []).filter(function (e) {
        return DEMO.eventFees[e.id] && e.status === 'scheduled' && invited(e, me()) && (due(e, me()) > 0 || entriesOf(e.id, me()).length);
      }).map(function (e) {
        var f = DEMO.eventFees[e.id], key = concessionOf(e.id, me()), c = f.concessions.filter(function (x) { return x.key === key; })[0];
        return { eventId: e.id, eventTitle: e.title, status: e.status, startsAt: firstStart(e), fee: f.amount, concession: c ? c.name : null,
          reply: EV.replyOf(e, me()), due: due(e, me()), paid: paid(e.id, me()),
          entries: entriesOf(e.id, me()).slice().sort(function (p, q) { return p.receiptNo - q.receiptNo; }).map(function (p) {
            var j = entryJSON(p); delete j.name; delete j.workerId; delete j.recordedBy; return j;
          }) };
      }).sort(function (p, q) { return (q.startsAt || '').localeCompare(p.startsAt || ''); });
    },
    set_event_fee: function (a) {
      var e = eventById(a.p_event), p = a.p;
      need(e && holds('recordPayments'), 'Only the Workers’ Directorate can set a fee.');
      need(e.status !== 'cancelled', 'This event is cancelled.');
      if (!p || p.amount === null || p.amount === undefined || p.amount === '') {
        need(!entriesOf(e.id).length, 'Payments have been recorded for this event, so the fee can’t be removed.');
        delete DEMO.eventFees[e.id];
        Object.keys(DEMO.feeConcessions).forEach(function (k) { if (k.indexOf(e.id + '|') === 0) delete DEMO.feeConcessions[k]; });
        return;
      }
      var amt = round2(p.amount), cons = [];
      need(isFinite(amt) && amt > 0 && amt <= 10000000, 'Enter a fee greater than 0.');
      (p.concessions || []).forEach(function (c) {
        var nm = String(c.name || '').trim().replace(/\s+/g, ' '), ca = round2(c.amount);
        need(nm.length >= 2 && nm.length <= 40, 'Name each concession in 2 to 40 characters.');
        need(isFinite(ca) && ca >= 0 && ca < amt, 'The “' + nm + '” amount must be from 0 up to less than the full fee.');
        var key = c.key || nm.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        need(!cons.some(function (x) { return x.key === key || x.name.toLowerCase() === nm.toLowerCase(); }), 'The concession “' + nm + '” is listed twice.');
        cons.push({ key: key, name: nm, amount: ca });
      });
      need(cons.length <= (T.maxConcessions || 10), 'Keep to ' + (T.maxConcessions || 10) + ' concessions.');
      need(!Object.keys(DEMO.feeConcessions).some(function (k) {
        return k.indexOf(e.id + '|') === 0 && !cons.some(function (c) { return c.key === DEMO.feeConcessions[k]; });
      }), 'A concession you removed is given to someone. Change theirs first.');
      DEMO.eventFees[e.id] = { amount: amt, concessions: cons };
    },
    set_fee_concession: function (a) {
      var e = eventById(a.p_event), f = e && DEMO.eventFees[e.id];
      need(e && recorder(e), 'You can’t manage payments for this event.');
      need(f, 'This event has no fee.');
      need(invited(e, a.p_worker), 'This worker isn’t invited to this event.');
      if (!a.p_concession) { delete DEMO.feeConcessions[e.id + '|' + a.p_worker]; return; }
      need(f.concessions.some(function (c) { return c.key === a.p_concession; }), 'Choose one of the event’s concessions.');
      DEMO.feeConcessions[e.id + '|' + a.p_worker] = a.p_concession;
    },
    record_payment: function (a) {
      var e = eventById(a.p_event);
      need(e && recorder(e), 'You can’t record payments for this event.');
      need(DEMO.eventFees[e.id], 'This event has no fee.');
      need(invited(e, a.p_worker), 'This worker isn’t invited to this event.');
      return add(e, a.p_worker, 'payment', fields(a.p || {}));
    },
    record_refund: function (a) {
      var e = eventById(a.p_event);
      need(e && recorder(e), 'You can’t record payments for this event.');
      var v = fields(a.p || {});
      need(v.amount <= paid(e.id, a.p_worker), 'A refund can’t be more than they have paid.');
      v.amount = -v.amount;
      return add(e, a.p_worker, 'refund', v);
    },
    reverse_payment: function (a) {
      var o = DEMO.payments.filter(function (p) { return p.id === a.p_id; })[0], e = o && eventById(o.eventId);
      need(o && recorder(e), 'This payment wasn’t found.');
      need(o.kind !== 'reversal', 'A reversal can’t itself be reversed. Record the payment again instead.');
      need((T.reasons || []).indexOf(a.p_reason) !== -1, 'Choose the reason for the reversal.');
      need(!reversed(o.id), 'This entry has already been reversed.');
      need(o.kind === 'refund' || o.amount <= paid(o.eventId, o.workerId), 'Reverse the refunds on this payment first.');
      return add(e, o.workerId, 'reversal', { amount: -o.amount, method: o.method, reference: o.reference, paidOn: o.paidOn },
        { corrects: o.id, reason: a.p_reason });
    }
  };

  /** Ask the database (connected) or the demo: a Promise of the answer, rejected with a plain-English Error */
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

  /* ---- Words -------------------------------------------------------------- */
  /** "$25.00" in the church's currency (connected: the currency setting) */
  function money(n, currency) {
    var c = currency || (DEMO.settings || {}).currency || T.currency || 'USD';
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' }).format(Number(n) || 0);
    } catch (e) {
      return c + ' ' + (Number(n) || 0).toFixed(2);
    }
  }
  /** "R-000012" */
  function receiptText(no) { return (T.receiptPrefix || 'R-') + String(no).padStart(6, '0'); }
  /** "Paid", "Part paid", "Not paid", "Paid more", "Nothing to pay" from due and paid */
  function status(due, paid) {
    if (due <= 0 && paid <= 0) return { key: 'none', label: 'Nothing to pay' };
    if (paid > due) return { key: 'over', label: 'Paid more than due' };
    if (paid >= due) return { key: 'paid', label: 'Paid' };
    if (paid > 0) return { key: 'part', label: 'Part paid' };
    return { key: 'unpaid', label: 'Not paid' };
  }

  window.PY = { call: call, noWorker: noWorker, money: money, receiptText: receiptText, status: status };
})();
