/* ==========================================================================
   MSC Workforce — charts (31 Dec 2026), window.CHART. No outside library.
   Used by Statistics and My Attendance.

   CHART.donut(id, { parts: [{ key, label, value, color, list }], big, small })
     A pie with a hole. Tap a slice or its line in the key: it stands out, the
     middle shows its share, and "See who" opens its list (data-list).
   CHART.columns(id, [{ label, long, value, shown, note, list }], { top })
     Upright bars. Tap one to open its list; a pointer shows its numbers.
   Both return HTML. Taps are handled here once for every chart on the page;
   data-list buttons are opened by the page that drew them.

   Both fill up once they come into view (31 Dec 2026): the pie clockwise, the bars one
   after another. So do ".funnel" bars on the same page. Speeds: "Charts that fill up" in
   app.css. Nothing moves for people whose device asks for less motion.

   Colours: --c-… in app.css, light and dark, checked for colour-blind people.
   The words and numbers beside each colour say the same thing.
   ========================================================================== */
(function () {
  'use strict';
  var esc = window.MSC.esc, icon = window.icon, R = 80, W = 26;
  var saved = {};                                   // the numbers behind each donut, by id

  function point(turn, r) { var a = (turn - 0.25) * 2 * Math.PI; return (100 + r * Math.cos(a)).toFixed(2) + ' ' + (100 + r * Math.sin(a)).toFixed(2); }
  function slice(from, to) {
    if (to - from > 0.9999) to = from + 0.9999;
    var far = to - from > 0.5 ? 1 : 0, i = R - W;
    return 'M' + point(from, R) + 'A' + R + ' ' + R + ' 0 ' + far + ' 1 ' + point(to, R) + 'L' + point(to, i) + 'A' + i + ' ' + i + ' 0 ' + far + ' 0 ' + point(from, i) + 'Z';
  }
  function percent(n, all) { var p = 100 * n / all; return p > 0 && p < 1 ? 'under 1%' : Math.round(p) + '%'; }

  /* ---- Filling up ------------------------------------------------------------ */
  var still = !window.IntersectionObserver || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), asked = false, eye = null;
  // The pie goes round clockwise: a short wait, then PIE_MS for the full circle. Drawn step by step here
  // because browsers don't always repaint a CSS animation inside an SVG mask.
  var PIE_WAIT = 400, PIE_MS = 2800;
  function sweep(el) {
    var ring = el.querySelector('.donut-sweep'), g = el.querySelector('[mask]'), from = 0;
    if (!ring || !g) return;
    requestAnimationFrame(function step(now) {
      from = from || now;
      var p = Math.min(1, Math.max(0, (now - from - PIE_WAIT) / PIE_MS)), eased = p * p * (3 - 2 * p);   // gentle start and end
      ring.setAttribute('stroke-dashoffset', String(100 - 100 * eased));
      if (p < 1) requestAnimationFrame(step); else g.removeAttribute('mask');    // full: a tapped slice may grow past the ring
    });
  }
  /** Numbers count up from 0 together with their chart (1 Jan 2027). Only the digits change ("88%", "(17)");
      the exact words come back at the end. wait and ms: the same times as the bar or pie beside them. */
  var counting = [];
  function count(el, wait, ms) {
    if (!el) return;
    var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), node, bits = [];
    while ((node = walk.nextNode())) if (/\d/.test(node.nodeValue)) bits.push({ node: node, text: node.nodeValue });
    if (!bits.length) return;
    var from = 0, job = { done: false, end: function () { job.done = true; bits.forEach(function (b) { b.node.nodeValue = b.text; }); } };
    function put(share) { bits.forEach(function (b) { b.node.nodeValue = b.text.replace(/\d+/g, function (d) { return String(Math.round(+d * share)); }); }); }
    put(0);
    counting.push(job);
    requestAnimationFrame(function step(now) {
      if (job.done) return;
      from = from || now;
      var p = Math.min(1, Math.max(0, (now - from - wait) / ms));
      if (p < 1) { put(p * p * (3 - 2 * p)); requestAnimationFrame(step); } else { job.end(); counting.splice(counting.indexOf(job), 1); }
    });
  }
  window.addEventListener('beforeprint', function () { counting.forEach(function (j) { j.end(); }); counting = []; });
  function countIn(el, n) {
    if (el.matches('.donut')) el.querySelectorAll('.donut-mid b, .donut-key b, .donut-key small').forEach(function (x) { count(x, PIE_WAIT, PIE_MS); });
    else if (el.matches('.cols')) el.querySelectorAll('.col-num').forEach(function (x, i) { count(x, 400 + i * 280, 1000); });
    else if (el.matches('.funnel-step')) count(el.querySelector('.funnel-num'), 300 + n * 280, 1100);
    else count(el.querySelector('.stat-value, .wk-rate'), 200 + n * 120, 1600);       // a figure tile, or a worker's row
  }
  function start(el, n) {
    el.style.setProperty('--turn', n);                        // bars that come into view together take turns
    el.classList.remove('is-waiting'); el.classList.add('is-filling');
    if (el.classList.contains('donut')) sweep(el);
    countIn(el, n);
  }
  /** After the page has drawn: everything new waits, empty, until it is seen */
  function soon() {
    if (still || asked) return;
    asked = true;
    requestAnimationFrame(function () {
      asked = false;
      eye = eye || new IntersectionObserver(function (seen) {
        seen.filter(function (x) { return x.isIntersecting; }).forEach(function (x, n) { eye.unobserve(x.target); start(x.target.closest('.donut') || x.target, n); });
      }, { threshold: 0.85 });                                  // nearly all of it on the screen, so none of it is missed
      document.querySelectorAll('.donut:not(.is-filling):not(.is-waiting), .cols:not(.is-filling):not(.is-waiting), .funnel > .funnel-step:not(.is-filling):not(.is-waiting), .stx-tile:not(.is-filling):not(.is-waiting), .wk-row:not(.is-filling):not(.is-waiting)').forEach(function (el) {
        el.classList.add('is-waiting'); eye.observe(el.querySelector('.donut-pic') || el);
      });
    });
  }

  function donut(id, o) {
    var parts = o.parts.filter(function (p) { return p.value > 0; }), all = parts.reduce(function (t, p) { return t + p.value; }, 0), at = 0;
    if (!all) return '<p class="hint">' + esc(o.none || 'Nothing to count yet.') + '</p>';
    saved[id] = { all: all, big: o.big, small: o.small, parts: parts };
    soon();
    return '<div class="donut" id="' + esc(id) + '"><div class="donut-pic"><svg viewBox="0 0 200 200" aria-hidden="true">' +
      (still ? '<g>' : '<mask id="' + esc(id) + '-m" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><circle class="donut-sweep" stroke-dashoffset="100" cx="100" cy="100" r="67" pathLength="100" transform="rotate(-90 100 100)"/></mask><g mask="url(#' + esc(id) + '-m)">') + parts.map(function (p) {
      var from = at / all; at += p.value;
      return '<path class="donut-slice" data-part="' + esc(p.key) + '" style="fill:var(' + p.color + ')" d="' + slice(from, at / all) + '" data-tip="' + esc(p.label + '|' + p.value + ' (' + percent(p.value, all) + ')') + '"/>';
    }).join('') + '</g></svg><div class="donut-mid" aria-hidden="true"><b>' + esc(o.big) + '</b><span>' + esc(o.small) + '</span></div></div>' +
      '<div class="donut-side"><ul class="donut-key" role="list">' + parts.map(function (p) {
        return '<li><button type="button" data-part="' + esc(p.key) + '" aria-pressed="false"><i style="background:var(' + p.color + ')"></i><span>' + esc(p.label) + '</span><b>' + p.value + '</b><small>' + percent(p.value, all) + '</small></button></li>';
      }).join('') + '</ul><div class="donut-more" aria-live="polite"></div></div></div>';
  }
  function choose(box, key) {
    var d = saved[box.id], on = box.getAttribute('data-on') === key ? '' : key, p = d.parts.filter(function (x) { return x.key === on; })[0];
    box.setAttribute('data-on', on);
    box.querySelectorAll('[data-part]').forEach(function (el) {
      var is = el.getAttribute('data-part') === on;
      el.classList.toggle('is-on', is);
      if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', is);
    });
    box.querySelector('.donut-mid').innerHTML = '<b>' + esc(p ? percent(p.value, d.all) : d.big) + '</b><span>' + esc(p ? p.label : d.small) + '</span>';
    box.querySelector('.donut-more').innerHTML = p && p.list ? '<button type="button" class="btn btn-outline btn-sm" data-list="' + esc(p.list) + '">' + esc(p.see || 'See who') + ' ' + icon('arrow-right') + '</button>' : '';
  }

  function columns(id, items, o) {
    o = o || {};
    soon();
    var top = o.top || Math.max.apply(null, items.map(function (i) { return i.value || 0; }).concat([1]));
    return '<div class="cols" id="' + esc(id) + '" style="--n:' + items.length + '">' + items.map(function (i, turn) {
      var h = i.value == null ? 0 : Math.max(i.value ? 2 : 0, 100 * i.value / top);
      return '<button type="button" class="col" style="--turn:' + turn + '" ' + (i.list ? 'data-list="' + esc(i.list) + '"' : 'disabled') + ' data-tip="' + esc((i.long || i.label) + '|' + (i.note || i.shown)) + '">' +
        '<span class="col-room"><span class="col-num' + (i.value == null ? ' is-none' : '') + '" aria-hidden="true">' + esc(i.value == null ? '–' : i.shown) + '</span><span class="col-bar" style="height:' + h.toFixed(1) + '%"></span></span>' +
        '<span class="col-label" aria-hidden="true">' + esc(i.label) + '</span><span class="sr-only">' + esc((i.long || i.label) + ': ' + (i.note || i.shown)) + '</span></button>';
    }).join('') + '</div>';
  }
  /** One thin bar in parts, for a person's row: [{ value, color }] */
  function strip(parts) {
    return '<span class="strip" aria-hidden="true">' + parts.filter(function (p) { return p.value > 0; }).map(function (p) { return '<i style="flex:' + p.value + ';background:var(' + p.color + ')"></i>'; }).join('') + '</span>';
  }

  /* ---- Pointing and tapping -------------------------------------------------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('.donut [data-part]');
    if (el) choose(el.closest('.donut'), el.getAttribute('data-part'));
  });
  var tip = null;
  function hide() { if (tip) tip.hidden = true; }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var el = e.target.closest && e.target.closest('[data-tip]');
    if (!el) { hide(); return; }
    if (!tip) { tip = document.createElement('div'); tip.className = 'chart-tip'; tip.setAttribute('aria-hidden', 'true'); }
    var room = el.closest('dialog') || document.body;          // an open sheet covers the page, so the tip goes inside it
    if (tip.parentNode !== room) room.appendChild(tip);
    var t = el.getAttribute('data-tip').split('|');
    tip.innerHTML = '<b>' + esc(t[1]) + '</b><span>' + esc(t[0]) + '</span>';
    tip.hidden = false;
    tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 14)) + 'px';
    tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + 'px';
  });
  document.addEventListener('scroll', hide, true);

  /* ---- Attendance: the same four parts everywhere ------------------------------ */
  var PARTS = [
    { key: 'present', label: 'Present', color: '--c-present', of: ['present'] },
    { key: 'late', label: 'Late or left early', color: '--c-late', of: ['late', 'left_early'] },
    { key: 'excused', label: 'Excused', color: '--c-excused', of: ['excused'] },
    { key: 'absent', label: 'Absent', color: '--c-absent', of: ['absent'] },
    { key: 'pending', label: 'To be confirmed', color: '--c-pending', of: ['pending_verification'] }
  ];
  /** [{ status }] → the parts with their rows */
  function attendanceParts(rows) {
    return PARTS.map(function (p) {
      var r = rows.filter(function (x) { return p.of.indexOf(x.status) !== -1; });
      return { key: p.key, label: p.label, color: p.color, value: r.length, rows: r };
    });
  }

  window.CHART = { donut: donut, columns: columns, strip: strip, attendanceParts: attendanceParts };
})();
