/* ==========================================================================
   MSC Workforce — where the data comes from (Step 1.9e)
   Sits between the pages and the data. Load after config.js, icons.js and
   shared.js, with the rest of the page's scripts listed in data-then:

     <script src="assets/js/data.js"
             data-then="assets/js/workforce.js assets/js/app.js assets/js/pages/home.js"></script>

   Demo mode (APP.connection.mode = 'demo'):
     loads demo-data.js (fictional people), then the page. Works from a file.
   Connected mode ('connected'):
     1. makes sure someone is signed in (otherwise opens the sign-in page,
        which comes back here afterwards), including two-step sign-in for
        roles that need it;
     2. reads only what the database lets this person see (the access rules
        decide; nothing extra is fetched "just in case");
     3. puts it into the same shape as the demo data (window.DEMO), so the
        page scripts work unchanged;
     4. loads the page.
   Nothing read here is written to the device. So that moving between screens
   doesn't wait for the database each time, the last answer is held in the
   memory of the offline helper (sw.js) while the app is open: see "Held in
   memory" below.

   Trying connected mode without changing config.js (while
   APP.connection.allowModeSwitch is true): add ?mode=connected to a page
   address; ?mode=demo switches back. The choice lasts until the tab closes.
   ========================================================================== */
(function () {
  'use strict';

  var APP = window.APP;
  var C = APP.connection || {};
  var me = document.currentScript;
  var pageScripts = (me && me.getAttribute('data-then') || '').split(/\s+/).filter(Boolean);
  var MODE_KEY = 'mscw.mode';
  // data-offline="id" or "schedule": this page keeps an offline copy (Step 5.2)
  var offlineName = me && me.getAttribute('data-offline');
  var OFF = APP.offline || {};
  function isOffline() { return navigator.onLine === false; }

  /* ---- Which mode ---------------------------------------------------------- */
  function chosenMode() {
    var mode = C.mode === 'connected' ? 'connected' : 'demo';
    if (!C.allowModeSwitch) return mode;
    try {
      var asked = new URLSearchParams(location.search).get('mode');
      if (asked === 'connected' || asked === 'demo') sessionStorage.setItem(MODE_KEY, asked);
      return sessionStorage.getItem(MODE_KEY) || mode;
    } catch (e) { return mode; }
  }
  var mode = chosenMode();
  // Connected mode needs a web address (sign-in links can't point at a file)
  if (location.protocol === 'file:') mode = 'demo';
  APP.dataMode = mode;

  /* ---- Loading scripts in order ------------------------------------------- */
  function load(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false;                         // keep the listed order
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Could not load ' + src)); };
      document.body.appendChild(s);
    });
  }
  /** All asked for at once (they still run in the listed order). */
  function loadAll(list) { return Promise.all(list.map(load)); }

  /* ======================================================================== */
  /* Connected mode helpers                                                    */
  /* ======================================================================== */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  /** 'YYYY-MM-DD' in local time from a database timestamp (or '' ). */
  function isoDate(ts) {
    if (!ts) return undefined;
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function by(list, key) {
    var map = {};
    (list || []).forEach(function (row) { map[row[key]] = row; });
    return map;
  }
  function current(list) { return (list || []).filter(function (m) { return !m.to_date; }); }
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  // When someone holds several roles, the app shows the one highest in this list
  var ROLE_ORDER = ['directorate', 'pastor', 'it_admin', 'dept_head', 'asst_dept_head', 'team_leader', 'attendance_officer', 'worker'];

  /** Sends the person to sign in, then back to this page. */
  function toSignIn() {
    var here = location.pathname.split('/').pop() + location.search + location.hash;
    location.replace((C.signInPage || 'signin.html') + '?next=' + encodeURIComponent(here));
  }

  /** Shown if the data can't be read; the page itself isn't loaded. */
  function showProblem(message) {
    window.MSC.drawn();
    document.documentElement.classList.remove('is-loading');
    var main = document.getElementById('main');
    if (!main) return;
    main.innerHTML = '<div class="page"><section class="card status-card" role="alert">' +
      '<span class="status-icon">' + window.icon('alert') + '</span>' +
      '<h1 class="page-title">We couldn’t load your information</h1>' +
      '<p>' + window.MSC.esc(message) + '</p>' +
      '<button class="btn btn-secondary" type="button" onclick="location.reload()">Try again</button></section></div>';
  }

  /** Runs one query and turns a refusal into a thrown, readable error. */
  function rows(query) {
    return query.then(function (r) {
      if (r.error) throw new Error(r.error.message);
      return r.data || [];
    });
  }

  function fetchAll(db, userId) {
    var list = function (table, columns) { return rows(db.from(table).select(columns)); };
    return Promise.all([
      rows(db.from('user_roles').select('role_key, department_id, team_id').eq('profile_id', userId).is('revoked_at', null)),
      list('roles', 'key, requires_mfa'),
      rows(db.from('departments').select('id, name, abbr, active').order('name')),
      rows(db.from('teams').select('id, department_id, name, active').order('name')),
      rows(db.from('ministries').select('id, name, active').order('name')),
      rows(db.from('workers').select(
        'id, profile_id, title, first_name, middle_name, last_name, preferred_name, profession, responsibilities, ' +
        'status, primary_department_id, approved_at, merged_into, setup_pending, id_pending, profession_category, ' +
        'registration_numbers(number, department_id, issued_at), ' +
        'department_memberships(department_id, is_primary, position_key, to_date), ' +
        'team_memberships(team_id, is_leader, to_date), ' +
        'ministry_memberships(ministry_id, to_date)')),   // merged records too: the merge history names them
      list('worker_contacts', 'worker_id, email, phone'),
      list('worker_private', 'worker_id, birth_month, birth_day, birth_year, trained_year, trained_month, trained_day, gender, marital_status, address, city, state, zip, country'),
      list('consent_records', 'worker_id, consent_type, given, recorded_at'),
      list('id_tokens', 'worker_id, token, active'),
      list('training_batches', 'id, name, kind, starts_on, ends_on, coordinator_id'),
      list('training_records', 'id, batch_id, first_name, last_name, email, phone, expected_department_id, training_status'),
      rows(db.from('invitations').select('id, kind, shared_code, training_record_id, created_at, sent_at, opened_at, used_at, expires_at, revoked_at').order('created_at')),
      rows(db.from('registrations').select('id, invitation_id, worker_id, training_record_id, profile_id, status, answers, submitted_at, ' +
        'email_verified_at, reviewed_by, decided_at, reason, info_request, info_requested_at').order('submitted_at')),
      // Only people who decide duplicates or merge records can read these two (the access rules decide)
      rows(db.from('duplicate_alerts').select('id, registration_id, worker_id, match_worker_id, score, reasons, status, note, ' +
        'resolved_by, resolved_at, created_at').order('score', { ascending: false })),
      rows(db.from('record_merges').select('id, kept_id, merged_id, alert_id, reason, merged_by, merged_at, undone_by, undone_at, undo_reason')
        .order('merged_at', { ascending: false })),
      rows(db.from('worker_status_events').select('worker_id, from_status, to_status, reason, changed_by, changed_at').order('changed_at')),
      // Events (Step 2.1): organisers see the events they can manage (the access rules decide)
      rows(db.from('event_categories').select('id, name, active, sort_order').order('sort_order').order('name')),
      rows(db.from('events').select('id, title, description, category_id, format, location, virtual_link, organiser_id, ' +
        'department_id, team_id, status, cancel_reason, rescheduled_at, series_id, occurrence_on, changed_alone, ' +
        'event_sessions(id, title, starts_at, ends_at), event_features(registration, capacity, registration_closes_at, checkout, checkin_opens_minutes, late_minutes, location_checkin, venue_lat, venue_lng, location_radius), ' +
        'event_audience(kind, ref_id)')),   // the audience: organisers only (the access rules decide)
      // Step 2.2: the events this person is invited to (workers see only these)
      rows(db.rpc('my_event_invitations')),
      // Step 2.3: the rules of repeating events
      rows(db.from('event_series').select('id, rule, starts_on')),
      // Step 2.4: replies this person may read (their own; organisers: their events'), and places taken
      rows(db.from('event_responses').select('event_id, worker_id, response')),
      rows(db.rpc('event_places')),
      // Step 2.8: own notification choices, and the unread count (the database
      // also makes any reminders that are due when this is asked)
      rows(db.from('worker_preferences').select('worker_id, notify_invitation, notify_cancellation, notify_reschedule, notify_reminder, notify_announcement, notify_birthday, notify_action_item, notify_duty, notify_volunteer, notify_registration, notify_message, email_notifications, email_choices, birthday_public, photo_visible, text_ok')),
      db.rpc('unread_notifications').then(function (x) { return x.error ? 0 : Number(x.data) || 0; }),
      // Step 3.2: the announcements for me now, and those posters may manage
      // (their group's, including ended and withdrawn; the access rules decide)
      rows(db.rpc('my_announcements')),
      rows(db.from('announcements').select('id, title, body, department_id, team_id, pinned, starts_at, ends_at, posted_by_name, ' +
        'withdrawn_at, withdrawn_reason, announcement_audience(kind, ref_id)').order('starts_at', { ascending: false })),
      // Step 3.3: listed birthdays (workers only), and the church's birthday switches
      // (refused for role holders who aren't workers, such as the IT Administrator: no list then).
      // Step 3.5 adds the duty_swaps switch: may workers ask to swap a duty.
      // Step 4.1 adds volunteer_withdraw and volunteers_home (the Home card).
      db.rpc('birthdays').then(function (x) { return x.error ? [] : x.data || []; }),
      rows(db.from('settings').select('key, value').in('key', ['birthday_greetings', 'birthday_department_notice', 'duty_swaps', 'volunteer_withdraw', 'volunteers_home', 'currency', 'text_messages'])),
      // Step 3.4: the signed-in worker's own action items (none for role holders who aren't workers)
      db.rpc('my_action_items').then(function (x) { return x.error ? [] : x.data || []; }),
      // 27 Dec 2026: photos (their own; the Directorate: everyone's). The picture itself is fetched only where it's shown.
      list('worker_photos', 'worker_id, path, status, note, uploaded_at'),
      // An office account (a role, no worker record) keeps its photo and notification choices here
      rows(db.from('profiles').select('id, photo_path, notify_choices').eq('id', userId))
    ]).then(function (r) {
      return { roles: r[0], roleList: r[1], departments: r[2], teams: r[3], ministries: r[4], workers: r[5],
        contacts: r[6], private: r[7], consents: r[8], tokens: r[9], batches: r[10], trainees: r[11],
        invitations: r[12], registrations: r[13], alerts: r[14], merges: r[15], statusEvents: r[16],
        eventCategories: r[17], events: r[18], invitedTo: r[19], eventSeries: r[20], responses: r[21], places: r[22],
        preferences: r[23], unread: r[24], myAnnouncements: r[25], announcements: r[26], birthdays: r[27], settings: r[28], myActionItems: r[29], photos: r[30], profile: r[31][0] || {} };
    });
  }

  /* ---- Into the demo-data shape -------------------------------------------- */
  function shape(d, user) {
    var dept = by(d.departments, 'id');
    var team = by(d.teams, 'id');
    var ministry = by(d.ministries, 'id');
    var contact = by(d.contacts, 'worker_id');
    var priv = by(d.private, 'worker_id');
    var photo = by(d.photos, 'worker_id');
    var abbrToId = {};
    d.departments.forEach(function (x) { abbrToId[x.abbr.toLowerCase()] = x.id; });
    // Older answers may name a department by abbreviation ("mnc"); use its id
    function deptId(v) { return !v ? '' : UUID.test(v) ? v : (abbrToId[String(v).toLowerCase()] || v); }

    function worker(w) {
      var places = current(w.department_memberships);
      var teams = current(w.team_memberships).map(function (t) { return team[t.team_id]; }).filter(Boolean);
      var mainTeam = teams.filter(function (t) { return t.department_id === w.primary_department_id; })[0] || teams[0];
      var numbers = (w.registration_numbers || []).slice().sort(function (a, b) { return a.issued_at < b.issued_at ? 1 : -1; });
      var number = numbers.filter(function (n) { return n.department_id === w.primary_department_id; })[0] || numbers[0];
      var c = contact[w.id] || {};
      var p = priv[w.id] || {};
      var ph = photo[w.id] || {};
      return {
        id: w.id,
        profileId: w.profile_id,
        title: w.title, firstName: w.first_name, middleName: w.middle_name, lastName: w.last_name, preferredName: w.preferred_name,
        email: c.email, phone: c.phone,
        birthMonth: p.birth_month || undefined, birthDay: p.birth_day || undefined,
        birthYear: p.birth_year || undefined,
        trainedYear: p.trained_year || undefined, trainedMonth: p.trained_month || undefined, trainedDay: p.trained_day || undefined, gender: p.gender || '', maritalStatus: p.marital_status || '',
        photoPath: ph.path || '', photoStatus: ph.status || '', photoNote: ph.note || '',
        address: p.address, city: p.city, state: p.state, zip: p.zip, country: p.country,
        departmentId: w.primary_department_id,
        department: (dept[w.primary_department_id] || {}).name || '',
        team: mainTeam ? mainTeam.name : '',
        secondaryDepartments: places.filter(function (m) { return m.department_id !== w.primary_department_id; })
          .map(function (m) { return m.department_id; }),
        ministries: current(w.ministry_memberships).map(function (m) { return (ministry[m.ministry_id] || {}).name; }).filter(Boolean),
        profession: w.profession, professionCategory: w.profession_category, responsibilities: w.responsibilities,
        // Approved, but their own details aren't finished: not counted as a worker yet
        registration: w.setup_pending ? 'pending' : 'approved',
        setupPending: !!w.setup_pending, idPending: !!w.id_pending,
        status: w.status,
        regNo: number ? number.number : '',
        approvedOn: isoDate(w.approved_at),
        mergedInto: w.merged_into || undefined,
        statusHistory: (d.statusEvents || []).filter(function (e) { return e.worker_id === w.id; }).map(statusEvent)
      };
    }

    function statusEvent(e) {
      return { from: e.from_status, to: e.to_status, reason: e.reason, byId: e.changed_by,
        on: new Date(e.changed_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) };
    }

    // Training batches by start date, the existing-workers list last (as in the demo)
    var batches = (d.batches || []).slice().sort(function (a, b) {
      if (a.kind !== b.kind) return a.kind === 'existing' ? 1 : -1;
      return (a.starts_on || '') < (b.starts_on || '') ? -1 : 1;
    });

    // Duplicate decisions, in the shape Duplicate Records uses (review.js)
    var ALERT_STATUS = { open: 'open', same_person: 'same', different_people: 'different', dismissed: 'closed' };
    var liveMerge = {};
    (d.merges || []).forEach(function (m) { if (m.alert_id && !m.undone_at) liveMerge[m.alert_id] = m.id; });

    var workers = d.workers.map(worker);
    var mine = workers.filter(function (w) { return w.profileId === user.id; })[0];

    // Department leaders and team leaders (only those this person may see)
    var departments = d.departments.map(function (x) {
      var leaders = {};
      (APP.positions || []).forEach(function (pos) { leaders[pos.key] = null; });
      var teamsHere = d.teams.filter(function (t) { return t.department_id === x.id; }).map(function (t) {
        return { id: t.id, name: t.name, active: t.active, leaderId: null };
      });
      d.workers.forEach(function (w) {
        current(w.department_memberships).forEach(function (m) {
          if (m.department_id === x.id && m.position_key) leaders[m.position_key] = w.id;
        });
        current(w.team_memberships).forEach(function (m) {
          if (!m.is_leader) return;
          teamsHere.forEach(function (t) { if (t.id === m.team_id) t.leaderId = w.id; });
        });
      });
      return { id: x.id, name: x.name, abbr: x.abbr, active: x.active, leaders: leaders, teams: teamsHere };
    });

    // The signed-in person
    var roleKeys = d.roles.map(function (r) { return r.role_key; });
    var role = ROLE_ORDER.filter(function (k) { return roleKeys.indexOf(k) !== -1; })[0] || 'worker';
    var ownReg = d.registrations.filter(function (r) { return r.profile_id === user.id; }).pop();
    var currentWorker;
    if (mine) {
      currentWorker = mine;
      var consents = {};
      d.consents.filter(function (c) { return c.worker_id === mine.id; })
        .sort(function (a, b) { return a.recorded_at < b.recorded_at ? -1 : 1; })
        .forEach(function (c) { consents[c.consent_type] = c.given; });
      currentWorker.consents = consents;
      var pref = d.preferences.filter(function (p) { return p.worker_id === mine.id; })[0] || {};
      currentWorker.notify = { invitation: pref.notify_invitation !== false, cancellation: pref.notify_cancellation !== false,
        reschedule: pref.notify_reschedule !== false, reminder: pref.notify_reminder !== false,
        announcement: pref.notify_announcement !== false, birthday: pref.notify_birthday !== false,
        action_item: pref.notify_action_item !== false, duty: pref.notify_duty !== false,
        volunteer: pref.notify_volunteer !== false, registration: pref.notify_registration !== false, message: pref.notify_message !== false };
      currentWorker.notifyEmail = Object.assign({}, pref.email_choices);
      currentWorker.textOk = pref.text_ok === true;
      if (pref.email_notifications === false) Object.keys(currentWorker.notify).forEach(function (k) { currentWorker.notifyEmail[k] = false; });
      // The current birthday choice (My Profile can change it): kept with the preferences
      currentWorker.consents.photo = pref.photo_visible !== false;
      if ('birthday_public' in pref) currentWorker.consents.birthday = !!pref.birthday_public;
      var token = d.tokens.filter(function (t) { return t.worker_id === mine.id && t.active; })[0];
      currentWorker.idToken = token ? token.token : '';
      currentWorker.photo = '';
    } else {
      // Not a worker (yet): an applicant waiting for review, or a role holder such as the IT admin
      var a = (ownReg && ownReg.answers) || {}, chosen = d.profile.notify_choices || {};
      currentWorker = {
        id: null,
        profileId: user.id, office: roleKeys.length > 0, photoPath: roleKeys.length ? d.profile.photo_path || '' : '',
        notify: chosen.app || {}, notifyEmail: chosen.email || {},
        title: a.title || '', firstName: a.firstName || '', lastName: a.lastName || '', preferredName: a.preferredName || '',
        email: user.email, departmentId: deptId(a.departmentId),
        department: (dept[deptId(a.departmentId)] || {}).name || '',
        team: a.team || '', secondaryDepartments: [], ministries: [], consents: a.consents || {},
        registration: 'pending',
        status: roleKeys.length ? 'active' : 'pending',
        registrationStatus: ownReg ? ownReg.status : '',
        infoRequest: ownReg ? ownReg.info_request : '',
        regNo: '', idToken: '', photo: ''
      };
    }

    // The department or team they lead, which may not be their main one
    d.roles.forEach(function (r) {
      if (r.role_key !== role) return;
      if (r.department_id) currentWorker.leads = r.department_id;
      if (r.team_id && team[r.team_id]) { currentWorker.leads = team[r.team_id].department_id; currentWorker.leadsTeam = team[r.team_id].name; }
    });

    return {
      connectedRole: role,
      defaultRole: role,
      currentWorker: currentWorker,
      unreadNotifications: d.unread,
      departments: departments,
      ministries: d.ministries.map(function (m) { return { id: m.id, name: m.name, active: m.active }; }),
      workers: workers.filter(function (w) { return w !== mine; }),
      existingEmails: d.contacts.map(function (c) { return c.email; }).filter(Boolean),
      existingPhones: d.contacts.map(function (c) { return c.phone; }).filter(Boolean),
      trainingBatches: batches.map(function (b) {
        return { id: b.id, name: b.name, kind: b.kind, startOn: b.starts_on || undefined, endOn: b.ends_on || undefined,
          coordinatorId: b.coordinator_id };
      }),
      trainees: d.trainees.map(function (t) {
        return { id: t.id, batchId: t.batch_id, firstName: t.first_name, lastName: t.last_name, email: t.email, phone: t.phone,
          departmentId: t.expected_department_id, training: t.training_status };
      }),
      // A personal link's code is never stored (only a scrambled copy), so it can't be
      // shown again. The worker's code is kept, so the Directorate can always see it.
      invitations: d.invitations.map(function (i) {
        return { id: i.id, shared: i.kind === 'batch', traineeId: i.training_record_id, code: i.shared_code || '',
          createdOn: isoDate(i.created_at), sentOn: isoDate(i.sent_at), openedOn: isoDate(i.opened_at),
          usedOn: isoDate(i.used_at), revokedOn: isoDate(i.revoked_at), expiresOn: isoDate(i.expires_at) };
      }),
      registrations: d.registrations.map(function (r) {
        var a = Object.assign({}, r.answers || {});
        a.departmentId = deptId(a.departmentId);
        a.secondaryDepartments = (a.secondaryDepartments || []).map(deptId);
        return { id: r.id, workerId: r.worker_id, traineeId: r.training_record_id, invitationId: r.invitation_id, status: r.status, answers: a,
          submittedOn: isoDate(r.submitted_at), emailVerifiedOn: isoDate(r.email_verified_at) || null,
          reviewedById: r.reviewed_by, decisionOn: isoDate(r.decided_at), reason: r.reason,
          infoRequest: r.info_request, infoRequestedOn: isoDate(r.info_requested_at) };
      }),
      // Found by the database (review.js shows these instead of checking again)
      duplicateAlerts: (d.alerts || []).map(function (x) {
        return { id: x.id, a: x.registration_id ? 'r:' + x.registration_id : 'w:' + x.worker_id, b: 'w:' + x.match_worker_id,
          score: x.score, reasonKeys: x.reasons || [], status: ALERT_STATUS[x.status] || x.status, note: x.note || '',
          decidedById: x.resolved_by, decidedOn: isoDate(x.resolved_at), foundOn: isoDate(x.created_at),
          mergeId: liveMerge[x.id] };
      }),
      eventCategories: (d.eventCategories || []).map(function (c) { return { id: c.id, name: c.name, active: c.active }; }),
      events: (d.events || []).map(function (e) {
        // my_event_invitations gives ids (or rows named after the function)
        var invited = (d.invitedTo || []).map(function (x) { return typeof x === 'string' ? x : x.my_event_invitations; });
        return { id: e.id, title: e.title, description: e.description, categoryId: e.category_id, format: e.format,
          location: e.location, virtualLink: e.virtual_link, organiserId: e.organiser_id || '',
          departmentId: e.department_id || '', teamId: e.team_id || '', status: e.status, cancelReason: e.cancel_reason,
          rescheduled: !!e.rescheduled_at, invited: invited.indexOf(e.id) >= 0,
          registration: registrationOf(e.event_features), taken: takenOf(d.places, e.id), checkin: checkinOf(e.event_features),
          seriesId: e.series_id || '', occurrenceOn: e.occurrence_on || '', changedAlone: !!e.changed_alone,
          audience: (e.event_audience || []).map(function (a) { return { kind: a.kind, refId: a.ref_id || '' }; }),
          sessions: (e.event_sessions || []).map(function (x) {
            return { id: x.id, title: x.title, startsAt: x.starts_at, endsAt: x.ends_at };
          }).sort(function (a, b) { return a.startsAt < b.startsAt ? -1 : 1; }) };
      }),
      announcements: announcementsOf(d),
      birthdays: (d.birthdays || []).map(function (b) {
        return { workerId: b.worker_id, name: b.name, departmentId: b.department_id || '', department: b.department || '', month: b.birth_month, day: b.birth_day };
      }),
      myActionItems: (d.myActionItems || []).map(function (a) {
        return { id: a.id, eventId: a.event_id, eventTitle: a.event_title, description: a.description, dueOn: a.due_on || null,
          status: a.status, overdue: !!a.overdue };
      }),
      settings: (d.settings || []).reduce(function (o, x) { o[x.key] = x.value; return o; }, {}),
      eventResponses: (d.responses || []).map(function (x) { return { eventId: x.event_id, workerId: x.worker_id, response: x.response }; }),
      eventSeries: (d.eventSeries || []).map(function (x) { return { id: x.id, startsOn: x.starts_on, rule: x.rule || {} }; }),
      recordMerges: (d.merges || []).map(function (m) {
        return { id: m.id, keptId: m.kept_id, mergedId: m.merged_id, alertId: m.alert_id, byId: m.merged_by,
          on: isoDate(m.merged_at), reason: m.reason, undoneOn: isoDate(m.undone_at), undoneById: m.undone_by,
          undoReason: m.undo_reason };
      })
    };
  }

  // For the automated check of the shaping step (no data, no side effects)
  /* Step 2.4: registration settings ({ capacity, closesAt } or null) and places taken */
  function registrationOf(f) {
    f = Array.isArray(f) ? f[0] : f;
    return f && f.registration ? { capacity: f.capacity || null, closesAt: f.registration_closes_at || '' } : null;
  }
  /* Steps 2.5 and 2.6: check-in settings ({ checkout, opensMinutes, lateMinutes } or null = the defaults) */
  function checkinOf(f) {
    f = Array.isArray(f) ? f[0] : f;
    return f ? { checkout: !!f.checkout, opensMinutes: f.checkin_opens_minutes == null ? 60 : f.checkin_opens_minutes,
      lateMinutes: f.late_minutes == null ? 15 : f.late_minutes,
      // Step 5.3: location check-in (the venue point is kept for next time even when off)
      location: { on: !!f.location_checkin, lat: f.venue_lat == null ? null : +f.venue_lat, lng: f.venue_lng == null ? null : +f.venue_lng,
        radius: f.location_radius || 150 } } : null;
  }
  /* Step 3.2: one list. forMe = in my_announcements (showing now and for me);
     the rest come from the table: posters' own group's, with who it's for. */
  function announcementsOf(d) {
    var out = {}, add = function (x, forMe) {
      var a = out[x.id] || (out[x.id] = { id: x.id, audience: [], forMe: false });
      Object.assign(a, { title: x.title, body: x.body, departmentId: x.department_id || '', teamId: x.team_id || '', pinned: !!x.pinned,
        startsAt: x.starts_at, endsAt: x.ends_at, postedBy: x.posted_by_name || '' });
      if ('withdrawn_at' in x) { a.withdrawnAt = x.withdrawn_at || ''; a.withdrawnReason = x.withdrawn_reason || ''; }
      if (x.announcement_audience && x.announcement_audience.length) {
        a.audience = x.announcement_audience.map(function (p) { return { kind: p.kind, refId: p.ref_id || '' }; });
      }
      if (forMe) a.forMe = true;
    };
    (d.announcements || []).forEach(function (x) { add(x, false); });
    (d.myAnnouncements || []).forEach(function (x) { add(x, true); });
    return Object.keys(out).map(function (k) { var a = out[k]; a.withdrawnAt = a.withdrawnAt || ''; a.withdrawnReason = a.withdrawnReason || ''; return a; });
  }
  function takenOf(places, id) {
    var p = (places || []).filter(function (x) { return x.event_id === id; })[0];
    return p ? p.taken : undefined;
  }

  window.MSCData = { shape: shape };

  /* ======================================================================== */
  /* Offline copies of the worker's own pages (Step 5.2)                       */
  /* ======================================================================== */
  // Pages marked data-offline keep a copy of what they showed, in this
  // browser only (localStorage 'mscw.offline.<page>'), for when there's no
  // signal: only the worker's own Worker ID and My Schedule. A copy is kept
  // only for an active worker, and all copies go on sign-out
  // (MSC.clearOffline), when the worker is no longer active, or when someone
  // else signs in on this device.
  var COPY = 'mscw.offline.';

  function readCopy(name) {
    try { return JSON.parse(localStorage.getItem(COPY + name) || 'null'); } catch (e) { return null; }
  }

  function keepCopy(userId, name) {
    name = name || offlineName;
    if (!name) return;
    var w = window.DEMO && window.DEMO.currentWorker;
    if (!w || w.status !== 'active' || w.mergedInto) { window.MSC.clearOffline(); return; }
    function write() {
      var main = document.getElementById('main');
      if (!main || isOffline()) return;
      var clone = main.cloneNode(true);
      clone.querySelectorAll('[data-demo-only], .offline-banner, script').forEach(function (el) { el.remove(); });
      var keep = [].map.call(document.querySelectorAll('[data-offline-keep]'), function (el) { return el.outerHTML; }).join('');
      try {
        Object.keys(localStorage).forEach(function (k) {      // someone else's copies: remove
          if (k.indexOf(COPY) !== 0) return;
          var c = readCopy(k.slice(COPY.length));
          if (!c || c.user !== userId) localStorage.removeItem(k);
        });
        localStorage.setItem(COPY + name, JSON.stringify({
          user: userId, savedAt: new Date().toISOString(), html: clone.innerHTML, keep: keep
        }));
      } catch (e) { /* storage full or blocked: no offline copy */ }
    }
    setTimeout(write, 1500);                                   // once the page has drawn
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') write();      // and the latest state on leaving
    });
  }

  /** "Fri, Dec 25 at 2:05 PM" */
  function whenText(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' }) + ' at ' +
      d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  /** Links to the offline copies kept on this device. */
  function copyLinks() {
    var names = Object.keys(OFF.copies || {}).filter(function (n) { return readCopy(n); });
    if (!names.length) return '';
    var file = { id: 'id.html', schedule: 'schedule.html' };
    return '<nav class="offline-links" aria-label="Saved for offline">' + names.map(function (n) {
      return '<a href="' + file[n] + '"' + (n === offlineName ? ' aria-current="page"' : '') + '>' +
        window.MSC.esc(OFF.copies[n]) + '</a>';
    }).join('') + '</nav>';
  }

  /** Offline, in connected mode: the saved copy of this page, or a short note. */
  function showOffline() {
    window.MSC.drawn();
    document.documentElement.classList.remove('is-loading');
    var main = document.getElementById('main');
    if (!main) return;
    var app = document.getElementById('app');
    if (app) app.classList.add('is-offline-copy');            // no menu offline: use the full width
    var esc = window.MSC.esc;
    var c = offlineName && readCopy(offlineName);
    var again = '<button class="btn btn-secondary btn-sm" type="button" onclick="location.reload()">' + esc(OFF.tryAgain || 'Try again') + '</button>';
    if (!c) {
      main.innerHTML = '<div class="page"><section class="card status-card" role="alert">' +
        '<span class="status-icon">' + window.icon('alert') + '</span>' +
        '<h1 class="page-title">' + esc(OFF.noCopy || 'You’re offline.') + '</h1>' + copyLinks() + again + '</section></div>';
      return;
    }
    var note = esc(OFF.saved || '').replace('{page}', esc((OFF.copies || {})[offlineName] || ''))
      .replace('{when}', esc(whenText(c.savedAt)));
    main.innerHTML = '<div class="offline-copy-bar" role="status" data-offline-copy>' + window.icon('alert') +
      '<span>' + note + '</span>' + again + '</div>' + copyLinks() + '<div class="offline-copy">' + c.html + '</div>';
    if (c.keep) document.body.insertAdjacentHTML('beforeend', c.keep);
    // A saved copy is for looking at: nothing in it can be changed
    main.querySelectorAll('.offline-copy button, .offline-copy input, .offline-copy select, .offline-copy textarea').forEach(function (el) {
      if (!el.hasAttribute('data-offline-open')) el.disabled = true;
    });
    // Except opening a kept view, such as the full-screen QR code
    document.addEventListener('click', function (e) {
      var open = e.target.closest('[data-offline-open]');
      if (open) {
        var dlg = document.getElementById(open.getAttribute('data-offline-open'));
        if (dlg && typeof dlg.showModal === 'function') dlg.showModal(); else if (dlg) dlg.setAttribute('open', '');
        return;
      }
      var close = e.target.closest('dialog [data-close]');
      if (close) close.closest('dialog').close();
    });
  }

  /* ======================================================================== */
  /* Saving changes (Step 1.9e part 2)                                          */
  /* ======================================================================== */
  var db = null;                               // set once signed in (connected mode)

  /** Turns a database refusal into a sentence for people. */
  function friendly(err) {
    var msg = (err && err.message) || '';
    var code = err && err.code;
    if (/fetch|network/i.test(msg)) return 'We can’t reach the workforce database. Check your internet connection and try again.';
    if (code === '42501' && /row-level security/i.test(msg)) return 'You don’t have permission to make this change.';
    if (code === '23505') return 'That name is already in use. Choose another.';
    if (code === '23514' || code === '22P02') return 'Some details aren’t in the right format. Check them and try again.';
    if (code === 'PGRST116' || code === 'no-rows') return 'You don’t have permission to make this change, or the record has changed. Reload the page and try again.';
    // Messages written in the database actions are already plain English
    if (code === 'P0001' || code === '42501') return msg;
    return 'That couldn’t be saved. Please try again, or contact the Workers’ Directorate.';
  }

  /**
   * MSCSave.save(toDatabase, onScreen)
   *   toDatabase(db) → a database request (connected mode only), e.g.
   *       function (db) { return db.from('ministries').insert({ name: v.name }).select('id').single(); }
   *   onScreen(data) → updates the page; gets the database's answer (null in demo mode).
   * Demo mode: runs onScreen straight away and returns nothing.
   * Connected: returns a promise; onScreen runs only after the database accepts
   * the change, and a refusal is passed on as a plain-English message.
   * Updates must end with .select(...): an empty answer means the access rules
   * refused it (the database doesn't say so on its own).
   */
  function save(toDatabase, onScreen) {
    var done = function (data) { onScreen(data); document.dispatchEvent(new CustomEvent('mscw:saved')); };   // app.js keeps its badges right
    if (mode !== 'connected') { done(null); return undefined; }
    if (isOffline()) return Promise.reject(new Error(OFF.blocked || 'You’re offline.'));
    forget();                                  // the next screen must show the change
    return Promise.resolve()
      .then(function () { return toDatabase(db); })
      .then(function (r) {
        if (r && r.error) throw r.error;
        var data = r ? r.data : null;
        if (Array.isArray(data) && data.length === 0) throw { code: 'no-rows' };
        readAgain();
        return data;
      })
      .then(done, function (err) {
        if (window.console) console.error(err);
        throw new Error(friendly(err));
      });
  }

  /**
   * MSCSave.callFunction(db, name, body): calls a Supabase Edge Function (for
   * example send-invitation, Step 1.9f) and answers like a database request,
   * { data, error }, so it can be used inside save(). The function's own
   * plain-English refusal is passed on.
   */
  function callFunction(db, name, body) {
    if (isOffline()) return Promise.resolve({ data: null, error: { code: 'P0001', message: OFF.blocked || 'You’re offline.' } });
    return db.functions.invoke(name, { body: body }).then(function (r) {
      if (!r.error) return r;
      if (r.error.name === 'FunctionsFetchError') return { data: null, error: { message: 'Failed to fetch' } };
      var res = r.error.context;
      if (!res || typeof res.json !== 'function') return r;
      return res.json().then(function (info) {
        return { data: null, error: info && info.message ? { code: 'P0001', message: info.message, reason: info.code } : r.error };
      }, function () { return r; });
    });
  }

  window.MSCSave = {
    connected: mode === 'connected',
    save: save,
    callFunction: callFunction,
    /** The database client in connected mode (for reads such as live replies), else null */
    client: function () { return mode === 'connected' ? db : null; },
    /** Added to messages such as "Changes saved (demo only)." */
    note: APP.demoMode && mode !== 'connected' ? ' (demo only)' : ''
  };

  /**
   * For the local automated checks only (docs/test-fixtures): sends saves to a
   * stand-in database object instead of the real one. It can't bypass any
   * access rule, since the real database checks every change itself.
   */
  /** For the local automated checks only: keep an offline copy of the page now. */
  window.MSCData.keepCopy = keepCopy;

  window.MSCData.useTestDatabase = function (fake) {
    mode = 'connected'; db = fake;
    window.MSCSave.connected = true; window.MSCSave.note = '';
  };

  /** Database calls made while offline answer at once with a clear message,
      instead of waiting for the connection to fail (Step 5.2). */
  function offlineGuard(client) {
    var rpc = client.rpc.bind(client);
    client.rpc = function () {
      if (isOffline()) {
        var answer = Promise.resolve({ data: null, error: { code: 'P0001', message: OFF.blocked || 'You’re offline.' } });
        return answer;
      }
      if (arguments[0] === 'mark_notifications') forget();   // the bell's number changes
      return rpc.apply(null, arguments);
    };
    return client;
  }

  /* ---- Registering first (27 Dec 2026) --------------------------------------- */
  /** Where someone belongs instead of this page ('' = here): registration until
      it's finished, and on a phone the installed app before Home. The database
      also refuses everything until registration is finished. */
  function whereNext(d) {
    var w = window.DEMO.currentWorker, I = window.MSC.install, T = APP.install || {};
    if (w.setupPending || (!w.id && !d.roles.length)) return 'register.html';
    if (w.id && T.required && document.body.getAttribute('data-page') === 'home' && I && I.isPhone() && !I.ready()) return 'register.html#install';
    return '';
  }
  /** A small copy of their photo for the top bar of every page. It is fetched once, kept on
      this device with the offline copies (so it goes on sign-out), and never holds the page up. */
  function smallPhoto(userId) {
    var w = window.DEMO.currentWorker, kept = readCopy('photo');
    if (!w.photoPath) return;
    if (kept && kept.user === userId && kept.path === w.photoPath) { w.photoSmall = kept.img; return; }
    db.storage.from('worker-photos').download(w.photoPath).then(function (r) {
      if (!r.data) return;
      var url = URL.createObjectURL(r.data), img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'), side = Math.min(img.naturalWidth, img.naturalHeight);
        c.width = c.height = 168;
        c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 168, 168);
        URL.revokeObjectURL(url);
        w.photoSmall = c.toDataURL('image/jpeg', 0.85);
        try { localStorage.setItem(COPY + 'photo', JSON.stringify({ user: userId, path: w.photoPath, img: w.photoSmall })); } catch (e) { /* storage blocked: fetched again next time */ }
        document.dispatchEvent(new CustomEvent('mscw:photo'));
      };
      img.src = url;
    }).catch(function () {});                  // no picture: the initials show
  }
  /** The Directorate's own Worker ID (an office account): {name, number, token}; number and
      token only once it has a name and a photo. Needed on Home and My Worker ID. */
  function officeCard() {
    var w = window.DEMO.currentWorker;
    if (!w.office) return Promise.resolve();
    // The details an office account keeps itself (it has no worker record): its name in the top bar, and My Profile
    var asks = [db.rpc('my_office_details').then(function (r) { w.officeDetails = r.data || null; }, function () {})];
    if (window.DEMO.connectedRole === 'directorate' && ['home', 'id'].indexOf(document.body.getAttribute('data-page')) >= 0) {
      asks.push(db.rpc('my_office_card').then(function (r) { w.officeCard = r.data || null; }, function () {}));
    }
    return Promise.all(asks);
  }

  /** The worker's own photo, on the pages that show it. Kept as the picture itself, so the offline Worker ID has it too. */
  function ownPhoto(kept) {
    var w = window.DEMO.currentWorker;
    if (!w.photoPath) return Promise.resolve();
    if (kept && kept.photo && kept.photo.path === w.photoPath) { w.photo = kept.photo.img; return Promise.resolve(); }
    var ready = db.storage.from('worker-photos').download(w.photoPath).then(function (r) {
      if (!r.data) return null;
      return new Promise(function (done) {
        var f = new FileReader(), path = w.photoPath;
        f.onload = function () { w.photo = f.result; tellHelper({ type: 'hold-photo', photo: { path: path, img: f.result } }); done(); };
        f.onerror = function () { done(); };
        f.readAsDataURL(r.data);
      });
    }).catch(function () {});                  // no picture: the initials show
    // Other pages don't wait for it: it's only made ready for My Profile and My Worker ID
    return ['id', 'profile'].indexOf(document.body.getAttribute('data-page')) < 0 ? Promise.resolve() : ready;
  }

  /* ---- Held in memory (30 Dec 2026) -------------------------------------------
     The last answer from the database, kept only in the memory of the offline
     helper: never written to the device, for the same person only, at most
     HOLD_FOR old, gone when the app is closed, on signing out and as soon as a
     change is saved. A screen opens with it at once, then reads the database
     again in the background. If something has changed and the person hasn't
     touched the screen yet, it is drawn again with the new information;
     otherwise the next screen has it. The access rules still decide everything:
     this only repeats what the database already gave this person. */
  var HOLD_FOR = 10 * 60 * 1000, STILL_FRESH = 10 * 1000;   // milliseconds
  var userId = '', touched = false;
  ['pointerdown', 'keydown', 'input', 'wheel'].forEach(function (n) {
    window.addEventListener(n, function () { touched = true; }, { passive: true, capture: true });
  });
  function tellHelper(message, ports) {
    var helper = 'serviceWorker' in navigator && navigator.serviceWorker.controller;
    if (helper) helper.postMessage(Object.assign({ user: userId }, message), ports || []);
    return !!helper;
  }
  function askHelper() {
    return new Promise(function (resolve) {
      var line = new MessageChannel();
      line.port1.onmessage = function (e) {
        var kept = e.data;
        resolve(kept && kept.data && Date.now() - kept.at < HOLD_FOR ? kept : null);
      };
      if (!tellHelper({ type: 'held' }, [line.port2])) resolve(null);
      setTimeout(function () { resolve(null); }, 300);
    });
  }
  function hold(d) { tellHelper({ type: 'hold', data: d, at: Date.now() }); }
  var saves = 0;
  function forget() { saves += 1; tellHelper({ type: 'forget' }); }
  /** The same rows in any order count as the same. */
  function fingerprint(d) {
    return JSON.stringify(Object.keys(d).map(function (k) {
      return Array.isArray(d[k]) ? d[k].map(function (x) { return JSON.stringify(x); }).sort() : d[k];
    }));
  }
  function readAgain(before) {
    var at = saves;
    return fetchAll(db, userId).then(function (d) {
      if (at !== saves) return;                                // a change was saved meanwhile
      hold(d);
      if (before && !touched && !document.querySelector('dialog[open]') && !location.hash && fingerprint(d) !== before) location.replace(location.href);
    }).catch(function () {});                                  // no connection: try on the next screen
  }
  function keepHelperAwake() {                                 // a helper left alone is closed after half a minute
    setInterval(function () { if (document.visibilityState === 'visible') tellHelper({ type: 'awake' }); }, 20000);
  }

  /* ---- Start ---------------------------------------------------------------- */
  if (mode === 'demo') {
    loadAll(['assets/js/demo-data.js'].concat(pageScripts)).then(window.MSC.drawn, window.MSC.drawn);
    return;
  }

  APP.demoMode = false;                        // no role switcher or demo notes

  // A page anyone may open (data-public, e.g. register.html): no sign-in is
  // required and nothing is read here. The page itself asks the database only
  // for what it needs, through MSCAuth.
  if (me && me.hasAttribute('data-public')) {
    window.DEMO = { departments: [], ministries: [], trainingBatches: [], trainees: [], invitations: [], workers: [] };
    loadAll(['assets/vendor/supabase-2.121.0.js', 'assets/js/auth.js'].concat(pageScripts)).then(window.MSC.drawn).catch(function (err) {
      showProblem('We can’t reach the workforce database. Check your internet connection and try again.');
      if (window.console) console.error(err);
    });
    return;
  }

  // No signal: show this page's saved copy, if there is one (Step 5.2)
  if (isOffline()) { showOffline(); return; }

  document.documentElement.classList.add('is-loading');

  loadAll(['assets/vendor/supabase-2.121.0.js', 'assets/js/auth.js']).then(function () {
    var A = window.MSCAuth;
    if (!A.configured()) throw new Error('This copy of the app isn’t connected to the workforce database.');
    return A.session().then(function (s) {
      if (!s.ok || !s.session) { window.MSC.clearOffline();
        // Opening the app signed out: the welcome screen, with its two choices
        if (document.body.getAttribute('data-page') === 'home') location.replace(C.welcomePage || 'register.html'); else toSignIn();
        return null; }
      var user = s.session.user, kept = null;
      userId = user.id;
      db = offlineGuard(A.db());
      return Promise.all([askHelper().then(function (k) {
        kept = k;
        if (!kept) window.MSC.drawn();                          // a real wait: show the loading frame
        return kept ? kept.data : fetchAll(db, user.id);
      }), A.twoStepStatus()]).then(function (res) {
        var d = res[0], st = res[1];
        // A role that needs two-step sign-in only counts after the code: finish signing in first
        var needs = d.roles.some(function (r) {
          return d.roleList.some(function (x) { return x.key === r.role_key && x.requires_mfa; });
        });
        if (needs && (!st.ok || st.level !== 'aal2')) { toSignIn(); return null; }
        var before = kept && fingerprint(d), fresh = !kept && JSON.parse(JSON.stringify(d));   // as read, before the page works on it
        window.DEMO = shape(d, user);
        var next = whereNext(d);
        if (next) { location.replace(next); return null; }
        // First sign-in after approval ("activated"); does nothing otherwise
        db.rpc('mark_activated').then(function () {}, function () {});
        // Messages, emails and alerts to this person use this device's clock
        db.rpc('set_my_time_zone', { p_zone: APP.timeZone }).then(function () {}, function () {});
        if (fresh) hold(fresh);
        smallPhoto(user.id);
        return Promise.all([ownPhoto(kept), officeCard()]).then(function () { return loadAll(pageScripts); }).then(function () {
          keepCopy(user.id);
          keepHelperAwake();
          if (kept && Date.now() - kept.at > STILL_FRESH) setTimeout(function () { readAgain(before); }, 300);
        });
      });
    });
  }).then(function () {
    document.documentElement.classList.remove('is-loading');
    window.MSC.drawn();
  }).catch(function (err) {
    if (isOffline() || (err && /fetch|network/i.test(err.message) && offlineName && readCopy(offlineName))) {
      showOffline(); return;
    }
    showProblem(err && /fetch|network/i.test(err.message)
      ? 'We can’t reach the workforce database. Check your internet connection and try again.'
      : 'Something went wrong while reading your information. Please try again, or contact the Workers’ Directorate.');
    if (window.console) console.error(err);
  });
})();
