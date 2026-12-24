/* ==========================================================================
   MSC Workforce — "Add to my calendar" (Step 2.7)
   Makes a standard calendar file (.ics, RFC 5545) for an event in the browser
   and downloads it. No library and nothing sent anywhere: the file holds only
   the event's own details (title, times, place, description, online link),
   never anything about the person.
   ICS.text(event) → the file's text;  ICS.download(event) → saves it.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP || {};

  /** UTC time as 20270110T140000Z */
  function stamp(iso) { return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  /** Commas, semicolons, backslashes and new lines escaped as the standard asks */
  function esc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  /** Lines longer than 75 bytes are folded (continued on the next line after a space) */
  function fold(line) {
    var out = [], cur = '', bytes = 0;
    Array.from(line).forEach(function (ch) {
      var b = unescape(encodeURIComponent(ch)).length;
      if (bytes + b > 75) { out.push(cur); cur = ' '; bytes = 1; }
      cur += ch; bytes += b;
    });
    out.push(cur);
    return out.join('\r\n');
  }

  function text(e) {
    var now = stamp(new Date().toISOString());
    var place = e.format === 'virtual' ? 'Online' : (e.location || '') + (e.format === 'hybrid' ? ' (or online)' : '');
    var link = /^https:\/\//.test(e.virtualLink || '') && e.format !== 'in_person' ? e.virtualLink : '';
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + (APP.name || 'Workforce') + '//Calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    (e.sessions || []).forEach(function (s, i) {
      var title = e.title + (s.title ? ': ' + s.title : '');
      lines.push('BEGIN:VEVENT',
        'UID:' + (s.id || e.id + '-' + i) + '@' + String(APP.name || 'workforce').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        'DTSTAMP:' + now,
        'DTSTART:' + stamp(s.startsAt),
        'DTEND:' + stamp(s.endsAt),
        'SUMMARY:' + esc(title));
      if (place) lines.push('LOCATION:' + esc(place));
      var desc = [e.description || '', link ? 'Join online: ' + link : ''].filter(Boolean).join('\n\n');
      if (desc) lines.push('DESCRIPTION:' + esc(desc));
      if (link) lines.push('URL:' + link);
      lines.push('STATUS:' + (e.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'), 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  function download(e) {
    var blob = new Blob([text(e)], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (String(e.title || 'event').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'event') + '.ics';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  window.ICS = { text: text, download: download };
})();
