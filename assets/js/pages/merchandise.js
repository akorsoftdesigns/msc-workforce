/* ==========================================================================
   MSC Workforce — Merchandise (merchandise.html), Step 4.7
   Workers only, collected in person: no delivery address is collected.
   merchandise.html           Every worker: the shops they can order from
                              (the church shop and events they're invited
                              to), their orders (cancel one until it's paid),
                              and the shops this person runs.
   merchandise.html?e=church  The church shop, for the people who run it.
   merchandise.html?e=ID      One event's shop, for the people who run it:
                              items with sizes and stock; orders with tiles
                              that filter them; record a payment (a Step 4.6
                              payment entry), mark collected, reverse a
                              payment, cancel (with a refund if paid); the
                              orders CSV and the printed collection list,
                              each recorded in the export log.
   Every change goes through MC.call (merch.js): the database checks it in
   the live app; the demo applies the same rules in memory.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.MSCW, EV = window.EV, MC = window.MC, PY = window.PY, UI = window.MSCAdmin, Save = window.MSCSave;
  if (!M || !EV || !MC || !PY || M.denied) return;
  var APP = window.APP, esc = M.esc, icon = window.icon, T = APP.merch || {}, TP = APP.payments || {};
  var $ = function (id) { return document.getElementById(id); };
  var param = new URLSearchParams(location.search).get('e') || '';
  var shopId = param === 'church' ? null : param;
  var mine = null, shop = null, filter = 'all';
  var note = function () { return (Save && Save.note) || ''; };
  var methods = TP.methods || { cash: 'Cash', transfer: 'Bank transfer' };
  var STATUS = { ordered: 'Not paid yet', paid: 'Paid · to collect', collected: 'Collected', cancelled: 'Cancelled' };

  function problem(text) { $('mc-problem').hidden = !text; $('mc-problem').textContent = text || ''; }
  function refocus(selector, fallback) {
    setTimeout(function () { (document.querySelector(selector) || $(fallback) || $('main')).focus(); }, 60);
  }
  function money(n, cur) { return PY.money(n, cur || (shop && shop.currency) || (mine && mine.currency)); }
  function today() { return EV.fromISO(new Date().toISOString()).date; }
  function statusPill(s) {
    var cls = s === 'collected' ? ' status-active' : s === 'cancelled' ? '' : ' status-pending';
    return '<span class="pill status-pill' + cls + '">' + esc(STATUS[s] || s) + '</span>';
  }
  function linesText(o) { return o.lines.map(MC.lineText).join(', '); }
  function shopParam(eventId) { return eventId ? encodeURIComponent(eventId) : 'church'; }

  /* ---- Every worker ---------------------------------------------------------- */
  function itemField(shopKey, it) {
    var one = it.sizes.length === 1 && !it.sizes[0].size, idp = 'q-' + shopKey + '-' + it.id;
    var qty = '<label class="label" for="' + esc(idp) + '">How many</label><select class="input mc-qty" id="' + esc(idp) + '" data-item="' + esc(it.id) + '">' +
      Array.apply(null, { length: (T.maxQuantity || 10) + 1 }).map(function (_, n) { return '<option value="' + n + '">' + (n ? n : 'None') + '</option>'; }).join('') + '</select>';
    var size = one ? '<input type="hidden" class="mc-size" data-item="' + esc(it.id) + '" value="">'
      : '<label class="label" for="s-' + esc(idp) + '">Size</label><select class="input mc-size" id="s-' + esc(idp) + '" data-item="' + esc(it.id) + '">' +
        it.sizes.map(function (s) {
          return '<option value="' + esc(s.size) + '"' + (s.left ? '' : ' disabled') + '>' + esc(s.size + (s.left ? (s.left <= 5 ? ' (' + s.left + ' left)' : '') : ' (sold out)')) + '</option>';
        }).join('') + '</select>';
    return '<div class="mc-item"><div class="mc-item-head"><span class="mc-item-name">' + esc(it.name) + '</span><span class="mc-item-price">' + esc(money(it.price)) + '</span></div>' +
      (it.onSaleUntil ? '<p class="hint">On sale until ' + esc(EV.day(it.onSaleUntil) + ', ' + EV.time(it.onSaleUntil)) + '</p>' : '') +
      (one && it.sizes[0].left <= 5 ? '<p class="hint">' + esc(it.sizes[0].left + ' left') + '</p>' : '') +
      '<div class="mc-item-fields">' + (one ? size : '<div class="field">' + size + '</div>') + '<div class="field">' + qty + '</div></div></div>';
  }
  function shopHTML(s) {
    var key = s.eventId || 'church';
    return '<section class="card page-section" aria-labelledby="sh-' + esc(key) + '"><h2 class="card-title" id="sh-' + esc(key) + '" tabindex="-1">' + esc(s.title) +
      (s.startsAt ? '<span class="card-title-sub">' + esc(EV.day(s.startsAt)) + '</span>' : '') + '</h2>' +
      '<form class="mc-shop" data-event="' + esc(s.eventId || '') + '"><div class="mc-items">' + s.items.map(function (it) { return itemField(key, it); }).join('') + '</div>' +
      '<p class="hint">One size of each item per order. For another size, place a second order.</p>' +
      '<button class="btn btn-primary btn-sm" type="submit">' + icon('check') + ' Place order</button></form></section>';
  }
  function myOrderHTML(o) {
    return '<li class="py-entry" id="o-' + esc(o.id) + '" tabindex="-1"><span class="py-entry-main"><strong>' + esc(MC.orderText(o.orderNo)) + '</strong> · ' + esc(o.shopTitle) + ' ' + statusPill(o.status) + '</span>' +
      '<span class="mc-lines">' + esc(linesText(o)) + ' · <strong>' + esc(money(o.total)) + '</strong></span>' +
      '<span class="hint">' + esc(o.status === 'ordered' ? 'Pay the organiser or the church office, then collect it in person.'
        : o.status === 'paid' ? 'Paid' + (o.receiptNo ? ' · receipt ' + PY.receiptText(o.receiptNo) : '') + '. Collect it in person.'
        : o.status === 'collected' ? 'Collected ' + EV.day(o.collectedAt) + (o.receiptNo ? ' · receipt ' + PY.receiptText(o.receiptNo) : '') + '.'
        : o.cancelReason === 'Cancelled by the worker' ? 'You cancelled this order.' : 'Cancelled' + (o.cancelReason ? ': ' + o.cancelReason : '') + '.') + '</span>' +
      (o.status === 'ordered' ? '<button class="btn-link" type="button" data-cancel="' + esc(o.id) + '">Cancel this order<span class="sr-only"> ' + esc(MC.orderText(o.orderNo)) + '</span></button>' : '') + '</li>';
  }
  function renderMine() {
    $('mc-shops').innerHTML = mine.shops.length ? mine.shops.map(shopHTML).join('')
      : '<section class="card page-section"><div class="empty-state">' + icon('shirt') + '<p>Nothing is on sale for you right now.</p></div></section>';
    $('mc-orders').innerHTML = mine.orders.length ? '<ul class="py-entries" role="list">' + mine.orders.map(myOrderHTML).join('') + '</ul>'
      : '<p class="hint">You haven’t ordered anything.</p>';
  }
  function renderRun(list) {
    $('mc-run').innerHTML = list.length || MC.canRunChurch() ? '<section class="card page-section no-print" aria-labelledby="mc-run-title"><h2 class="card-title" id="mc-run-title">Shops you run</h2>' +
      '<ul class="unit-rows" role="list">' + list.map(function (s) {
        return '<li class="unit-row"><div class="unit-row-main"><a class="unit-row-name" href="merchandise.html?e=' + shopParam(s.eventId) + '">' + esc(s.title) + '</a>' +
          '<span class="unit-row-meta">' + esc((s.startsAt ? EV.day(s.startsAt) + ' · ' : '') + s.items + (s.items === 1 ? ' item' : ' items') + ' · ' +
            s.ordered + ' not paid · ' + s.toCollect + ' to collect') + '</span></div></li>';
      }).join('') + '</ul><p class="hint">To sell at an event, open it under <a href="events.html">Events</a> and choose “Merchandise”.</p></section>' : '';
  }
  function loadMine() {
    $('mc-mine-view').hidden = false;
    var jobs = [MC.call('merch_shops').then(renderRun)];
    if (MC.noWorker()) { $('mc-shops').innerHTML = ''; $('mc-orders').innerHTML = '<p class="hint">Your account has no worker record, so you can’t order.</p>'; }
    else jobs.push(MC.call('my_merch').then(function (m) { mine = m; renderMine(); }));
    return Promise.all(jobs).catch(function (err) { problem(err.message); });
  }
  $('mc-shops').addEventListener('submit', function (ev) {
    var form = ev.target.closest('form.mc-shop');
    if (!form) return;
    ev.preventDefault();
    var eventId = form.getAttribute('data-event') || null, s = mine.shops.filter(function (x) { return (x.eventId || null) === eventId; })[0];
    var lines = [], total = 0, words = [];
    form.querySelectorAll('.mc-qty').forEach(function (q) {
      var n = Number(q.value), id = q.getAttribute('data-item');
      if (!n) return;
      var it = s.items.filter(function (x) { return x.id === id; })[0], size = form.querySelector('.mc-size[data-item="' + id + '"]').value;
      lines.push({ itemId: id, size: size, quantity: n });
      total += n * it.price;
      words.push(MC.lineText({ quantity: n, name: it.name, size: size }));
    });
    if (!lines.length) { UI.toast('Choose how many of at least one item.'); return; }
    UI.confirm({ title: 'Place this order?', confirmLabel: 'Place order',
      message: words.join(', ') + '. Total ' + money(total) + '. Pay the organiser or the church office in cash or by bank transfer, then collect it in person. You can cancel it until it’s paid.',
      onConfirm: function () {
        return MC.call('place_merch_order', { p_event: eventId, p_lines: lines }).then(loadMine).then(function () {
          refocus('#mc-orders-title', 'mc-orders'); UI.toast('Order placed' + note() + '.');
        });
      } });
  });
  $('mc-orders').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-cancel]');
    if (!b) return;
    var o = mine.orders.filter(function (x) { return x.id === b.getAttribute('data-cancel'); })[0];
    UI.confirm({ title: 'Cancel ' + MC.orderText(o.orderNo) + '?', message: linesText(o) + '. Nothing has been paid, so nothing needs refunding.', confirmLabel: 'Cancel order',
      onConfirm: function () {
        return MC.call('cancel_merch_order', { p_order: o.id, p_reason: '' }).then(loadMine).then(function () {
          refocus('#mc-orders-title', 'mc-orders'); UI.toast('Order cancelled' + note() + '.');
        });
      } });
  });

  /* ---- One shop, for the people who run it ----------------------------------- */
  function itemStatus(it) {
    if (it.closed) return 'Closed';
    if (it.onSaleUntil && new Date(it.onSaleUntil) <= new Date()) return 'Sale ended';
    if (!it.sizes.some(function (s) { return s.left > 0; })) return 'Sold out';
    return it.onSale ? 'On sale' : 'Not on sale';
  }
  function itemHTML(it) {
    var st = itemStatus(it), nm = '<span class="sr-only">: ' + esc(it.name) + '</span>';
    return '<div class="mc-admin-item" id="i-' + esc(it.id) + '" tabindex="-1"><div class="mc-item-head"><span class="mc-item-name">' + esc(it.name) + '</span> <span class="mc-item-price">' + esc(money(it.price)) + '</span> ' +
      '<span class="pill status-pill' + (st === 'On sale' ? ' status-active' : '') + '">' + esc(st) + '</span>' +
      '<span class="mc-item-actions"><button class="btn-link" type="button" data-act="edit|' + esc(it.id) + '">Edit' + nm + '</button>' +
      (it.inOrders ? '' : ' <button class="btn-link" type="button" data-act="delete|' + esc(it.id) + '">Delete' + nm + '</button>') + '</span></div>' +
      (it.onSaleUntil ? '<p class="hint">On sale until ' + esc(EV.day(it.onSaleUntil) + ', ' + EV.time(it.onSaleUntil)) + '</p>' : '') +
      '<div class="table-wrap"><table class="mc-stock"><caption class="sr-only">Stock for ' + esc(it.name) + '</caption><thead><tr>' +
      '<th scope="col">Size</th><th scope="col">In stock</th><th scope="col">Left</th><th scope="col">Not paid</th><th scope="col">To collect</th><th scope="col">Collected</th></tr></thead><tbody>' +
      it.sizes.map(function (s) {
        return '<tr><th scope="row">' + esc(s.size || 'One size') + '</th><td>' + s.stock + '</td><td>' + s.left + '</td><td>' + s.ordered + '</td><td>' + s.paid + '</td><td>' + s.collected + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }
  function tile(key, n, label, extra) {
    return '<button class="rp-tile' + (filter === key ? ' is-on' : '') + '" type="button" data-filter="' + esc(key) + '" aria-pressed="' + (filter === key) + '">' +
      '<span class="rp-tile-n">' + esc(n) + '</span><span class="rp-tile-label">' + esc(label) + '</span>' + (extra ? '<span class="rp-tile-extra">' + esc(extra) + '</span>' : '') + '</button>';
  }
  var LIST_TITLES = { all: 'All orders', ordered: 'Not paid yet', paid: 'To collect', collected: 'Collected', cancelled: 'Cancelled' };
  function orders() { return shop.orders.filter(function (o) { return filter === 'all' || o.status === filter; }); }
  function orderActions(o) {
    var who = '<span class="sr-only"> ' + esc(MC.orderText(o.orderNo)) + ' for ' + esc(o.name) + '</span>';
    if (o.status === 'ordered') return '<button class="btn btn-primary btn-sm" type="button" data-act="pay|' + esc(o.id) + '">Record payment' + who + '</button>' +
      ' <button class="btn-link" type="button" data-act="cancel|' + esc(o.id) + '">Cancel' + who + '</button>';
    if (o.status === 'paid') return '<button class="btn btn-primary btn-sm" type="button" data-act="collect|' + esc(o.id) + '">Mark collected' + who + '</button>' +
      (o.paymentId ? ' <button class="btn-link" type="button" data-act="reverse|' + esc(o.id) + '">Reverse payment' + who + '</button>' : '') +
      ' <button class="btn-link" type="button" data-act="cancel|' + esc(o.id) + '">Cancel' + who + '</button>';
    if (o.status === 'collected') return '<button class="btn-link" type="button" data-act="uncollect|' + esc(o.id) + '">Not collected' + who + '</button>';
    return '';
  }
  function renderOrders() {
    var t = shop.totals, list = orders();
    $('mc-tiles').innerHTML = tile('all', shop.orders.length, 'All orders', 'Received ' + money(t.received)) +
      tile('ordered', t.ordered, 'Not paid yet', money(t.orderedValue)) + tile('paid', t.toCollect, 'To collect') +
      tile('collected', t.collected, 'Collected') + (t.cancelled ? tile('cancelled', t.cancelled, 'Cancelled') : '');
    $('mc-list-title').textContent = LIST_TITLES[filter] + ' (' + list.length + ')';
    $('mc-list').innerHTML = list.length ? '<div class="table-wrap"><table class="rp-table py-table mc-orders"><caption class="sr-only">' + esc(LIST_TITLES[filter]) + '</caption>' +
      '<thead><tr><th scope="col">Name</th><th scope="col">Items</th><th scope="col">Total</th><th scope="col">Status</th><th scope="col" class="no-print"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
      list.map(function (o) {
        return '<tr id="o-' + esc(o.id) + '" tabindex="-1"><th scope="row">' + esc(o.name) + '<span class="rp-reg">' + esc(MC.orderText(o.orderNo) + (o.department ? ' · ' + o.department : '')) + '</span></th>' +
          '<td>' + esc(linesText(o)) + '</td><td><span class="py-cell-label">Total </span>' + esc(money(o.total)) + '</td>' +
          '<td>' + statusPill(o.status) + (o.receiptNo && o.status !== 'cancelled' ? '<span class="rp-reg">' + esc(PY.receiptText(o.receiptNo)) + '</span>' : '') +
          (o.status === 'cancelled' && o.cancelReason ? '<span class="rp-reg">' + esc(o.cancelReason) + '</span>' : '') + '</td>' +
          '<td class="py-actions no-print">' + orderActions(o) + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="hint">No orders in this list.</p>';
  }
  function renderShop() {
    document.title = shop.title + ' · Merchandise · MSC Workforce';
    $('mc-title').textContent = shop.title;
    $('mc-lead').textContent = 'Workers order here and collect in person. Prices in ' + (shop.currency || (window.DEMO.settings || {}).currency || TP.currency || 'NGN') + '.' +
      (shop.status === 'cancelled' ? ' This event is cancelled.' : '');
    $('mc-draft').hidden = shop.published;
    $('mc-draft').textContent = shop.published ? '' : 'This event is a draft. You can add items now; workers can order once it’s published.';
    $('mc-add').hidden = shop.status === 'cancelled';
    $('mc-items').innerHTML = shop.items.length ? shop.items.map(itemHTML).join('') : '<p class="hint">No items yet. Add each thing workers can order, such as a T-shirt with its sizes.</p>';
    renderOrders();
  }
  function loadShop() {
    $('mc-shop-view').hidden = false;
    return MC.call('merch_shop', { p_event: shopId }).then(function (s) { shop = s; renderShop(); })
      .catch(function (err) { $('mc-shop-view').hidden = true; problem(err.message); });
  }
  function after(msg, focus) { return loadShop().then(function () { refocus(focus, 'mc-title'); UI.toast(msg + note() + '.'); }); }
  function find(id) { return shop.orders.filter(function (o) { return o.id === id; })[0]; }

  function parseStock(text) {
    var parts = String(text || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean), out = [];
    if (parts.length === 1 && /^\d+$/.test(parts[0])) return [{ size: '', stock: Number(parts[0]) }];
    for (var i = 0; i < parts.length; i++) {
      var m = /^(.*\S)\s+(\d+)$/.exec(parts[i]);
      if (!m) return null;
      out.push({ size: m[1], stock: Number(m[2]) });
    }
    return out.length ? out : null;
  }
  function stockText(sizes) { return sizes.map(function (s) { return s.size ? s.size + ' ' + s.stock : String(s.stock); }).join(', '); }
  function editItem(it) {
    var until = it && it.onSaleUntil ? EV.fromISO(it.onSaleUntil) : { date: '', time: '' };
    UI.openForm({
      title: it ? 'Edit: ' + it.name : 'Add an item',
      intro: shop.title + '. ' + (it && it.inOrders ? 'Orders already placed keep the price they were placed at.' : 'Workers see the name, price and sizes, and how many are left when it’s 5 or fewer.'),
      submitLabel: it ? 'Save' : 'Add item',
      fields: [
        { name: 'name', label: 'Item', type: 'text', required: true, maxlength: 80, value: it ? it.name : '', hint: 'For example “Workers’ T-shirt”. 2 to 80 characters.' },
        { name: 'price', label: 'Price (' + (shop.currency || (window.DEMO.settings || {}).currency || TP.currency || 'NGN') + ')', type: 'text', required: true, maxlength: 12, value: it ? String(it.price) : '', hint: 'Numbers only.' },
        { name: 'stock', label: 'Sizes and stock', type: 'text', required: true, maxlength: 300, value: it ? stockText(it.sizes) : '', hint: T.stockHint || '' },
        { name: 'date', label: 'On sale until (date)', type: 'date', value: until.date, hint: 'Leave blank to sell until stock runs out' + (shopId ? ' or the event ends.' : '.') },
        { name: 'time', label: 'On sale until (time)', type: 'time', value: until.time },
        { name: 'closed', label: 'Stop selling now', type: 'checkbox', value: it ? it.closed : false, hint: 'Workers can’t order it. Orders already placed carry on.' }
      ],
      validate: function (v) {
        var err = {};
        if (v.name.replace(/\s+/g, ' ').trim().length < 2) err.name = 'Name the item in 2 to 80 characters.';
        if (!/^\d+(\.\d{1,2})?$/.test(v.price.trim()) || !(Number(v.price) > 0)) err.price = 'Enter a price greater than 0, in numbers only.';
        var sz = parseStock(v.stock);
        if (!sz) err.stock = 'Write each size and its number, separated by commas, for example: S 10, M 15.';
        else if (sz.length > 12) err.stock = 'Keep to 12 sizes.';
        if (v.date && !v.time) err.time = 'Choose a time.';
        if (v.time && !v.date) err.date = 'Choose a date.';
        if (v.date && v.time && new Date(EV.toISO(v.date, v.time)) <= new Date() && !(it && it.onSaleUntil === EV.toISO(v.date, v.time))) err.date = 'The closing time must be in the future.';
        return err;
      },
      onSave: function (v) {
        var p = { eventId: shopId, name: v.name, price: Number(v.price), sizes: parseStock(v.stock), onSaleUntil: v.date && v.time ? EV.toISO(v.date, v.time) : null, closed: !!v.closed };
        return MC.call('save_merch_item', { p_id: it ? it.id : null, p: p }).then(function (id) { return after(it ? 'Item saved' : 'Item added', '#i-' + (id || '')); });
      }
    });
  }
  function payFields() {
    return [
      { name: 'method', label: 'Paid by', type: 'select', required: true, value: 'cash', options: Object.keys(methods).map(function (k) { return { value: k, label: methods[k] }; }) },
      { name: 'reference', label: 'Bank transfer reference', type: 'text', maxlength: 60, value: '', hint: 'Needed for a bank transfer: the reference on the bank statement. Never a card or account number.' },
      { name: 'paidOn', label: 'Date', type: 'date', required: true, value: today() }
    ];
  }
  function checkPay(v) {
    var err = {};
    if (v.method === 'transfer' && (v.reference || '').trim().length < 3) err.reference = 'Enter the bank transfer reference.';
    if (/\d{12,}/.test((v.reference || '').replace(/\s/g, ''))) err.reference = 'This looks like a card or account number. Enter only the transfer reference.';
    if (!v.paidOn) err.paidOn = 'Enter the date.'; else if (v.paidOn > today()) err.paidOn = 'The date can’t be in the future.';
    return err;
  }
  function payDetails(v) { return { method: v.method, reference: (v.reference || '').trim(), paidOn: v.paidOn }; }
  function recordPayment(o) {
    UI.openForm({
      title: 'Record payment: ' + MC.orderText(o.orderNo), submitLabel: 'Record payment',
      intro: o.name + ': ' + linesText(o) + '. ' + money(o.total) + ', paid in full. Once saved, a payment can’t be changed; a mistake is reversed instead.',
      fields: payFields(), validate: checkPay,
      onSave: function (v) {
        return MC.call('record_order_payment', { p_order: o.id, p: payDetails(v) }).then(function () { return after('Payment of ' + money(o.total) + ' recorded for ' + o.name, '#o-' + o.id); });
      }
    });
  }
  function cancelOrder(o) {
    var paid = o.status === 'paid';
    UI.openForm({
      title: 'Cancel ' + MC.orderText(o.orderNo), submitLabel: 'Cancel order',
      intro: o.name + ': ' + linesText(o) + '. ' + (paid ? 'This order is paid, so a refund of ' + money(o.paid) + ' is recorded with it. Enter how the money was given back.' : 'Nothing has been paid.'),
      fields: [{ name: 'reason', label: 'Why', type: 'select', required: true, value: '',
        options: [{ value: '', label: 'Choose a reason' }].concat((T.cancelReasons || []).map(function (r) { return { value: r, label: r }; })) }]
        .concat(paid ? payFields().map(function (f) { if (f.name === 'method') f.label = 'Given back by'; if (f.name === 'paidOn') f.label = 'Date given back'; return f; }) : []),
      validate: function (v) { var err = paid ? checkPay(v) : {}; if (!v.reason) err.reason = 'Choose the reason for cancelling.'; return err; },
      onSave: function (v) {
        return MC.call('cancel_merch_order', { p_order: o.id, p_reason: v.reason, p_refund: paid ? payDetails(v) : null })
          .then(function () { return after(MC.orderText(o.orderNo) + ' cancelled' + (paid ? ' and the refund recorded' : ''), '#mc-list-title'); });
      }
    });
  }
  function reversePayment(o) {
    UI.openForm({
      title: 'Reverse the payment for ' + MC.orderText(o.orderNo), submitLabel: 'Reverse payment',
      intro: o.name + ': ' + money(o.total) + (o.receiptNo ? ', receipt ' + PY.receiptText(o.receiptNo) : '') + '. A new entry cancels it out and the order goes back to “not paid yet”.',
      fields: [{ name: 'reason', label: 'Why', type: 'select', required: true, value: '',
        options: [{ value: '', label: 'Choose a reason' }].concat((TP.reasons || []).map(function (r) { return { value: r, label: r }; })) }],
      validate: function (v) { return v.reason ? {} : { reason: 'Choose the reason for the reversal.' }; },
      onSave: function (v) {
        return MC.call('reverse_payment', { p_id: o.paymentId, p_reason: v.reason }).then(function () { return after('Payment reversed', '#o-' + o.id); });
      }
    });
  }
  function exportFilters(view) { return { event: shopId || 'church', view: view }; }
  function downloadCSV() {
    if (!shop) return;
    var list = orders();
    if (!list.length || !window.RPRINT) { UI.toast('No orders in this list to download.'); return; }
    var rows = list.map(function (o) {
      return [MC.orderText(o.orderNo), o.name, o.department, linesText(o), o.total, o.paid, STATUS[o.status], o.receiptNo && o.status !== 'cancelled' ? PY.receiptText(o.receiptNo) : ''];
    });
    window.RPRINT.log('merch_orders', 'csv', exportFilters(filter), rows.length).then(function (logged) {
      window.RPRINT.csv('merchandise-' + window.RPRINT.slug(shop.title) + '-' + today() + '.csv', T.csvColumns, rows);
      UI.toast('CSV saved (' + rows.length + (rows.length === 1 ? ' row' : ' rows') + ').' + (logged ? ' The download is recorded in the export log.' : ' In the live app the download is recorded in the export log.'));
    }, function (e) { UI.toast('Couldn’t download: ' + e.message); });
  }
  function printCollection() {
    if (!shop || !window.RPRINT) return;
    filter = 'paid'; renderOrders();
    var n = orders().length;
    if (!n) { UI.toast('No paid orders are waiting to be collected.'); return; }
    window.RPRINT.print({ report: 'merch_orders', title: 'Collection list: ' + shop.title, rows: n,
      filters: [['Orders', 'Paid, not yet collected (' + n + ')'], ['Printed for', EV.day(new Date().toISOString())]],
      log: exportFilters('collection') }).catch(function (e) { UI.toast('Couldn’t print: ' + e.message); });
  }
  $('mc-add').addEventListener('click', function () { if (shop) editItem(null); });
  $('mc-csv').addEventListener('click', downloadCSV);
  $('mc-print').addEventListener('click', printCollection);
  $('mc-tiles').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-filter]');
    if (!b) return;
    filter = b.getAttribute('data-filter'); renderOrders(); $('mc-list-title').focus();
  });
  $('mc-shop-view').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b || !shop) return;
    var p = b.getAttribute('data-act').split('|'), it = shop.items.filter(function (x) { return x.id === p[1]; })[0], o = find(p[1]);
    if (p[0] === 'edit') editItem(it);
    else if (p[0] === 'delete') UI.confirm({ title: 'Delete ' + it.name + '?', message: 'Nobody has ordered it, so nobody is affected.', confirmLabel: 'Delete',
      onConfirm: function () { return MC.call('delete_merch_item', { p_id: it.id }).then(function () { return after('Item deleted', '#mc-items-title'); }); } });
    else if (p[0] === 'pay') recordPayment(o);
    else if (p[0] === 'cancel') cancelOrder(o);
    else if (p[0] === 'reverse') reversePayment(o);
    else if (p[0] === 'collect') MC.call('collect_merch_order', { p_order: o.id, p_undo: false }).then(function () { return after(MC.orderText(o.orderNo) + ' collected by ' + o.name, '#mc-list-title'); }, function (e) { UI.toast(e.message); });
    else if (p[0] === 'uncollect') MC.call('collect_merch_order', { p_order: o.id, p_undo: true }).then(function () { return after(MC.orderText(o.orderNo) + ' marked as not collected', '#o-' + o.id); }, function (e) { UI.toast(e.message); });
  });

  /* ---- Start ------------------------------------------------------------------- */
  (param ? loadShop() : loadMine()).then(function () {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.focus();
  });
})();
