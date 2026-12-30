/* ==========================================================================
   MSC Workforce — international phone numbers (window.MSCPhone)
   Numbers are kept the international way (E.164), written with spaces:
   +1 336 555 0123. Used by the registration (register.js).
     FIRST     countries at the top of the list; the first is chosen to begin with
     countries()              [{ iso, name, dial }], FIRST, then A to Z
     check(iso, typed)        { ok, iso, national, full } · full = "+1 336 555 0123"
                              A number typed or pasted with + or 00 picks its own country.
     split(full)              { iso, national } from a saved number
   Country names come from the browser, so only the codes are listed here.
   ========================================================================== */
(function () {
  'use strict';
  var FIRST = ['US', 'CA', 'NG', 'GB', 'GH'];
  var CODES = 'AF93 AL355 DZ213 AS1684 AD376 AO244 AI1264 AG1268 AR54 AM374 AW297 AU61 AT43 AZ994 BS1242 BH973 BD880 BB1246 BY375 BE32 BZ501 BJ229 BM1441 BT975 BO591 BA387 BW267 BR55 VG1284 BN673 BG359 BF226 BI257 KH855 CM237 CA1 CV238 KY1345 CF236 TD235 CL56 CN86 CO57 KM269 CG242 CD243 CK682 CR506 CI225 HR385 CU53 CW599 CY357 CZ420 DK45 DJ253 DM1767 DO1809 EC593 EG20 SV503 GQ240 ER291 EE372 SZ268 ET251 FK500 FO298 FJ679 FI358 FR33 GF594 PF689 GA241 GM220 GE995 DE49 GH233 GI350 GR30 GL299 GD1473 GP590 GU1671 GT502 GN224 GW245 GY592 HT509 HN504 HK852 HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IL972 IT39 JM1876 JP81 JO962 KZ7 KE254 KI686 KW965 KG996 LA856 LV371 LB961 LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MH692 MQ596 MR222 MU230 MX52 FM691 MD373 MC377 MN976 ME382 MS1664 MA212 MZ258 MM95 NA264 NR674 NP977 NL31 NC687 NZ64 NI505 NE227 NG234 NU683 KP850 MK389 MP1670 NO47 OM968 PK92 PW680 PS970 PA507 PG675 PY595 PE51 PH63 PL48 PT351 PR1787 QA974 RE262 RO40 RU7 RW250 WS685 SM378 ST239 SA966 SN221 RS381 SC248 SL232 SG65 SX1721 SK421 SI386 SB677 SO252 ZA27 KR82 SS211 ES34 LK94 KN1869 LC1758 VC1784 SD249 SR597 SE46 CH41 SY963 TW886 TJ992 TZ255 TH66 TL670 TG228 TO676 TT1868 TN216 TR90 TM993 TC1649 TV688 VI1340 UG256 UA380 AE971 GB44 US1 UY598 UZ998 VU678 VE58 VN84 YE967 ZM260 ZW263';
  var DIAL = {};
  CODES.split(' ').forEach(function (c) { DIAL[c.slice(0, 2)] = c.slice(2); });
  var list = null;

  function countries() {
    if (list) return list;
    var names = null;
    try { names = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { /* an old browser: the codes are shown */ }
    var all = Object.keys(DIAL).map(function (iso) { return { iso: iso, name: names ? names.of(iso) : iso, dial: DIAL[iso] }; });
    var top = FIRST.map(function (iso) { return all.filter(function (c) { return c.iso === iso; })[0]; });
    list = top.concat(all.filter(function (c) { return FIRST.indexOf(c.iso) < 0; }).sort(function (a, b) { return a.name.localeCompare(b.name); }));
    return list;
  }

  /** The country of a number with its code: the longest code that fits (the one already chosen wins a tie, as +1 is shared). */
  function countryOf(digits, chosen) {
    var best = '';
    countries().forEach(function (c) {
      if (digits.indexOf(c.dial) !== 0) return;
      if (!best || c.dial.length > DIAL[best].length || (c.dial === DIAL[best] && c.iso === chosen)) best = c.iso;
    });
    return best;
  }

  function spaced(iso, n) {
    var last = n.length === 10 ? [3, 3, 4] : null, out = [];
    if (last) { last.forEach(function (k) { out.push(n.slice(0, k)); n = n.slice(k); }); return out.join(' '); }
    while (n.length > 4) { out.push(n.slice(0, 3)); n = n.slice(3); }
    return out.concat(n || []).join(' ');
  }

  function check(iso, typed) {
    var text = String(typed || '').trim(), n = text.replace(/\D/g, '');
    if (/^(\+|00)/.test(text)) {
      if (text.charAt(0) !== '+') n = n.slice(2);
      var found = countryOf(n, iso);
      if (!found) return { ok: false, iso: iso, national: text, full: '' };
      iso = found; n = n.slice(DIAL[iso].length);
    } else if (DIAL[iso] === '1' && n.length === 11 && n.charAt(0) === '1') n = n.slice(1);
    // The 0 dialled only inside the country is not part of the international number (Italy and San Marino keep theirs)
    if (['IT', 'SM'].indexOf(iso) < 0) n = n.replace(/^0+/, '');
    var d = DIAL[iso], whole = d + n;
    var ok = d === '1' ? /^[2-9]\d{2}[2-9]\d{6}$/.test(n)                       // United States and Canada
      : d.length === 4 && d.charAt(0) === '1' ? /^[2-9]\d{6}$/.test(n)          // the Caribbean and other +1 islands
      : iso === 'NG' ? /^\d{8,10}$/.test(n)
      : n.length >= 5 && whole.length >= 8 && whole.length <= 15;               // 15 digits is the international limit
    return { ok: ok, iso: iso, national: spaced(iso, n), full: ok ? '+' + d + ' ' + spaced(iso, n) : '' };
  }

  function split(full) {
    var c = check(FIRST[0], full);
    return { iso: c.iso, national: c.national };
  }

  window.MSCPhone = { countries: countries, check: check, split: split, first: FIRST[0], dial: function (iso) { return DIAL[iso]; } };
})();
