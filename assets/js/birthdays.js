/* ==========================================================================
   MSC Workforce — birthday helpers (Step 3.3), shared by the Birthdays page
   and Home.
   A birthday is listed only for an active worker who said yes to "Celebrate
   my birthday" and gave a month and day. Only the name, department and day
   and month are used: never the year or age.
   Connected: the database sends only those (public.birthdays()).
   Demo: worked out here from the fictional workers.
   29 February birthdays are kept on 28 February in other years, as in the
   database (private.birthday_in).
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, DEMO = window.DEMO || {};
  var TZ = APP.timeZone || undefined;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /** Today in the church's time zone: { y, m, d } */
  function today() {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = +x.value; });
    return { y: p.year, m: p.month, d: p.day };
  }
  function leap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  /** The day a birthday falls on in year y (29 Feb → 28 Feb in other years) */
  function dayIn(b, y) { return b.month === 2 && b.day === 29 && !leap(y) ? 28 : b.day; }
  /** Days from today to the next time this birthday comes round (0 = today) */
  function daysUntil(b, t) {
    t = t || today();
    var now = Date.UTC(t.y, t.m - 1, t.d);
    var next = Date.UTC(t.y, b.month - 1, dayIn(b, t.y));
    if (next < now) next = Date.UTC(t.y + 1, b.month - 1, dayIn(b, t.y + 1));
    return Math.round((next - now) / 86400000);
  }
  /** "31 December" (no year, ever) */
  function dateText(b, y) { return dayIn(b, y || today().y) + ' ' + MONTHS[b.month - 1]; }

  function displayName(w) {
    return [w.title, w.preferredName || w.firstName, w.lastName].filter(Boolean).join(' ');
  }
  function departmentName(id, fallback) {
    var d = (DEMO.departments || []).filter(function (x) { return x.id === id; })[0];
    return d ? d.name : (fallback || '');
  }

  /** Every listed birthday: [{ workerId, name, department, departmentId, month, day, isMe }] */
  function list() {
    var me = DEMO.currentWorker || {};
    if (DEMO.birthdays) {
      return DEMO.birthdays.map(function (b) { return Object.assign({}, b, { isMe: !!me.id && b.workerId === me.id }); });
    }
    var seen = {};
    return [me].concat(DEMO.workers || []).filter(function (w) {
      if (!w.id || seen[w.id]) return false;
      seen[w.id] = true;
      return w.status === 'active' && (!w.registration || w.registration === 'approved') &&
        w.consents && w.consents.birthday && w.birthMonth >= 1 && w.birthMonth <= 12 && w.birthDay >= 1;
    }).map(function (w) {
      return { workerId: w.id, name: displayName(w), departmentId: w.departmentId, department: departmentName(w.departmentId, w.department),
        month: +w.birthMonth, day: +w.birthDay, isMe: w.id === me.id };
    });
  }
  function byNext(t) { return function (a, b) { return (daysUntil(a, t) - daysUntil(b, t)) || a.name.localeCompare(b.name); }; }
  /** Birthdays from `from` to `to` days ahead (0 = today), soonest first */
  function within(from, to) {
    var t = today();
    return list().filter(function (b) { var n = daysUntil(b, t); return n >= from && n <= to; }).sort(byNext(t));
  }
  /** Birthdays in a month (1–12), by day */
  function inMonth(m) {
    var y = today().y;
    return list().filter(function (b) { return b.month === m; })
      .sort(function (a, b) { return (dayIn(a, y) - dayIn(b, y)) || a.name.localeCompare(b.name); });
  }
  /** Is the signed-in worker celebrated (listed), and is it their day? */
  function mine() { return list().filter(function (b) { return b.isMe; })[0] || null; }
  /** The church's switches (Settings page). Connected: DEMO.settings from the database. */
  function setting(key, fallback) {
    var s = DEMO.settings || {};
    return key in s ? s[key] !== false : fallback !== false;
  }
  function greetingsOn() { return setting('birthday_greetings', (APP.birthdays || {}).greetings); }

  /* ---- Drawing (the Birthdays page and Home) ---------------------------- */
  /** One person: name, department and when. opts.dateOnly: always the date. */
  function rowHTML(b, opts) {
    var esc = window.MSC.esc, icon = window.icon, t = today(), n = daysUntil(b, t);
    var when = opts && opts.dateOnly ? dateText(b, t.y) : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : dateText(b, t.y);
    return '<li class="bd-row' + (n === 0 ? ' is-today' : '') + '">' +
      '<span class="bd-icon" aria-hidden="true">' + icon('cake') + '</span>' +
      '<span class="bd-main"><span class="bd-name">' + esc(b.name) + (b.isMe ? ' <span class="bd-you">(you)</span>' : '') + '</span>' +
      (b.department ? '<span class="bd-dept">' + esc(b.department) + '</span>' : '') + '</span>' +
      '<span class="bd-date">' + esc(when) + '</span></li>';
  }
  /** The list, or a friendly empty line */
  function listHTML(list, empty, opts) {
    return list.length ? list.map(function (b) { return rowHTML(b, opts); }).join('')
      : '<li class="empty-state">' + window.icon('cake') + '<p>' + window.MSC.esc(empty) + '</p></li>';
  }
  /** "Happy birthday" for the signed-in worker, or '' when it isn't their day
      (or they aren't celebrated, or greetings are off in Settings). */
  function greetingHTML(firstName) {
    var me = mine();
    if (!me || daysUntil(me) !== 0 || !greetingsOn()) return '';
    return '<span class="bd-greeting-icon" aria-hidden="true">' + window.icon('cake') + '</span>' +
      '<div><p class="bd-greeting-title">Happy birthday, ' + window.MSC.esc(firstName || 'friend') + '!</p>' +
      '<p>From all of us in the workforce: thank you for serving. Have a blessed day.</p></div>';
  }

  window.BD = {
    rowHTML: rowHTML, listHTML: listHTML, greetingHTML: greetingHTML,
    MONTHS: MONTHS, today: today, daysUntil: daysUntil, dateText: dateText,
    list: list, within: within, inMonth: inMonth, mine: mine, greetingsOn: greetingsOn
  };
})();
