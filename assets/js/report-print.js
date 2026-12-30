/* ==========================================================================
   MSC Workforce — report downloads and printing (Step 3.8), window.RPRINT
   Shared by both Reports tabs (reports.html).

   RPRINT.log(report, format, filters, rows)
     Connected: records the download or print in the export log
     (log_report_export) and resolves once it is recorded; nothing is made
     if that fails. Demo: nothing is logged.
   RPRINT.print({ report, title, filters: [[label, value]], log, rows })
     Logs, fills the print header (church name or logo, report title, the
     filters used, date printed), then opens the browser's print window,
     where "Save as PDF" makes the PDF. Page numbers come from the print
     styles (app.css, "Print layout").
   RPRINT.csv(name, header, rows)
     Makes and downloads a CSV file (UTF-8, opens in Excel). Every cell is
     quoted, and a cell starting with = + - @ is made harmless so a
     spreadsheet won't run it as a formula.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, M = window.MSCW;
  if (!APP || !M) return;
  var esc = M.esc;

  function client() { return window.MSCSave && window.MSCSave.client(); }
  function log(report, format, filters, rows) {
    var db = client();
    if (!db) return Promise.resolve(false);
    return db.rpc('log_report_export', { p_report: report, p_format: format, p_filters: filters || {}, p_rows: rows })
      .then(function (r) { if (r.error) throw new Error(r.error.message || 'The export couldn’t be recorded.'); return true; });
  }

  function printedAt() {
    return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: APP.timeZone || undefined })
      .format(new Date());
  }
  function fillHead(o) {
    var logo = (APP.logo || {}).blue;
    var brand = logo
      ? '<img class="print-logo" src="' + esc(logo) + '" alt="' + esc(APP.church.name) + '">'
      : '<p class="print-church">' + esc(APP.church.name) + '</p>';
    document.getElementById('print-head').innerHTML = brand +
      '<p class="print-app">' + esc(APP.name || 'MSC Workforce') + '</p>' +
      '<h1 class="print-title">' + esc(o.title) + '</h1>' +
      '<dl class="print-filters">' + (o.filters || []).map(function (f) {
        return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>';
      }).join('') + '<div><dt>Printed</dt><dd>' + esc(printedAt()) + '</dd></div></dl>' +
      '<p class="print-note">Confidential: workers’ personal data. Keep safe and shred when no longer needed.</p>';
  }
  function print(o) {
    return log(o.report, 'print', o.log, o.rows).then(function () {
      fillHead(o);
      window.print();
    });
  }

  function cell(v) {
    var s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = '\'' + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function csv(name, header, rows) {
    var text = '\ufeff' + [header].concat(rows).map(function (r) { return r.map(cell).join(','); }).join('\r\n') + '\r\n';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  /** "media-and-communication" for file names */
  function slug(text) { return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'report'; }

  window.RPRINT = { log: log, print: print, csv: csv, slug: slug };
})();
