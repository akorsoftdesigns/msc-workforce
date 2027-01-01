/* ==========================================================================
   MSC Workforce — Merchandise (merchandise.html), Step 4.7
   Workers only, collected in person: no delivery address is collected.
   The Directorate runs every shop (APP.permissions.manageMerchandise); a head
   of department runs their own department's (sellMerchandise).
   merchandise.html           Every worker: the shop (pictures, a page for each
                              item, a cart), and their orders (cancel one until
                              it's paid). The people who sell also get the
                              shops they manage. The cart stays on this device.
   merchandise.html?e=church  The church shop, for the people who run it.
   merchandise.html?e=ID      One department's or event's shop, for the people who run it:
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
  /** Who a worker pays: a department's head, or the church office */
  function payTo(x) { return 'the ' + (x.payee || 'church office'); }
  function shopParam(eventId) { return eventId ? encodeURIComponent(eventId) : 'church'; }

  /* ---- Pictures ----------------------------------------------------------------- */
  // Connected, pictures are private to signed-in workers: short-lived links, asked for once each
  var links = {};
  function picHTML(it) {
    var src = it.photo || links[it.photoPath] || '';
    return '<span class="shop-pic"' + (it.photoPath && !src ? ' data-pic="' + esc(it.photoPath) + '"' : '') + '>' + (src ? '<img src="' + esc(src) + '" alt="">' : icon('shirt')) + '</span>';
  }
  function showPics() {
    var db = Save && Save.client(), boxes = document.querySelectorAll('[data-pic]'), want = [];
    boxes.forEach(function (b) { var p = b.getAttribute('data-pic'); if (!links[p] && want.indexOf(p) === -1) want.push(p); });
    function paint() {
      document.querySelectorAll('[data-pic]').forEach(function (b) {
        var src = links[b.getAttribute('data-pic')];
        if (!src) return;
        b.removeAttribute('data-pic');
        b.innerHTML = '<img src="' + esc(src) + '" alt="">';
      });
    }
    if (!db || !want.length) { paint(); return; }
    db.storage.from('merch-photos').createSignedUrls(want, 3600).then(function (r) {
      (r.data || []).forEach(function (x) { if (x.signedUrl) links[x.path] = x.signedUrl; });
      paint();
    }).catch(function () {});                  // no pictures: the icon stays
  }

  /* ---- The cart: kept on this device for this person -------------------------------- */
  var CART = 'mscw.cart', who = (window.DEMO.currentWorker || {}).id || '', cart = [];
  try { var kept = JSON.parse(localStorage.getItem(CART) || 'null'); if (kept && kept.who === who) cart = kept.lines || []; } catch (e) { /* storage blocked: this visit only */ }
  function keepCart() {
    try { if (cart.length) localStorage.setItem(CART, JSON.stringify({ who: who, lines: cart })); else localStorage.removeItem(CART); } catch (e) { /* this visit only */ }
    var n = cart.reduce(function (k, l) { return k + l.quantity; }, 0);
    $('mc-cart').innerHTML = icon('cart') + ' Cart' + (n ? ' <span class="shop-count">' + n + '</span>' : '');
  }
  function found(id) {
    var hit = null;
    (mine ? mine.shops : []).forEach(function (s) { s.items.forEach(function (it) { if (it.id === id) hit = { shop: s, item: it }; }); });
    return hit;
  }
  function leftOf(it, size) { var s = it.sizes.filter(function (x) { return x.size === size; })[0]; return s ? s.left : 0; }
  function most(it, size) { return Math.min(T.maxQuantity || 10, leftOf(it, size)); }
  /** Drops what's no longer on sale and lowers a number that's no longer in stock */
  function tidyCart() {
    cart = cart.filter(function (l) {
      var f = found(l.itemId), n = f ? most(f.item, l.size) : 0;
      l.quantity = Math.min(l.quantity, n);
      return l.quantity > 0;
    });
    keepCart();
  }
  function stepper(n, max, name) {
    return '<span class="stepper" data-max="' + max + '"><button type="button" data-step="-1" aria-label="One less' + esc(name || '') + '">' + icon('minus') + '</button><output aria-live="polite">' + n + '</output>' +
      '<button type="button" data-step="1" aria-label="One more' + esc(name || '') + '">' + icon('plus') + '</button></span>';
  }
  function stepped(b) {           // the new number, or null at an end
    var s = b.closest('.stepper'), out = s.querySelector('output'), n = Number(out.textContent) + Number(b.getAttribute('data-step'));
    if (n > Number(s.getAttribute('data-max'))) { UI.toast('That’s the most you can order.'); return null; }
    return n;
  }

  /* ---- Every worker ---------------------------------------------------------- */
  function stockNote(it) {
    var n = it.sizes.reduce(function (k, s) { return k + s.left; }, 0);
    return n <= 5 ? 'Only ' + n + ' left' : '';
  }
  function shopHTML(s) {
    var key = s.eventId || 'church';
    return '<section class="page-section" aria-labelledby="sh-' + esc(key) + '"><h2 class="shop-title" id="sh-' + esc(key) + '">' + esc(s.eventId ? s.title : 'Church shop') +
      (s.startsAt ? '<span class="card-title-sub">' + esc(EV.day(s.startsAt)) + '</span>' : '') + '</h2><ul class="shop-grid" role="list">' +
      s.items.map(function (it) {
        return '<li><button class="shop-card" type="button" data-item="' + esc(it.id) + '" id="p-' + esc(it.id) + '">' + picHTML(it) + '<span class="shop-info"><span class="shop-name">' + esc(it.name) + '</span>' +
          '<span class="shop-price">' + esc(money(it.price)) + '</span>' + (stockNote(it) ? '<span class="shop-left">' + esc(stockNote(it)) + '</span>' : '') + '</span></button></li>';
      }).join('') + '</ul></section>';
  }
  function openItem(id) {
    var f = found(id), it = f && f.item;
    if (!it) return;
    var one = it.sizes.length === 1 && !it.sizes[0].size, first = it.sizes.filter(function (s) { return s.left; })[0];
    var fields = [{ name: 'about', label: 'About this item', type: 'custom', html: '<div class="shop-big">' + picHTML(it) + '<p class="shop-price">' + esc(money(it.price)) + '</p>' + (it.description ? '<p>' + esc(it.description) + '</p>' : '') +
      (it.onSaleUntil ? '<p class="hint">On sale until ' + esc(EV.day(it.onSaleUntil) + ', ' + EV.time(it.onSaleUntil)) + '</p>' : '') + '</div>' }];
    if (!one) fields.push({ name: 'size', label: 'Size', type: 'custom', html: '<div class="shop-sizes">' + it.sizes.map(function (s) {
      return '<label><input type="radio" name="sz" value="' + esc(s.size) + '"' + (s.left ? '' : ' disabled') + '><span>' + esc(s.size) + (s.left ? '' : '<span class="sr-only"> sold out</span>') + '</span></label>';
    }).join('') + '</div>' });
    fields.push({ name: 'many', label: 'How many', type: 'custom', html: stepper(1, one ? most(it, '') : most(it, first ? first.size : '')) });
    UI.openForm({
      title: it.name, submitLabel: 'Add to cart', fields: fields,
      onReady: function (form) {
        form.querySelector('[data-name="about"]').classList.add('shop-field', 'is-bare');
        var out = form.querySelector('.stepper output');
        form.addEventListener('click', function (e) { var b = e.target.closest('[data-step]'); if (!b) return; var n = stepped(b); if (n) out.textContent = n; });
        form.addEventListener('change', function (e) {
          if (e.target.name !== 'sz') return;
          var max = most(it, e.target.value);
          out.parentNode.setAttribute('data-max', max);
          if (Number(out.textContent) > max) out.textContent = max;
        });
        showPics();
      },
      collect: function (form) {
        var sz = form.querySelector('input[name="sz"]:checked');
        return { size: one ? '' : sz ? sz.value : null, quantity: Number(form.querySelector('.stepper output').textContent) };
      },
      validate: function (v) { return v.size === null ? { size: { text: 'Choose a size.', focus: 'input:not(:disabled)' } } : {}; },
      onSave: function (v) {
        var line = cart.filter(function (l) { return l.itemId === it.id && l.size === v.size; })[0], max = most(it, v.size);
        if (line) line.quantity = Math.min(line.quantity + v.quantity, max); else cart.push({ itemId: it.id, size: v.size, quantity: v.quantity });
        keepCart();
        UI.toast(it.name + ' is in your cart.');
      }
    });
  }
  function cartHTML() {
    var total = 0, to = [];
    var rows = cart.map(function (l, i) {
      var f = found(l.itemId), it = f.item; if (to.indexOf(payTo(f.shop)) === -1) to.push(payTo(f.shop)); total += l.quantity * it.price;
      return '<li class="cart-line" data-line="' + i + '">' + picHTML(it) + '<span><b>' + esc(it.name) + '</b>' + (l.size ? '<span class="hint">Size ' + esc(l.size) + '</span>' : '') + '</span>' +
        '<span class="shop-price">' + esc(money(l.quantity * it.price)) + '</span>' +
        '<span class="cart-act">' + stepper(l.quantity, most(it, l.size), ': ' + it.name) + '<button class="btn-link" type="button" data-drop>Remove<span class="sr-only"> ' + esc(it.name) + '</span></button></span></li>';
    }).join('');
    return '<ul class="cart-lines" role="list">' + rows + '</ul><p class="cart-total"><span>Total</span><span class="shop-price">' + esc(money(total)) + '</span></p>' +
      '<p class="hint">Pay ' + esc(to.join(' and ')) + ' in cash or by bank transfer, then collect in person. You can cancel until it’s paid.</p>';
  }
  function emptyCart() {
    UI.show({ title: 'Your cart', html: '<div class="empty-state">' + icon('cart') + '<p>Your cart is empty.</p></div>' });
  }
  function openCart() {
    if (!mine) return;
    tidyCart();
    if (!cart.length) { emptyCart(); return; }
    UI.openForm({
      title: 'Your cart', submitLabel: 'Place order',
      fields: [{ name: 'lines', label: 'Items', type: 'custom', html: '<div id="cart-box">' + cartHTML() + '</div>' }],
      onReady: function (form) {
        form.querySelector('[data-name="lines"]').classList.add('shop-field', 'is-bare');
        showPics();
        form.addEventListener('click', function (e) {
          var b = e.target.closest('[data-step], [data-drop]');
          if (!b) return;
          var i = Number(b.closest('[data-line]').getAttribute('data-line')), n = b.hasAttribute('data-drop') ? 0 : stepped(b);
          if (n === null) return;
          if (n > 0) cart[i].quantity = n; else cart.splice(i, 1);
          keepCart();
          if (!cart.length) { emptyCart(); return; }
          form.querySelector('#cart-box').innerHTML = cartHTML(); showPics();
          var again = form.querySelector('[data-line="' + Math.min(i, cart.length - 1) + '"] ' + (n > 0 ? '[data-step="' + b.getAttribute('data-step') + '"]' : '[data-drop]'));
          if (again) again.focus();
        });
      },
      onSave: placeCart
    });
  }
  /** One order for each shop in the cart (the church shop, an event's shop). What has been ordered leaves the cart at once. */
  function placeCart() {
    var keys = [], placed = 0;
    cart.forEach(function (l) { var k = found(l.itemId).shop.eventId || ''; if (keys.indexOf(k) === -1) keys.push(k); });
    return keys.reduce(function (p, k) {
      return p.then(function () {
        var inShop = function (l) { return (found(l.itemId).shop.eventId || '') === k; };
        return MC.call('place_merch_order', { p_event: k || null, p_lines: cart.filter(inShop) }).then(function () {
          cart = cart.filter(function (l) { return !inShop(l); }); keepCart(); placed++;
        });
      });
    }, Promise.resolve()).then(loadMine, function (err) { return loadMine().then(function () { throw err; }); }).then(function () {
      refocus('#mc-orders-title', 'mc-orders');
      UI.toast((placed > 1 ? placed + ' orders placed' : 'Order placed') + note() + '.');
    });
  }
  function myOrderHTML(o) {
    return '<li class="py-entry" id="o-' + esc(o.id) + '" tabindex="-1"><span class="py-entry-main"><strong>' + esc(MC.orderText(o.orderNo)) + '</strong> · ' + esc(o.shopTitle) + ' ' + statusPill(o.status) + '</span>' +
      '<span class="mc-lines">' + esc(linesText(o)) + ' · <strong>' + esc(money(o.total)) + '</strong></span>' +
      '<span class="hint">' + esc(o.status === 'ordered' ? 'Pay ' + payTo(o) + ', then collect it in person.'
        : o.status === 'paid' ? 'Paid' + (o.receiptNo ? ' · receipt ' + PY.receiptText(o.receiptNo) : '') + '. Collect it in person.'
        : o.status === 'collected' ? 'Collected ' + EV.day(o.collectedAt) + (o.receiptNo ? ' · receipt ' + PY.receiptText(o.receiptNo) : '') + '.'
        : o.cancelReason === 'Cancelled by the worker' ? 'You cancelled this order.' : 'Cancelled' + (o.cancelReason ? ': ' + o.cancelReason : '') + '.') + '</span>' +
      (o.status === 'ordered' ? '<button class="btn-link" type="button" data-cancel="' + esc(o.id) + '">Cancel this order<span class="sr-only"> ' + esc(MC.orderText(o.orderNo)) + '</span></button>' : '') + '</li>';
  }
  function renderMine() {
    tidyCart(); $('mc-cart').hidden = false;
    $('mc-shops').innerHTML = mine.shops.length ? mine.shops.map(shopHTML).join('')
      : '<section class="card page-section"><div class="empty-state">' + icon('shirt') + '<p>Nothing is on sale right now.</p></div></section>';
    showPics();
    $('mc-orders').innerHTML = mine.orders.length ? '<ul class="py-entries" role="list">' + mine.orders.map(myOrderHTML).join('') + '</ul>'
      : '<p class="hint">You haven’t ordered anything.</p>';
  }
  function renderRun(list) {
    $('mc-run').innerHTML = list.length || MC.canRunChurch() ? '<section class="card page-section no-print" aria-labelledby="mc-run-title"><h2 class="card-title" id="mc-run-title">' + (list.length === 1 ? 'Your shop' : 'Manage the shops') + '</h2><p class="hint">Add items, see orders and record payments.</p>' +
      '<ul class="unit-rows" role="list">' + list.map(function (s) {
        return '<li class="unit-row"><div class="unit-row-main"><a class="unit-row-name" href="merchandise.html?e=' + shopParam(s.eventId) + '">' + esc(s.eventId ? s.title : 'Church shop') + '</a>' +
          '<span class="unit-row-meta">' + esc((s.startsAt ? EV.day(s.startsAt) + ' · ' : '') + s.items + (s.items === 1 ? ' item' : ' items') + ' · ' +
            s.ordered + ' not paid · ' + s.toCollect + ' to collect') + '</span></div>' +
          '<a class="btn btn-outline btn-sm" href="merchandise.html?e=' + shopParam(s.eventId) + '">Open<span class="sr-only"> ' + esc(s.eventId ? s.title : 'Church shop') + '</span></a></li>';
      }).join('') + '</ul>' + (MC.canRunChurch() ? '<p class="hint">To sell at an event, open it under <a href="events.html">Events</a> and choose “Merchandise”. Heads of department run their own shops.</p>' : '') + '</section>' : '';
  }
  function loadMine() {
    $('mc-mine-view').hidden = false;
    var jobs = [MC.call('merch_shops').then(renderRun)];
    if (MC.noWorker()) { $('mc-shops').innerHTML = ''; $('mc-orders').innerHTML = '<p class="hint">Your account has no worker record, so you can’t order.</p>'; }
    else jobs.push(MC.call('my_merch').then(function (m) { mine = m; renderMine(); }));
    return Promise.all(jobs).catch(function (err) { problem(err.message); });
  }
  $('mc-shops').addEventListener('click', function (ev) { var b = ev.target.closest('[data-item]'); if (b) openItem(b.getAttribute('data-item')); });
  $('mc-cart').addEventListener('click', openCart);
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
    return '<div class="mc-admin-item" id="i-' + esc(it.id) + '" tabindex="-1">' + picHTML(it) + '<div class="mc-item-head"><span class="mc-item-name">' + esc(it.name) + '</span> <span class="mc-item-price">' + esc(money(it.price)) + '</span> ' +
      '<span class="pill status-pill' + (st === 'On sale' ? ' status-active' : '') + '">' + esc(st) + '</span>' +
      '<span class="mc-item-actions"><button class="event-act" type="button" data-act="edit|' + esc(it.id) + '">' + icon('pencil') + 'Edit' + nm + '</button>' +
      (it.inOrders ? '' : ' <button class="event-act" type="button" data-act="delete|' + esc(it.id) + '">' + icon('trash') + 'Delete' + nm + '</button>') + '</span></div>' +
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
    $('mc-lead').textContent = 'Workers order here, pay ' + payTo(shop) + ' and collect in person.' +
      (shop.status === 'cancelled' ? ' This event is cancelled.' : '');
    $('mc-draft').hidden = shop.published;
    $('mc-draft').textContent = shop.published ? '' : 'This event is a draft. You can add items now; workers can order once it’s published.';
    $('mc-add').hidden = shop.status === 'cancelled';
    $('mc-items').innerHTML = shop.items.length ? shop.items.map(itemHTML).join('') : '<p class="hint">No items yet. Add each thing workers can order, such as a T-shirt with its sizes.</p>';
    showPics();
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
  /* The picture: made square and small on this device before it's sent */
  var picked = null;             // { url, blob } chosen now · 'none' = taken away · null = as it was
  function squarePicture(file) {
    return new Promise(function (yes, no) {
      var url = URL.createObjectURL(file), img = new Image(), bad = function () { URL.revokeObjectURL(url); no(new Error('That picture couldn’t be opened. Please choose another.')); };
      img.onerror = bad;
      img.onload = function () {
        var side = Math.min(img.naturalWidth, img.naturalHeight), to = Math.min(side, 1000), c = document.createElement('canvas'), g = c.getContext('2d');
        if (!side) { bad(); return; }
        c.width = c.height = to;
        g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, to, to);          // see-through pictures get white, not black
        g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, to, to);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (b) yes({ blob: b, url: c.toDataURL('image/jpeg', 0.86) }); else bad(); }, 'image/jpeg', 0.86);
      };
      img.src = url;
    });
  }
  function upHTML(it) {
    var has = picked === 'none' ? false : !!(picked || (it && (it.photo || it.photoPath)));
    return '<div class="shop-up">' + picHTML(picked && picked !== 'none' ? { photo: picked.url } : has ? it : {}) + '<div class="shop-up-btns"><label class="btn btn-outline btn-sm">' + icon('upload') + (has ? ' Change picture' : ' Upload a picture') +
      '<input type="file" accept="image/*" aria-label="Picture of the item"></label>' + (has ? '<button class="btn-link" type="button" data-nopic>Remove picture</button>' : '') + '</div></div>';
  }
  /** Sends a new picture, if there is one, then gives the answer for the item: { photoPath } or, in the demo, { photo } */
  function sendPicture(it) {
    var db = Save && Save.client();
    if (!db) return Promise.resolve({ photo: picked === 'none' ? '' : picked ? picked.url : (it && it.photo) || '' });
    if (!picked || picked === 'none') return Promise.resolve({ photoPath: picked === 'none' ? '' : (it && it.photoPath) || '' });
    var path = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('') + '.jpg';
    return db.storage.from('merch-photos').upload(path, picked.blob, { contentType: 'image/jpeg' }).then(function (r) {
      if (r.error) throw new Error('The picture couldn’t be sent. Check your internet and try again.');
      return { photoPath: path };
    });
  }
  function dropPicture(path) { var db = Save && Save.client(); if (db && path) db.storage.from('merch-photos').remove([path]).then(function () {}, function () {}); }
  function editItem(it) {
    picked = null;
    var until = it && it.onSaleUntil ? EV.fromISO(it.onSaleUntil) : { date: '', time: '' };
    UI.openForm({
      title: it ? 'Edit: ' + it.name : 'Add an item',
      intro: shop.title + '. ' + (it && it.inOrders ? 'Orders already placed keep the price they were placed at.' : 'Workers see the name, price and sizes, and how many are left when it’s 5 or fewer.'),
      submitLabel: it ? 'Save' : 'Add item',
      onReady: function (form) {
        var box = form.querySelector('[data-name="pic"] #pic-box');
        box.addEventListener('change', function (e) {
          var file = e.target.files && e.target.files[0];
          if (file) squarePicture(file).then(function (p) { picked = p; box.innerHTML = upHTML(it); }, function (err) { e.target.value = ''; UI.toast(err.message); });
        });
        box.addEventListener('click', function (e) { if (e.target.closest('[data-nopic]')) { picked = 'none'; box.innerHTML = upHTML(it); } });
        showPics();
      },
      fields: [
        { name: 'pic', label: 'Picture', type: 'custom', html: '<div id="pic-box">' + upHTML(it) + '</div>' },
        { name: 'name', label: 'Item', type: 'text', required: true, maxlength: 80, value: it ? it.name : '', hint: 'For example “Workers’ T-shirt”. 2 to 80 characters.' },
        { name: 'price', label: 'Price (' + (shop.currency || (window.DEMO.settings || {}).currency || TP.currency || 'USD') + ')', type: 'text', required: true, maxlength: 12, value: it ? String(it.price) : '', hint: 'Numbers only.' },
        { name: 'description', label: 'Description', type: 'textarea', maxlength: 500, value: it ? it.description : '' },
        { name: 'stock', label: 'Sizes and stock', type: 'text', required: true, maxlength: 300, value: it ? stockText(it.sizes) : '', hint: T.stockHint || '' },
        { name: 'date', label: 'On sale until (date)', type: 'date', value: until.date, hint: 'Leave blank to sell until stock runs out' + (shopId && !shop.payee ? ' or the event ends.' : '.') },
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
        var p = { eventId: shopId, name: v.name, price: Number(v.price), description: v.description, sizes: parseStock(v.stock), onSaleUntil: v.date && v.time ? EV.toISO(v.date, v.time) : null, closed: !!v.closed };
        var old = it && it.photoPath, sent = '';
        return sendPicture(it).then(function (pic) {
          Object.assign(p, pic); sent = pic.photoPath && pic.photoPath !== old ? pic.photoPath : '';
          return MC.call('save_merch_item', { p_id: it ? it.id : null, p: p });
        }).catch(function (err) { dropPicture(sent); throw err; }).then(function (id) {
          if (old && picked) dropPicture(old); return after(it ? 'Item saved' : 'Item added', '#i-' + (id || '')); });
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
