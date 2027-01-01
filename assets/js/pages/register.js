/* ==========================================================================
   MSC Workforce — the friendly registration (register.html), 27 Dec 2026

   Greeting       register.html#welcome: the first thing anyone signed out sees when
                  they open the app (APP.connection.welcomePage). Continue goes to:
   Sign in        register.html#signin, with "Register" under it.
   Data call      register.html (hello), the link the Directorate shares: "I'm new" and "I'm already a worker here" start Part 1,
                  each with its own words and pages (SERVING below); "Sign in" is under them.
   Part 1 (join)  anyone may start; the workforce code (MSC-…) is needed partway.
                  Ends when the email code is typed: the answers are sent
                  (submit_registration) and the Directorate decides.
   Part 2 (more)  after approval: photo, phone, department… Sent with
                  finish_my_details. The rest of the app stays closed until
                  then (the database and data.js both check). The Directorate
                  then releases the Worker ID (registrations.html).
   Last page      install the app (APP.install.required in config.js).

   WORDS: every page is one entry in PAGES below. h = what the app says,
   p = the smaller line, a = the answer area, ok = checks it, act = what
   happens on "Continue". Compliments and departments: register-words.js.

   Saved while registering: the answers stay on this device (localStorage
   'mscw.register') so nothing has to be typed twice. The password and the
   email code are never saved. The copy goes once the answers are sent, with
   "Start again", or after APP.registration.keepAnswersDays. Photos aren't
   kept here: each goes straight to the private photo store.
   ========================================================================== */
(function () {
  'use strict';

  const APP = window.APP, CFG = APP.registration, W = window.REGWORDS, S = window.MSC, I = S.install;
  const LIVE = APP.dataMode === 'connected', A = window.MSCAuth;
  const db = LIVE && A && A.configured() ? A.db() : null;
  const root = document.getElementById('main'), esc = S.esc, icon = window.icon;
  const $ = id => document.getElementById(id);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  let d = { also: [] };        // the answers
  let stage = 'join', at = 'hello', edit = false;
  let user = null;             // the signed-in account
  let worker = null;           // their record, once approved
  let reg = null;              // their registration
  let depts = [];              // open departments, each with its teams
  let photo = { url: '', saved: false, note: '' };
  let crop = null;             // the photo being placed in the ring (null = not doing that)
  let codeAgain = false;       // the code stopped working after everything was answered

  /* ---- Names and words --------------------------------------------------- */
  // d.title = another title they chose ("Dcn."); empty = Bro or Sis
  const base = () => d.gender === 'Female' ? 'Sis' : 'Bro';
  const title = () => d.title ? d.title.replace(/\.$/, '') : base();
  const otherTitles = () => APP.titles[d.gender === 'Female' ? 'Female' : 'Male'].slice(1);
  const other = t => !t || /^(Bro|Sis)\.?$/.test(t) ? '' : t;
  // Someone who asked for just their name is never called Bro or Sis again
  const justName = () => d.called === 'name' && !!d.first;
  const bro = () => justName() ? d.first : title();
  const me = () => justName() ? d.first : title() + ' ' + (d.first || '');
  const fill = t => t.replace(/\{me\}/g, me()).replace(/\{bro\}/g, bro()).replace(/\{name\}/g, d.first || me());
  const dept = () => depts.filter(x => x.id === d.dept)[0] || { name: '', teams: [] };
  const words = x => W.departments[W.byName[String(x.name || '').toLowerCase().trim()] || x.abbr] || W.departments.other;

  // Compliments: shuffled for each person, each used once before any repeats
  let deck = [], said = ['', ''];
  function compliment() {
    if (!deck.length) {
      deck = W.compliments.everyone.concat(d.gender === 'Female' ? W.compliments.ladies : W.compliments.gents);
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      if (deck[deck.length - 1] === said) deck.unshift(deck.pop());
    }
    said = deck.pop();
  }

  /* ---- Answers kept on this device ---------------------------------------- */
  const STORE = LIVE ? 'mscw.register' : 'mscw.register.demo';
  function keep() {
    if ((stage !== 'join' && stage !== 'more') || at === 'hello') return;
    try { localStorage.setItem(STORE, JSON.stringify({ on: Date.now(), who: stage === 'more' && user ? user.id : '', stage, at, d })); } catch (e) { /* blocked: carry on without */ }
  }
  function forget() { try { localStorage.removeItem(STORE); } catch (e) { /* nothing kept */ } }
  function kept(forStage) {
    try {
      const s = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (!s) return null;
      if (Date.now() - s.on > (CFG.keepAnswersDays || 30) * 864e5) { forget(); return null; }
      return s.stage === forStage && (!s.who || (user && s.who === user.id)) ? s : null;
    } catch (e) { return null; }
  }

  /* ---- Building blocks ----------------------------------------------------- */
  const opt = o => o ? ' <small>(optional)</small>' : '';
  const txt = (id, label, o = {}) => `<div class="f fl"><label class="l" for="${id}">${label}${opt(o.opt)}</label><input placeholder=" " class="t ${o.cls || ''}" id="${id}" type="${o.type || 'text'}" value="${esc(d[id] || '')}" autocomplete="${o.auto || 'off'}" ${o.name ? 'autocapitalize="words" spellcheck="false"' : ''} ${o.mode ? `inputmode="${o.mode}"` : ''} maxlength="${o.max || 80}"${o.list ? ` list="${o.list}"` : ''}></div>`;
  /* MSC- is already there and the dash comes by itself (DC.codeField): they only type the 4 letters and 4 numbers */
  const codeBox = () => `<div class="f fl codef"><label class="l" for="code">Workforce code</label><div class="codebox">${window.DC.codeField('code', d.code)}</div></div>`;
  const secretBox = auto => `<div class="f fl"><label class="l" for="pass">Password</label><div class="pw"><input placeholder=" " class="t" id="pass" type="password" autocomplete="${auto}" maxlength="72"><button type="button" data-show aria-label="Show password">${icon('eye')}</button></div></div>`;
  const sel = (id, label, list, o = {}) => `<div class="f${o.ph ? ' in' : ''}"><label class="l" for="${id}">${label}${opt(o.opt)}</label><select id="${id}"><option value="">${o.ph || 'Choose…'}</option>${list.map(x => `<option${d[id] === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>`;
  /* Phone: the country's code, then the number. d.phone holds the whole international number; d.dial and d.number what the two boxes show. */
  const PH = window.MSCPhone;
  function phoneBox() {
    if (!d.dial) { const s = d.phone ? PH.split(d.phone) : { iso: PH.first, national: '' }; d.dial = s.iso; d.number = s.national; }
    return `<div class="tel"><div class="dial"><span aria-hidden="true">+${PH.dial(d.dial)}</span><select id="dial" aria-label="Country code" autocomplete="tel-country-code">${PH.countries().map((c, i) => `<option value="${c.iso}"${c.iso === d.dial ? ' selected' : ''}>${esc(c.name)} (+${c.dial})</option>${i === 4 ? '<option disabled>──────────</option>' : ''}`).join('')}</select></div>${txt('number', 'Phone number', { type: 'tel', auto: 'tel-national', mode: 'tel', max: 25 })}</div>`;
  }
  /** Sets the two boxes tidily and keeps the international number; returns whether it is a real one. */
  function readPhone(tidy) {
    const c = PH.check(val('dial'), val('number'));
    d.phone = c.full;
    if (tidy && c.ok) { $('dial').value = c.iso; $('number').value = c.national; }
    d.dial = val('dial'); d.number = val('number');
    root.querySelector('.dial span').textContent = '+' + PH.dial(d.dial);
    return c.ok;
  }
  /* A United States address, all of it */
  const ZIP = /^\d{5}(-\d{4})?$/;
  const homeLine = () => !d.street ? '' : S.addressLine({ address: [d.street, d.apt].filter(Boolean).join(', '), city: d.city, state: d.state, zip: d.zip });
  /** Cities of the chosen state, suggested while they type; any other city can still be typed. */
  function suggestCities() {
    const st = val('state');
    $('cities').innerHTML = '';
    if (st) fetch('assets/data/cities/' + st + '.json').then(r => r.ok ? r.json() : []).then(l => {
      if ($('cities') && val('state') === st) $('cities').innerHTML = l.map(c => `<option value="${esc(c)}">`).join('');
    }).catch(() => { /* offline: they type it in full */ });
  }
  const addressBoxes = () => txt('street', 'Street address', { auto: 'address-line1', max: 100 }) + txt('apt', 'Apartment, suite or unit', { opt: 1, auto: 'address-line2', max: 40 }) + txt('city', 'City', { auto: 'address-level2', max: 60, list: 'cities' }) + '<datalist id="cities"></datalist>' +
    `<div class="two st"><div class="f in"><label class="l" for="state">State</label><select id="state" autocomplete="address-level1"><option value="">State</option>${APP.usStates.map(x => `<option value="${x[0]}"${(d.state || APP.homeState) === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select></div>${txt('zip', 'ZIP code', { auto: 'postal-code', mode: 'numeric', max: 10 })}</div>`;
  const picks = (id, list) => `<div class="picks">${list.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<button type="button" class="pick${d[id] === v ? ' on' : ''}" data-pick="${id}" data-v="${esc(v)}">${esc(t)}${icon('arrow-right')}</button>`; }).join('')}</div>`;
  const ck = (id, t, s, on) => `<label class="ck" for="${id}"><input type="checkbox" id="${id}"${on ? ' checked' : ''}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></label>`;
  const val = id => { const e = $(id); return !e ? '' : e.type === 'checkbox' ? e.checked : e.value.trim(); };
  /* Names: “charles” and “CHARLES” become “Charles” (McDonald, DeShawn and AJ stay as typed), and a name must have letters, not numbers */
  const tidyName = s => { s = s.trim().replace(/\s+/g, ' '); return s !== s.toLowerCase() && (s !== s.toUpperCase() || s.length < 3) ? s : s.toLowerCase().replace(/(^|[\s’'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()); };
  const nameOk = (id, msg) => { const e = $(id); e.value = tidyName(e.value); return !e.value ? (msg ? [id, msg] : '') : /\d/.test(e.value) || !/\p{L}/u.test(e.value) ? [id, 'Please use letters only for your name.'] : ''; };
  const need = (id, msg) => val(id) ? '' : [id, msg];
  const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1));
  const TRAINYEARS = () => Array.from({ length: 50 }, (_, i) => String(new Date().getFullYear() - i));
  /** 31 February and the like */
  const badDate = (day, month, year) => new Date(+val(year), MONTHS.indexOf(val(month)), +val(day)).getDate() !== +val(day) ? [day, `${val(month)} ${val(year)} doesn’t have that many days.`] : '';
  /* Little details at the bottom of the short pages */
  /** Already a worker in the church before this app: no congratulations, no training date, their own words */
  const serving = () => !!d.serving;
  const verse = (t, r) => `<p class="verse">“${t}”<b>${r}</b></p>`;
  /** American order: "January 5, 2020", or only the year */
  const usDate = (day, month, year) => month && day ? `${month} ${day}${year ? ', ' + year : ''}` : year || '';
  const trainedOn = () => d.tonly ? d.tyear : usDate(d.tday, d.tmonth, d.tyear);
  const rows = l => '<dl>' + l.map(([k, x, p]) => `<div><span><dt>${k}</dt><dd>${esc(x)}</dd></span>${p ? `<button type="button" data-edit="${p}" aria-label="Change ${k}">Change</button>` : ''}</div>`).join('') + '</dl>';
  const safe = (ic, t) => `<p class="safe">${icon(ic)}<span>${t}</span></p>`;
  const AGREE = () => { d.agree = false; return ck('agree', 'I agree that the church may keep my details to organize its workers', 'We’ll use them for church purposes and updates, by email and in the app.', false) + `<p class="pv-ask"><button type="button" class="pv-more" data-privacy>${icon('lock')} Read the privacy notice</button></p>`; };   // always starts empty: they tick it themselves each time
  /* Pages with boxes to tick (tick: 1): the button stays grey until one is ticked. A tap on the grey button says what's missing. */
  const ticked = () => !!root.querySelector('.ck :checked');
  function lightButton() {
    const b = root.querySelector('button.go:not([type])'), off = !!page().tick && !ticked();
    if (b) { b.classList.toggle('off', off); if (off) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }
  }
  const NOTAGREED = ['agree', 'Please tick the box, so we can register you.'];

  // The drawn sample faces: the good one, and three that won't be accepted
  function face(k) {
    const one = (x, y, z, c) => `<g transform="translate(${x} ${y}) scale(${z})"><path d="M14 100c2-24 18-30 36-30s34 6 36 30z" fill="${c}"/><path d="M41 58h18v16c-5 7-13 7-18 0z" fill="#6B4226"/><ellipse cx="50" cy="43" rx="18" ry="22" fill="#7C4E2E"/><path d="M31 40c-2-22 10-26 19-26s21 4 19 26c-3-10-8-13-19-13s-16 3-19 13z" fill="#1C1412"/>${k === 'shades' ? '<path d="M30 38h40v4c0 8-16 8-18 0h-4c-2 8-18 8-18 0z" fill="#101C33"/>' : '<circle cx="43" cy="43" r="2" fill="#1C1412"/><circle cx="57" cy="43" r="2" fill="#1C1412"/>'}<path d="M42 53q8 7 16 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${k === 'far' ? '#8FA3C7' : '#C9D6EE'}"/>${k === 'group' ? one(-22, 8, .8, '#1B3068') + one(42, 8, .8, '#5B6B82') + one(6, 14, .88, '#CF2444') : k === 'far' ? one(34, 58, .32, '#CF2444') + '<rect width="100" height="100" fill="#101C33" opacity=".35"/>' : one(0, 0, 1, '#CF2444')}</svg>`;
  }
  // Opened to greet (#welcome) or sign in (#signin), not from the data call link
  let front = /^#(welcome|signin)$/.test(location.hash);
  const NEXT = /^[\w-]+\.html([?#][^:]*)?$/.test(new URLSearchParams(location.search).get('next') || '') ? new URLSearchParams(location.search).get('next') : 'index.html';   // only a page of this app
  // One greeting per visit: whoever came through the greeting page isn't told "Good evening" again on the Register page
  const hello = () => at === 'welcome' ? S.greeting() + ', welcome to MSC Workforce forum.'
    : front ? 'Welcome to the Workers’ Data Call.' : S.greeting() + ', welcome to the Workers’ Data Call.';
  const PRIVATE_NOTE = '<b>Your details are private.</b> We use them only for church purposes and to send you updates.';
  // The greeting follows the clock, even if the page is left open
  S.keepGreeting(() => { const h = (at === 'hello' || at === 'welcome') && root.querySelector('h1'); if (h && h.textContent !== hello()) h.textContent = hello(); });
  const door = (key, t) => `<button type="button" class="door ${key}" data-door="${key}">${t}${icon('arrow-right')}</button>`;
  const SAMPLES = () => `<div class="eg">${[['', 'Like this'], ['shades', 'No sunglasses'], ['group', 'Just you'], ['far', 'Not dark or far']].map(([k, t]) => `<figure${k ? '' : ' class="yes"'}><div>${face(k)}</div><figcaption>${t}</figcaption></figure>`).join('')}</div>`;
  const pickBtn = (id, look, ic, words, cam) => `<input type="file" id="${id}" accept="image/*"${cam ? ' capture="user"' : ''} aria-describedby="photo-note"><label for="${id}" class="${look}">${icon(ic)}${words}</label>`;
  /** An office account (a role, no worker record) adding its own photo: nobody checks it */
  const office = () => !!(worker && worker.office);
  /** Change photo, opened from the profile or Home: first the photo they have now (photo.now), to change, adjust or delete */
  const having = () => at === 'newphoto' && !!photo.url && !!photo.now;
  function nowArea() {
    return `<div class="face now"><div class="pic"><img src="${esc(photo.url)}" alt="Your photo now"></div>` + (photo.sure
      ? `<p class="sure" role="alert"><b>Delete your photo?</b><br>You won’t be able to open your Worker ID until you add another one.</p><button type="button" class="go" data-delete="yes">Yes, delete it</button><button type="button" class="pick" data-delete="no">Keep my photo</button>`
      : pickBtn('photo', 'go', 'upload', 'Change photo') + (I.isPhone() ? pickBtn('snap', 'pick', 'camera', 'Take a new photo', 1) : '') +
        `<div class="two"><button type="button" class="pick" data-adjust>${icon('turn-right')}Adjust</button><button type="button" class="pick bin" data-delete="ask">${icon('trash')}Delete</button></div>`) +
      `</div><p class="sr-only" id="photo-note">${office() ? 'A clear picture of your face.' : 'The Workers’ Directorate checks every new photo.'}</p>`;
  }
  /** The next screen must show the change: the offline helper drops what it holds (as data.js does) */
  const freshNext = () => { const c = navigator.serviceWorker && navigator.serviceWorker.controller; if (c) c.postMessage({ type: 'forget' }); };
  function deletePhoto(btn) {
    btn.disabled = true; btn.textContent = 'Deleting…';
    return (LIVE ? rpc('delete_my_photo').then(old => { if (old) db.storage.from('worker-photos').remove([old]).then(() => {}, () => {}); }) : Promise.resolve()).then(() => {
      freshNext();
      try { localStorage.removeItem('mscw.offline.id'); } catch (e) { /* no offline copy */ }   // no photo, no Worker ID, offline either
      photo = { url: '', saved: false, note: '', gone: true }; source = view = null; draw(true);
    }).catch(err => { photo.sure = false; draw(false, plain(err)); });
  }
  function photoArea() {
    if (crop) return cropArea();
    if (having()) return nowArea();
    return `<div class="face">${photo.url ? `<div class="pic"><img src="${esc(photo.url)}" alt="Your photo"></div>`   : `<label for="photo" class="drop" aria-hidden="true">${icon('camera')}<b>Add photo</b></label>`}
      ${photo.url ? '<div class="two"><button type="button" class="pick" data-adjust>' + icon('turn-right') + 'Adjust</button>' + pickBtn('photo', 'pick', 'upload', 'Change') + '</div>'
        : pickBtn('photo', 'go', 'upload', 'Upload a photo') + (I.isPhone() ? pickBtn('snap', 'pick', 'camera', 'Take a photo', 1) : '')}</div>
      ${photo.url ? '' : SAMPLES() + '<ul class="rules"><li>Plain background, dressed as for church</li><li>A recent picture, with no filters</li>' + (office() ? '' : '<li>Workers in your department will see it with your name</li>') + '</ul>'}
      <p class="${photo.url || office() ? 'sr-only' : 'safe'}" id="photo-note">${icon('info')}<span>${office() ? 'A clear picture of your face.' : 'The Workers’ Directorate checks every photo. If yours doesn’t follow the rules, they can take it down and ask you for a new one.'}</span></p>`;
  }
  const FACE = () => d.gender === 'Female' ? 'beautiful' : 'handsome';

  function deptCards() {
    return '<div class="deps">' + depts.map(x => {
      const w = words(x);
      return `<details name="dep"${d.dept === x.id ? ' open' : ''}><summary><span><b>${esc(x.name)}</b><small>${esc(w.what)}</small></span></summary><div><p class="hy">${esc(w.hype)}</p><p>${esc(w.does)}</p><p><b>How you’ll help them thrive</b><br>${esc(fill(w.help))}</p><button type="button" class="go" data-pick="dept" data-v="${esc(x.id)}">I’m joining ${x.name === 'Choir' ? 'the ' : ''}${esc(x.name)}!</button></div></details>`;
    }).join('') + '</div>';
  }
  const others = () => depts.filter(x => x.id !== d.dept);
  const nameOf = id => (depts.filter(x => x.id === id)[0] || {}).name;

  function installArea() {
    const m = I.mode();
    if (m === 'installed') return '';
    if (m === 'done') return safe('check-circle', '<b>Installed!</b> Close this page, then open MSC Workforce from your home screen.');
    if (m === 'prompt') return `<button type="button" class="go" data-install-go>${esc(APP.install.button)}</button>`;
    const steps = I.steps();
    return steps.length ? '<ol class="steps">' + steps.map(s => '<li>' + esc(s).replace('{share}', icon('share')).replace('{menu}', '<b>⋮</b>') + '</li>').join('') + '</ol>' + safe('info', esc(APP.install.afterwards))
      : '<p class="hint">' + esc(APP.install.otherBrowser) + '</p>';
  }

  /** Answers as [label, answer, page to change it on]; without "change" they are only to read. */
  const plainRows = (l, change) => change ? l : l.map(r => r.slice(0, 2));
  const person = change => plainRows([['Name', [d.first, d.middle, d.last].filter(Boolean).join(' '), 'first'], ['We call you', me(), 'called'], ['Marital status', d.marital || '', 'marital'], ['Date of birth', usDate(d.day, d.month, d.year), 'dob'], serving() ? ['Became a worker', d.tyear || 'Not given', 'since'] : ['Finished training', trainedOn() || 'Not given', 'trained']], change);
  const details = change => plainRows([['Phone', d.phone, 'phone'], ['Home address', homeLine() || 'Not given', 'street'], ['Department', dept().name + (d.team ? ', ' + d.team : ''), 'dept'], ['Also serving in', d.also.map(nameOf).filter(Boolean).join(', ') || 'Nowhere else', 'also'], ['Work', [d.work, d.job].filter(Boolean).join(', ') || 'Not given', 'work']], change);
  /** Their photo on the last check, to keep or change; "change" left out = only to look at */
  const photoRow = change => !photo.url ? '' : `<div class="mine"><img src="${esc(photo.url)}" alt="Your photo"><div><b>${!change ? 'Your photo' : photo.kept ? 'Lovely, we’re keeping it!' : 'Keep this photo?'}</b>${!change ? '' : `<div class="two"><button type="button" class="pick${photo.kept ? ' on' : ''}" data-keep aria-pressed="${!!photo.kept}">${photo.kept ? icon('check') : ''}Keep it</button><button type="button" class="pick" data-edit="photo">Change it</button></div>`}</div></div>`;
  const stage2 = () => !!worker;      // approved, so the second half

  /* ---- THE PAGES ------------------------------------------------------------ */
  /* h = the big heading: always say what the white sheet asks for. p = the small line under it: the warm words. */
  const PAGES = {
    /* The first thing anyone signed out sees */
    welcome: { scene: 1, foot: () => '<p class="verse">At Mercy Seat Chapel we come together to obtain Mercy and Grace to actualize our vision.<b>Hebrews 4:16</b></p>', h: hello, p: () => 'We’re so glad you’re here.', act: () => { history.replaceState(history.state, '', location.pathname + location.search + '#signin'); go('single', 'signin'); return 'gone'; } },
    /* The data call: the Register link opens here */
    hello: { big: 1, scene: 1, back: () => front ? () => go('single', 'signin') : null, h: hello, p: () => 'Are you new, or already a worker here?',
      a: () => `<p class="lead">Are you new, or already a worker here?</p><div class="doors">${door('new', 'I’m new, and ready to join')}${door('old', 'I’m already a worker here')}</div>${user ? '' : '<button type="button" class="skip ask">Registered before? <b>Sign in</b></button>'}<p class="private">${icon('lock')}<span>${PRIVATE_NOTE}</span></p>`, own: 1, onskip: () => go('single', 'signin') },
    signin: { scene: 1, foot: () => verse('Let us go into the house of the LORD.', 'Psalm 122:1'), h: () => 'Let’s get you signed in.', p: () => front ? 'Use the email address and password you registered with.' : 'Welcome back! We’ve missed you.', back: () => cameFrom === 'email' ? () => go('join', 'email') : front ? () => go('single', 'welcome') : () => go('join', 'hello'),
      a: () => txt('email', 'Email address', { type: 'email', auto: 'username', mode: 'email', max: 120 }) + secretBox('current-password') + `<p class="hint forgot"><a href="signin.html#forgot">Forgot my password</a></p>${!APP.demoMode ? '' : '<p class="hint">This is a demo: please don’t use a real password.</p>'}`,
      ok: () => need('email', 'Type the email address you registered with.') || need('pass', 'Type your password too.'), act: enter, next: 'Sign in', skip: () => 'Don’t have an account? <b>Register</b>', onskip: dataCall },

    /* Part 1 */
    congrats: { when: () => !serving(), big: 1, full: 1, icon: 'heart', conf: 1, h: () => 'Congratulations! You did it!', p: () => 'You’ve finished your Workers in Training programme, and we’re so proud of you. Welcome to the MSC Workers platform.', next: 'Thank you!' },
    /* The exact date, or only the year for those who can't remember */
    trained: { when: () => !serving(), foot: () => verse('Study to shew thyself approved unto God.', '2 Timothy 2:15'), h: () => 'When did you finish your training?', p: () => d.tonly ? 'No problem at all. Just the year is fine.' : 'The day you finished your Workers in Training programme.',
      a: () => d.tonly ? sel('tyear', 'Year', TRAINYEARS(), { ph: 'Choose the year' }) : `<div class="three">${sel('tmonth', 'Month', MONTHS, { ph: 'Month' })}${sel('tday', 'Day', DAYS, { ph: 'Day' })}${sel('tyear', 'Year', TRAINYEARS(), { ph: 'Year' })}</div>`,
      ok: () => d.tonly ? need('tyear', 'Choose the year you finished.') : need('tmonth', 'Choose the month you finished, or tap “I can’t remember the exact date”.') || need('tday', 'Choose the day too.') || need('tyear', 'Choose the year too.') || badDate('tday', 'tmonth', 'tyear') || (new Date(+val('tyear'), MONTHS.indexOf(val('tmonth')), +val('tday')) > new Date() ? ['tyear', 'That date hasn’t come yet. Check it and try again.'] : ''),
      skip: () => d.tonly ? 'I know the exact date' : 'I can’t remember the exact date', onskip: () => { d.tonly = !d.tonly; draw(true); } },
    believe: { when: () => !serving(), foot: () => verse('Serve the LORD with gladness.', 'Psalm 100:2'), h: () => 'How are you feeling?', p: () => 'We believe you were blessed, and you’re ready to come in and work for God.', a: () => picks('feel', [['ready', 'Blessed and ready to serve!'], ['nervous', 'Excited, and a little nervous'], ['learn', 'Ready to keep learning']]) },
    first: { foot: () => verse('I have called thee by thy name; thou art mine.', 'Isaiah 43:1'), h: () => 'What’s your first name?', p: () => ({ ready: 'That’s what we love to hear!', nervous: 'That’s okay. God is with you, and so are we.', learn: 'We love that heart!' })[d.feel] || 'Let’s start with what we can call you.', a: () => txt('first', 'Your first name', { auto: 'given-name', max: 40, name: 1 }), ok: () => nameOk('first', 'Tell us your first name, so we know what to call you.') },
    gender: { foot: () => verse('So God created man in his own image.', 'Genesis 1:27'), h: () => 'Are you male or female?', p: () => `Nice to meet you, ${d.first}!`, a: () => picks('gender', ['Male', 'Female']) },
    called: { foot: () => verse('A good name is rather to be chosen than great riches.', 'Proverbs 22:1'), h: () => d.tother ? 'What’s your title?' : `Do you like the name ${base()} ${d.first}?`, p: () => d.tother ? 'It goes on your Worker ID. You can change it later on your profile.' : `Or are you okay with just ${d.first}? Pick the one you’d like us to call you.`,
      a: () => d.tother ? picks('title', otherTitles().map(x => [x[0], x[1]])) : picks('called', [['title', `${base()} ${d.first}`], ['name', `Just ${d.first}`]]),
      skip: () => d.tother ? `Call me ${base()} or just my name` : 'I have another title', onskip: () => { d.tother = !d.tother; draw(true); } },
    last: { foot: () => verse('One generation shall praise thy works to another.', 'Psalm 145:4'), h: () => 'What’s your surname?', p: () => `Lovely, ${me()} it is! Now let’s complete your name.`, a: () => txt('middle', 'Middle name', { opt: 1, auto: 'additional-name', name: 1 }) + txt('last', 'Surname', { auto: 'family-name', name: 1 }), ok: () => nameOk('middle') || nameOk('last', 'We need your surname too.') },
    marital: { h: () => 'What’s your marital status?', p: () => `Thank you, ${bro()}. This one’s quick.`, a: () => picks('marital', ['Single', 'Married', 'Widowed', 'Divorced', 'Separated']), skip: () => 'I’d rather not say', onskip: () => { d.marital = ''; onward(); } },
    /* Only people who already serve; new workers have "trained" instead */
    since: { when: serving, foot: () => verse('Be ye stedfast, unmoveable, always abounding in the work of the Lord.', '1 Corinthians 15:58'), h: () => 'What year did you become a worker here?', p: () => 'If you did the workers’ training, choose the year you finished it.', a: () => sel('tyear', 'Year', TRAINYEARS(), { ph: 'Choose the year' }), ok: () => need('tyear', 'Choose the year, or tap “I’m not sure of the year”.'), skip: () => 'I’m not sure of the year', onskip: () => { d.tyear = ''; onward(); } },
    code: { foot: () => safe('lock', '<b>Only for MSC workers.</b> Without this code, a registration can’t be sent to the Workers’ Directorate.'), h: () => 'Enter your workforce code.', p: () => `You’re doing great, ${bro()}. Just type the 4 letters and 4 numbers the Workers’ Directorate gave you.`, a: () => codeBox() + `<p class="hint">No code yet? Ask the Workers’ Directorate, then come back. We’ll keep your answers on this device.${!APP.demoMode ? '' : ' For this demo, use <b>MSC-HOPE-2027</b>.'}</p>`, ok: () => { const i = $('code'), n = (i.value = window.DC.codePart(i.value)).length; return n === 8 ? '' : ['code', n ? 'Your code isn’t complete. It has 4 letters, then 4 numbers.' : 'Enter your workforce code to carry on.']; }, act: checkCode, next: 'Check my code' },
    dob: { h: () => 'What’s your date of birth?', p: () => `${d.first} ${d.last}. What a lovely name!`, a: () => `<div class="three">${sel('month', 'Month', MONTHS, { ph: 'Month' })}${sel('day', 'Day', DAYS, { ph: 'Day' })}${sel('year', 'Year', Array.from({ length: 90 }, (_, i) => String(new Date().getFullYear() - 10 - i)), { ph: 'Year' })}</div>` + safe('lock', '<b>This is for the Workers’ Directorate.</b> No one else will see your year of birth or your age.'),
      ok: () => need('month', 'Choose the month you were born.') || need('day', 'Choose the day too.') || need('year', 'Choose the year too.') || badDate('day', 'month', 'year') },
    email: { when: () => !user, foot: () => safe('message-circle', 'We’ll send a code to this address next, so use one you can open now.'), h: () => 'What’s your email address?', p: () => `You’re in, ${me()}! Welcome to the family. You’ll use your email to sign in.`, a: () => txt('email', 'Email address', { type: 'email', auto: 'email', mode: 'email', max: 120 }), ok: () => /^\S+@\S+\.\S{2,}$/.test(val('email')) ? '' : ['email', 'That doesn’t look like an email address. Try something like name@example.com.'], skip: () => 'Already have an account? <b>Sign in</b>', onskip: () => go('single', 'signin') },
    pass: { when: () => !user, h: () => 'Choose your password.', p: () => 'Let’s keep your account safe. Pick one only you know.', a: () => secretBox('new-password') + `<p class="hint">At least ${CFG.passwordMinLength} characters. A short sentence you’ll remember works well.${!APP.demoMode ? '' : ' This is a demo: please don’t use a real password.'}</p>` + AGREE(), ok: () => val('pass').length < CFG.passwordMinLength ? ['pass', `Make it a little longer: at least ${CFG.passwordMinLength} characters.`] : val('agree') ? '' : NOTAGREED, tick: 1, act: makeAccount },
    otp: { when: () => !user, h: () => 'Enter the code from your email.', p: () => `Nearly there, ${me()}. We’ve sent it to ${d.email}.`, a: () => txt('otp', 'Code from your email', { cls: 'code', mode: 'numeric', max: 10, auto: 'one-time-code' }) + `<p class="hint">Nothing there? Look in your spam folder. If you already have an account with this email, <a href="signin.html?next=register.html">sign in</a> instead.${!APP.demoMode ? '' : ' For this demo, use <b>123456</b>.'}</p>`, ok: () => /^\d{6,10}$/.test(val('otp').replace(/\s/g, '')) ? '' : ['otp', 'Type the numbers from the newest email we sent you.'], act: confirmEmail, next: 'Confirm my email', skip: () => 'Send me a new code', onskip: resend },
    agree: { when: () => !!user, h: () => 'May we keep your details?', p: () => `Nearly there, ${bro()}. You’re signed in as ${user.email}, so there’s just one thing left.`, a: AGREE, ok: () => val('agree') ? '' : NOTAGREED, tick: 1, act: send, next: 'Send my registration' },

    /* In between */
    back: { big: 1, foot: () => safe('lock', 'Your answers are kept on this device until you send them.'), back: () => user ? null : () => go('join', 'hello'), icon: 'heart', h: () => d.first ? `Welcome back, ${d.gender ? me() : d.first}!` : 'Welcome back!', p: () => 'We kept your answers, so you can carry on from where you stopped.', next: 'Carry on', act: () => { const s = d._back; delete d._back; stage = s.stage; at = s.at; return 'stay'; }, skip: () => 'That’s not me: start again', onskip: startAgain },
    waiting: { big: 1, foot: () => safe('info', APP.connection.emails.approvals ? 'We’ll email you once you’re approved.' : 'Come back here any time to see if you’ve been approved.'), back: () => () => go('single', 'sent'), icon: 'check', h: () => `Well done, ${me()}! You’re registered.`, p: () => 'The Workers’ Directorate will look at it and approve your enrollment.', next: !APP.demoMode ? 'Check again' : 'Demo: pretend I’m approved', act: () => LIVE ? start().then(() => { if (at === 'waiting') $('err').textContent = 'Not yet, but they’ll get to you soon.'; return 'gone'; }) : (worker = { id: 'demo' }, go('more', 'goodnews'), 'stay'), skip: () => LIVE ? 'Sign out' : '', onskip: signOut },
    /* What they sent, to read again: Back from the waiting and the all-done pages */
    sent: { h: () => 'Here’s what you told us.', p: () => 'We have it all safely. Need to change something? Please tell the Workers’ Directorate.', back: () => () => go('single', stage2() ? 'done' : 'waiting'),
      a: () => stage2() ? photoRow() + rows(details()) : rows(person()), next: 'Okay', act: () => { go('single', stage2() ? 'done' : 'waiting'); return 'gone'; } },
    rejected: { big: 1, icon: 'message-circle', h: () => `We’re sorry, ${me()}.`, p: () => 'Your registration wasn’t approved this time.' + (reg && reg.reason ? ' The Directorate said: “' + reg.reason + '”' : '') + ' Please speak to the Workers’ Directorate. You can also register again.', next: 'Register again', act: () => { reg = null; go('join', 'first'); return 'stay'; }, skip: () => 'Sign out', onskip: signOut },
    info: { big: 1, foot: () => safe('info', 'Change only what they asked about, then send it back.'), icon: 'message-circle', h: () => `One small thing, ${me()}.`, p: () => 'The Workers’ Directorate asked: “' + ((reg && reg.info_request) || '') + '” Let’s go through your answers together. They’re all still here.', next: 'Let’s fix it' },
    resend: { h: () => 'Is everything right now?', p: () => `Thank you, ${bro()}. Have a quick look, then send it back.`, a: () => rows(person(1)), next: 'Send it back', act: sendFixed },

    /* Part 2 */
    /* The good news, once: the first thing they see after the Directorate approves them */
    goodnews: { big: 1, full: 1, icon: 'check-circle', conf: 1, h: () => `Congratulations, ${me()}!`, p: () => 'The Workers’ Directorate has approved you. Welcome to the MSC Workforce!', next: 'Thank you!',
      act: () => { const then = d._then; d.cheered = true; delete d._then; if (then) { at = then; return 'stay'; } } },
    approved: { big: 1, foot: () => safe('smartphone', 'Have a clear photo of your face ready, or take one with your phone.'), icon: 'heart', h: () => `Let’s finish up, ${me()}.`, p: () => 'Just a few more details, then your homepage opens.', next: 'Let’s go' },
    photo: { tall: 1, h: () => crop ? 'Make it fit the ring.' : having() ? 'Your photo' : photo.url && office() ? 'Looking good!' : photo.url ? fill(said[0]) : photo.note ? 'Add another photo.' : 'Add your photo.', p: () => crop ? 'Move, zoom or turn it until your face fills the ring.' : having() ? (photo.waiting ? 'The Workers’ Directorate is still checking this one.' : 'This is what people see now.') : photo.gone ? 'Your photo is deleted. You can add another one here.' : photo.url && office() ? 'Your new photo is saved.' : photo.url ? fill(said[1]) : photo.note ? 'The Workers’ Directorate said: “' + photo.note + '”' : office() ? 'It shows at the top of every screen.' : `We’d love to see your ${FACE()} face, ${me()}! It goes on your Worker ID.`, a: photoArea, ok: () => crop || photo.saved ? '' : ['photo', 'Add your photo to carry on. We can’t wait to see you!'], get next() { return crop ? 'Use this photo' : 'Yes, that’s me!'; }, hide: () => !crop && (!photo.url || having()), act: () => { if (crop) return savePhoto(); } },
    phone: { foot: () => verse('Bear ye one another’s burdens.', 'Galatians 6:2'), h: () => 'What’s your phone number?', p: () => 'We’d love to be able to reach you, superstar!', a: phoneBox, save: () => readPhone(), ok: () => readPhone(true) ? '' : ['number', val('number') ? 'That number doesn’t look right. Check the country and the digits.' : 'Enter a phone number we can call.'] },
    street: { h: () => 'Where do you live?', p: () => `Thanks, ${bro()}. Only the Workers’ Directorate will see this.`, a: addressBoxes,
      ok: () => need('street', 'Enter your street address, or tap “I’d rather not say”.') || need('city', 'Enter your city.') || need('state', 'Choose your state.') || (ZIP.test(val('zip')) ? '' : ['zip', 'Enter your ZIP code, such as 20877.']),
      skip: () => 'I’d rather not say', onskip: () => { d.street = d.apt = d.city = d.state = d.zip = ''; onward(); } },
    dept: { h: () => 'Choose your department.', p: () => `Where will you shine, ${me()}? Tap one to see what they do, and how you could help them thrive.`, a: deptCards },
    team: { when: () => dept().teams.length > 0, h: () => 'Choose your team.', p: () => fill(words(dept()).yay) + ` Which team in ${dept().name}?`, a: () => picks('team', dept().teams), skip: () => 'I’m not sure yet', onskip: () => { d.team = ''; onward(); } },
    also: { h: () => 'Do you serve anywhere else?', p: () => (dept().teams.length ? '' : fill(words(dept()).yay) + ' ') + 'Tick any that apply.', a: () => '<div>' + others().map((x, i) => ck('also' + i, esc(x.name), '', d.also.indexOf(x.id) >= 0)).join('') + ck('nowhere', 'Nowhere else', '', d.nowhere) + '</div>', save: () => { d.also = others().filter((x, i) => val('also' + i)).map(x => x.id); d.nowhere = val('nowhere'); }, tick: 1,
      ok: () => ticked() ? '' : ['', 'Tick a department, or “Nowhere else”.'] },
    work: { h: () => 'What work do you do?', p: () => `Tell us a little about you, ${bro()}. Your skills could be a blessing here.`, a: () => sel('work', 'Kind of work', CFG.professionCategories, { opt: 1 }) + txt('job', 'Job title', { opt: 1 }), skip: () => 'Skip this', onskip: () => { d.work = d.job = ''; onward(); } },
    check: { h: () => `Did we get everything right, ${me()}?`, p: () => 'Have a quick look, then we’re done.', a: () => photoRow(1) + rows(details(1)), next: 'Yes, all correct!', act: finish },
    done: { big: 1, foot: () => verse('And whatsoever ye do, do it heartily, as to the Lord.', 'Colossians 3:23'), back: () => () => go('single', 'sent'), icon: 'check', face: 1, h: () => `You’re all set, ${me()}!`, p: () => 'The Workers’ Directorate will take a last look and release your Worker ID.', next: 'One last thing', act: () => { go('single', 'install'); return 'stay'; } },

    /* On their own */
    install: { big: 1, back: () => cameFrom === 'done' ? () => go('single', 'done') : blocked() ? null : home, icon: 'smartphone', h: () => 'Now, take us with you!', p: () => 'Install the MSC Workforce app on your phone, so your Worker ID, duties and news are one tap away.' + (blocked() ? ' You need it to carry on.' : ''), a: installArea, get next() { return canSay() ? APP.install.added : 'Carry on to my homepage'; }, hide: () => (blocked() && !canSay()) || I.mode() === 'prompt', act: () => { if (canSay()) I.sayAdded(); return home(); }, skip: () => !blocked() && I.mode() === 'prompt' ? 'Carry on here instead' : '', onskip: home },
    newphoto: { tall: 1, back: () => leavePhoto, h: () => PAGES.photo.h(), p: () => PAGES.photo.p(), a: photoArea, ok: () => PAGES.photo.ok(), get next() { return PAGES.photo.next; }, hide: () => PAGES.photo.hide(), act: () => crop ? savePhoto() : (leavePhoto(), 'gone') },
    trouble: { big: 1, icon: 'alert', h: () => 'We can’t reach the church just now.', p: () => 'Check your internet connection and try again. Your answers are safe on this device.', next: 'Try again', act: start }
  };
  /* The same pages in other words, for people who already serve. Anything not here stays as above. */
  const SERVING = {
    first: { foot: () => verse('God is not unrighteous to forget your work and labour of love.', 'Hebrews 6:10'), p: () => 'Thank you for serving with us. Let’s add you to the app.' },
    gender: { p: () => `Good to have you here, ${d.first}.` },
    called: { h: () => d.tother ? 'What’s your title?' : 'What would you like us to call you?', p: () => d.tother ? 'It goes on your Worker ID. You can change it later on your profile.' : 'Pick the one you like to hear.' },
    last: { p: () => `Thank you, ${me()}. Now let’s complete your name.` },
    code: { p: () => 'Just type the 4 letters and 4 numbers the Workers’ Directorate gave you.' },
    dob: { p: () => 'Let’s bring your details up to date.' },
    email: { p: () => `That’s the right code, ${bro()}. You’ll use your email to sign in.` },
    waiting: { h: () => `Thank you, ${me()}! You’re registered.` },
    goodnews: { p: () => 'The Workers’ Directorate has approved you. Thank you for serving with us!' },
    approved: { p: () => 'Tell us where you serve, then your homepage opens.' },
    phone: { p: () => `Thank you, ${bro()}. Give us the best one to reach you on.` },
    dept: { h: () => `Where do you serve, ${me()}?`, p: () => 'Choose your main department.', a: () => picks('dept', depts.map(x => [x.id, x.name])) },
    team: { h: () => 'Which team are you in?', p: () => `Your team in ${dept().name}.`, skip: () => 'I’m not in a team' },
    also: { h: () => 'Do you serve anywhere else?', p: () => 'Tick any that apply.' }
  };
  /** The page showing now, in the right words */
  const page = () => Object.assign({}, PAGES[at], serving() ? SERVING[at] : null);
  const LISTS = {
    join: ['hello', 'congrats', 'trained', 'believe', 'first', 'gender', 'called', 'last', 'dob', 'marital', 'since', 'code', 'email', 'pass', 'otp', 'agree'],
    fix: ['info', 'first', 'gender', 'called', 'last', 'dob', 'marital', 'trained', 'since', 'resend'],
    more: ['goodnews', 'approved', 'photo', 'phone', 'street', 'dept', 'team', 'also', 'work', 'check', 'done'],
    single: []
  };
  const CHECKPAGE = { more: 'check', fix: 'resend' };
  /** Phones must have the app before carrying on; computers may skip it. */
  const blocked = () => LIVE && APP.install.required && I.isPhone() && !I.ready();
  /** Android browsers without the install button: after following the steps, they tell us they've added it. */
  const canSay = () => I.isPhone() && I.mode() === 'other' && I.browser() !== 'inside' && !I.ready();
  const list = () => LISTS[stage].filter(k => !PAGES[k].when || PAGES[k].when());

  /* ---- The church photo behind the blue --------------------------------------
     Every page has a photo that suits its words. To change one, put another photo's name beside the page. */
  const SHOT_FOR = {
    congrats: 'youth', trained: 'talk', believe: 'prayer', first: 'outreach', gender: 'outreach', called: 'handshake', last: 'handshake', marital: 'handshake',
    since: 'handshake', code: 'entercode', dob: 'handshake', email: 'inbox', pass: 'lock', otp: 'tapman', agree: 'writing',
    back: 'welcome', waiting: 'joy', sent: 'writing', rejected: 'prayer', info: 'talk', resend: 'writing',
    goodnews: 'suits', approved: 'suits', photo: 'studio', phone: 'dial', street: 'house', dept: 'outreach', team: 'singers', also: 'praise', work: 'trades', check: 'writing', done: 'suits',
    install: 'hands', newphoto: 'studio', trouble: 'prayer'
  };
  /* The photos: assets/images/serve-<name>.webp. [part to keep in view, 1 = it also has a -large copy for computers, 1 = full strength, no blue through it] */
  const SHOTS = {
    youth: ['50% 40%'],         // young workers together on the stage
    prayer: ['50% 25%', 1],     // a man praying
    outreach: ['50% 30%'],      // smiling volunteers
    singers: ['55% 45%'],       // the choir singing
    welcome: ['68% 30%'],       // people laughing together
    handshake: ['52% 15%', 1],  // men greeting in church, native wear
    praise: ['40% 30%', 1],     // the praise team in red
    writing: ['40% 50%', 1],    // writing beside a laptop
    talk: ['55% 30%'],          // talking around an open Bible
    suits: ['51% 30%', 1],      // men in suits greeting
    sisters: ['39% 10%', 1],    // ladies laughing together, office wear
    gele: ['100% 20%', 1],      // ladies greeting in church, native wear
    entercode: ['68% 36%', 1],  // phone asking for the code, with a padlock
    inbox: ['52% 20%', 1],      // phone asking for the email address, with email badges
    lock: ['69% 30%'],          // a laptop with a padlock
    tapman: ['76% 30%'],           // a man in a suit tapping his phone
    taplady: ['66% 30%'],          // a lady in a suit tapping hers (both cropped under the chin: no face)
    house: ['45% 40%'],      // a family house from the street
    dial: ['50% 25%'],       // typing a phone number on a phone
    studio: ['35% 20%'],     // a man having his photo taken
    studiolady: ['50% 20%'], // a lady having hers taken
    trades: ['50% 15%', 1],  // men in different lines of work talking
    tradeswomen: ['50% 15%', 1], // ladies in different lines of work talking
    joy: ['30% 10%'],        // a man clapping and laughing in church
    joylady: ['35% 5%'],     // a lady doing the same
    hands: ['50% 40%'],      // hands joined together
  };
  const shotFile = n => 'assets/images/serve-' + n + (SHOTS[n][1] && matchMedia('(min-width: 1000px)').matches ? '-large' : '') + '.webp';
  /* Ladies see a different photo where the men see these. */
  const HERS = { suits: 'sisters', handshake: 'gele', tapman: 'taplady', studio: 'studiolady', trades: 'tradeswomen', joy: 'joylady' };
  const shotOf = k => (d.gender === 'Female' && HERS[SHOT_FOR[k]]) || SHOT_FOR[k];
  let shown = '';
  function showShot() {
    const box = $('shots'), name = shotOf(at);
    if (!box || !name) return;                        // the welcome and sign-in pages have the choir photo
    if (name === shown) return;
    shown = name;
    const img = new Image();
    img.alt = ''; img.style.objectPosition = SHOTS[name][0];
    if (SHOTS[name][2]) img.style.setProperty('--shot', 1);
    img.onload = () => {                              // fade the new one in over the old one
      if (name !== shown) return;
      const old = Array.from(box.children);
      box.append(img);
      setTimeout(() => old.forEach(o => o.remove()), 700);
    };
    img.src = shotFile(name);
    const next = shotOf(list()[list().indexOf(at) + 1]);
    if (next) new Image().src = shotFile(next);   // ready for the next page
  }

  /* ---- Drawing and moving --------------------------------------------------- */
  let drawn = '', cameFrom = '';
  /** What Back does on this page; null on the few pages with nothing before them (welcome, approved…). */
  function goBack() {
    const p = page(), i = list().indexOf(at);
    if (at === 'newphoto' && photo.sure) return () => { photo.sure = false; draw(true); };
    if (crop) return () => { crop = null; draw(true); };      // leave the photo as it was
    if (edit) return () => { edit = false; at = CHECKPAGE[stage]; draw(true); };
    if (p.back) return p.back();
    return i > 0 ? () => step(-1) : null;
  }
  function draw(focus, message) {
    const p = page(), l = list(), i = l.indexOf(at), a = p.a ? p.a() : '', skip = p.skip ? p.skip() : '';
    const pc = Math.round(Math.max(i, 0) / Math.max(l.length - 1, 1) * 100);
    const canBack = !!goBack(), fresh = drawn !== stage + at;
    const arrow = canBack ? `<button class="reg-back" type="button" aria-label="Go back">${icon('arrow-left')}</button>` : '';
    const top = p.big
      ? (arrow ? `<div class="reg-top">${arrow}</div>` : '') + (p.scene ? '' : `<div><div class="badge">${p.face && photo.url ? `<img src="${esc(photo.url)}" alt="Your photo">` : icon(p.icon)}</div></div>`)
      : `<div class="reg-top">${arrow}${i >= 0 ? `<div class="reg-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}"><span style="width:${pc}%"></span></div>` : ''}</div>`;
    const heading = `<h1 tabindex="-1">${esc(p.h())}</h1>${p.p() ? `<p>${esc(p.p())}</p>` : ''}`;      // tall pages: in the white sheet, which takes 90% of the screen
    root.className = 'reg-page' + (p.big ? ' big' : '') + (p.full ? ' full' : '') + (p.tall ? ' tall' : '') + ' at-' + at + (fresh ? ' slide' : '');    // the sheet slides in on a new page only
    drawn = stage + at;
    showShot();
    document.body.classList.toggle('with-scene', !!p.scene);    // phones show the photo on these pages only
    root.innerHTML = `<div class="reg-brand brand">${S.brandHTML('blue')}</div><header class="say">${top}${p.tall ? '' : heading}</header><section class="ans">${p.tall ? `${top}<div class="ask">${heading}</div>` : ''}<form novalidate>${a}<p class="err" id="err" role="alert">${esc(message || '')}</p>${p.own || /data-pick/.test(a) || (p.hide && p.hide()) ? '' : `<button class="go">${edit && !p.act ? 'Save' : p.next || 'Continue'}</button>`}${skip ? `<button type="button" class="skip${/<b>/.test(skip) ? ' ask' : ''}">${skip}</button>` : ''}</form>${p.foot && !edit ? `<div class="foot">${p.foot()}</div>` : ''}</section>`;
    lightButton();
    if (crop) paintCrop();
    if ($('cities')) suggestCities();
    window.scrollTo(0, 0);
    if (focus) root.querySelector('h1').focus({ preventScroll: true });
    if (fresh) { if (p.conf) window.MSCCelebrate(); else window.MSCCelebrate.stop(); }
    if (canBack && !(history.state && history.state.reg)) history.pushState({ reg: 1 }, '');      // the phone's own Back does the same as the arrow
    keep();
  }
  window.addEventListener('popstate', () => { const b = goBack(); if (b) b(); });
  function go(s, k, message) { cameFrom = at; stage = s; at = k; edit = false; draw(true, message); }
  function step(n) {
    const l = list(), i = l.indexOf(at) + n;
    if (l[i]) { at = l[i]; draw(true); }
  }
  function onward() {
    // Changing one answer from the check page goes straight back to it
    // (a new department still asks for its team)
    if (edit && !(at === 'dept' && PAGES.team.when())) { edit = false; at = CHECKPAGE[stage]; draw(true); return; }
    if (at === 'trained' && d.then) { at = list().indexOf(d.then) < 0 ? 'agree' : d.then; delete d.then; draw(true); return; }
    step(1);
  }
  function complain(bad) {
    const e = $('err'), f = bad[0] && $(bad[0]);
    if (e) e.textContent = bad[1];
    if (f) { f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', 'err'); f.focus(); }
  }
  /** Database and connection problems, in plain words. */
  function plain(err) {
    if (window.console) console.error(err);
    const m = (err && err.message) || '';
    if (err && err.ours) return m;
    if (/fetch|network/i.test(m)) return 'We can’t reach the church’s database. Check your internet connection and try again. Your answers are safe.';
    if (err && (err.code === 'P0001' || err.code === '42501') && !/row-level|permission denied/.test(m)) return m;
    return 'That didn’t work. Please try again, or contact the Workers’ Directorate. Your answers are safe.';
  }
  const ours = m => Object.assign(new Error(m), { ours: true });
  const rpc = (n, a) => db.rpc(n, a).then(r => { if (r.error) throw r.error; return r.data; });

  function collect() {
    const p = page();
    if (p.save) p.save();
    else root.querySelectorAll('input, select').forEach(i => { if (['pass', 'otp', 'photo', 'snap', 'zoom'].indexOf(i.id) < 0) d[i.id] = val(i.id); });
  }

  root.addEventListener('submit', e => {
    e.preventDefault();
    const p = page(), b = root.querySelector('button.go:not([type])'), bad = p.ok && p.ok();
    if (!b || b.disabled) return;   // Enter on a page with no main button does nothing
    if (bad) { complain(bad); return; }
    const secret = { pass: val('pass'), otp: val('otp') };
    collect();
    if (!p.act) { onward(); return; }
    const label = b.textContent;
    b.disabled = true; b.textContent = 'One moment…'; $('err').textContent = '';
    Promise.resolve().then(() => p.act(secret)).then(r => {
      if (r === 'stay') { draw(true); return; }
      if (r !== 'gone') onward();
    }).catch(err => {
      const now = root.querySelector('button.go:not([type])');
      if (now === b) { b.disabled = false; b.textContent = label; }
      complain([err.field, plain(err)]);
    });
  });
  // Every answer is kept as it's typed or chosen
  root.addEventListener('input', e => {
    if (e.target.id === 'zoom') { zoomTo(+e.target.value); return; }
    if (['pass', 'otp', 'photo', 'snap'].indexOf(e.target.id) >= 0) return;
    if (e.target.hasAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); $('err').textContent = ''; }
    // "Nowhere else" and the departments can't both be ticked
    if (at === 'also' && e.target.checked) root.querySelectorAll('.ck input').forEach(i => { if ((i.id === 'nowhere') !== (e.target.id === 'nowhere')) i.checked = false; });
    collect(); keep();
    if (e.target.type === 'checkbox') { lightButton(); if (ticked()) $('err').textContent = ''; }
  });
  root.addEventListener('click', e => { if (e.target.closest('[data-privacy]')) window.PRIVACY.open(); });
  root.addEventListener('focusout', e => { if (e.target.id === 'number' && $('dial') && $('number') === e.target) { readPhone(true); keep(); } });      // written tidily once they leave the box
  root.addEventListener('change', e => { if (e.target.id === 'state') suggestCities(); });
  root.addEventListener('change', e => { if (e.target.id === 'photo' || e.target.id === 'snap') choosePhoto(e.target); });
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const x = b.dataset;
    if ('keep' in x) { photo.kept = true; draw(false); root.querySelector('[data-keep]').focus({ preventScroll: true }); return; }
    if (x.delete) {
      if (x.delete === 'yes') { deletePhoto(b); return; }
      photo.sure = x.delete === 'ask'; draw(false);
      root.querySelector(photo.sure ? '[data-delete="no"]' : '[data-delete="ask"]').focus({ preventScroll: true });
      return;
    }
    if ('adjust' in x) { openCrop(source || photo.url, view).catch(err => complain([null, plain(err)])); return; }
    if (x.turn) { turnBy(+x.turn); return; }
    if (x.zoom) { zoomTo(crop.z + +x.zoom); return; }
    if (x.door) {
      // A little cheer, then on
      if (root.classList.contains('picked')) return;
      b.classList.add('on'); root.classList.add('picked'); document.body.classList.add('picked-door');
      setTimeout(() => { document.body.classList.remove('picked-door'); join(x.door === 'old'); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650);
    } else if (x.pick) {
      if (x.pick === 'dept' && d.dept !== x.v) { d.team = ''; d.also = d.also.filter(k => k !== x.v); }
      if (x.pick === 'gender' && d.gender !== x.v) { deck = []; d.title = ''; d.tother = false; }
      if (x.pick === 'called') d.title = '';
      if (x.pick === 'title') d.called = 'title';
      d[x.pick] = x.v; onward();
    } else if (x.edit) { at = x.edit; edit = true; draw(true); }
    else if (b.classList.contains('skip')) PAGES[at].onskip();
    else if (b.classList.contains('reg-back')) { const back = goBack(); if (back) back(); }
    else if ('show' in x) { const i = $('pass'), s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.innerHTML = icon(s ? 'eye-off' : 'eye'); b.setAttribute('aria-label', s ? 'Hide password' : 'Show password'); }
  });
  document.addEventListener('mscw:install', () => {
    if (at !== 'install') return;
    if (I.mode() === 'installed') home(); else draw(false);
  });

  /* ---- Part 1: what happens -------------------------------------------------- */
  function checkCode() {
    const code = window.DC.tidyCode(d.code);
    d.code = code;
    const ask = LIVE ? rpc('check_invitation', { p_code: code }).then(r => (r || {}).status === 'valid')
      : Promise.resolve(APP.demoMode ? !!window.DC.sharedLink() && window.DC.sharedLink().code === code : /^MSC-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code));   // made-up data: any code of the right shape
    return ask.then(ok => {
      if (!ok) throw Object.assign(ours('Hmm, that code didn’t work. Check it and try again, or ask the Workers’ Directorate.'), { field: 'code' });
      if (codeAgain) { codeAgain = false; return send(); }
    });
  }
  const returnTo = () => new URL('register.html', document.baseURI).href;
  const told = r => { if (!r.ok) throw ours(r.message); return r; };
  function makeAccount(secret) {
    if (!LIVE) return;
    return A.signUp(d.email, secret.pass, returnTo()).then(told).then(r => {
      if (r.session) { user = r.session.user; return send(); }      // no email check on this project
    });
  }
  function confirmEmail(secret) {
    if (!LIVE) { if (APP.demoMode && secret.otp !== '123456') throw Object.assign(ours('That code didn’t match. For this demo, it’s 123456.'), { field: 'otp' }); return send(); }
    return A.verifyEmailCode(d.email, secret.otp).then(told).then(r => { user = r.session.user; return send(); });
  }
  function resend() {
    const say = m => { $('err').textContent = m; };
    if (!LIVE) { say(APP.demoMode ? 'In this demo, the code is always 123456.' : 'We’ve sent a new code. Use the one in the newest email.'); return; }
    A.resendConfirmation(d.email, returnTo()).then(r => say(r.ok ? 'We’ve sent a new code. Use the one in the newest email.' : r.message));
  }
  const answers = () => ({ firstName: d.first, middleName: d.middle || '', lastName: d.last, gender: d.gender, callMe: d.called === 'name' ? 'name' : 'title', title: d.called === 'name' ? '' : d.title || base() + '.', maritalStatus: d.marital, workerKind: serving() ? 'serving' : 'new',
    birthDay: +d.day, birthMonth: MONTHS.indexOf(d.month) + 1, birthYear: +d.year,
    trainedYear: +d.tyear || 0, trainedMonth: d.tonly || serving() ? 0 : MONTHS.indexOf(d.tmonth) + 1, trainedDay: d.tonly || serving() ? 0 : +d.tday || 0,   // 0 = not known
    consents: { processing: !!d.agree, birthday: true, email: true } });
  function send() {
    if (!LIVE) { forget(); go('single', 'waiting'); return 'gone'; }
    return rpc('submit_registration', { p_code: d.code, p_answers: answers() }).then(() => {
      forget(); go('single', 'waiting'); return 'gone';
    }, err => {
      if (!/code no longer works/.test(err.message || '')) throw err;
      codeAgain = true; go('join', 'code', err.message); return 'gone';   // replaced meanwhile: only the code is asked again
    });
  }
  function sendFixed() {
    return rpc('update_my_registration', { p_answers: answers() }).then(() => { go('single', 'waiting'); return 'gone'; });
  }
  function startAgain() { forget(); const signedIn = stage === 'more' || worker; d = { also: [] }; if (signedIn) { start(); return; } go('join', 'hello'); }
  /** Have they answered anything yet? */
  const begun = s => s.d.serving ? !!s.d.first : LISTS.join.indexOf(s.at) > 2;
  /** "Register" on the sign-in page: where they stopped on this device, or the data call from its start. */
  function dataCall() {
    history.replaceState(history.state, '', 'register.html' + location.search);     // a refresh now stays with the registration
    const k = kept('join');
    if (k && (k.d.then || begun(k))) resume(k); else go('join', 'hello');
  }
  /** One of the two data call buttons: from the start, or from where they stopped on this device. */
  function join(old) {
    const k = kept('join');
    if (k && !!k.d.serving === old && (k.d.then || begun(k))) { resume(k); return; }
    // The other button by mistake: what they typed stays, except the training date
    if (k && !!k.d.serving !== old) { d = Object.assign({ also: [] }, k.d); ['then', 'tday', 'tmonth', 'tyear', 'tonly'].forEach(x => delete d[x]); }
    d.serving = old;
    go('join', old ? 'first' : 'congrats');
  }
  /** Signs in here; signin.html then asks for the two-step code if the role needs one, and opens Home. */
  function enter(secret) {
    if (!LIVE) return home();
    return A.signIn(d.email, secret.pass).then(told).then(() => { location.href = 'signin.html?next=' + encodeURIComponent(NEXT); return 'gone'; });
  }
  function signOut() { A.signOut().then(() => { history.replaceState(null, '', 'register.html#signin'); location.reload(); }); }
  function home() { location.href = 'index.html'; return 'gone'; }
  /** From their photo, back to the screen they came from (My Profile, My Worker ID…) */
  function leavePhoto() { const to = S.cameFrom(); location.href = to || 'profile.html'; }

  /* ---- The photo --------------------------------------------------------------- */
  /* Choosing a photo opens it in the ring, to move, zoom and turn. What is inside the ring's square is what
     gets saved: small, quick to send, and the place it was taken is left out. */
  const RING = 720, MAXZOOM = 4;                      // saved size in pixels; how far in they can zoom
  let source = null, view = null;                     // the picture they chose and how they placed it, for "Move, zoom or turn it"
  function openCrop(from, placed) {
    return new Promise((yes, no) => {
      const img = new Image(), url = typeof from === 'string' ? from : URL.createObjectURL(from);
      const tidy = () => { if (url !== from) URL.revokeObjectURL(url); };
      img.onload = () => {
        // A smaller copy moves smoothly under the finger
        const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        tidy();
        source = from;
        // x and y: how far it is moved, 1 = the width of the ring. A tall picture starts nearer the top, where the face is.
        crop = Object.assign({ x: 0, y: Math.max(0, c.height / c.width - 1) * .2, z: 1, turn: 0 }, placed, { pic: c });
        fitCrop(); draw(true); yes('gone');
      };
      img.onerror = () => { tidy(); no(ours('We couldn’t open that picture. Please choose a JPG or PNG.')); };
      img.src = url;
    });
  }
  const cropArea = () => `<div class="crop"><div class="ring"><canvas id="ring" width="${RING}" height="${RING}" tabindex="0" role="img" aria-label="Your photo in the ring. Drag to move it, or use the arrow keys."></canvas></div>
      <div class="crop-row"><button type="button" class="tool" data-turn="-1" aria-label="Turn left">${icon('turn-left')}</button><button type="button" class="tool" data-zoom="-.25" aria-label="Zoom out">${icon('minus')}</button><input type="range" id="zoom" min="1" max="${MAXZOOM}" step="any" value="${crop.z}" aria-label="Zoom"><button type="button" class="tool" data-zoom=".25" aria-label="Zoom in">${icon('plus')}</button><button type="button" class="tool" data-turn="1" aria-label="Turn right">${icon('turn-right')}</button></div></div>`;
  /** Never lets an empty edge into the ring. */
  function fitCrop() {
    const p = crop.pic, side = Math.min(p.width, p.height), on = crop.turn % 2;
    crop.z = Math.min(MAXZOOM, Math.max(1, crop.z));
    const w = (on ? p.height : p.width) / side * crop.z, h = (on ? p.width : p.height) / side * crop.z;
    crop.x = Math.max(-(w - 1) / 2, Math.min((w - 1) / 2, crop.x));
    crop.y = Math.max(-(h - 1) / 2, Math.min((h - 1) / 2, crop.y));
  }
  function paintCrop() {
    const c = $('ring');
    if (!c || !crop) return;
    fitCrop();
    const g = c.getContext('2d'), p = crop.pic, k = RING / Math.min(p.width, p.height) * crop.z;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#fff'; g.fillRect(0, 0, RING, RING);
    g.translate(RING / 2 + crop.x * RING, RING / 2 + crop.y * RING);
    g.rotate(crop.turn * Math.PI / 2); g.scale(k, k);
    g.drawImage(p, -p.width / 2, -p.height / 2);
    $('zoom').value = crop.z;
  }
  /** Zooms around the middle of the ring. */
  function zoomTo(z) { const was = crop.z; crop.z = Math.min(MAXZOOM, Math.max(1, z)); crop.x *= crop.z / was; crop.y *= crop.z / was; paintCrop(); }
  function turnBy(n) { const x = crop.x; crop.x = n > 0 ? -crop.y : crop.y; crop.y = n > 0 ? x : -x; crop.turn = (crop.turn + n + 4) % 4; paintCrop(); }
  // One finger (or the mouse) moves it; two fingers zoom
  const fingers = new Map();
  const spread = () => { const [a, b] = Array.from(fingers.values()); return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  root.addEventListener('pointerdown', e => {
    if (e.target.id !== 'ring') return;
    e.target.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  root.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId);
    if (!f || !crop || !$('ring')) return;
    const size = $('ring').clientWidth, was = fingers.size === 2 ? spread() : 0;
    crop.x += (e.clientX - f.x) / size / fingers.size; crop.y += (e.clientY - f.y) / size / fingers.size;
    f.x = e.clientX; f.y = e.clientY;
    if (was) zoomTo(crop.z * spread() / was); else paintCrop();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => root.addEventListener(n, e => fingers.delete(e.pointerId)));
  root.addEventListener('wheel', e => { if (e.target.id !== 'ring' || !crop) return; e.preventDefault(); zoomTo(crop.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }, { passive: false });
  root.addEventListener('keydown', e => {
    if (e.target.id !== 'ring' || !crop) return;
    const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (go) { e.preventDefault(); crop.x += go[0] * .03; crop.y += go[1] * .03; paintCrop(); }
  });

  function choosePhoto(input) {
    const file = input.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) { complain([null, 'That isn’t a picture. Please choose a photo.']); input.value = ''; return; }
    $('err').textContent = '';
    openCrop(file, null).catch(err => { input.value = ''; complain([null, plain(err)]); });
  }
  /** "Use this photo": saves what the ring shows. */
  function savePhoto() {
    const placed = { x: crop.x, y: crop.y, z: crop.z, turn: crop.turn };
    let blob;
    return new Promise((yes, no) => $('ring').toBlob(b => b ? yes(b) : no(ours('That picture couldn’t be used. Please choose another.')), 'image/jpeg', .88)).then(b => {
      blob = b;
      if (!LIVE) return;
      const path = worker.id + '/' + Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('') + '.jpg';
      const store = db.storage.from('worker-photos');
      return store.upload(path, blob, { contentType: 'image/jpeg' }).then(r => { if (r.error) throw r.error; })
        .then(() => rpc(office() ? 'set_office_photo' : 'set_my_photo', { p_path: path }))
        .then(old => { if (old) store.remove([old]).then(() => {}, () => {}); });
    }).then(() => {
      freshNext();
      photo = { url: URL.createObjectURL(blob), saved: true, note: '' };
      crop = null; view = placed;
      compliment();
      return 'stay';
    });
  }

  /* ---- Part 2: finishing -------------------------------------------------------- */
  function finish() {
    if (!photo.saved) { at = 'photo'; edit = true; draw(true, 'Add your photo first.'); return 'gone'; }
    const p = { phone: d.phone, address: [d.street, d.apt].filter(Boolean).join(', '), city: d.street ? d.city : '', state: d.street ? d.state : '', zip: d.street ? d.zip : '', country: d.street ? 'United States' : '', departmentId: d.dept, team: d.team || '', secondaryDepartments: d.also,
      professionCategory: d.work || '', profession: d.job || '' };
    return Promise.resolve(LIVE ? rpc('finish_my_details', { p }) : null).then(() => { forget(); stage = 'single'; at = 'done'; draw(true); return 'gone'; });
  }

  /* On the waiting page, look now and then (and whenever they come back to it): approved people see the good news by themselves. */
  const LOOK_EVERY = 20;      // seconds
  function look() {
    if (!LIVE || !db || !user || at !== 'waiting' || document.hidden) return;
    first(db.from('registrations').select('status').eq('profile_id', user.id).order('submitted_at', { ascending: false }).limit(1))
      .then(r => { if (at === 'waiting' && r && ['submitted', 'under_review', 'duplicate_review'].indexOf(r.status) < 0) return start(); }).catch(() => {});
  }
  setInterval(look, LOOK_EVERY * 1000);
  document.addEventListener('visibilitychange', look);

  /* ---- Where this person is ------------------------------------------------------ */
  function resume(s) {
    d = Object.assign({ also: [] }, s.d);
    const joining = s.stage === 'join', i = LISTS[s.stage].indexOf(s.at);
    // Date of birth moved to just after the surname (30 Dec 2026): someone already past it hasn't answered it yet
    if (joining && !d.year && i > LISTS.join.indexOf('dob')) s.at = 'dob';
    // Started before the training date was asked: ask it first, then carry on from there
    if (joining && i > 2 && !d.tyear && !serving()) { d.then = s.at; s.at = 'trained'; }
    if (d.then || (joining ? begun(s) : i > (s.stage === 'more' ? 2 : 1))) { d._back = { stage: s.stage, at: s.at }; stage = 'single'; at = 'back'; draw(); }
    else go(s.stage, joining ? 'hello' : s.at);
  }
  const first = q => q.then(r => { if (r.error) throw r.error; return (r.data || [])[0] || null; });
  const all = q => q.then(r => { if (r.error) throw r.error; return r.data || []; });

  function start() {
    if (!LIVE) {
      depts = (window.DEMO.departments || []).filter(x => x.active !== false).map(x => ({ id: x.id, name: x.name, abbr: x.abbr,
        teams: (x.teams || []).filter(t => t.active !== false).map(t => t.name) }));
      if (front) { go('single', location.hash.slice(1)); return 'gone'; }
      const s = kept('more') || kept('join');
      if (s) resume(s); else go('join', 'hello');
      return 'gone';
    }
    return A.session().then(told).then(s => {
      user = s.session ? s.session.user : null;
      if (!user && front) { go('single', location.hash.slice(1) || 'signin'); return; }
      if (!user) { const k = kept('join'); if (k) resume(k); else go('join', 'hello'); return; }
      return Promise.all([
        first(db.from('workers').select('id, title, first_name, setup_pending').eq('profile_id', user.id).is('merged_into', null).limit(1)),
        first(db.from('registrations').select('status, answers, reason, info_request').eq('profile_id', user.id).order('submitted_at', { ascending: false }).limit(1)),
        first(db.from('user_roles').select('role_key').eq('profile_id', user.id).is('revoked_at', null).limit(1))
      ]).then(r => {
        worker = r[0]; reg = r[1];
        if (worker) return part2();
        if (r[2]) {                                   // a role holder who isn't a worker
          if (location.hash !== '#photo') { home(); return; }
          worker = { id: user.id, office: true };
          return first(db.from('profiles').select('photo_path').eq('id', user.id).limit(1)).then(p => showNow(p && p.photo_path));
        }
        const x = reg && reg.answers;
        if (x && reg.status !== 'approved' && reg.status !== 'linked') {
          d = { also: [], serving: x.workerKind === 'serving', first: x.firstName, middle: x.middleName, last: x.lastName, gender: x.gender, called: x.callMe === 'name' ? 'name' : 'title', title: other(x.title), tother: !!other(x.title), marital: x.maritalStatus, agree: true,
            day: x.birthDay ? String(x.birthDay) : '', month: MONTHS[x.birthMonth - 1] || '', year: x.birthYear ? String(x.birthYear) : '',
            tday: x.trainedDay ? String(x.trainedDay) : '', tmonth: MONTHS[x.trainedMonth - 1] || '', tyear: x.trainedYear ? String(x.trainedYear) : '', tonly: !!x.trainedYear && !x.trainedDay };
          if (reg.status === 'info_needed') go('fix', 'info');
          else go('single', reg.status === 'rejected' ? 'rejected' : 'waiting');
          return;
        }
        const k = kept('join');
        if (!k) { go('join', 'hello'); return; }
        // Everything answered and the email confirmed (for example by its link): send it
        d = Object.assign({ also: [] }, k.d);
        if (['otp', 'agree'].indexOf(k.at) >= 0 && d.agree && d.code && d.year && (d.tyear || serving())) return send();
        if (['email', 'pass', 'otp'].indexOf(k.at) >= 0) k.at = 'agree';
        resume(k);
      });
    }).catch(err => { if (window.console) console.error(err); go('single', 'trouble'); }).then(() => 'gone');
  }

  /** The Change photo page, with the photo they have now if there is one */
  function showNow(path, waiting) {
    const open = () => go('single', 'newphoto');
    if (!path) return open();
    return db.storage.from('worker-photos').download(path).then(f => {
      if (f.data) Object.assign(photo, { url: URL.createObjectURL(f.data), saved: true, now: true, waiting: !!waiting });
    }).catch(() => {}).then(open);
  }

  function part2() {
    d.first = worker.first_name; d.gender = (reg && reg.answers && reg.answers.gender) || (/^(Sis|Dcns|Mrs|Miss|Ms)/.test(worker.title) ? 'Female' : 'Male');
    d.called = worker.title ? 'title' : 'name'; d.title = other(worker.title);
    d.serving = !!(reg && reg.answers && reg.answers.workerKind === 'serving');
    const wantsPhoto = location.hash === '#photo';
    if (!worker.setup_pending && !wantsPhoto) {
      if (location.hash === '#install' && I.mode() !== 'installed') go('single', 'install'); else home();
      return;
    }
    return Promise.all([
      all(db.from('departments').select('id, name, abbr').eq('active', true).order('name')),
      all(db.from('teams').select('name, department_id').eq('active', true).order('name')),
      first(db.from('worker_photos').select('path, status, note').eq('worker_id', worker.id).limit(1))
    ]).then(r => {
      depts = r[0].map(x => Object.assign(x, { teams: r[1].filter(t => t.department_id === x.id).map(t => t.name) }));
      const ph = r[2];
      photo.note = ph && ph.status === 'removed' ? ph.note : '';
      const show = ph && ph.path && !(wantsPhoto && !worker.setup_pending) ? db.storage.from('worker-photos').download(ph.path).then(f => {
        if (f.data) { photo.url = URL.createObjectURL(f.data); photo.saved = true; compliment(); }
      }) : Promise.resolve();
      return show.then(() => {
        if (wantsPhoto && !worker.setup_pending) return showNow(ph && ph.path, ph && ph.status === 'waiting');
        const k = kept('more'), who = { first: d.first, gender: d.gender, called: d.called, title: d.title, serving: d.serving };
        if (!k) { d = Object.assign({ also: [] }, who); go('more', 'goodnews'); return; }
        Object.assign(k.d, who);
        if (!depts.some(x => x.id === k.d.dept)) { k.d.dept = k.d.team = ''; if (LISTS.more.indexOf(k.at) > LISTS.more.indexOf('dept')) k.at = 'dept'; }
        // Started before the full address and the country code were asked (30 Dec 2026): ask again, with what they gave filled in
        const past = p => LISTS.more.indexOf(k.at) > LISTS.more.indexOf(p);
        if (k.d.street && !k.d.zip && past('street')) k.at = 'street';
        if (k.d.phone && !k.d.dial) {
          const s = PH.split(k.d.phone), c = PH.check(s.iso, s.national);
          Object.assign(k.d, { dial: s.iso, number: s.national, phone: c.full });
          if (!c.ok && past('phone')) k.at = 'phone';
        }
        // Approved, but they never saw the good news: show it, then carry on from where they were
        if (!k.d.cheered) { d = k.d; if (k.at !== 'goodnews') d._then = k.at; go('more', 'goodnews'); return; }
        resume(k);
      });
    });
  }

  // Pictures and automated checks, demo mode only
  if (!LIVE) window.REGDEMO = (s, k, o) => { Object.assign(d, o.d); Object.assign(photo, o.photo); compliment(); go(s, k); };
  start();
})();
