/* ==========================================================================
   MSC Workforce — central settings (the one place for shared values)

   HOW TO EDIT
   - Church details, contacts and logo paths: change the values in APP below.
   - Menu: each item in APP.nav is one menu entry.
       key    short id used in links (don't change once in use)
       label  text people see
       icon   icon name from assets/js/icons.js
       group  which menu section it sits in (see navGroups)
       groupFor  optional: a different section for some roles, e.g. { directorate: 'admin' }
       roles  'all', or the list of role keys that may see it
       href   the page file, once the screen is built. Leave it out and the
              item opens the "Coming soon" page automatically.
       phase / step  when the screen is planned (shown on "Coming soon")
   - Showing a menu item is only a convenience. In the live app the database
     decides what each person can see.
   ========================================================================== */
window.APP = {
  name: 'MSC Workforce',
  parentPlatform: 'My MSC',

  church: {
    name: 'Mercy Seat Chapel',
    shortName: 'MSC',
    website: ''            // to be confirmed, e.g. 'https://…'
  },

  support: {
    email: '',             // to be confirmed
    phone: ''              // to be confirmed
  },

  // Logo files (official files still to be supplied). While empty, the app
  // shows the name "MSC Workforce" in text instead of a logo.
  logo: {
    white: '',             // e.g. 'assets/img/mercy-seat-logo-white.png' (on blue)
    blue: ''               // e.g. 'assets/img/mercy-seat-logo-blue.png'  (on light)
  },

  // The church's time zone. Event dates and times are shown and typed in this
  // zone, whatever the device is set to. (To confirm; the database keeps the
  // same value in its settings table as time_zone.)
  timeZone: 'Africa/Lagos',

  // true = show the "Demo" notice and the "Viewing as" role switcher.
  demoMode: true,

  // Connection to the database (Supabase). Step 1.9.
  //   url / publishableKey  the project's address and its PUBLIC key. Both are
  //                         meant to be public: the database's access rules
  //                         decide what anyone can see. NEVER put the secret
  //                         ("service_role") key or a password here.
  //   rememberSignIn        true = stay signed in after the browser closes;
  //                         false = signed out when the browser closes (safer
  //                         on shared computers)
  //   signInPage            where people sign in
  //   mode                  'demo' = fictional demo data (works from a file);
  //                         'connected' = sign in and use the database (Step 1.9e)
  //   allowModeSwitch       true = a page address ending ?mode=connected (or
  //                         ?mode=demo) switches for that browser tab, for testing
  connection: {
    mode: 'demo',
    allowModeSwitch: true,
    // Screens whose changes save to the database in connected mode (page keys).
    // The others still change the screen only, and their banner says so.
    savesOn: ['departments', 'teams', 'ministries', 'registrations', 'datacall', 'duplicates', 'directory'],
    url: 'https://urzulvifpdinwzbikmts.supabase.co',
    publishableKey: 'sb_publishable_y-yEioOdH4vsc0lLKEGVQQ_jdAucsXG',
    rememberSignIn: true,
    signInPage: 'signin.html',
    // Emails in connected mode (Step 1.9f), sent through the church's mailbox.
    // Switch on only once the mailbox is set up in Supabase
    // (see supabase/email-setup.md).
    //   invitations  true = Data Call offers "Send by email" (send-invitation);
    //                false = links are copied and sent by hand
    //   approvals    true = approving a registration also emails the person
    //                their registration number (send-approval);
    //                false = approve only, and tell them yourself
    emails: {
      invitations: false,
      approvals: false
    }
  },

  // Roles. In the live app these come from the database.
  roles: [
    { key: 'worker',             label: 'Church Worker' },
    { key: 'team_leader',        label: 'Team Leader' },
    { key: 'asst_dept_head',     label: 'Assistant Minister-in-Charge' },
    { key: 'dept_head',          label: 'Minister-in-Charge / Department Head' },
    { key: 'attendance_officer', label: 'Attendance Officer' },
    { key: 'directorate',        label: "Workers' Directorate (Super Admin)" },
    { key: 'it_admin',           label: 'IT System Administrator' }
  ],

  navGroups: [
    { key: 'workspace',  label: 'My workspace' },
    { key: 'leadership', label: 'Leadership' },
    { key: 'admin',      label: 'Administration' }
  ],

  nav: [
    // My workspace — every signed-in worker
    { key: 'home',          label: 'Home',             icon: 'home',           group: 'workspace', roles: 'all', href: 'index.html' },
    { key: 'id',            label: 'My Worker ID',     icon: 'id-card',        group: 'workspace', roles: 'all', href: 'id.html' },
    { key: 'meetings',      label: 'Meetings',         icon: 'calendar-check', group: 'workspace', roles: 'all', href: 'meetings.html' },
    { key: 'schedule',      label: 'My Schedule',      icon: 'clipboard',      group: 'workspace', roles: 'all', href: 'schedule.html' },
    // Volunteer (Step 4.1): open volunteer slots on events, and the events whose volunteers this person manages
    { key: 'volunteer',     label: 'Volunteer',        icon: 'heart',          group: 'workspace', roles: 'all', href: 'volunteer.html' },
    // Payments (Step 4.6): a worker's own fees and receipts, and the events whose payments this person records
    { key: 'payments',      label: 'Payments',         icon: 'wallet',         group: 'workspace', roles: 'all', href: 'payments.html' },
    // Merchandise (Step 4.7): order church and event merchandise, and the shops this person runs
    { key: 'merchandise',   label: 'Merchandise',      icon: 'shirt',          group: 'workspace', roles: 'all', href: 'merchandise.html' },
    { key: 'calendar',      label: 'Calendar',         icon: 'calendar',       group: 'workspace', roles: 'all', href: 'calendar.html' },
    { key: 'announcements', label: 'Announcements',    icon: 'megaphone',      group: 'workspace', roles: 'all', href: 'announcements.html' },
    { key: 'birthdays',     label: 'Birthdays',        icon: 'cake',           group: 'workspace', roles: 'all', href: 'birthdays.html' },
    { key: 'notifications', label: 'Notifications',    icon: 'bell',           group: 'workspace', roles: 'all', href: 'notifications.html' },
    { key: 'resources',     label: 'Resources and SOPs', icon: 'book',         group: 'workspace', roles: 'all', href: 'resources.html' },
    { key: 'my-attendance', label: 'My Attendance',    icon: 'check-circle',   group: 'workspace', roles: 'all', href: 'my-attendance.html' },
    { key: 'profile',       label: 'My Profile',       icon: 'user',           group: 'workspace', roles: 'all', href: 'profile.html' },

    // Leadership — department, team and attendance roles
    { key: 'directory',   label: "Workers' Directory", icon: 'users',        group: 'leadership', groupFor: { directorate: 'admin' }, roles: ['team_leader', 'asst_dept_head', 'dept_head', 'directorate'], href: 'directory.html' },
    { key: 'departments', label: 'Departments',        icon: 'building',     group: 'leadership', roles: ['asst_dept_head', 'dept_head', 'directorate'], href: 'departments.html' },
    { key: 'ministries',  label: 'Ministries',         icon: 'layers',       group: 'leadership', roles: ['asst_dept_head', 'dept_head', 'directorate'], href: 'ministries.html' },
    { key: 'teams',       label: 'Teams',              icon: 'network',      group: 'leadership', roles: ['team_leader', 'asst_dept_head', 'dept_head', 'directorate'], href: 'teams.html' },
    { key: 'duties',      label: 'Duty rosters',       icon: 'list-checks',  group: 'leadership', roles: ['team_leader', 'asst_dept_head', 'dept_head', 'directorate'], href: 'duties.html' },
    { key: 'events',      label: 'Events',             icon: 'ticket',       group: 'leadership', roles: ['team_leader', 'dept_head', 'directorate'], href: 'events.html' },
    // Attendance (Step 2.6): statuses per session; excuse, confirm or mark not applicable. The database decides which sessions and people each sees.
    { key: 'attendance',  label: 'Attendance',         icon: 'check-square', group: 'leadership', roles: ['attendance_officer', 'team_leader', 'dept_head', 'directorate'], href: 'attendance.html' },
    { key: 'reports',     label: 'Reports',            icon: 'bar-chart',    group: 'leadership', roles: ['attendance_officer', 'dept_head', 'directorate'], href: 'reports.html' },
    { key: 'statistics',  label: 'Statistics',         icon: 'trending-up',  group: 'leadership', roles: ['dept_head', 'directorate'], href: 'statistics.html' },

    // Administration — Workers' Directorate and IT
    { key: 'datacall',       label: 'Data Call',      icon: 'send',     group: 'admin', roles: ['directorate'], href: 'datacall.html' },
    { key: 'registrations',  label: 'Registrations to review', icon: 'clipboard', group: 'admin', roles: ['directorate'], href: 'registrations.html' },
    { key: 'duplicates',     label: 'Duplicate Records', icon: 'copy',     group: 'admin', roles: ['directorate'], href: 'duplicates.html' },
    { key: 'administration', label: 'Admin dashboard', icon: 'bar-chart', group: 'admin', roles: ['directorate'], href: 'admin.html' },
    { key: 'settings',       label: 'Settings',       icon: 'settings', group: 'admin', roles: ['directorate', 'it_admin'], href: 'settings.html' }
  ],

  // Phone/tablet bottom bar: these four, then "More" for everything else.
  mobileNav: ['home', 'meetings', 'schedule', 'notifications'],

  // Actions that aren't menu items of their own ('nav' = which menu item to highlight).
  extraModules: [
    // Check In (Step 2.5): people who record attendance. The database decides which events each may record.
    { key: 'checkin',        label: 'Check In',           icon: 'qr-code',  roles: ['attendance_officer', 'team_leader', 'dept_head', 'directorate'], href: 'checkin.html', nav: 'attendance' },
    { key: 'event-register', label: 'Register for Event', icon: 'ticket',   roles: 'all', phase: 3, nav: 'events' },
    { key: 'my-departments', label: 'My Departments',     icon: 'building', roles: 'all', href: 'profile.html#service', nav: 'profile' },
    { key: 'register',       label: 'Register',           icon: 'user',     roles: 'all', href: 'register.html' },
    { key: 'signin',         label: 'Sign in',            icon: 'lock',     roles: 'all', href: 'signin.html' }
  ],

  // Quick-action tiles on Home, in this order.
  quickActions: ['id', 'meetings', 'schedule', 'checkin', 'event-register', 'my-departments', 'notifications', 'profile'],

  // Leadership positions in each department, in display order.
  // Still to be confirmed by church leadership (v2.1 plan, decision 6).
  positions: [
    { key: 'moc',  label: 'Minister-in-Charge' },
    { key: 'hod',  label: 'Head of Department' },
    { key: 'ahod', label: 'Assistant Head of Department' }
  ],

  // Department abbreviations: used in registration numbers (MSC-MNC-0001)
  abbreviation: { minLength: 2, maxLength: 4 },

  // Who may change what on the Departments, Teams and Ministries screens.
  // 'own' = only their own department. In the live app the database enforces
  // this; here it only decides which buttons the demo shows.
  permissions: {
    manageDepartments: ['directorate'],
    manageMinistries:  ['directorate'],
    manageTeams:       { directorate: 'all', dept_head: 'own' },
    // Data Call: training batches and invitations. Still to be decided whether
    // department heads may invite for their own department (v2.1 plan, decision 3).
    manageDataCall:    ['directorate'],
    // Approve, reject or ask for more information (v2.1 plan, decision 3)
    reviewRegistrations: ['directorate'],
    // Duplicate Records: decide same / different person, and merge records
    resolveDuplicates: ['directorate'],
    mergeRecords:      ['directorate'],

    // Workers' Directory (phase-1 plan, section 5).
    // 'all' = every worker · 'dept' = their own department (primary and
    // secondary members) · 'team' = their own team. Leave a role out = no access.
    viewWorkers:   { directorate: 'all', dept_head: 'dept', asst_dept_head: 'dept', team_leader: 'team' },
    // Phone and email. Assistant heads only if the department head delegates it:
    // add asst_dept_head: 'dept' here to allow it.
    viewContact:   { directorate: 'all', dept_head: 'dept', team_leader: 'team' },
    // Home address, birthday and privacy choices: the Directorate only.
    viewPrivate:   ['directorate'],
    // Change a worker's status. Only the Directorate can mark someone a former worker.
    changeStatus:  { directorate: 'all', dept_head: 'dept' },
    setFormer:     ['directorate'],

    // Events and meetings (Step 2.1). 'all' = any event, including church-wide;
    // 'dept' = their own department's events and its teams' events;
    // 'team' = their own team's events. The database applies the same rule.
    manageEvents:          { directorate: 'all', dept_head: 'dept', team_leader: 'team' },
    // The list of event categories
    manageEventCategories: ['directorate'],
    // Settings page (Step 3.1): church settings and profession categories, and
    // the technical settings (time zone, country code). The database applies
    // the same rule in update_setting.
    manageSettings:          ['directorate'],
    manageTechnicalSettings: ['directorate', 'it_admin'],
    // Announcements (Step 3.2): 'all' = church-wide or any group; 'dept' = their
    // own department and its teams; 'team' = their own team. Posters can also
    // edit and withdraw their group's announcements. The database applies the
    // same rule in save_announcement / withdraw_announcement.
    postAnnouncements:       { directorate: 'all', dept_head: 'dept', asst_dept_head: 'dept', team_leader: 'team' },
    // Duty rosters (Step 3.5): build rosters and approve swaps for their own
    // group, with the same reach words. The database applies the same rule
    // (permission duties.manage).
    manageDuties:            { directorate: 'all', dept_head: 'dept', asst_dept_head: 'dept', team_leader: 'team' },
    // Volunteer slots on events (Step 4.1): the same reach as managing events.
    // The worker named as an event's organiser also manages its volunteers.
    // The database applies the same rule (permission volunteers.manage).
    manageVolunteers:        { directorate: 'all', dept_head: 'dept', team_leader: 'team' },
    // Breakout groups on events (Step 4.4): the same reach as managing events,
    // plus the event's organiser. The database applies the same rule
    // (permission breakouts.manage).
    manageBreakouts:         { directorate: 'all', dept_head: 'dept', team_leader: 'team' },
    // Meal options and the catering list (Step 4.5): the same reach as
    // managing events, plus the event's organiser. The database applies the
    // same rule (permission meals.manage).
    manageMeals:             { directorate: 'all', dept_head: 'dept', team_leader: 'team' },
    // Payments (Step 4.6): who records payments for every event (the event's
    // organiser also records for their own event), and who sees every
    // event's payments. The database applies the same rules (permissions
    // payments.record and payments.view_all).
    recordPayments:          { directorate: 'all' },
    viewAllPayments:         { directorate: 'all' },
    // Merchandise (Step 4.7): who runs the church shop and every event's shop.
    // An event's organiser also runs their own event's shop. The database
    // applies the same rule (permission merchandise.manage).
    manageMerchandise:       { directorate: 'all' },
    // Department resources and SOPs (Step 3.6): who writes and archives them,
    // and who also reads the items marked "leaders only" ('team' = a team in
    // that department). Members read the rest. The database applies the same
    // rules (permissions resources.manage and resources.read_leaders).
    manageResources:         { directorate: 'all', dept_head: 'dept', asst_dept_head: 'dept' },
    readLeaderResources:     { directorate: 'all', dept_head: 'dept', asst_dept_head: 'dept', team_leader: 'team' },
    // Department statistics (Step 3.7): 'all' = any department and the whole
    // church, 'dept' = their own department. Keep the Statistics menu item's
    // roles the same. The database applies the same rule (analytics.view).
    viewStatistics:          { directorate: 'all', dept_head: 'dept' },
    // Reports across events (Step 3.8): 'all' = every worker, 'dept' = members
    // of their department. The database applies the same rule (reports.view_all
    // and attendance.view_reports).
    reportAcrossEvents:      { directorate: 'all', attendance_officer: 'all', dept_head: 'dept' },
    // Who may view any event's attendance figures (permission
    // attendance.view_reports), read-only: an event's Volunteers report
    // (Step 4.3) and its breakout group lists (Step 4.4). The event's managers
    // and the people who record its attendance see them too; for outside
    // volunteers, only they see names and mark people present.
    viewAttendanceReports:   { directorate: 'all', dept_head: 'all' }
  },

  // A worker's status once approved. The keys are used in the data; change only the words.
  workerStatus: {
    active:    'Active',
    on_leave:  'On leave',
    suspended: 'Suspended',
    inactive:  'Inactive',
    former:    'Former worker'
  },

  // Where a registration is. The keys are used in the data; change only the words.
  registrationStatus: {
    email_pending:    'Email not confirmed yet',
    submitted:        'Waiting for review',
    under_review:     'Under review',
    duplicate_review: 'Possible duplicate',
    info_needed:      'More information requested',
    approved:         'Approved',
    rejected:         'Not approved',
    linked:           'Linked to an existing record'
  },

  // Possible-duplicate check (v2.1 plan, section 5). It only flags records for
  // a person to look at; it never blocks a registration or merges anything.
  duplicates: {
    // Phone numbers starting with 0 are compared with this country code added
    countryCode: '234',
    // Points for each kind of match. A pair is flagged at the threshold or above.
    // Keep it so that the same name and birthday alone, or a shared phone
    // alone, stay below the threshold.
    threshold: 65,
    points: {
      sameEmail:      100,
      sameName:       40,    // same first and last name
      reversedName:   40,    // first and last name swapped
      similarName:    30,    // spelling very close (for example one letter different)
      middleInitial:  10,    // both give a middle name or initial, and they agree
      sameBirthday:   20,    // day and month
      samePhone:      25,
      sameDepartment: 5
    },
    similarNameLevel: 0.6    // how alike two spellings must be (0 to 1) to count as "similar"
  },

  // Data Call: invitation-only registration (datacall.html, register.html)
  dataCall: {
    invitationExpiryDays: 14,      // v2.1 plan, decision 4
    // One shared link for a whole batch. Off: every person gets their own link
    // (v2.1 plan, decision 5). Not built while this stays false.
    sharedBatchLinks: false,

    // Words shown for each status. The keys are used in the data; change only the words.
    trainingStatus: {
      completed:    'Awaiting confirmation',   // finished training, leader hasn't confirmed yet
      eligible:     'Eligible',
      not_eligible: 'Not eligible'
    },
    invitationStatus: {
      none:      'Not invited',
      generated: 'Not sent yet',
      sent:      'Sent',
      opened:    'Opened',
      used:      'Used',
      expired:   'Expired',
      revoked:   'Revoked'
    }
  },

  // Virtual Worker ID (id.html)
  workerId: {
    cardTitle: 'Worker ID',
    // Text put in front of the worker's random code inside the QR code.
    // The QR never holds names, phone numbers or other personal details.
    qrPrefix: 'MSCW-ID:',
    // Message on the card for each status
    statusText: {
      active: 'Active worker',
      pending: 'Awaiting approval',
      suspended: 'Not active'
    }
  },

  // Workers' registration (register.html)
  // Events and meetings (Step 2.1). The keys are used in the data; change only the words.
  events: {
    formats: { in_person: 'In person', virtual: 'Online', hybrid: 'In person and online' },
    // Shown on each event. 'draft', 'scheduled' and 'cancelled' are stored;
    // the others follow from the session times.
    statuses: {
      draft: 'Draft', upcoming: 'Upcoming', in_progress: 'In progress', completed: 'Completed',
      cancelled: 'Cancelled', rescheduled: 'Rescheduled'
    },
    maxSessions: 30,
    // Replies to an invitation (Step 2.4). With registration on, “attending”
    // takes one of the places and the button says “Register”.
    replies: {
      attending: 'Attending', maybe: 'Maybe', not_attending: 'Not attending', none: 'No reply yet',
      register: 'Register', registered: 'Registered'
    },
    maxPlaces: 10000,
    // Check-in (Step 2.5). The database has the same defaults.
    checkin: {
      opensMinutes: 60,          // check-in opens this long before a session (each event can change it)
      checkoutGraceMinutes: 120, // check-out stays open this long after a session ends
      scanPauseMs: 3000,         // the same Worker ID isn't read twice within this time
      lateMinutes: 15            // checked in more than this long after the start = late (each event can change it; Step 2.6)
    }
  },

  // Calendar (Step 2.7)
  calendar: {
    agendaDays: 31,       // the Agenda view shows this many days at a time
    monthItemsPerDay: 3   // events shown in a day of the Month view before "+N more"
  },

  // Notifications (Step 2.8). The database makes them; these are the words
  // and icons the app shows. The reminder time (24 hours) and email copies
  // (off) are settings in the database: reminder_hours, notification_emails.
  notifications: {
    show: 50,                // how many of the latest notifications the page lists
    kinds: {
      invitation:   { label: 'Invitation',   icon: 'calendar',       choice: 'When I’m invited to a meeting or event' },
      reschedule:   { label: 'New time',     icon: 'clock',          choice: 'When the time of an event I’m invited to changes' },
      cancellation: { label: 'Cancelled',    icon: 'x',              choice: 'When an event I’m invited to is cancelled' },
      reminder:     { label: 'Reminder',     icon: 'bell',           choice: 'A reminder before it starts' },
      announcement: { label: 'Announcement', icon: 'megaphone',      choice: 'When there’s a new announcement for me' },
      // One choice covers both birthday kinds (the notice has no choice of its own)
      birthday:        { label: 'Birthday',  icon: 'cake',           choice: 'Birthday greetings, and birthdays in my department' },
      birthday_notice: { label: 'Birthday',  icon: 'cake' },
      action_item:  { label: 'Action item',  icon: 'check-square',   choice: 'When I’m given an action item from a meeting' },
      duty:         { label: 'Duty',         icon: 'list-checks',    choice: 'When I’m put on duty, or a swap is decided' },
      volunteer:    { label: 'Volunteer',    icon: 'heart',          choice: 'When a volunteer application of mine is decided, or someone applies for a slot I organise' }
    }
  },

  // Agenda, minutes and action items (Step 3.4). Only the words: the keys are
  // stored in the database. Who may write: whoever can manage the event
  // (permissions.manageEvents) and the minute-taker they name.
  meetingNotes: {
    minutes: { draft: 'Draft', published: 'Published' },
    actions: { open: 'Open', done: 'Done', dropped: 'Dropped', overdue: 'Overdue' },
    homeItems: 5,         // open action items shown on Home
    // Demo only: roles shown without a worker record, who get no meeting notes
    // (the database refuses them because they have no worker record)
    noWorkerRoles: ['it_admin']
  },

  // Duty schedules (Step 3.5). Only the words: the keys are stored in the
  // database. Who builds rosters: APP.permissions.manageDuties. "swaps" is the
  // demo's value for the Settings switch; in the live app it comes from the
  // duty_swaps setting.
  duties: {
    rosters:  { draft: 'Draft', published: 'Published' },
    statuses: { assigned: 'Not confirmed', confirmed: 'Confirmed', swap_requested: 'Swap requested', swapped: 'Swapped' },
    swaps: true,
    maxPeople: 20,      // the most people one position can need (the database allows up to 50)
    pastShown: 10       // past duties listed on My Schedule
  },

  // Volunteer opportunities (Step 4.1). Only the words: the keys are stored in
  // the database. Who lists slots and decides: APP.permissions.manageVolunteers
  // and the event's organiser. "withdraw" and "homeCard" are the demo's values
  // for the two Settings switches; in the live app they come from the
  // volunteer_withdraw and volunteers_home settings.
  volunteers: {
    statuses: { applied: 'Waiting for a decision', accepted: 'Accepted', declined: 'Not accepted', withdrawn: 'Withdrawn' },
    slots:    { open: 'Taking volunteers', closed: 'Closed' },
    withdraw: true,
    homeCard: true,
    homeItems: 3,       // slots shown on the Home card
    maxPeople: 50,      // the most people one slot can need here (the database allows up to 200)
    pastShown: 10,      // past volunteering listed on the Volunteer page
    // Step 4.2: helpers from outside the church. Their name and contact are
    // deleted this many days after the event. The live app uses the
    // external_volunteer_days setting (Settings page); this is the demo value.
    externalDays: 30,
    contactKinds: { phone: "Phone", email: "Email" },
    // Step 4.3: the Volunteers report and its CSV file. Hours served are the
    // slot's planned length for each person present.
    presentEarlyHours: 2,   // outside helpers can be marked present from this long before the slot (the database uses 2)
    csvColumns: ['Slot', 'Session', 'Slot start', 'Slot end', 'Name', 'Kind', 'Attendance', 'Present', 'Hours served']
  },

  // Breakout groups (Step 4.4): groups within a session that run at the same
  // time. Only the words and limits; the database checks the same limits.
  breakouts: {
    how: { chosen: 'Chose this group', assigned: 'Put here by the organiser' },
    modes: { choose: 'Workers choose their group', assign: 'The organiser assigns people' },
    maxPlaces: 1000,
    csvColumn: 'Breakout group'
  },

  // Meal selection (Step 4.5): a fixed list of options per session, chosen
  // until a closing time. No free-text dietary note is collected. Only the
  // words; suggestions are offered when a session has no options yet.
  meals: {
    suggestions: ['Jollof rice and chicken', 'Vegetarian option', 'No meal'],
    noMealHint: 'Mark one option as the “no meal” choice, so the catering list can say how many meals to prepare.'
  },

  // Payments (Step 4.6): recorded, never taken. No card or bank account
  // details are handled. currency is the demo value; the live app reads the
  // church's currency setting (Settings page).
  // Merchandise (Step 4.7): workers only, collected in person; no delivery
  // address is collected. Paying uses the payment record (APP.payments).
  merch: {
    churchShop: 'Church merchandise',
    orderPrefix: 'O-',
    maxQuantity: 10,
    // The reasons the people who run a shop give for cancelling an order
    // (the database accepts exactly these)
    cancelReasons: ['Asked by the worker', 'Not collected', 'Out of stock', 'Entered by mistake'],
    stockHint: 'Each size and the number in stock, separated by commas, for example: S 10, M 15, L 15, XL 8. For an item with no sizes, just the number, for example 40.',
    csvColumns: ['Order', 'Name', 'Department', 'Items', 'Total', 'Paid', 'Status', 'Receipt']
  },

  payments: {
    currency: 'NGN',
    methods: { cash: 'Cash', transfer: 'Bank transfer' },
    kinds: { payment: 'Payment', refund: 'Refund', reversal: 'Reversal' },
    // The reasons a recorder can give for reversing an entry (the database
    // accepts exactly these)
    reasons: ['Entered by mistake', 'Wrong person', 'Wrong amount', 'Wrong method or reference', 'Duplicate entry'],
    maxConcessions: 10,
    receiptPrefix: 'R-',
    csvColumns: ['Name', 'Department', 'Concession', 'Due', 'Paid', 'Outstanding', 'Status']
  },

  // Department resources and SOPs (Step 3.6). Only the words: the keys are
  // stored in the database.
  resources: {
    kinds:     { guide: 'Written guide', link: 'Link' },
    audiences: { all: 'Everyone in the department', leaders: 'Leaders only' },
    changes:   { created: 'Created', edited: 'Edited', archived: 'Archived', restored: 'Brought back' }
  },

  // Department statistics (Step 3.7). How far back attendance is counted,
  // how far ahead duty coverage looks, and the words for each status.
  statistics: {
    months: 6,                // attendance over time: this month and the 5 before (1 to 12)
    monthChoices: [3, 6, 12], // the choices on the page
    dutyDaysAhead: 28,        // duty coverage: rosters in the next 28 days (7 to 90)
    noCategory: 'Not given'   // workers who left the profession category blank
  },

  // Birthdays (Step 3.3). The demo's values for the two Settings switches; in
  // the live app they come from the settings birthday_greetings and
  // birthday_department_notice.
  birthdays: {
    greetings: true,          // a greeting in the app on the worker's birthday
    departmentNotice: true    // a notice to their department on the day
  },

  // Announcements (Step 3.2). How long a new announcement shows unless the
  // poster picks another last day. In the live app this comes from the
  // announcement_days setting (Settings page); this is the demo's value.
  announcements: {
    days: 30,
    maxDays: 365            // the latest last day: a year ahead (the database checks it too)
  },

  // Attendance statuses (Step 2.6). The database works out each status; these
  // are only the words and icons shown. "tone" picks the colour (ok, warn, bad,
  // info, muted); the word is always shown too.
  attendance: {
    statuses: {
      present:              { label: 'Present',          icon: 'check-circle', tone: 'ok' },
      late:                 { label: 'Late',             icon: 'clock',        tone: 'warn' },
      left_early:           { label: 'Left early',       icon: 'arrow-left',   tone: 'warn' },
      excused:              { label: 'Excused',          icon: 'heart',        tone: 'info' },
      absent:               { label: 'Absent',           icon: 'x',            tone: 'bad' },
      pending_verification: { label: 'To be confirmed',  icon: 'help',         tone: 'warn' },
      not_applicable:       { label: 'Not applicable',   icon: 'help',         tone: 'muted' },
      awaiting:             { label: 'Not checked in yet', icon: 'clock',      tone: 'muted' }
    },
    // Counted as attending in the percentage on My Attendance
    attended: ['present', 'late', 'left_early'],
    // Left out of the percentage (not yet known, or didn't apply)
    notCounted: ['pending_verification', 'not_applicable', 'awaiting', 'excused'],
    historyMonths: 12,   // My Attendance shows this far back (the database uses the same)
    leaderDaysBack: 90   // the Attendance page lists sessions from this far back
  },

  // Attendance reports (Step 2.9). Counting uses APP.attendance above, the
  // same rules as My Attendance.
  reports: {
    daysBack: 90,         // the event list starts this many days ago (people can change it, up to a year)
    csvColumns: ['Name', 'Registration no.', 'Department', 'Session', 'Session start', 'Status', 'Checked in', 'Checked out', 'Expected'],
    // "Across events" tab (Step 3.8)
    summary: {
      daysBack: 180,            // the dates start this many days ago (people can change them, up to a year)
      defaultGroup: 'department',
      groups: { worker: 'Worker', department: 'Department', team: 'Team', ministry: 'Ministry', category: 'Event category' },
      none: { department: 'No department', team: 'No team', ministry: 'No ministry' },
      noCategory: 'No category'
    }
  },

  registration: {
    // true = the Workers' Directorate approves each new registration first.
    approvalRequired: true,

    passwordMinLength: 12,
    photoMaxMB: 5,

    titles: ['Mr.', 'Mrs.', 'Ms.', 'Miss', 'Dr.', 'Prof.', 'Bro.', 'Sis.', 'Pastor', 'Rev.', 'Elder', 'Deacon', 'Deaconess'],

    // Each optional form field: 'required', 'optional' or 'hidden'.
    // First name, last name, email, primary department and password are always required.
    fields: {
      title: 'required',
      middleName: 'optional',
      preferredName: 'optional',
      birthday: 'optional',          // month and day only, never the year
      photo: 'optional',
      phone: 'required',
      address: 'optional',
      city: 'optional',
      state: 'optional',
      zip: 'optional',
      country: 'optional',
      secondaryDepartments: 'optional',
      team: 'optional',
      ministries: 'optional',
      professionCategory: 'optional',
      profession: 'optional',
      responsibilities: 'optional'
    },

    // Profession categories (v2.1 plan, decision 7): placeholder list until the
    // church confirms it. Used for skills figures in Reports later.
    professionCategories: [
      'Accounting and finance', 'Administration and office work', 'Agriculture',
      'Arts, design and media', 'Building, engineering and trades', 'Business and sales',
      'Education and training', 'Health care', 'IT and technology', 'Law',
      'Public service', 'Self-employed or trader', 'Student', 'Retired', 'Other'
    ]
  }
};
