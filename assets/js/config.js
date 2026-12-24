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
  // The screens still use the demo data until Step 1.9e connects them.
  connection: {
    url: 'https://urzulvifpdinwzbikmts.supabase.co',
    publishableKey: 'sb_publishable_y-yEioOdH4vsc0lLKEGVQQ_jdAucsXG',
    rememberSignIn: true,
    signInPage: 'signin.html'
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
    { key: 'meetings',      label: 'Meetings',         icon: 'calendar-check', group: 'workspace', roles: 'all', phase: 2 },
    { key: 'schedule',      label: 'My Schedule',      icon: 'clipboard',      group: 'workspace', roles: 'all', phase: 3 },
    { key: 'calendar',      label: 'Calendar',         icon: 'calendar',       group: 'workspace', roles: 'all', phase: 2 },
    { key: 'events',        label: 'Events',           icon: 'ticket',         group: 'workspace', roles: 'all', phase: 3 },
    { key: 'announcements', label: 'Announcements',    icon: 'megaphone',      group: 'workspace', roles: 'all', phase: 3 },
    { key: 'birthdays',     label: 'Birthdays',        icon: 'cake',           group: 'workspace', roles: 'all', phase: 3 },
    { key: 'notifications', label: 'Notifications',    icon: 'bell',           group: 'workspace', roles: 'all', phase: 2 },
    { key: 'profile',       label: 'My Profile',       icon: 'user',           group: 'workspace', roles: 'all', href: 'profile.html' },

    // Leadership — department, team and attendance roles
    { key: 'directory',   label: "Workers' Directory", icon: 'users',        group: 'leadership', groupFor: { directorate: 'admin' }, roles: ['team_leader', 'asst_dept_head', 'dept_head', 'directorate'], href: 'directory.html' },
    { key: 'departments', label: 'Departments',        icon: 'building',     group: 'leadership', roles: ['asst_dept_head', 'dept_head', 'directorate'], href: 'departments.html' },
    { key: 'ministries',  label: 'Ministries',         icon: 'layers',       group: 'leadership', roles: ['asst_dept_head', 'dept_head', 'directorate'], href: 'ministries.html' },
    { key: 'teams',       label: 'Teams',              icon: 'network',      group: 'leadership', roles: ['team_leader', 'asst_dept_head', 'dept_head', 'directorate'], href: 'teams.html' },
    { key: 'attendance',  label: 'Attendance',         icon: 'check-square', group: 'leadership', roles: ['attendance_officer', 'team_leader', 'asst_dept_head', 'dept_head', 'directorate'], phase: 2 },
    { key: 'reports',     label: 'Reports',            icon: 'bar-chart',    group: 'leadership', roles: ['dept_head', 'directorate'], phase: 2 },

    // Administration — Workers' Directorate and IT
    { key: 'datacall',       label: 'Data Call',      icon: 'send',     group: 'admin', roles: ['directorate'], href: 'datacall.html' },
    { key: 'registrations',  label: 'Registrations to review', icon: 'clipboard', group: 'admin', roles: ['directorate'], href: 'registrations.html' },
    { key: 'duplicates',     label: 'Duplicate Records', icon: 'copy',     group: 'admin', roles: ['directorate'], href: 'duplicates.html' },
    { key: 'administration', label: 'Admin dashboard', icon: 'bar-chart', group: 'admin', roles: ['directorate'], href: 'admin.html' },
    { key: 'settings',       label: 'Settings',       icon: 'settings', group: 'admin', roles: ['directorate', 'it_admin'], phase: 1, step: '1.7' }
  ],

  // Phone/tablet bottom bar: these four, then "More" for everything else.
  mobileNav: ['home', 'meetings', 'schedule', 'notifications'],

  // Actions that aren't menu items of their own ('nav' = which menu item to highlight).
  extraModules: [
    { key: 'checkin',        label: 'Check In',           icon: 'qr-code',  roles: 'all', phase: 2, nav: 'attendance' },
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
    setFormer:     ['directorate']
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
