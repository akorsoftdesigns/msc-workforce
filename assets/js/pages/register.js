/* ==========================================================================
   MSC Workforce — the friendly registration (register.html), 27 Dec 2026

   Welcome (hello) the first thing anyone signed out sees, on this page or on
                  Home: "I'm new" starts Part 1, "I've been here before" signs in.
   Part 1 (join)  anyone may start; the invitation code is needed partway.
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
  let codeAgain = false;       // the code stopped working after everything was answered

  /* ---- Names and words --------------------------------------------------- */
  const bro = () => d.gender === 'Female' ? 'Sis' : 'Bro';
  const me = () => bro() + ' ' + (d.first || '');
  const fill = t => t.replace(/\{me\}/g, me()).replace(/\{bro\}/g, bro());
  const dept = () => depts.filter(x => x.id === d.dept)[0] || { name: '', teams: [] };
  const words = x => W.departments[x.abbr] || W.departments.other;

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
  const txt = (id, label, o = {}) => `<div class="f fl"><label class="l" for="${id}">${label}${opt(o.opt)}</label><input placeholder=" " class="t ${o.cls || ''}" id="${id}" type="${o.type || 'text'}" value="${esc(d[id] || '')}" autocomplete="${o.auto || 'off'}" ${o.mode ? `inputmode="${o.mode}"` : ''} maxlength="${o.max || 80}"></div>`;
  const secretBox = auto => `<div class="f fl"><label class="l" for="pass">Password</label><div class="pw"><input placeholder=" " class="t" id="pass" type="password" autocomplete="${auto}" maxlength="72"><button type="button" data-show aria-label="Show password">${icon('eye')}</button></div></div>`;
  const sel = (id, label, list, o = {}) => `<div class="f"><label class="l" for="${id}">${label}${opt(o.opt)}</label><select id="${id}"><option value="">Choose…</option>${list.map(x => `<option${d[id] === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>`;
  const picks = (id, list, side) => `<div class="picks${side ? ' side' : ''}">${list.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<button type="button" class="pick${d[id] === v ? ' on' : ''}" data-pick="${id}" data-v="${esc(v)}">${esc(t)}${side ? '' : icon('arrow-right')}</button>`; }).join('')}</div>`;
  const ck = (id, t, s, on) => `<label class="ck" for="${id}"><input type="checkbox" id="${id}"${on ? ' checked' : ''}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></label>`;
  const val = id => { const e = $(id); return !e ? '' : e.type === 'checkbox' ? e.checked : e.value.trim(); };
  const need = (id, msg) => val(id) ? '' : [id, msg];
  const rows = l => '<dl>' + l.map(([k, x, p]) => `<div><span><dt>${k}</dt><dd>${esc(x)}</dd></span>${p ? `<button type="button" data-edit="${p}" aria-label="Change ${k}">Change</button>` : ''}</div>`).join('') + '</dl>';
  const safe = (ic, t) => `<p class="safe">${icon(ic)}<span>${t}</span></p>`;
  const AGREE = () => ck('agree', 'I agree that the church may keep my details to organise its workers', 'We’ll use them for church purposes and updates, by email and in the app.', d.agree);
  const NOTAGREED = ['agree', 'Please tick the box, so we can register you.'];
  const confetti = () => '<div class="conf" aria-hidden="true">' + Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37 + 5) % 98}%;top:${i % 2 ? 3 + (i * 7) % 16 : 80 + (i * 5) % 17}%;background:${['#FF485E', '#fff', '#FF9EAC', '#6E8BD6'][i % 4]};transform:rotate(${i * 47}deg);animation-delay:${i * 25}ms;opacity:.9"></i>`).join('') + '</div>';

  // The drawn sample faces: the good one, and three that won't be accepted
  function face(k) {
    const one = (x, y, z, c) => `<g transform="translate(${x} ${y}) scale(${z})"><path d="M14 100c2-24 18-30 36-30s34 6 36 30z" fill="${c}"/><path d="M41 58h18v16c-5 7-13 7-18 0z" fill="#6B4226"/><ellipse cx="50" cy="43" rx="18" ry="22" fill="#7C4E2E"/><path d="M31 40c-2-22 10-26 19-26s21 4 19 26c-3-10-8-13-19-13s-16 3-19 13z" fill="#1C1412"/>${k === 'shades' ? '<path d="M30 38h40v4c0 8-16 8-18 0h-4c-2 8-18 8-18 0z" fill="#101C33"/>' : '<circle cx="43" cy="43" r="2" fill="#1C1412"/><circle cx="57" cy="43" r="2" fill="#1C1412"/>'}<path d="M42 53q8 7 16 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${k === 'far' ? '#8FA3C7' : '#C9D6EE'}"/>${k === 'group' ? one(-22, 8, .8, '#1B3068') + one(42, 8, .8, '#5B6B82') + one(6, 14, .88, '#CF2444') : k === 'far' ? one(34, 58, .32, '#CF2444') + '<rect width="100" height="100" fill="#101C33" opacity=".35"/>' : one(0, 0, 1, '#CF2444')}</svg>`;
  }
  const hello = () => S.greeting() + ', welcome to MSC Workforce forum.';
  const PRIVATE_NOTE = '<b>Your details are private.</b> We use them only for church purposes and to send you updates.';
  // The greeting follows the clock, even if the page is left open
  S.keepGreeting(() => { const h = at === 'hello' && root.querySelector('h1'); if (h && h.textContent !== hello()) h.textContent = hello(); });
  const door = (key, t) => `<button type="button" class="door ${key}" data-door="${key}">${t}${icon('arrow-right')}</button>`;
  const SAMPLES = () => `<div class="eg">${[['', 'Like this'], ['shades', 'No sunglasses'], ['group', 'Just you'], ['far', 'Not dark or far']].map(([k, t]) => `<figure${k ? '' : ' class="yes"'}><div>${face(k)}</div><figcaption>${t}</figcaption></figure>`).join('')}</div>`;
  function photoArea() {
    return `<div class="face">${photo.url ? confetti() + `<div class="pic"><img src="${esc(photo.url)}" alt="Your photo"></div>` : SAMPLES()}
      <input type="file" id="photo" accept="image/*" aria-describedby="photo-note"><label for="photo" class="${photo.url ? 'pick' : 'go'}">${photo.url ? 'Choose another photo' : 'Take or choose a photo'}</label></div>
      ${photo.url ? '' : '<ul class="rules"><li>Face the camera, with your whole face showing</li><li>Good light and a plain background</li><li>Dress as you would for church</li><li>No filters, and a recent picture</li></ul>'}
      <p class="safe" id="photo-note">${icon('info')}<span>The Workers’ Directorate checks every photo. If yours doesn’t follow the rules, they can take it down and ask you for a new one.</span></p>`;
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
    const steps = m === 'ios' ? APP.install.iosSteps : I.isPhone() ? APP.install.androidSteps : [];
    return steps.length ? '<ol class="steps">' + steps.map(s => '<li>' + esc(s).replace('{share}', icon('share')).replace('{menu}', '<b>⋮</b>') + '</li>').join('') + '</ol>' + safe('info', esc(APP.install.afterwards))
      : '<p class="hint">' + esc(APP.install.otherBrowser) + '</p>';
  }

  /* ---- THE PAGES ------------------------------------------------------------ */
  const PAGES = {
    /* The first thing anyone sees */
    hello: { big: 1, scene: 1, when: () => !user, h: hello, p: () => 'Let’s get you started.',
      a: () => `<p class="lead">Let’s get you started.</p><div class="doors">${door('new', 'I’m new, and ready to join')}${door('old', 'I’ve been here before')}</div><p class="private">${icon('lock')}<span>${PRIVATE_NOTE}</span></p>`, own: 1 },
    signin: { scene: 1, h: () => 'Welcome back! We’ve missed you.', p: () => 'Sign in, and let’s carry on serving God together.', back: () => go('join', 'hello'),
      a: () => txt('email', 'Email address', { type: 'email', auto: 'username', mode: 'email', max: 120 }) + secretBox('current-password') + `<p class="hint forgot"><a href="signin.html#forgot">Forgot my password</a></p>${!APP.demoMode ? '' : '<p class="hint">This is a demo: please don’t use a real password.</p>'}`,
      ok: () => need('email', 'Type the email address you registered with.') || need('pass', 'Type your password too.'), act: enter, next: 'Sign in', skip: () => 'Don’t have an account? <b>Register</b>', onskip: () => join() },

    /* Part 1 */
    congrats: { big: 1, icon: 'heart', conf: 1, h: () => 'Congratulations! You did it!', p: () => 'You’ve finished your Workers in Training programme, and we’re so proud of you. Welcome to the MSC Workers platform.', next: 'Thank you!', skip: () => user ? '' : 'Go back', onskip: () => go('join', 'hello') },
    believe: { big: 1, icon: 'heart', h: () => 'We believe you were blessed.', p: () => 'And we believe you’re ready to come in and work for God. How are you feeling?', a: () => picks('feel', [['ready', 'Blessed and ready to serve!'], ['nervous', 'Excited, and a little nervous'], ['learn', 'Ready to keep learning']]) },
    first: { h: () => ({ ready: 'That’s what we love to hear!', nervous: 'That’s okay. God is with you, and so are we.', learn: 'We love that heart!' })[d.feel] || 'Let’s start with your name.', p: () => 'First things first: what can we call you?', a: () => txt('first', 'Your first name', { auto: 'given-name', max: 40 }), ok: () => need('first', 'Tell us your first name, so we know what to call you.') },
    gender: { h: () => `Nice to meet you, ${d.first}!`, p: () => 'Are you male or female?', a: () => picks('gender', ['Male', 'Female'], 1) },
    last: { h: () => `That’s good to know, ${me()}.`, p: () => 'Now let’s complete your name.', a: () => txt('middle', 'Middle name', { opt: 1, auto: 'additional-name' }) + txt('last', 'Surname', { auto: 'family-name' }), ok: () => need('last', 'We need your surname too.') },
    marital: { h: () => `${d.first} ${d.last}. What a lovely name!`, p: () => `What’s your marital status, ${bro()}?`, a: () => picks('marital', ['Single', 'Married', 'Widowed', 'Divorced', 'Separated']) },
    code: { h: () => `You’re doing great, ${bro()}.`, p: () => 'Do you have your invitation code? The Workers’ Directorate gave it to you.', a: () => txt('code', 'Invitation code', { cls: 'code', max: 20 }) + `<p class="hint">No code yet? Ask the Workers’ Directorate, then come back. We’ll keep your answers on this device.${!APP.demoMode ? '' : ' For this demo, use <b>MSC-HOPE-2027</b>.'}</p>`, ok: () => need('code', 'Enter your invitation code to carry on.'), act: checkCode, next: 'Check my code' },
    dob: { h: () => stage === 'fix' ? `Nearly there, ${bro()}.` : `You’re in, ${me()}! Welcome to the family.`, p: () => 'What’s your date of birth?', a: () => `<div class="three">${sel('day', 'Day', Array.from({ length: 31 }, (_, i) => String(i + 1)))}${sel('month', 'Month', MONTHS)}${sel('year', 'Year', Array.from({ length: 90 }, (_, i) => String(new Date().getFullYear() - 10 - i)))}</div>` + safe('lock', '<b>This is for the Workers’ Directorate.</b> No one else will see your year of birth or your age.'),
      ok: () => need('day', 'Choose the day you were born.') || need('month', 'Choose the month too.') || need('year', 'Choose the year too.') || (new Date(+val('year'), MONTHS.indexOf(val('month')), +val('day')).getDate() !== +val('day') ? ['day', `${val('month')} ${val('year')} doesn’t have that many days.`] : '') },
    email: { when: () => !user, h: () => `Thank you, ${bro()}. That’s safe with us.`, p: () => 'What’s your email address? You’ll use it to sign in, so it’s your username.', a: () => txt('email', 'Email address', { type: 'email', auto: 'email', mode: 'email', max: 120 }), ok: () => /^\S+@\S+\.\S{2,}$/.test(val('email')) ? '' : ['email', 'That doesn’t look like an email address. Try something like name@example.com.'], skip: () => 'Already have an account? <b>Sign in</b>', onskip: () => go('single', 'signin') },
    pass: { when: () => !user, h: () => 'Now let’s keep your account safe.', p: () => 'Choose a password only you know.', a: () => secretBox('new-password') + `<p class="hint">At least ${CFG.passwordMinLength} characters. A short sentence you’ll remember works well.${!APP.demoMode ? '' : ' This is a demo: please don’t use a real password.'}</p>` + AGREE(), ok: () => val('pass').length < CFG.passwordMinLength ? ['pass', `Make it a little longer: at least ${CFG.passwordMinLength} characters.`] : val('agree') ? '' : NOTAGREED, act: makeAccount },
    otp: { when: () => !user, h: () => `Check your email, ${me()}.`, p: () => `We’ve sent a code to ${d.email}. Type it here, so we know it’s really you.`, a: () => txt('otp', 'Code from your email', { cls: 'code', mode: 'numeric', max: 10, auto: 'one-time-code' }) + `<p class="hint">Nothing there? Look in your spam folder. If you already have an account with this email, <a href="signin.html?next=register.html">sign in</a> instead.${!APP.demoMode ? '' : ' For this demo, use <b>123456</b>.'}</p>`, ok: () => /^\d{6,10}$/.test(val('otp').replace(/\s/g, '')) ? '' : ['otp', 'Type the numbers from the newest email we sent you.'], act: confirmEmail, next: 'Confirm my email', skip: () => 'Send me a new code', onskip: resend },
    agree: { when: () => !!user, h: () => `Nearly there, ${bro()}.`, p: () => `You’re signed in as ${user.email}, so there’s just one thing left.`, a: AGREE, ok: () => val('agree') ? '' : NOTAGREED, act: send, next: 'Send my registration' },

    /* In between */
    back: { big: 1, icon: 'heart', h: () => d.first ? `Welcome back, ${d.gender ? me() : d.first}!` : 'Welcome back!', p: () => 'We kept your answers, so you can carry on from where you stopped.', next: 'Carry on', act: () => { const s = d._back; delete d._back; stage = s.stage; at = s.at; return 'stay'; }, skip: () => 'That’s not me: start again', onskip: startAgain },
    waiting: { big: 1, icon: 'check', conf: 1, h: () => `Well done, ${me()}! You’re registered.`, p: () => 'That’s all we need for now. The Workers’ Directorate will look at your registration' + (APP.connection.emails.approvals ? ', and we’ll email you once you’re approved.' : '. Come back here and sign in to finish once they’ve approved you.'), next: !APP.demoMode ? 'Check again' : 'Demo: pretend I’m approved', act: () => LIVE ? start().then(() => { if (at === 'waiting') $('err').textContent = 'Not yet, but they’ll get to you soon.'; return 'gone'; }) : (worker = { id: 'demo' }, go('more', 'approved'), 'stay'), skip: () => LIVE ? 'Sign out' : '', onskip: signOut },
    rejected: { big: 1, icon: 'message-circle', h: () => `We’re sorry, ${me()}.`, p: () => 'Your registration wasn’t approved this time.' + (reg && reg.reason ? ' The Directorate said: “' + reg.reason + '”' : '') + ' Please speak to the Workers’ Directorate. You can also register again.', next: 'Register again', act: () => { reg = null; go('join', 'first'); return 'stay'; }, skip: () => 'Sign out', onskip: signOut },
    info: { big: 1, icon: 'message-circle', h: () => `One small thing, ${me()}.`, p: () => 'The Workers’ Directorate asked: “' + ((reg && reg.info_request) || '') + '” Let’s go through your answers together. They’re all still here.', next: 'Let’s fix it' },
    resend: { h: () => `Thank you, ${bro()}.`, p: () => 'Is everything right now?', a: () => rows([['Name', [d.first, d.middle, d.last].filter(Boolean).join(' '), 'first'], ['Marital status', d.marital, 'marital'], ['Date of birth', [d.day, d.month, d.year].join(' '), 'dob']]), next: 'Send it back', act: sendFixed },

    /* Part 2 */
    approved: { big: 1, icon: 'heart', conf: 1, h: () => `Welcome in, ${me()}! You’ve been approved.`, p: () => 'We’re so glad you’re here. Just a few more details, then your homepage opens.', next: 'Let’s finish up' },
    photo: { h: () => photo.url ? fill(said[0]) : photo.note ? `Let’s try another photo, ${bro()}.` : `We’d love to see your ${FACE()} face, ${me()}!`, p: () => photo.url ? fill(said[1]) : photo.note ? 'The Workers’ Directorate said: “' + photo.note + '”' : 'Show us that smile before you carry on. It goes on your Worker ID.', a: photoArea, ok: () => photo.saved ? '' : ['photo', 'Add your photo to carry on. We can’t wait to see you!'], next: 'Yes, that’s me!', hide: () => !photo.url },
    phone: { h: () => 'Now, how do we reach you, superstar?', p: () => 'What’s your phone number?', a: () => txt('phone', 'Phone number', { type: 'tel', auto: 'tel', mode: 'tel', max: 25 }), ok: () => val('phone').replace(/\D/g, '').length < 7 ? ['phone', 'Enter a phone number we can call.'] : '' },
    street: { h: () => `Thanks, ${bro()}.`, p: () => 'Where do you live? Only the Workers’ Directorate will see this.', a: () => txt('street', 'Home address', { opt: 1, auto: 'street-address', max: 160 }) + txt('city', 'City and state', { opt: 1 }), skip: () => 'I’d rather not say', onskip: () => { d.street = d.city = ''; onward(); } },
    dept: { h: () => `Where will you shine, ${me()}?`, p: () => 'Tap a department to see what they do, and how you could help them thrive.', a: deptCards },
    team: { when: () => dept().teams.length > 0, h: () => fill(words(dept()).yay), p: () => `They’ll be so glad to have you. Which team in ${dept().name}?`, a: () => picks('team', dept().teams), skip: () => 'I’m not sure yet', onskip: () => { d.team = ''; onward(); } },
    also: { h: () => dept().teams.length ? 'Do you serve anywhere else?' : fill(words(dept()).yay), p: () => (dept().teams.length ? '' : 'They’ll be so glad to have you. Do you serve anywhere else? ') + 'Tick any that apply. If it’s just the one, that’s perfectly fine.', a: () => '<div>' + others().map((x, i) => ck('also' + i, esc(x.name), '', d.also.indexOf(x.id) >= 0)).join('') + '</div>', save: () => { d.also = others().filter((x, i) => val('also' + i)).map(x => x.id); } },
    work: { h: () => `Tell us a little about you, ${bro()}.`, p: () => 'What do you do during the week? Your skills could be a blessing here.', a: () => sel('work', 'Kind of work', CFG.professionCategories, { opt: 1 }) + txt('job', 'Job title', { opt: 1 }), skip: () => 'Skip this', onskip: () => { d.work = d.job = ''; onward(); } },
    check: { h: () => `Did we get everything right, ${me()}?`, p: () => 'Have a quick look, then we’re done.', a: () => rows([['Photo', photo.saved ? 'Added' : 'Not added yet', 'photo'], ['Phone', d.phone, 'phone'], ['Home address', [d.street, d.city].filter(Boolean).join(', ') || 'Not given', 'street'], ['Department', dept().name + (d.team ? ', ' + d.team : ''), 'dept'], ['Also serving in', d.also.map(nameOf).filter(Boolean).join(', ') || 'Nowhere else', 'also'], ['Work', [d.work, d.job].filter(Boolean).join(', ') || 'Not given', 'work']]), next: 'Yes, all correct!', act: finish },
    done: { big: 1, icon: 'check', face: 1, conf: 1, h: () => `You’re all set, ${me()}!`, p: () => 'We’ve told the Workers’ Directorate you’ve finished. They’ll take a last look and release your Worker ID. “And whatsoever ye do, do it heartily, as to the Lord.” Colossians 3:23', next: 'One last thing', act: () => { go('single', 'install'); return 'stay'; } },

    /* On their own */
    install: { big: 1, icon: 'smartphone', h: () => 'Now, take us with you!', p: () => 'Install the MSC Workforce app on your phone, so your Worker ID, duties and news are one tap away.' + (blocked() ? ' You need it to carry on.' : ''), a: installArea, next: 'Carry on to my homepage', hide: () => blocked() || I.mode() === 'prompt', act: home, skip: () => !blocked() && I.mode() === 'prompt' ? 'Carry on here instead' : '', onskip: home },
    newphoto: { h: () => PAGES.photo.h(), p: () => PAGES.photo.p(), a: photoArea, ok: () => PAGES.photo.ok(), next: 'Yes, that’s me!', hide: () => !photo.url, act: home },
    trouble: { big: 1, icon: 'alert', h: () => 'We can’t reach the church just now.', p: () => 'Check your internet connection and try again. Your answers are safe on this device.', next: 'Try again', act: start }
  };
  const LISTS = {
    join: ['hello', 'congrats', 'believe', 'first', 'gender', 'last', 'marital', 'code', 'dob', 'email', 'pass', 'otp', 'agree'],
    fix: ['info', 'first', 'gender', 'last', 'marital', 'dob', 'resend'],
    more: ['approved', 'photo', 'phone', 'street', 'dept', 'team', 'also', 'work', 'check', 'done'],
    single: []
  };
  const CHECKPAGE = { more: 'check', fix: 'resend' };
  /** Phones must have the app before carrying on; computers may skip it. */
  const blocked = () => LIVE && APP.install.required && I.isPhone() && I.mode() !== 'installed';
  const list = () => LISTS[stage].filter(k => !PAGES[k].when || PAGES[k].when());

  /* ---- Drawing and moving --------------------------------------------------- */
  let drawn = '';
  function draw(focus, message) {
    const p = PAGES[at], l = list(), i = l.indexOf(at), a = p.a ? p.a() : '', skip = p.skip ? p.skip() : '';
    const pc = Math.round(Math.max(i, 0) / Math.max(l.length - 1, 1) * 100);
    const top = p.big
      ? (p.conf ? confetti() : '') + (p.scene ? '' : `<div><div class="badge">${p.face && photo.url ? `<img src="${esc(photo.url)}" alt="Your photo">` : icon(p.icon)}</div></div>`)
      : `<div class="reg-top">${i > (stage === 'join' ? 1 : 0) || edit || p.back ? `<button class="reg-back" type="button" aria-label="Go back">${icon('arrow-left')}</button>` : ''}${i >= 0 ? `<div class="reg-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}"><span style="width:${pc}%"></span></div>` : ''}</div>`;
    root.className = 'reg-page' + (p.big ? ' big' : '') + ' at-' + at + (drawn !== stage + at ? ' slide' : '');    // the sheet slides in on a new page only
    drawn = stage + at;
    document.body.classList.toggle('with-scene', !!p.scene);    // phones show the photo on these pages only
    root.innerHTML = `<div class="reg-brand brand">${S.brandHTML('blue')}</div><header class="say">${top}<h1 tabindex="-1">${esc(p.h())}</h1>${p.p() ? `<p>${esc(p.p())}</p>` : ''}</header><section class="ans"><form novalidate>${a}<p class="err" id="err" role="alert">${esc(message || '')}</p>${p.own || /data-pick/.test(a) || (p.hide && p.hide()) ? '' : `<button class="go">${edit && !p.act ? 'Save' : p.next || 'Continue'}</button>`}${skip ? `<button type="button" class="skip${/<b>/.test(skip) ? ' ask' : ''}">${skip}</button>` : ''}</form></section>`;
    window.scrollTo(0, 0);
    if (focus) root.querySelector('h1').focus({ preventScroll: true });
    keep();
  }
  function go(s, k, message) { stage = s; at = k; edit = false; draw(true, message); }
  function step(n) {
    const l = list(), i = l.indexOf(at) + n;
    if (l[i]) { at = l[i]; draw(true); }
  }
  function onward() {
    // Changing one answer from the check page goes straight back to it
    // (a new department still asks for its team)
    if (edit && !(at === 'dept' && PAGES.team.when())) { edit = false; at = CHECKPAGE[stage]; draw(true); return; }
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
    const p = PAGES[at];
    if (p.save) p.save();
    else root.querySelectorAll('input, select').forEach(i => { if (['pass', 'otp', 'photo'].indexOf(i.id) < 0) d[i.id] = val(i.id); });
  }

  root.addEventListener('submit', e => {
    e.preventDefault();
    const p = PAGES[at], b = root.querySelector('button.go:not([type])'), bad = p.ok && p.ok();
    if (b && b.disabled) return;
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
    if (['pass', 'otp', 'photo'].indexOf(e.target.id) >= 0) return;
    e.target.removeAttribute('aria-invalid');
    collect(); keep();
  });
  root.addEventListener('change', e => { if (e.target.id === 'photo') choosePhoto(e.target); });
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const x = b.dataset;
    if (x.door) {
      // A little cheer, then on
      if (root.classList.contains('picked')) return;
      b.classList.add('on'); root.classList.add('picked'); document.body.classList.add('picked-door');
      setTimeout(() => { document.body.classList.remove('picked-door'); if (x.door === 'new') join(); else go('single', 'signin'); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650);
    } else if (x.pick) {
      if (x.pick === 'dept' && d.dept !== x.v) { d.team = ''; d.also = d.also.filter(k => k !== x.v); }
      if (x.pick === 'gender' && d.gender !== x.v) deck = [];
      d[x.pick] = x.v; onward();
    } else if (x.edit) { at = x.edit; edit = true; draw(true); }
    else if (b.classList.contains('skip')) PAGES[at].onskip();
    else if (b.classList.contains('reg-back')) { if (PAGES[at].back) PAGES[at].back(); else if (edit) { edit = false; at = CHECKPAGE[stage]; draw(true); } else step(-1); }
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
  const answers = () => ({ firstName: d.first, middleName: d.middle || '', lastName: d.last, gender: d.gender, maritalStatus: d.marital,
    birthDay: +d.day, birthMonth: MONTHS.indexOf(d.month) + 1, birthYear: +d.year, consents: { processing: !!d.agree, birthday: true, email: true } });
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
  function startAgain() { forget(); const signedIn = stage === 'more' || worker; d = { also: [] }; if (signedIn) { start(); return; } go('join', user ? 'congrats' : 'hello'); }
  /** "I'm new": from the start, or from where they stopped on this device. */
  function join() { const k = kept('join'); if (k && LISTS.join.indexOf(k.at) > 2) resume(k); else go('join', 'congrats'); }
  /** Signs in here; signin.html then asks for the two-step code if the role needs one, and opens Home. */
  function enter(secret) {
    if (!LIVE) return home();
    return A.signIn(d.email, secret.pass).then(told).then(() => { location.href = 'signin.html?next=index.html'; return 'gone'; });
  }
  function signOut() { A.signOut().then(() => { location.href = 'register.html'; }); }
  function home() { location.href = 'index.html'; return 'gone'; }

  /* ---- The photo --------------------------------------------------------------- */
  /** Made smaller on the device: quick to send, and the place it was taken is left out. */
  function shrink(file) {
    return new Promise((yes, no) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? yes(b) : no(ours('That picture couldn’t be used. Please choose another.')), 'image/jpeg', .85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); no(ours('We couldn’t open that picture. Please choose a JPG or PNG.')); };
      img.src = url;
    });
  }
  function choosePhoto(input) {
    const file = input.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) { complain([null, 'That isn’t a picture. Please choose a photo.']); input.value = ''; return; }
    $('err').textContent = '';
    root.querySelector('.face label').textContent = 'Saving your photo…';
    input.disabled = true;
    let blob;
    shrink(file).then(b => {
      blob = b;
      if (!LIVE) return;
      const path = worker.id + '/' + Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('') + '.jpg';
      const store = db.storage.from('worker-photos');
      return store.upload(path, blob, { contentType: 'image/jpeg' }).then(r => { if (r.error) throw r.error; })
        .then(() => rpc('set_my_photo', { p_path: path }))
        .then(old => { if (old) store.remove([old]).then(() => {}, () => {}); });
    }).then(() => {
      photo = { url: URL.createObjectURL(blob), saved: true, note: '' };
      compliment();
      if (at === 'photo' || at === 'newphoto') draw(true);
    }).catch(err => { if (at === 'photo' || at === 'newphoto') draw(false, plain(err)); });
  }

  /* ---- Part 2: finishing -------------------------------------------------------- */
  function finish() {
    if (!photo.saved) { at = 'photo'; edit = true; draw(true, 'Add your photo first.'); return 'gone'; }
    const p = { phone: d.phone, address: d.street || '', city: d.city || '', departmentId: d.dept, team: d.team || '', secondaryDepartments: d.also,
      professionCategory: d.work || '', profession: d.job || '' };
    return Promise.resolve(LIVE ? rpc('finish_my_details', { p }) : null).then(() => { forget(); stage = 'single'; at = 'done'; draw(true); return 'gone'; });
  }

  /* ---- Where this person is ------------------------------------------------------ */
  function resume(s) {
    d = Object.assign({ also: [] }, s.d);
    if (LISTS[s.stage].indexOf(s.at) > (s.stage === 'join' ? 2 : 1)) { d._back = { stage: s.stage, at: s.at }; stage = 'single'; at = 'back'; draw(); }
    else go(s.stage, s.stage === 'join' ? (user ? 'congrats' : 'hello') : s.at);
  }
  const first = q => q.then(r => { if (r.error) throw r.error; return (r.data || [])[0] || null; });
  const all = q => q.then(r => { if (r.error) throw r.error; return r.data || []; });

  function start() {
    if (!LIVE) {
      depts = (window.DEMO.departments || []).filter(x => x.active !== false).map(x => ({ id: x.id, name: x.name, abbr: x.abbr,
        teams: (x.teams || []).filter(t => t.active !== false).map(t => t.name) }));
      const s = kept('more') || kept('join');
      if (s) resume(s); else go('join', 'hello');
      return 'gone';
    }
    return A.session().then(told).then(s => {
      user = s.session ? s.session.user : null;
      if (!user) { const k = kept('join'); if (k) resume(k); else go('join', 'hello'); return; }
      return Promise.all([
        first(db.from('workers').select('id, title, first_name, setup_pending').eq('profile_id', user.id).is('merged_into', null).limit(1)),
        first(db.from('registrations').select('status, answers, reason, info_request').eq('profile_id', user.id).order('submitted_at', { ascending: false }).limit(1)),
        first(db.from('user_roles').select('role_key').eq('profile_id', user.id).is('revoked_at', null).limit(1))
      ]).then(r => {
        worker = r[0]; reg = r[1];
        if (worker) return part2();
        if (r[2]) { home(); return; }                 // a role holder who isn't a worker
        const x = reg && reg.answers;
        if (x && reg.status !== 'approved' && reg.status !== 'linked') {
          d = { also: [], first: x.firstName, middle: x.middleName, last: x.lastName, gender: x.gender, marital: x.maritalStatus, agree: true,
            day: x.birthDay ? String(x.birthDay) : '', month: MONTHS[x.birthMonth - 1] || '', year: x.birthYear ? String(x.birthYear) : '' };
          if (reg.status === 'info_needed') go('fix', 'info');
          else go('single', reg.status === 'rejected' ? 'rejected' : 'waiting');
          return;
        }
        const k = kept('join');
        if (!k) { go('join', 'congrats'); return; }
        // Everything answered and the email confirmed (for example by its link): send it
        d = Object.assign({ also: [] }, k.d);
        if (['otp', 'agree'].indexOf(k.at) >= 0 && d.agree && d.code && d.year) return send();
        if (['email', 'pass', 'otp'].indexOf(k.at) >= 0) k.at = 'agree';
        resume(k);
      });
    }).catch(err => { if (window.console) console.error(err); go('single', 'trouble'); }).then(() => 'gone');
  }

  function part2() {
    d.first = worker.first_name; d.gender = /^(Sis|Mrs|Miss|Ms)/.test(worker.title) ? 'Female' : 'Male';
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
      const show = ph && ph.path && !wantsPhoto ? db.storage.from('worker-photos').download(ph.path).then(f => {
        if (f.data) { photo.url = URL.createObjectURL(f.data); photo.saved = true; compliment(); }
      }) : Promise.resolve();
      return show.then(() => {
        if (wantsPhoto && !worker.setup_pending) { go('single', 'newphoto'); return; }
        const k = kept('more'), who = { first: d.first, gender: d.gender };
        if (!k) { d = Object.assign({ also: [] }, who); go('more', 'approved'); return; }
        Object.assign(k.d, who);
        if (!depts.some(x => x.id === k.d.dept)) { k.d.dept = k.d.team = ''; if (LISTS.more.indexOf(k.at) > LISTS.more.indexOf('dept')) k.at = 'dept'; }
        resume(k);
      });
    });
  }

  // Pictures and automated checks, demo mode only
  if (!LIVE) window.REGDEMO = (s, k, o) => { Object.assign(d, o.d); Object.assign(photo, o.photo); compliment(); go(s, k); };
  start();
})();
