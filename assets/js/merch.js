/* ==========================================================================
   MSC Workforce — merchandise (Step 4.7), window.MC
   Shared by the Merchandise page (merchandise.html).
   Workers only, collected in person: no delivery address is collected.
   A shop is the church's (eventId null), a department's or an event's; eventId
   carries the department's or the event's id. Every active worker orders from
   the first two, invited workers from an event's. The Directorate
   (APP.permissions.manageMerchandise) runs every shop; a head of department
   (sellMerchandise) only their own department's. Orders move ordered -> paid -> collected, or cancelled.
   Paying records one Step 4.6 payment entry for the order's total. Stock goes
   down as orders are paid: left = stock minus paid and collected orders.
   Connected: MC.call() asks the database (merch_shop, merch_shops, my_merch,
   save_merch_item, delete_merch_item, place_merch_order, cancel_merch_order,
   record_order_payment, collect_merch_order, reverse_payment), which checks
   every rule. Demo: the same functions worked out here from
   DEMO.merchItems, DEMO.merchOrders and DEMO.payments, with the same rules
   and messages; changes last until the page is reloaded.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO, EV = window.EV, WF = window.WF, M = window.MSCW;
  if (!EV || !WF || !M) return;
  var T = APP.merch || {};
  DEMO.merchItems = DEMO.merchItems || [];   // [{ id, eventId, name, price, sizes: [{ size, stock }], onSaleUntil, closed, createdAt }]
  DEMO.merchOrders = DEMO.merchOrders || []; // [{ id, orderNo, eventId, workerId, status, total, lines: [{ itemId, size, quantity, unitPrice }], placedAt, paidAt, collectedAt, collectedBy, cancelledAt, cancelReason }]
  DEMO.payments = DEMO.payments || [];

  function client() { return window.MSCSave && window.MSCSave.client(); }
  function me() { return (DEMO.currentWorker || {}).id || ''; }
  function noWorker() { return ((APP.meetingNotes || {}).noWorkerRoles || []).indexOf(M.role) !== -1; }
  function holds(perm) { return !!((APP.permissions || {})[perm] || {})[M.role]; }
  function canRunChurch() { return holds('manageMerchandise'); }

  /* ---- Demo: the database's rules for the fictional data ------------------ */
  function need(ok, message) { if (!ok) throw new Error(message); }
  function eventById(id) { return (DEMO.events || []).filter(function (e) { return e.id === id; })[0] || null; }
  function deptById(id) { return (id && WF.department(id)) || null; }
  function ledDept() { var w = DEMO.currentWorker || {}; return WF.scopeOf(M.role, 'sellMerchandise') === 'dept' ? w.leads || w.departmentId || '' : ''; }
  function manager(shop) { return holds('manageMerchandise') || (!!shop && shop === ledDept()); }      // never an event's organiser
  function payee(shop) { var d = deptById(shop); var l = (d && d.leaders) || {}; return !d ? null : l.hod ? d.name + ' HOD' : l.moc ? d.name + ' Minister-in-Charge' : 'Workers’ Directorate'; }
  function live(e) { return !!e && e.status !== 'draft' && e.status !== 'cancelled'; }
  function customer(eventId, workerId) {
    var w = WF.byId(workerId);
    if (!w || (w.status && w.status !== 'active')) return false;
    if (!eventId || deptById(eventId)) return true;
    var e = eventById(eventId);
    return live(e) && EV.isInvited(e, w);
  }
  function itemById(id) { return DEMO.merchItems.filter(function (i) { return i.id === id; })[0] || null; }
  function orderById(id) { return DEMO.merchOrders.filter(function (o) { return o.id === id; })[0] || null; }
  function qty(itemId, size, statuses) {
    return DEMO.merchOrders.reduce(function (n, o) {
      if (statuses.indexOf(o.status) === -1) return n;
      return n + o.lines.reduce(function (k, l) { return k + (l.itemId === itemId && l.size === size ? l.quantity : 0); }, 0);
    }, 0);
  }
  function stock(item, size) { var s = item.sizes.filter(function (x) { return x.size === size; })[0]; return s ? s.stock : 0; }
  function left(item, size) { return Math.max(stock(item, size) - qty(item.id, size, ['paid', 'collected']), 0); }
  function eventOver(e) {
    var ss = EV.sessions(e), last = ss[ss.length - 1];
    return !!last && new Date(last.endsAt) < new Date();
  }
  function onSale(item) {
    if (item.closed || (item.onSaleUntil && new Date(item.onSaleUntil) <= new Date())) return false;
    if (item.eventId && !deptById(item.eventId)) { var e = eventById(item.eventId); if (!live(e) || eventOver(e)) return false; }
    return item.sizes.some(function (s) { return left(item, s.size) > 0; });
  }
  function paidOn(orderId) { return DEMO.payments.reduce(function (n, p) { return n + (p.orderId === orderId ? p.amount : 0); }, 0); }
  function activePayment(orderId) {
    return DEMO.payments.filter(function (p) {
      return p.orderId === orderId && p.kind === 'payment' && !DEMO.payments.some(function (x) { return x.corrects === p.id; });
    }).sort(function (a, b) { return b.receiptNo - a.receiptNo; })[0] || null;
  }
  function shopTitle(eventId) { var e = eventId && eventById(eventId), d = deptById(eventId); return e ? e.title : d ? d.name + ' shop' : (T.churchShop || 'Church merchandise'); }
  function nameOf(id) { var w = WF.byId(id); return w ? WF.displayName(w) : 'Someone'; }
  function deptOf(id) { var w = WF.byId(id), d = w && WF.department(w.departmentId); return d ? d.name : ''; }
  function orderJSON(o) {
    var p = activePayment(o.id);
    return { id: o.id, orderNo: o.orderNo, eventId: o.eventId || null, payee: payee(o.eventId), shopTitle: shopTitle(o.eventId), workerId: o.workerId, name: nameOf(o.workerId),
      department: deptOf(o.workerId), status: o.status, total: o.total, paid: paidOn(o.id), receiptNo: p ? p.receiptNo : null, paymentId: p ? p.id : null,
      placedAt: o.placedAt, paidAt: o.paidAt || null, collectedAt: o.collectedAt || null, collectedBy: o.collectedBy ? nameOf(o.collectedBy) : null,
      cancelledAt: o.cancelledAt || null, cancelReason: o.cancelReason || '',
      lines: o.lines.map(function (l) { var i = itemById(l.itemId); return { itemId: l.itemId, name: i ? i.name : '', size: l.size, quantity: l.quantity, unitPrice: l.unitPrice }; })
        .sort(function (a, b) { return (a.name + a.size).localeCompare(b.name + b.size); }) };
  }
  function itemJSON(i, mgr) {
    return { id: i.id, eventId: i.eventId || null, name: i.name, price: i.price, description: i.description || '', photo: i.photo || '', onSaleUntil: i.onSaleUntil || null, closed: !!i.closed, onSale: onSale(i),
      inOrders: DEMO.merchOrders.some(function (o) { return o.lines.some(function (l) { return l.itemId === i.id; }); }),
      sizes: i.sizes.map(function (s) {
        return mgr ? { size: s.size, stock: s.stock, left: left(i, s.size), ordered: qty(i.id, s.size, ['ordered']), paid: qty(i.id, s.size, ['paid']),
          collected: qty(i.id, s.size, ['collected']) } : { size: s.size, left: left(i, s.size) };
      }) };
  }
  function today() { return EV.fromISO(new Date().toISOString()).date; }
  function moneyFields(p, amount) {
    var ref = String(p.reference || '').trim().replace(/\s+/g, ' ');
    need(p.method === 'cash' || p.method === 'transfer', 'Choose cash or bank transfer.');
    need(ref.length <= 60, 'Keep the reference to 60 characters.');
    need(p.method === 'cash' || ref.length >= 3, 'Enter the bank transfer reference.');
    need(/^\d{4}-\d{2}-\d{2}$/.test(p.paidOn || ''), 'Enter the date it was paid.');
    need(p.paidOn <= today(), 'The date paid can’t be in the future.');
    return { amount: amount, method: p.method, reference: ref, paidOn: p.paidOn };
  }
  function addPayment(o, kind, v, extra) {
    var id = 'mpay' + Date.now().toString(36) + DEMO.payments.length;
    var no = DEMO.payments.reduce(function (n, p) { return Math.max(n, p.receiptNo); }, 0) + 1;
    DEMO.payments.push(Object.assign({ id: id, receiptNo: no, eventId: null, orderId: o.id, workerId: o.workerId, kind: kind, amount: v.amount, method: v.method,
      reference: v.reference, paidOn: v.paidOn, corrects: null, reason: '', recordedBy: me(), recordedAt: new Date().toISOString() }, extra || {}));
    return id;
  }
  function count(list, status) { return list.filter(function (o) { return o.status === status; }).length; }
  function sameShop(a, b) { return (a || null) === (b || null); }

  var demo = {
    merch_shop: function (a) {
      var ev = a.p_event || null, e = ev && eventById(ev);
      need(manager(ev), 'You can’t manage this merchandise.');
      need(!ev || e || deptById(ev), 'This event wasn’t found.');
      var orders = DEMO.merchOrders.filter(function (o) { return sameShop(o.eventId, ev); }).sort(function (p, q) { return q.orderNo - p.orderNo; }).map(orderJSON);
      return { eventId: ev, title: shopTitle(ev), payee: payee(ev), status: e ? e.status : 'scheduled', published: !e || e.status !== 'draft', currency: null,
        items: DEMO.merchItems.filter(function (i) { return sameShop(i.eventId, ev); }).map(function (i) { return itemJSON(i, true); }),
        orders: orders,
        totals: { ordered: count(orders, 'ordered'), orderedValue: orders.reduce(function (n, o) { return n + (o.status === 'ordered' ? o.total : 0); }, 0),
          toCollect: count(orders, 'paid'), collected: count(orders, 'collected'), cancelled: count(orders, 'cancelled'),
          received: orders.reduce(function (n, o) { return n + o.paid; }, 0) } };
    },
    merch_shops: function () {
      var out = [];
      function row(ev) {
        var os = DEMO.merchOrders.filter(function (o) { return sameShop(o.eventId, ev); }), e = ev && eventById(ev), s = e && EV.sessions(e)[0];
        return { eventId: ev, title: shopTitle(ev), payee: payee(ev), startsAt: s ? s.startsAt : null, items: DEMO.merchItems.filter(function (i) { return sameShop(i.eventId, ev); }).length,
          toCollect: count(os, 'paid'), ordered: count(os, 'ordered') };
      }
      if (canRunChurch()) out.push(row(null));
      (DEMO.departments || []).forEach(function (d) {
        if (manager(d.id) && (d.id === ledDept() || DEMO.merchItems.some(function (i) { return i.eventId === d.id; }))) out.push(row(d.id));
      });
      (DEMO.events || []).forEach(function (e) {
        if (manager(e.id) && DEMO.merchItems.some(function (i) { return i.eventId === e.id; })) out.push(row(e.id));
      });
      return out;
    },
    my_merch: function () {
      need(me() && !noWorker(), 'Only workers order merchandise.');
      var shops = [], seen = {};
      DEMO.merchItems.forEach(function (i) {
        var k = i.eventId || '';
        if (seen[k] || !onSale(i) || !customer(i.eventId, me())) return;
        seen[k] = true;
        var e = i.eventId && eventById(i.eventId), s = e && EV.sessions(e)[0];
        shops.push({ eventId: i.eventId || null, title: shopTitle(i.eventId), payee: payee(i.eventId), startsAt: s ? s.startsAt : null,
          items: DEMO.merchItems.filter(function (x) { return sameShop(x.eventId, i.eventId) && onSale(x); }).map(function (x) { return itemJSON(x, false); }) });
      });
      shops.sort(function (a, b) { var r = function (s) { return !s.eventId ? 0 : s.payee ? 1 : 2; }; return r(a) - r(b); });
      return { currency: null, shops: shops,
        orders: DEMO.merchOrders.filter(function (o) { return o.workerId === me(); }).sort(function (p, q) { return q.orderNo - p.orderNo; }).map(function (o) {
          var j = orderJSON(o); delete j.workerId; delete j.name; delete j.department; delete j.collectedBy; delete j.paymentId; return j;
        }) };
    },
    save_merch_item: function (a) {
      var old = a.p_id ? itemById(a.p_id) : null, p = a.p || {}, ev;
      if (a.p_id) { need(old && manager(old.eventId), 'This item wasn’t found.'); ev = old.eventId || null; }
      else {
        ev = p.eventId || null;
        need(manager(ev), 'You can’t list merchandise here.');
        need(!ev || deptById(ev) || (eventById(ev) && eventById(ev).status !== 'cancelled'), 'This event is cancelled.');
      }
      var nm = String(p.name || '').trim().replace(/\s+/g, ' '), pr = Math.round(Number(p.price) * 100) / 100, sizes = [], labels = [];
      need(nm.length >= 2 && nm.length <= 80, 'Name the item in 2 to 80 characters.');
      need(!DEMO.merchItems.some(function (i) { return sameShop(i.eventId, ev) && i.name.toLowerCase() === nm.toLowerCase() && i.id !== a.p_id; }), 'There’s already an item with this name.');
      need(isFinite(pr) && pr > 0 && pr <= 1000000, 'Enter a price greater than 0.');
      (p.sizes || []).forEach(function (x) {
        var s = String(x.size || '').trim(), st = Number(x.stock);
        need(s.length <= 20, 'Keep each size to 20 characters.');
        need(st % 1 === 0 && st >= 0 && st <= 100000, 'Enter the number in stock for each size, from 0.');
        need(labels.indexOf(s.toLowerCase()) === -1, 'The size “' + s + '” is listed twice.');
        labels.push(s.toLowerCase());
        if (old) {
          var taken = qty(old.id, s, ['paid', 'collected']);
          need(st >= taken, taken + ' already paid for' + (s ? ' in size ' + s : '') + ', so the stock can’t be lower than that.');
        }
        sizes.push({ size: s, stock: st });
      });
      need(sizes.length >= 1 && sizes.length <= 12, 'Give 1 to 12 sizes, with the number in stock for each.');
      need(sizes.length === 1 || labels.indexOf('') === -1, 'Name every size, or give just one line with no size.');
      if (old) {
        need(!DEMO.merchOrders.some(function (o) {
          return o.status !== 'cancelled' && o.lines.some(function (l) { return l.itemId === old.id && labels.indexOf(l.size.toLowerCase()) === -1; });
        }), 'A size you removed is in an order. Keep it, with its stock set to what’s needed.');
      }
      var until = p.onSaleUntil || null;
      need(!until || new Date(until) > new Date() || (old && until === old.onSaleUntil), 'The closing time must be in the future.');
      var words = String(p.description || '').trim();
      need(words.length <= 500, 'Keep the description to 500 characters.');
      if (old) { Object.assign(old, { name: nm, price: pr, description: words, photo: p.photo || '', sizes: sizes, onSaleUntil: until, closed: !!p.closed }); return old.id; }
      var id = 'mi' + Date.now().toString(36);
      DEMO.merchItems.push({ id: id, eventId: ev, name: nm, price: pr, description: words, photo: p.photo || '', sizes: sizes, onSaleUntil: until, closed: !!p.closed, createdAt: new Date().toISOString() });
      return id;
    },
    delete_merch_item: function (a) {
      var i = itemById(a.p_id);
      need(i && manager(i.eventId), 'This item wasn’t found.');
      need(!DEMO.merchOrders.some(function (o) { return o.lines.some(function (l) { return l.itemId === i.id; }); }), 'Someone has ordered this item, so it can’t be deleted. Close it instead.');
      DEMO.merchItems.splice(DEMO.merchItems.indexOf(i), 1);
    },
    place_merch_order: function (a) {
      var ev = a.p_event || null, lines = a.p_lines || [], seen = [], out = [], total = 0;
      need(me() && !noWorker(), 'Only workers order merchandise.');
      need(customer(ev, me()), 'You can’t order from here.');
      need(lines.length >= 1 && lines.length <= 20, 'Choose at least one item.');
      lines.forEach(function (x) {
        var it = itemById(x.itemId);
        need(it && sameShop(it.eventId, ev), 'An item in your order wasn’t found.');
        need(onSale(it), '“' + it.name + '” is no longer on sale.');
        var s = String(x.size || '').trim(), q = Number(x.quantity);
        need(it.sizes.some(function (z) { return z.size === s; }), 'Choose a size for “' + it.name + '”.');
        need(q % 1 === 0 && q >= 1 && q <= 10, 'Order from 1 to 10 of each.');
        need(seen.indexOf(it.id + '|' + s) === -1, '“' + it.name + '” is in your order twice. Change the number instead.');
        seen.push(it.id + '|' + s);
        need(q <= left(it, s), 'Only ' + left(it, s) + ' left of “' + it.name + '”' + (s ? ' in size ' + s : '') + '.');
        out.push({ itemId: it.id, size: s, quantity: q, unitPrice: it.price });
        total += q * it.price;
      });
      var id = 'mo' + Date.now().toString(36), no = DEMO.merchOrders.reduce(function (n, o) { return Math.max(n, o.orderNo); }, 0) + 1;
      DEMO.merchOrders.push({ id: id, orderNo: no, eventId: ev, workerId: me(), status: 'ordered', total: total, lines: out, placedAt: new Date().toISOString() });
      return id;
    },
    cancel_merch_order: function (a) {
      var o = orderById(a.p_order);
      need(o, 'This order wasn’t found.');
      var mgr = manager(o.eventId), why = String(a.p_reason || '').trim();
      need(mgr || o.workerId === me(), 'This order wasn’t found.');
      need(o.status === 'ordered' || o.status === 'paid', o.status === 'collected' ? 'This order has been collected, so it can’t be cancelled.' : 'This order is already cancelled.');
      if (!mgr) { need(o.status === 'ordered', 'This order is paid. Ask the ' + (payee(o.eventId) || 'Workers’ Directorate') + ' to cancel it and refund you.'); why = 'Cancelled by the worker'; }
      else need((T.cancelReasons || []).concat('Cancelled by the worker').indexOf(why) !== -1, 'Choose the reason for cancelling.');
      var paid = paidOn(o.id);
      if (paid > 0) {
        need(a.p_refund, 'This order is paid. Enter how the money was given back.');
        addPayment(o, 'refund', moneyFields(a.p_refund, -paid));
      }
      Object.assign(o, { status: 'cancelled', cancelledAt: new Date().toISOString(), cancelReason: why });
    },
    record_order_payment: function (a) {
      var o = orderById(a.p_order);
      need(o && manager(o.eventId), 'This order wasn’t found.');
      need(o.status === 'ordered', o.status === 'cancelled' ? 'This order is cancelled.' : 'This order is already paid.');
      o.lines.forEach(function (l) {
        var it = itemById(l.itemId);
        need(l.quantity <= left(it, l.size), 'Only ' + left(it, l.size) + ' left of “' + it.name + '”' + (l.size ? ' in size ' + l.size : '') +
          ', so this order can’t be paid. Add stock or cancel the order.');
      });
      var id = addPayment(o, 'payment', moneyFields(a.p || {}, o.total - paidOn(o.id)));
      Object.assign(o, { status: 'paid', paidAt: new Date().toISOString() });
      return id;
    },
    collect_merch_order: function (a) {
      var o = orderById(a.p_order);
      need(o && manager(o.eventId), 'This order wasn’t found.');
      if (a.p_undo) {
        need(o.status === 'collected', 'This order isn’t marked as collected.');
        Object.assign(o, { status: 'paid', collectedAt: null, collectedBy: null });
      } else {
        need(o.status === 'paid', o.status === 'ordered' ? 'Record the payment first.' : o.status === 'collected' ? 'This order is already collected.' : 'This order is cancelled.');
        Object.assign(o, { status: 'collected', collectedAt: new Date().toISOString(), collectedBy: me() });
      }
    },
    // Order payments only here; event fee reversals are in payments.js
    reverse_payment: function (a) {
      var p = DEMO.payments.filter(function (x) { return x.id === a.p_id; })[0], o = p && orderById(p.orderId);
      need(p && o && manager(o.eventId), 'This payment wasn’t found.');
      need(p.kind !== 'reversal', 'A reversal can’t itself be reversed. Record the payment again instead.');
      need(((APP.payments || {}).reasons || []).indexOf(a.p_reason) !== -1, 'Choose the reason for the reversal.');
      need(!DEMO.payments.some(function (x) { return x.corrects === p.id; }), 'This entry has already been reversed.');
      need(p.kind === 'payment' && o.status === 'paid', o.status === 'collected' ? 'This order has been collected. Mark it as not collected first.'
        : 'Only the payment of a paid order that hasn’t been collected can be reversed.');
      var id = addPayment(o, 'reversal', { amount: -p.amount, method: p.method, reference: p.reference, paidOn: p.paidOn }, { corrects: p.id, reason: a.p_reason });
      Object.assign(o, { status: 'ordered', paidAt: null });
      return id;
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

  /** "O-000012" */
  function orderText(no) { return (T.orderPrefix || 'O-') + String(no).padStart(6, '0'); }
  /** "2 × Workers’ T-shirt (M)" */
  function lineText(l) { return l.quantity + ' × ' + l.name + (l.size ? ' (' + l.size + ')' : ''); }

  window.MC = { call: call, noWorker: noWorker, canRunChurch: canRunChurch, orderText: orderText, lineText: lineText };
})();
