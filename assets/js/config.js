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

  // The Help button at the top right of every screen. The questions and answers are in
  // help-topics.js. Under them, how to reach the Directorate: its email and phone show
  // by themselves once filled in above.
  help: {
    title: 'How can we help?',
    search: 'What do you want to do?',
    none: 'We found nothing for that. Try one simple word, like “photo” or “meeting”.',
    contact: 'Still need help? Please speak to the Workers’ Directorate at church.',
    contactReach: 'Still need help? The Workers’ Directorate is happy to hear from you.'   // when an email or phone is set
  },

  // The church's round MS logo, shown beside the app's name. Empty = name only.
  // The phone icon, browser-tab icon and alert icons are the other files in assets/icons.
  logo: {
    white: 'assets/icons/icon-192.png',   // on blue
    blue: 'assets/icons/icon-192.png'     // on light, and on printed reports
  },

  // Times are shown and typed on the clock of the phone or computer being used
  // (30 Dec 2026). churchTimeZone is only for a device that won't say; the
  // database keeps the same value in its settings table as time_zone, for
  // emails to people whose device isn't known yet.
  timeZone: (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'; } catch (e) { return 'America/New_York'; } })(),
  churchTimeZone: 'America/New_York',

  // false = the app looks like the live one everywhere: no demo notices, hints or test tools.
  // true = with the made-up data (?mode=demo), show the "Demo" bar, the "Viewing as"
  // role switcher and the "(demo only)" notes again. The made-up data itself doesn't change.
  // To see another role without the bar: add ?mode=demo&role=directorate to a page address
  // (role keys are in APP.roles below).
  demoMode: false,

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
    // 26 Dec 2026: 'connected' on the live site, for practice with real sign-in
    // (still the test database). Opened as a file, the app always uses the demo.
    mode: 'connected',
    allowModeSwitch: true,
    url: 'https://urzulvifpdinwzbikmts.supabase.co',
    publishableKey: 'sb_publishable_y-yEioOdH4vsc0lLKEGVQQ_jdAucsXG',
    rememberSignIn: true,
    signInPage: 'signin.html',
    welcomePage: 'register.html#welcome', // what someone signed out sees when they open the app: a greeting, then sign in, with Register under it
                                         // (register.html on its own is the data call: "I'm new" / "I'm already a worker here")
    // Emails in connected mode (Step 1.9f), sent through the church's mailbox.
    // Switch on only once the mailbox is set up in Supabase
    // (see supabase/email-setup.md).
    //   invitations  true = Data Call offers "Send by email" (send-invitation);
    //                false = links are copied and sent by hand
    //   approvals    true = approving a registration also emails the person
    //                so they can finish, and emails again when their Worker
    //                ID is released (send-approval);
    //                false = approve only, and tell them yourself
    emails: {
      invitations: false,
      approvals: true    // 30 Dec 2026: mailbox settings saved in Supabase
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
    { key: 'pastor',             label: 'Pastor' },
    { key: 'it_admin',           label: 'IT System Administrator' }
  ],

  // Church-wide access the Directorate gives on Admins and Access. Department access
  // comes from the positions below. What each may do is in permissions (and the database).
  access: {
    directorate:        { name: 'Directorate',        does: 'Super admin: sees and manages everything, and gives access.' },
    pastor:             { name: 'Pastor',             does: 'For the pastor and wife. Sees every worker and all figures, posts announcements and runs events.' },
    attendance_officer: { name: 'Attendance officer', does: 'Checks people in at any meeting and sees the reports.' },
    it_admin:           { name: 'IT administrator',   does: 'Looks after the technical settings. Sees no workers.' }
  },

  // The sections of the menu (More on phones, the side menu on computers), in this order
  navGroups: [
    { key: 'me', label: 'Me' },
    { key: 'serve', label: 'Service' },
    { key: 'connect', label: 'Connect' },
    { key: 'shop', label: 'Shop and payments' },
    { key: 'people', label: 'People' },
    { key: 'plan', label: 'Events and figures' },
    { key: 'admin', label: 'Administration' }
  ],

  nav: [
    // Me
    { key: 'home',          label: 'Home',             icon: 'home',           group: 'me', roles: 'all', href: 'index.html' },
    { key: 'id',            label: 'My Worker ID',     icon: 'id-card',        group: 'me', roles: 'all', href: 'id.html' },
    { key: 'my-attendance', label: 'My Attendance',    icon: 'check-circle',   group: 'me', roles: 'all', href: 'my-attendance.html' },
    { key: 'profile',       label: 'My Profile',       icon: 'user',           group: 'me', roles: 'all', href: 'profile.html' },
    // Everyone: the theme. The church's own settings show to the Directorate and the IT Administrator only (settings.js)
    { key: 'settings',      label: 'Settings',         icon: 'settings',       group: 'me', roles: 'all', href: 'settings.html' },

    // Service
    { key: 'meetings',      label: 'Meetings',         icon: 'calendar-check', group: 'serve', roles: 'all', href: 'meetings.html' },
    { key: 'schedule',      label: 'My Schedule',      icon: 'clipboard',      group: 'serve', roles: 'all', href: 'schedule.html' },
    { key: 'calendar',      label: 'Calendar',         icon: 'calendar',       group: 'serve', roles: 'all', href: 'calendar.html' },
    // Volunteer (Step 4.1): open volunteer slots on events, and the events whose volunteers this person manages
    { key: 'volunteer',     label: 'Volunteer',        icon: 'heart',          group: 'serve', roles: 'all', href: 'volunteer.html' },
    { key: 'resources',     label: 'Resources and SOPs', icon: 'book',         group: 'serve', roles: 'all', href: 'resources.html' },

    // Connect
    // Messages (30 Dec 2026): leaders write to their group or one person (permissions.postAnnouncements); everyone answers
    { key: 'messages',      label: 'Messages',         icon: 'message-circle', group: 'connect', roles: 'all', href: 'messages.html' },
    { key: 'announcements', label: 'Announcements',    icon: 'megaphone',      group: 'connect', roles: 'all', href: 'announcements.html' },
    { key: 'birthdays',     label: 'Birthdays',        icon: 'cake',           group: 'connect', roles: 'all', href: 'birthdays.html' },
    // The people in my own departments: name, photo, team and position only (the database gives nothing else)
    { key: 'colleagues',    label: 'My Colleagues',    icon: 'users',          group: 'connect', roles: ['worker', 'team_leader', 'asst_dept_head', 'dept_head', 'attendance_officer', 'pastor'], href: 'colleagues.html' },
    { key: 'notifications', label: 'Notifications',    icon: 'bell',           group: 'connect', roles: 'all', href: 'notifications.html' },

    // Shop and payments
    // Merchandise (Step 4.7): order church and event merchandise, and the shops this person runs
    { key: 'merchandise',   label: 'Merchandise',      icon: 'shirt',          group: 'shop', roles: 'all', href: 'merchandise.html' },
    // Payments (Step 4.6): a worker's own fees and receipts, and the events whose payments this person records
    { key: 'payments',      label: 'Payments',         icon: 'wallet',         group: 'shop', roles: 'all', href: 'payments.html' },

    // People
    { key: 'directory',   label: "Workers' Directory", icon: 'users',        group: 'people', roles: ['team_leader', 'asst_dept_head', 'dept_head', 'pastor', 'directorate'], href: 'directory.html' },
    { key: 'departments', label: 'Departments',        icon: 'building',     group: 'people', roles: ['asst_dept_head', 'dept_head', 'pastor', 'directorate'], href: 'departments.html' },
    { key: 'ministries',  label: 'Ministries',         icon: 'layers',       group: 'people', roles: ['asst_dept_head', 'dept_head', 'pastor', 'directorate'], href: 'ministries.html' },
    { key: 'teams',       label: 'Teams',              icon: 'network',      group: 'people', roles: ['team_leader', 'asst_dept_head', 'dept_head', 'pastor', 'directorate'], href: 'teams.html' },

    // Events and figures
    { key: 'events',      label: 'Events',             icon: 'ticket',       group: 'plan', roles: ['team_leader', 'dept_head', 'pastor', 'directorate'], href: 'events.html' },
    { key: 'duties',      label: 'Duty rosters',       icon: 'list-checks',  group: 'plan', roles: ['team_leader', 'asst_dept_head', 'dept_head', 'directorate'], href: 'duties.html' },
    // Attendance (Step 2.6): statuses per session; excuse, confirm or mark not applicable. The database decides which sessions and people each sees.
    { key: 'attendance',  label: 'Attendance',         icon: 'check-square', group: 'plan', roles: ['attendance_officer', 'team_leader', 'dept_head', 'directorate'], href: 'attendance.html' },
    { key: 'reports',     label: 'Reports',            icon: 'bar-chart',    group: 'plan', roles: ['attendance_officer', 'dept_head', 'pastor', 'directorate'], href: 'reports.html' },
    { key: 'statistics',  label: 'Statistics',         icon: 'trending-up',  group: 'plan', roles: ['dept_head', 'pastor', 'directorate'], href: 'statistics.html' },

    // Administration
    { key: 'datacall',       label: 'Data Call',      icon: 'send',     group: 'admin', roles: ['directorate'], href: 'datacall.html' },
    { key: 'registrations',  label: 'Registrations to review', icon: 'clipboard', group: 'admin', roles: ['directorate'], href: 'registrations.html' },
    { key: 'duplicates',     label: 'Duplicate Records', icon: 'copy',     group: 'admin', roles: ['directorate'], href: 'duplicates.html' },
    { key: 'administration', label: 'Admin dashboard', icon: 'bar-chart', group: 'admin', roles: ['directorate'], href: 'admin.html' },
    // Who helps to run the app: church-wide access, and each department's leaders
    { key: 'admins',         label: 'Admins and Access', icon: 'shield', group: 'admin', roles: ['directorate'], href: 'admins.html' },
    // Who did what, and when (31 Dec 2026): read from the audit log, the Directorate only
    { key: 'activity',       label: 'Activity History', icon: 'clock', group: 'admin', roles: ['directorate'], href: 'activity.html' }
  ],

  // Phone/tablet bottom bar: these, then "More" for everything else.
  // Notifications is the bell at the top right of every screen (30 Dec 2026).
  mobileNav: ['home', 'meetings', 'schedule', 'profile'],

  // Actions that aren't menu items of their own ('nav' = which menu item to highlight, 'navElse' = the one for people without that item).
  extraModules: [
    // Check In (Step 2.5): people who record attendance. The database decides which events each may record.
    { key: 'checkin',        label: 'Check In',           icon: 'qr-code',  roles: ['attendance_officer', 'team_leader', 'dept_head', 'directorate'], href: 'checkin.html', nav: 'attendance' },
    { key: 'event-register', label: 'Register for Event', icon: 'ticket',   roles: 'all', phase: 3, nav: 'events', navElse: 'meetings' },
    { key: 'my-departments', label: 'My Departments',     icon: 'building', roles: 'all', href: 'profile.html#service', nav: 'profile' },
    { key: 'privacy',        label: 'Privacy notice',     icon: 'lock',     roles: 'all', href: 'privacy.html', nav: 'settings' },   // words: privacy.js
    { key: 'register',       label: 'Register',           icon: 'user',     roles: 'all', href: 'register.html' },
    { key: 'signin',         label: 'Sign in',            icon: 'lock',     roles: 'all', href: 'signin.html' }
  ],

  // Quick-action tiles on Home, in this order. Computers show the first eight: two rows of four.
  quickActions: ['id', 'meetings', 'schedule', 'checkin', 'statistics', 'activity', 'event-register', 'my-departments', 'messages', 'profile', 'birthdays'],

  // Leadership positions in each department, in display order.
  // Still to be confirmed by church leadership (v2.1 plan, decision 6).
  // card = how it reads on the Worker ID.
  positions: [
    { key: 'moc',  label: 'Minister-in-Charge',           card: 'Min-In-Charge' },
    { key: 'hod',  label: 'Head of Department',           card: 'HoD' },
    { key: 'ahod', label: 'Assistant Head of Department', card: 'Asst. HoD' }
  ],
  // On the Worker ID, for everyone who holds none of the positions above
  cardPositions: { teamLead: 'Team Lead', member: 'Member' },

  // Titles a worker can choose when registering, and later on My Profile: [short, in full].
  // The first one is offered first. The database keeps the same list (private.titles).
  titles: {
    Male:   [['Bro.', 'Brother'], ['Dcn.', 'Deacon'], ['Elder', 'Elder'], ['Min.', 'Minister'], ['Evang.', 'Evangelist'], ['Pst.', 'Pastor'], ['Rev.', 'Reverend']],
    Female: [['Sis.', 'Sister'], ['Dcns.', 'Deaconess'], ['Elder', 'Elder'], ['Min.', 'Minister'], ['Evang.', 'Evangelist'], ['Pst.', 'Pastor'], ['Rev.', 'Reverend']]
  },

  // Department abbreviations: used in registration numbers (MSC-MUL-0001)
  abbreviation: { minLength: 2, maxLength: 4 },

  // Who may change what on the Departments, Teams and Ministries screens.
  // 'own' = only their own department. In the live app the database enforces
  // this; here it only decides which buttons the demo shows.
  permissions: {
    // Give and remove access: the Directorate is the super admin (database: roles.manage)
    manageAccess:      ['directorate'],
    manageDepartments: ['directorate'],
    // A Head of Department (that position only) chooses their own assistant, on the worker's page
    chooseAssistant:   { dept_head: 'own' },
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
    viewWorkers:   { directorate: 'all', pastor: 'all', dept_head: 'dept', asst_dept_head: 'dept', team_leader: 'team' },
    // Everyone else in the church: name, photo, department, team and position only
    // (the database action look_up_workers gives the same people the same few details).
    lookUpWorkers: ['dept_head'],
    // Phone and email. Assistant heads only if the department head delegates it:
    // add asst_dept_head: 'dept' here to allow it.
    viewContact:   { directorate: 'all', pastor: 'all', dept_head: 'dept', team_leader: 'team' },
    // Home address, birthday and privacy choices: the Directorate only.
    viewPrivate:   ['directorate'],
    // Change a worker's status (on leave, suspended, former…): the Directorate only.
    changeStatus:  { directorate: 'all' },
    setFormer:     ['directorate'],

    // Events and meetings (Step 2.1). 'all' = any event, including church-wide;
    // 'dept' = their own department's events and its teams' events;
    // 'team' = their own team's events. The database applies the same rule.
    manageEvents:          { directorate: 'all', pastor: 'all', dept_head: 'dept', team_leader: 'team' },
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
    postAnnouncements:       { directorate: 'all', pastor: 'all', dept_head: 'dept', asst_dept_head: 'dept', team_leader: 'team' },
    // Duty rosters (Step 3.5): build rosters and approve swaps for their own
    // group, with the same reach words. The database applies the same rule
    // (permission duties.manage).
    manageDuties:            { directorate: 'all', dept_head: 'dept', asst_dept_head: 'dept', team_leader: 'team' },
    // Volunteer slots on events (Step 4.1): the same reach as managing events.
    // The worker named as an event's organiser also manages its volunteers.
    // The database applies the same rule (permission volunteers.manage).
    manageVolunteers:        { directorate: 'all', pastor: 'all', dept_head: 'dept', team_leader: 'team' },
    // Breakout groups on events (Step 4.4): the same reach as managing events,
    // plus the event's organiser. The database applies the same rule
    // (permission breakouts.manage).
    manageBreakouts:         { directorate: 'all', pastor: 'all', dept_head: 'dept', team_leader: 'team' },
    // Meal options and the catering list (Step 4.5): the same reach as
    // managing events, plus the event's organiser. The database applies the
    // same rule (permission meals.manage).
    manageMeals:             { directorate: 'all', pastor: 'all', dept_head: 'dept', team_leader: 'team' },
    // Payments (Step 4.6): who records payments for every event (the event's
    // organiser also records for their own event), and who sees every
    // event's payments. The database applies the same rules (permissions
    // payments.record and payments.view_all).
    recordPayments:          { directorate: 'all' },
    viewAllPayments:         { directorate: 'all' },
    // Merchandise (Step 4.7): who runs every shop (church, department, event),
    // and who runs only their own department's shop. Nobody else can add or
    // sell anything. The database applies the same rules (permissions
    // merchandise.manage and merchandise.sell).
    manageMerchandise:       { directorate: 'all' },
    sellMerchandise:         { dept_head: 'dept' },
    // Reads and removes birthday wishes (permission birthdays.moderate)
    manageBirthdays:         { directorate: 'all' },
    // Department resources and SOPs (Step 3.6): who writes and archives them,
    // and who also reads the items marked "leaders only" ('team' = a team in
    // that department). Members read the rest. The database applies the same
    // rules (permissions resources.manage and resources.read_leaders).
    manageResources:         { directorate: 'all', dept_head: 'dept', asst_dept_head: 'dept' },
    readLeaderResources:     { directorate: 'all', pastor: 'all', dept_head: 'dept', asst_dept_head: 'dept', team_leader: 'team' },
    // Department statistics (Step 3.7): 'all' = any department and the whole
    // church, 'dept' = their own department. Keep the Statistics menu item's
    // roles the same. The database applies the same rule (analytics.view).
    viewStatistics:          { directorate: 'all', pastor: 'all', dept_head: 'dept' },
    // Reports across events (Step 3.8): 'all' = every worker, 'dept' = members
    // of their department. The database applies the same rule (reports.view_all
    // and attendance.view_reports).
    reportAcrossEvents:      { directorate: 'all', pastor: 'all', attendance_officer: 'all', dept_head: 'dept' },
    // Who may view any event's attendance figures (permission
    // attendance.view_reports), read-only: an event's Volunteers report
    // (Step 4.3) and its breakout group lists (Step 4.4). The event's managers
    // and the people who record its attendance see them too; for outside
    // volunteers, only they see names and mark people present.
    viewAttendanceReports:   { directorate: 'all', pastor: 'all', dept_head: 'all' }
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

  // Data Call: the worker's code that registration asks for (datacall.html, register.html)
  dataCall: {
    invitationExpiryDays: 14,      // v2.1 plan, decision 4
    workerCodeDays: 30,            // how long a worker's code lasts (also "days" in create_worker_code, in the database)
    workerCodeWarnDays: 5,         // the countdown turns red this many days before the end
    // The older way, a list of names with a personal link for each (26 Dec 2026:
    // replaced by one worker's code). true shows those screens again.
    personalLinks: false,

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
  // The Directorate's picture until they add their own (My Profile, Change photo)
  officePhoto: 'assets/images/people/directorate.webp',

  // The pictures behind Home's blue card (assets/images/hero-<name>.webp), and the part to
  // keep in view. Another one shows each time (home.js).
  heroPictures: [
    ['praise', '50% 28%'],     // the praise team in red
    ['altar', '50% 30%'],      // the church and altar, from the seats
    ['singers', '50% 40%'],    // the choir singing
    ['prayer', '50% 25%'],     // a man praying
    ['worship', '50% 25%'],    // singing with the whole heart
    ['word', '50% 35%'],       // around an open Bible
    ['hands', '50% 45%'],      // hands joined together
    ['outreach', '50% 30%'],   // packing food for others
    ['youth', '50% 45%']       // young workers on the stage
  ],

  notifications: {
    show: 50,                // how many of the latest notifications the page lists
    kinds: {
      invitation:   { label: 'Invitation',   icon: 'calendar',       choice: 'When I’m invited to a meeting or event' },
      reschedule:   { label: 'New time',     icon: 'clock',          choice: 'When the time of an event I’m invited to changes' },
      cancellation: { label: 'Cancelled',    icon: 'x',              choice: 'When an event I’m invited to is cancelled' },
      reminder:     { label: 'Reminder',     icon: 'bell',           choice: 'A reminder before it starts, and when check-in opens' },
      checkin:      { label: 'Check-in',     icon: 'map-pin' },       // follows the reminder choice, never emailed
      announcement: { label: 'Announcement', icon: 'megaphone',      choice: 'When there’s a new announcement for me' },
      // Messages, and answers to my comments or announcements ('office': an office account gets this choice too)
      message:      { label: 'Message',      icon: 'message-circle', choice: 'When someone messages me, tags me, or answers my post or comment', officeToo: true },
      // One choice covers both birthday kinds (the notice has no choice of its own)
      birthday:        { label: 'Birthday',  icon: 'cake',           choice: 'Birthday greetings, and birthdays in my department' },
      birthday_notice: { label: 'Birthday',  icon: 'cake' },
      action_item:  { label: 'Action item',  icon: 'check-square',   choice: 'When I’m given an action item from a meeting' },
      duty:         { label: 'Duty',         icon: 'list-checks',    choice: 'When I’m put on duty, or a swap is decided' },
      volunteer:    { label: 'Volunteer',    icon: 'heart',          choice: 'When a volunteer application of mine is decided, or someone applies for a slot I organize' },
      // The choice shows only for people who review registrations. A worker is always told
      // when their own Worker ID is ready.
      registration: { label: 'Registration', icon: 'id-card', choice: 'When someone registers, finishes their details or sends a new photo', office: true }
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
    currency: 'USD',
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
    monthChoices: [3, 6, 12], // "The last … months" on the page, beside this year and last year (up to 24)
    dutyDaysAhead: 28,        // duty coverage: rosters in the next 28 days (7 to 90)
    noCategory: 'Not given'   // workers who left the profession category blank
  },

  // Birthdays (Step 3.3). The demo's values for the two Settings switches; in
  // the live app they come from the settings birthday_greetings and
  // birthday_department_notice.
  birthdays: {
    greetings: true,          // a greeting in the app on the worker's birthday
    departmentNotice: true,   // a notice to everyone on the day (email: their department only)
    // One-tap wishes under a birthday
    quick: ['Happy birthday! 🎂', 'God bless your new age! 🙏', 'Long life and prosperity! 🎉']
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
    // How long unfinished answers stay on the person's own device, so nothing is
    // typed twice. The password is never kept.
    keepAnswersDays: 30,

    // Profession categories (v2.1 plan, decision 7): placeholder list until the
    // church confirms it. Used for skills figures in Reports later.
    professionCategories: [
      'Accounting and finance', 'Administration and office work', 'Agriculture',
      'Arts, design and media', 'Building, engineering and trades', 'Business and sales',
      'Education and training', 'Health care', 'IT and technology', 'Law',
      'Public service', 'Self-employed or trader', 'Student', 'Retired', 'Other'
    ]
  },

  // "Use as an app" (Step 5.1, assets/js/install.js). Shown on Home until the
  // worker installs or dismisses it, and always on My Profile. Installing
  // works only from the app's https address, not from a file on this computer.
  // The app's name and colours for the phone are in manifest.webmanifest.
  install: {
    title: 'Use MSC Workforce as an app',
    lead: 'Add it to your phone’s home screen to open it in one tap, full screen, like any other app.',
    // true = on a phone or tablet, Home opens only in the installed app (the last
    // page of registration shows how). Computers may carry on in the browser.
    required: true,
    button: 'Install the app',
    iosSteps: [
      'Tap the Share button {share} at the bottom (or top) of the screen.',
      'Scroll down and tap “Add to Home Screen”, then “Add”.'
    ],
    // Android browsers that don't let a page show the button: the steps for the
    // browser the person is using. {menu} becomes the ⋮ sign
    androidSteps: {
      opera:   ['Open Opera’s menu: {menu}', 'Tap “Add to…”, then “Home screen”.', 'Tap “Add”.'],
      samsung: ['Tap the menu ☰ at the bottom of the screen.', 'Tap “Add page to” (or “Add to”), then “Home screen”.', 'Tap “Add”.'],
      firefox: ['Tap Firefox’s menu: {menu}', 'Tap “Install” or “Add to Home screen”.', 'Tap “Add”.'],
      inside:  ['This page is open inside another app, such as WhatsApp or Facebook.', 'Tap the menu {menu} at the top, then “Open in browser”.', 'The page opens there. Then add it to your home screen.'],
      other:   ['Open your browser’s menu: {menu}', 'Tap “Install app” or “Add to Home screen”.', 'Tap “Add”.']
    },
    // Some browsers open the icon as an ordinary page, so the app can't tell it was added: they say so themselves
    added: 'I’ve added it',
    afterwards: 'Then open MSC Workforce from your home screen and sign in with your email and password. Already installed? Just open it from there.',
    installed: 'You’re using the installed app.',
    otherBrowser: 'To install it, open the app in Chrome or Edge on this computer, then use “Install app”.',
    localFile: 'Installing works once the app is opened from its web address. It isn’t available when the app is opened as a file on this computer.',
    dismiss: 'Not now',
    done: 'Installed. You’ll find MSC Workforce on your home screen.'
  },

  // United States address (registration). homeState is chosen to begin with; cities are suggested from assets/data/cities (US Census Bureau)
  homeState: 'MD',
  usStates: 'AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|PR Puerto Rico|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming'
    .split('|').map(function (s) { return [s.slice(0, 2), s.slice(3)]; }),

  // Offline (Step 5.2: sw.js, assets/js/offline.js and data.js). Without a
  // signal the app still opens. In connected mode it shows the worker's own
  // Worker ID and My Schedule as last loaded on this device; nothing else
  // about anyone is kept. Saved copies are removed on sign-out.
  offline: {
    banner: 'You’re offline. You can look around, but changes are turned off until you’re back online.',
    bannerDemo: 'You’re offline. The demo still works, and as always nothing is saved.',
    saved: 'You’re offline. Showing your {page} as it was saved on {when}.',
    blocked: 'You’re offline, so this can’t be done now. Try again when you’re back online.',
    noCopy: 'You’re offline, and this page needs a connection.',
    copies: { id: 'Worker ID', schedule: 'Schedule' },
    tryAgain: 'Try again'
  },

  // Location check-in (Step 5.3: assets/js/location.js). Off for every event
  // unless its organiser switches it on. Only workers who chose "Allow
  // location check-in" see it. The phone's position is asked once per tap
  // and never kept: the database keeps only the distance, rounded to 10 m.
  // The database has the same limits (radius 50 to 1,000 m; accuracy 500 m).
  location: {
    radiusDefault: 150, radiusMin: 50, radiusMax: 1000,
    maxAccuracy: 500,          // metres: a vaguer position is refused
    waitSeconds: 20,           // how long to wait for the phone's position
    title: 'Check-in is open',
    button: 'Check in',
    outButton: 'Check out',
    checkedIn: 'Checked in at {time}',
    checkedOut: 'Checked out at {time}',
    // The big pop-up on Home ({name}: Sis Adaeze)
    askAgain: 10,              // minutes before it opens by itself again after "Not yet"
    popIn: '{name}, are you at the event?',
    popOut: '{name}, are you leaving?',
    lineSoon: 'Starts in {left}',
    lineNow: 'Starting now',
    lineLate: 'Started {min} min ago',
    lineIn: 'Checked in at {time}',
    lineEnded: 'Checked in at {time}',
    findingShort: 'Looking…',
    timeIn: 'Your time here',
    askLeave: 'Are you sure you want to check out?',
    leaveYes: 'Yes, check out',
    askAllow: 'When you tap, we look at your location once, to see you’re at church.',
    notNow: 'Not yet',
    stay: 'No, I’m staying',
    close: 'Done',
    showId: 'Show my Worker ID instead',
    done: 'Welcome! You’re checked in.',
    doneOut: 'Thank you for serving!',
    // The church building, filled in when an event turns location check-in on
    church: { lat: 39.14485, lng: -77.17311 },
    already: 'You were already checked in.',
    notOptedIn: 'Location check-in is turned off in your privacy choices. Turn it on in My Profile, or show your Worker ID QR code instead.',
    noGeo: 'This device or browser can’t share its position here. Show your Worker ID QR code instead.',
    denied: 'Your phone didn’t share its position. Allow location for this app in your browser settings, or show your Worker ID QR code.',
    timeout: 'Your phone took too long to find its position. Try again, or show your Worker ID QR code.',
    unavailable: 'Your phone couldn’t find its position. Try again, or show your Worker ID QR code.',
    // My Profile: turning the choice on or off
    turnOnTitle: 'Allow location check-in',
    turnOnText: 'At meetings that use it, tap “Check in” when you arrive. We look at your phone’s position once and keep only the distance.',
    turnOffTitle: 'Stop location check-in',
    turnOffText: 'You can still check in with your Worker ID QR code, and turn this back on at any time.',
    // Events page
    settingTitle: 'Location check-in',
    settingDesc: 'People tap Check in on their own phone. It works only when they’re at the venue.',
    venueLabel: 'Venue position',
    venueHint: 'This is the church. Somewhere else? Stand there and tap “Use my current position”.',
    useHere: 'Use my current position',
    radiusLabel: 'Check-in distance',
    radiusHint: 'How close to the venue point people must be, from 50 to 1,000 meters. Allow for the size of the building and parking lot.'
  },

  // Alerts on this device (Step 5.4: assets/js/push.js, sw.js). Web Push
  // through the browsers' own free push services. Alerts carry what the
  // notification centre already says (its title, short text and page).
  // Sending is switched on in the database (setting push_enabled), not here.
  // publicKey is the PUBLIC half of the signing pair; the private half is a
  // Supabase secret and never goes in the app's files.
  push: {
    publicKey: 'BOw2rDRkuXAI_rncorkv9-eUSVRq7-8G7vDbEBtsqn6_lZYMipltGqxvCNTc5IDV2dk5gBMmVdwbK30LFkn1CNA',
    ask: { title: 'Turn on alerts', text: 'Know at once when someone writes to you.', yes: 'Turn on', later: 'Not now' },   // on Home, until it's answered
    title: 'Alerts on this device',
    lead: 'Get a phone or computer alert when a new notification arrives, such as an invitation, a changed time or a reminder. It tells you what the notification says, and tapping it opens the right page.',
    turnOn: 'Turn on alerts',
    turnOff: 'Turn off alerts',
    test: 'Send a test alert',
    on: 'Alerts are on for this device.',
    off: 'Alerts are off for this device.',
    notYet: 'The church hasn’t started sending alerts yet. Your choice is saved, and alerts will arrive once it does.',
    asking: 'Your browser will ask whether to allow notifications…',
    turnedOn: 'Alerts turned on for this device.',
    turnedOff: 'Alerts turned off for this device.',
    testSent: 'Test alert sent. It should arrive in a few seconds.',
    blocked: 'Notifications are blocked for this app in your browser settings. Allow them there, then come back and turn alerts on.',
    unsupported: 'This browser can’t show alerts. Notifications still appear here in the app.',
    localFile: 'Alerts work only when the app is opened from its web address, not as a file on this computer.',
    iosInstall: 'On iPhone and iPad, alerts work once the app is on your Home Screen. Add it first, then open it from there and turn alerts on.',
    iosInstallLink: 'How to add it',
    privacy: 'Alerts travel through your browser maker’s free push service (Google, Apple or Mozilla), encrypted so it can’t read them. Turning alerts off, or signing out, stops them on this device.',
    demo: 'Demo: nothing is sent and your browser isn’t asked. The switch only shows how it works.'
  },

  // Share on WhatsApp (Step 5.5: assets/js/share.js). Opens WhatsApp with the
  // message ready; the person picks the chat and sends it themselves. Keep
  // messages free of personal details: they pass through WhatsApp.
  // Placeholders: {church}, {title}, {when}, {place}, {text}, {event},
  // {link}, {expires}, {code}.
  share: {
    appUrl: 'https://akorsoftdesigns.github.io/msc-workforce/',  // used for links when the app is opened as a file
    button: 'Share on WhatsApp',
    opens: 'opens WhatsApp',
    messages: {
      event: '*{title}*\n{when}\n{place}\n\nDetails, and to reply, in the MSC Workforce app:\n{link}',
      announcement: '*{title}*\n{text}\n\nRead it in the MSC Workforce app:\n{link}',
      volunteer: '*Volunteers needed: {title}*\n{event}, {when}\n\nOffer to help in the MSC Workforce app:\n{link}',
      invitation: 'Hello! You’re invited to register as a worker at {church}. This link is just for you: it works once and expires on {expires}.\n{link}',
      registration: 'Hello! Please register as a worker at {church}:\n{link}\n\nYour workforce code: *{code}*'
    }
  }
};
