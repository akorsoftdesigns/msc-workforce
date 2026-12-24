/* ==========================================================================
   MSC Workforce — DEMO DATA (fictional people only)
   Used while the screens are built locally. It is replaced by the real
   database later. Never put real workers' details in this file.
   ========================================================================== */
window.DEMO = {
  defaultRole: 'worker',

  // The signed-in worker (fictional). Shown on Home, My Worker ID and My Profile.
  currentWorker: {
    id: 'w01',
    registration: 'approved',
    title: 'Sis.',
    firstName: 'Grace',
    middleName: '',
    lastName: 'Okafor',
    preferredName: 'Grace',
    birthMonth: 3,                 // month and day only, never the year
    birthDay: 14,
    photo: '',                     // empty = show initials instead of a photo

    email: 'grace.okafor@example.org',
    phone: '0800 000 0001',
    address: '12 Example Street',
    city: 'Sample Town',
    state: '',
    zip: '',
    country: 'Nigeria',

    regNo: 'MSC-MNC-0001',
    status: 'active',              // 'active', 'pending' or 'suspended'
    approvedOn: '2026-12-15',
    departmentId: 'mnc',
    department: 'Media and Communication',
    team: 'Audiovisual Team',
    secondaryDepartments: ['cho'],
    ministries: ['Women’s Fellowship'],
    profession: 'Graphic designer',
    responsibilities: 'Camera operator at Sunday services',

    consents: { processing: true, birthday: true, photo: true, email: true, location: false },

    // Random code held by the ID's QR code. It contains no personal details;
    // in the live app it is made by the database and can be cancelled.
    idToken: 'demo-7Kq2xP9mVt4Lw8Rz'
  },

  unreadNotifications: 3,

  // Shown on Home and My Worker ID with ?status=info (registration waiting for
  // more information from the worker)
  infoRequestExample: 'Please tell us which team you serve in at Media and Communication.',

  // Demo department list (the real list and abbreviations are still to be supplied).
  //   leaders: worker id per position key in APP.positions (null = vacant)
  //   teams:   leaderId = the worker who leads the team (null = no leader yet)
  departments: [
    { id: 'mnc', name: 'Media and Communication', abbr: 'MNC', active: true,
      leaders: { moc: 'w03', hod: 'w02', ahod: null },
      teams: [
        { id: 'mnc-av',  name: 'Audiovisual Team',    active: true, leaderId: 'w02' },
        { id: 'mnc-sm',  name: 'Social Media Team',   active: true, leaderId: 'w04' },
        { id: 'mnc-inn', name: 'INN Production Team', active: true, leaderId: 'w06' },
        { id: 'mnc-ph',  name: 'Photography Team',    active: true, leaderId: 'w05' },
        { id: 'mnc-pr',  name: 'Media Prints Team',   active: true, leaderId: null }
      ] },
    { id: 'cho', name: 'Choir', abbr: 'CHO', active: true,
      leaders: { moc: 'w09', hod: 'w08', ahod: null },
      teams: [
        { id: 'cho-sop', name: 'Sopranos',         active: true, leaderId: 'w08' },
        { id: 'cho-alt', name: 'Altos',            active: true, leaderId: 'w10' },
        { id: 'cho-ten', name: 'Tenors',           active: true, leaderId: 'w11' },
        { id: 'cho-ins', name: 'Instrumentalists', active: true, leaderId: 'w12' }
      ] },
    { id: 'ush', name: 'Ushering', abbr: 'USH', active: true,
      leaders: { moc: null, hod: 'w14', ahod: 'w15' },
      teams: [
        { id: 'ush-main', name: 'Main Hall',             active: true, leaderId: 'w14' },
        { id: 'ush-over', name: 'Overflow and Car Park', active: true, leaderId: 'w15' }
      ] },
    { id: 'pro', name: 'Protocol', abbr: 'PRO', active: true,
      leaders: { moc: null, hod: 'w18', ahod: null },
      teams: [] },
    { id: 'chm', name: 'Children’s Church', abbr: 'CHM', active: true,
      leaders: { moc: 'w20', hod: null, ahod: null },
      teams: [
        { id: 'chm-nur', name: 'Nursery', active: true, leaderId: 'w21' },
        { id: 'chm-jun', name: 'Juniors', active: true, leaderId: null },
        { id: 'chm-tee', name: 'Teens',   active: true, leaderId: 'w22' }
      ] },
    { id: 'drm', name: 'Drama', abbr: 'DRM', active: false,
      leaders: { moc: null, hod: null, ahod: null },
      teams: [] }
  ],

  ministries: [
    { id: 'men',   name: 'Men’s Fellowship',        active: true },
    { id: 'women', name: 'Women’s Fellowship',      active: true },
    { id: 'youth', name: 'Youth Ministry',          active: true },
    { id: 'pray',  name: 'Prayer Ministry',         active: true },
    { id: 'out',   name: 'Outreach and Evangelism', active: true },
    { id: 'sanc',  name: 'Sanctuary Keepers',       active: false }
  ],

  // Other fictional workers (the signed-in worker above is 'w01').
  //   registration: 'approved' or 'pending' · status: 'active', 'on_leave',
  //   'suspended', 'inactive' or 'former' · team and ministries use names.
  // Only approved + active workers count in official figures (see workforce.js).
  workers: [
    { id: 'w02', title: 'Bro.',     firstName: 'Daniel',  lastName: 'Adeyemi', departmentId: 'mnc', team: 'Audiovisual Team',    secondaryDepartments: [],      ministries: ['Men’s Fellowship'],   registration: 'approved', status: 'active', regNo: 'MSC-MNC-0002' },
    { id: 'w03', title: 'Rev.',     firstName: 'Samuel',  lastName: 'Bello',   departmentId: 'mnc', team: '',                    secondaryDepartments: [],      ministries: ['Prayer Ministry'],     registration: 'approved', status: 'active', regNo: 'MSC-MNC-0003' },
    { id: 'w04', title: 'Sis.',     firstName: 'Ruth',    lastName: 'Eze',     departmentId: 'mnc', team: 'Social Media Team',   secondaryDepartments: [],      ministries: ['Youth Ministry'],      registration: 'approved', status: 'active', regNo: 'MSC-MNC-0004' },
    { id: 'w05', title: 'Bro.',     firstName: 'Tobi',    lastName: 'Lawal',   phone: '0800 000 0005',   departmentId: 'mnc', team: 'Photography Team',    secondaryDepartments: ['ush'], ministries: ['Youth Ministry'],      registration: 'approved', status: 'active', regNo: 'MSC-MNC-0005' },
    { id: 'w06', title: 'Sis.',     firstName: 'Chika',   lastName: 'Nwosu',   departmentId: 'mnc', team: 'INN Production Team', secondaryDepartments: [],      ministries: [],                      registration: 'approved', status: 'active', regNo: 'MSC-MNC-0006' },
    { id: 'w07', title: 'Bro.',     firstName: 'Peter',   lastName: 'Okon',    email: 'peter.okon@example.org', phone: '0800 000 0207', birthMonth: 7, birthDay: 22,    departmentId: 'mnc', team: 'Media Prints Team',   secondaryDepartments: [],      ministries: [],                      registration: 'pending',  status: 'active' },
    { id: 'w08', title: 'Sis.',     firstName: 'Esther',  lastName: 'Ojo',     departmentId: 'cho', team: 'Sopranos',            secondaryDepartments: [],      ministries: ['Women’s Fellowship'],  registration: 'approved', status: 'active', regNo: 'MSC-CHO-0001' },
    { id: 'w09', title: 'Pastor',   firstName: 'John',    lastName: 'Danjuma', departmentId: 'cho', team: '',                    secondaryDepartments: [],      ministries: ['Men’s Fellowship'],    registration: 'approved', status: 'active', regNo: 'MSC-CHO-0002' },
    { id: 'w10', title: 'Sis.',     firstName: 'Mary',    lastName: 'Akpan',   birthMonth: 6, birthDay: 2,   departmentId: 'cho', team: 'Altos',               secondaryDepartments: [],      ministries: [],                      registration: 'approved', status: 'active', regNo: 'MSC-CHO-0003' },
    { id: 'w11', title: 'Bro.',     firstName: 'Joseph',  lastName: 'Udo',     departmentId: 'cho', team: 'Tenors',              secondaryDepartments: ['mnc'], ministries: ['Men’s Fellowship'],    registration: 'approved', status: 'active', regNo: 'MSC-CHO-0004' },
    { id: 'w12', title: 'Bro.',     firstName: 'Blessing', lastName: 'Ade',    departmentId: 'cho', team: 'Instrumentalists',    secondaryDepartments: [],      ministries: ['Youth Ministry'],      registration: 'approved', status: 'active', regNo: 'MSC-CHO-0005' },
    { id: 'w13', title: 'Sis.',     firstName: 'Faith',   lastName: 'Musa',    departmentId: 'cho', team: 'Altos',               secondaryDepartments: [],      ministries: [],                      registration: 'approved', status: 'on_leave', regNo: 'MSC-CHO-0006' },
    { id: 'w14', title: 'Bro.',     firstName: 'Michael', lastName: 'Obi',     departmentId: 'ush', team: 'Main Hall',           secondaryDepartments: [],      ministries: ['Outreach and Evangelism'], registration: 'approved', status: 'active', regNo: 'MSC-USH-0001' },
    { id: 'w15', title: 'Sis.',     firstName: 'Ifeoma',  lastName: 'Chukwu',  departmentId: 'ush', team: 'Overflow and Car Park', secondaryDepartments: [],    ministries: ['Women’s Fellowship'],  registration: 'approved', status: 'active', regNo: 'MSC-USH-0002' },
    { id: 'w16', title: 'Bro.',     firstName: 'Samuel',  lastName: 'Ayo',     departmentId: 'ush', team: 'Main Hall',           secondaryDepartments: [],      ministries: [],                      registration: 'approved', status: 'active', regNo: 'MSC-USH-0003' },
    { id: 'w17', title: 'Sis.',     firstName: 'Hannah',  lastName: 'Ibe',     departmentId: 'ush', team: 'Main Hall',           secondaryDepartments: [],      ministries: [],                      registration: 'approved', status: 'suspended', regNo: 'MSC-USH-0004' },
    { id: 'w18', title: 'Deacon',   firstName: 'Paul',    lastName: 'Etim',    departmentId: 'pro', team: '',                    secondaryDepartments: [],      ministries: ['Men’s Fellowship'],    registration: 'approved', status: 'active', regNo: 'MSC-PRO-0001' },
    { id: 'w19', title: 'Sis.',     firstName: 'Sarah',   lastName: 'Okeke',   departmentId: 'pro', team: '',                    secondaryDepartments: ['cho'], ministries: ['Prayer Ministry'],     registration: 'approved', status: 'active', regNo: 'MSC-PRO-0002' },
    { id: 'w20', title: 'Deaconess', firstName: 'Ngozi',  lastName: 'Uche',    departmentId: 'chm', team: '',                    secondaryDepartments: [],      ministries: ['Women’s Fellowship'],  registration: 'approved', status: 'active', regNo: 'MSC-CHM-0001' },
    { id: 'w21', title: 'Sis.',     firstName: 'Adaeze',  lastName: 'Nnamdi',  departmentId: 'chm', team: 'Nursery',             secondaryDepartments: [],      ministries: [],                      registration: 'approved', status: 'active', regNo: 'MSC-CHM-0002' },
    { id: 'w22', title: 'Bro.',     firstName: 'David',   lastName: 'Garba',   departmentId: 'chm', team: 'Teens',               secondaryDepartments: ['mnc'], ministries: ['Youth Ministry'],      registration: 'approved', status: 'active', regNo: 'MSC-CHM-0003' },
    // w23 is the record behind a possible duplicate registration (Emmanuel Ikechukwu Akor).
    // w24 and w25 are one person registered twice before the Data Call: try "merge".
    { id: 'w23', title: 'Bro.',     firstName: 'Emmanuel', lastName: 'Akor',   email: 'emmanuel.akor@example.org', phone: '0800 000 0123', birthMonth: 9, birthDay: 5, departmentId: 'ush', team: 'Main Hall', secondaryDepartments: [], ministries: ['Men’s Fellowship'], registration: 'approved', status: 'active', regNo: 'MSC-USH-0005', approvedOn: '2026-12-01' },
    { id: 'w24', title: 'Bro.',     firstName: 'Emeka',   lastName: 'Nwosu',   email: 'emeka.nwosu@example.org', phone: '0800 000 0124', birthMonth: 2, birthDay: 11, departmentId: 'pro', team: '', secondaryDepartments: [], ministries: ['Men’s Fellowship'], registration: 'approved', status: 'active', regNo: 'MSC-PRO-0003', approvedOn: '2026-12-02' },
    { id: 'w25', title: 'Bro.',     firstName: 'Emeka',   middleName: 'C.', lastName: 'Nwosu', email: 'e.nwosu@example.org', phone: '+234 800 000 0124', birthMonth: 2, birthDay: 11, departmentId: 'ush', team: 'Overflow and Car Park', secondaryDepartments: [], ministries: ['Outreach and Evangelism'], registration: 'approved', status: 'active', regNo: 'MSC-USH-0006', approvedOn: '2026-12-09' }
  ],

  // Emails and phone numbers that are "already registered": try one on the
  // registration form to see the "You may already be registered" message.
  existingEmails: ['grace.okafor@example.org'],
  existingPhones: ['0800 000 0001'],

  /* ---- Data Call (fictional) ---------------------------------------------
     Dates are written as days from today (-10 = ten days ago, 4 = in four
     days), so the demo statuses stay the same whenever you open it.
     kind: 'training' = a workers' training batch
           'existing' = workers already serving at launch (no training needed) */
  trainingBatches: [
    { id: 'b1', name: 'Workers’ Training · Batch 1', kind: 'training', startDay: -62, endDay: -48, coordinatorId: 'w09' },
    { id: 'b2', name: 'Workers’ Training · Batch 2', kind: 'training', startDay: -24, endDay: -10, coordinatorId: 'w14' },
    { id: 'existing', name: 'Existing workers', kind: 'existing' }
  ],

  // People on a batch: only what's needed to invite them.
  //   training: 'completed', 'eligible' or 'not_eligible' (labels in APP.dataCall)
  //   departmentId: the department they're expected to join (they confirm it when registering)
  trainees: [
    { id: 't01', batchId: 'b1', firstName: 'Joy',      lastName: 'Ekpo',   email: 'joy.ekpo@example.org',      phone: '0800 000 0101', departmentId: 'mnc', training: 'eligible' },
    { id: 't02', batchId: 'b1', firstName: 'Victor',   lastName: 'Ani',    email: 'victor.ani@example.org',    phone: '0800 000 0102', departmentId: 'cho', training: 'eligible' },
    { id: 't03', batchId: 'b1', firstName: 'Amaka',    lastName: 'Obi',    email: 'amaka.obi@example.org',     phone: '',              departmentId: 'ush', training: 'eligible' },
    { id: 't04', batchId: 'b1', firstName: 'Kunle',    lastName: 'Bada',   email: 'kunle.bada@example.org',    phone: '0800 000 0104', departmentId: 'pro', training: 'not_eligible' },
    { id: 't05', batchId: 'b2', firstName: 'Ese',      lastName: 'Moses',  email: 'ese.moses@example.org',     phone: '0800 000 0105', departmentId: 'chm', training: 'eligible' },
    { id: 't06', batchId: 'b2', firstName: 'Tunde',    lastName: 'Ojo',    email: 'tunde.ojo@example.org',     phone: '0800 000 0106', departmentId: 'mnc', training: 'eligible' },
    { id: 't07', batchId: 'b2', firstName: 'Precious', lastName: 'Edet',   email: 'precious.edet@example.org', phone: '0800 000 0107', departmentId: 'cho', training: 'eligible' },
    { id: 't08', batchId: 'b2', firstName: 'Ibrahim',  lastName: 'Sani',   email: 'ibrahim.sani@example.org',  phone: '0800 000 0108', departmentId: 'ush', training: 'completed' },
    { id: 't09', batchId: 'b2', firstName: 'Zainab',   lastName: 'Lawal',  email: 'zainab.lawal@example.org',  phone: '',              departmentId: 'mnc', training: 'completed' },
    { id: 't10', batchId: 'existing', firstName: 'Chinedu', lastName: 'Okoro', email: 'chinedu.okoro@example.org', phone: '0800 000 0110', departmentId: 'cho', training: 'eligible' },
    // These people have used their invitation: see Registrations to review
    { id: 't11', batchId: 'existing', firstName: 'Emmanuel', lastName: 'Akor',  email: 'emmanuel.ik.akor@example.org', phone: '', departmentId: 'ush', training: 'eligible' },
    { id: 't12', batchId: 'b1', firstName: 'Okafor',   lastName: 'Grace',  email: 'okafor.g@example.org',    phone: '', departmentId: 'mnc', training: 'eligible' },
    { id: 't13', batchId: 'b2', firstName: 'Mary',     lastName: 'Akpan',  email: 'mary.akpan2@example.org', phone: '', departmentId: 'chm', training: 'eligible' },
    { id: 't14', batchId: 'b2', firstName: 'Ruth',     lastName: 'Lawal',  email: 'ruth.lawal@example.org',  phone: '', departmentId: 'chm', training: 'eligible' },
    { id: 't15', batchId: 'b1', firstName: 'Kemi',     lastName: 'Adebayo', email: 'kemi.adebayo@example.org', phone: '', departmentId: 'cho', training: 'eligible' },
    { id: 't16', batchId: 'existing', firstName: 'Uche', lastName: 'Okoro', email: 'uche.okoro@example.org', phone: '', departmentId: 'cho', training: 'eligible' }
  ],

  // Invitations. In the live app the code is long and random, made by the
  // database, and only a scrambled (hashed) copy of it is stored.
  // Open register.html?invite=<code> to try each one.
  invitations: [
    { id: 'i01', traineeId: 't01', code: 'demo-U8eW4rT6yA1oP3qM', createdDay: -45, sentDay: -45, openedDay: -44, usedDay: -44, expiresDay: -31 },
    { id: 'i02', traineeId: 't02', code: 'demo-E2xC9vB5nM7lK4jH', createdDay: -17, sentDay: -17, expiresDay: -3 },
    { id: 'i03', traineeId: 't03', code: 'demo-R5tY8uI2oP6aS1dF', createdDay: -40, sentDay: -40, revokedDay: -38, expiresDay: -26 },
    { id: 'i04', traineeId: 't05', code: 'demo-K7mQ2vX9pL4wR8tZ', createdDay: -8, sentDay: -8, expiresDay: 6 },
    { id: 'i05', traineeId: 't06', code: 'demo-H3nB6cY1sD5fG2jK', createdDay: -8, sentDay: -8, openedDay: -6, expiresDay: 6 },
    { id: 'i06', traineeId: 't10', code: 'demo-G9hJ3kL7zX1cV5bN', createdDay: -1, expiresDay: 13 },
    { id: 'i07', traineeId: 't11', code: 'demo-A1sD4fG7hJ2kL5zX', createdDay: -6, sentDay: -6, openedDay: -5, usedDay: -5, expiresDay: 8 },
    { id: 'i08', traineeId: 't12', code: 'demo-B2nM5bV8cX3zL6kJ', createdDay: -12, sentDay: -12, openedDay: -4, usedDay: -4, expiresDay: 2 },
    { id: 'i09', traineeId: 't13', code: 'demo-C3qW6eR9tY4uI7oP', createdDay: -9, sentDay: -9, openedDay: -7, usedDay: -7, expiresDay: 5 },
    { id: 'i10', traineeId: 't14', code: 'demo-D4aS7dF2gH5jK8lZ', createdDay: -8, sentDay: -8, openedDay: -2, usedDay: -2, expiresDay: 6 },
    { id: 'i11', traineeId: 't15', code: 'demo-E5zX8cV3bN6mQ9wE', createdDay: -40, sentDay: -40, openedDay: -30, usedDay: -30, expiresDay: -26 },
    { id: 'i12', traineeId: 't16', code: 'demo-F6rT9yU4iO7pA2sD', createdDay: -3, sentDay: -3, openedDay: -1, usedDay: -1, expiresDay: 11 }
  ],

  /* ---- Registrations (fictional) ------------------------------------------
     One per application. Dates are days from today, as above.
       status:     a key from APP.registrationStatus. 'submitted' ones are
                   checked for possible duplicates when the page opens.
       workerId:   an older "pending" worker record this registration belongs to
       traineeId:  the Data Call person whose invitation was used
       answers:    what the person typed on the form */
  registrations: [
    { id: 'r01', workerId: 'w07', traineeId: null, submittedDay: -3, emailVerifiedDay: -3, status: 'submitted',
      answers: { title: 'Bro.', firstName: 'Peter', middleName: '', lastName: 'Okon', preferredName: '', birthMonth: 7, birthDay: 22,
        email: 'peter.okon@example.org', phone: '0800 000 0207', address: '4 Sample Road', city: 'Sample Town', state: '', country: 'Nigeria',
        departmentId: 'mnc', team: 'Media Prints Team', secondaryDepartments: [], ministries: [], professionCategory: 'Arts, design and media', profession: 'Printer',
        responsibilities: 'Prints the weekly bulletin', consents: { processing: true, birthday: true, photo: false, email: true, location: false } } },
    { id: 'r02', traineeId: 't01', submittedDay: -44, emailVerifiedDay: -44, status: 'under_review', reviewedById: 'w01',
      answers: { title: 'Sis.', firstName: 'Joy', middleName: '', lastName: 'Ekpo', preferredName: '', birthMonth: 1, birthDay: 30,
        email: 'joy.ekpo@example.org', phone: '0800 000 0101', address: '', city: 'Sample Town', state: '', country: 'Nigeria',
        departmentId: 'mnc', team: 'Social Media Team', secondaryDepartments: [], ministries: ['Youth Ministry'], professionCategory: 'Student', profession: '',
        responsibilities: '', consents: { processing: true, birthday: false, photo: true, email: true, location: false } } },
    { id: 'r03', traineeId: 't11', submittedDay: -5, emailVerifiedDay: -5, status: 'submitted',
      answers: { title: 'Bro.', firstName: 'Emmanuel', middleName: 'Ikechukwu', lastName: 'Akor', preferredName: 'Emma', birthMonth: 9, birthDay: 5,
        email: 'emmanuel.ik.akor@example.org', phone: '+234 800 000 0123', address: '', city: 'Sample Town', state: '', country: 'Nigeria',
        departmentId: 'ush', team: 'Main Hall', secondaryDepartments: [], ministries: ['Men’s Fellowship'], professionCategory: 'Business and sales', profession: 'Sales manager',
        responsibilities: 'Usher at the 1st service', consents: { processing: true, birthday: true, photo: true, email: true, location: false } } },
    { id: 'r04', traineeId: 't12', submittedDay: -4, emailVerifiedDay: -4, status: 'submitted',
      answers: { title: 'Sis.', firstName: 'Okafor', middleName: '', lastName: 'Grace', preferredName: '', birthMonth: 3, birthDay: 14,
        email: 'okafor.g@example.org', phone: '0800 000 0304', address: '', city: 'Sample Town', state: '', country: 'Nigeria',
        departmentId: 'mnc', team: '', secondaryDepartments: [], ministries: [], professionCategory: 'Arts, design and media', profession: '',
        responsibilities: '', consents: { processing: true, birthday: false, photo: false, email: false, location: false } } },
    { id: 'r05', traineeId: 't13', submittedDay: -7, emailVerifiedDay: -7, status: 'info_needed', reviewedById: 'w01',
      infoRequest: 'Please tell us which team you serve in at Children’s Church.', infoRequestedDay: -6,
      answers: { title: 'Sis.', firstName: 'Mary', middleName: '', lastName: 'Akpan', preferredName: '', birthMonth: 6, birthDay: 2,
        email: 'mary.akpan2@example.org', phone: '0800 000 0305', address: '', city: 'Sample Town', state: '', country: 'Nigeria',
        departmentId: 'chm', team: '', secondaryDepartments: [], ministries: [], professionCategory: 'Education and training', profession: 'Teacher',
        responsibilities: '', consents: { processing: true, birthday: true, photo: true, email: true, location: false } } },
    { id: 'r06', traineeId: 't14', submittedDay: -2, emailVerifiedDay: -2, status: 'submitted',
      answers: { title: 'Sis.', firstName: 'Ruth', middleName: '', lastName: 'Lawal', preferredName: '', birthMonth: 4, birthDay: 18,
        email: 'ruth.lawal@example.org', phone: '0800-000-0005', address: '', city: 'Sample Town', state: '', country: 'Nigeria',
        departmentId: 'chm', team: 'Nursery', secondaryDepartments: [], ministries: ['Women’s Fellowship'], professionCategory: 'Health care', profession: 'Nurse',
        responsibilities: '', consents: { processing: true, birthday: true, photo: false, email: true, location: false } } },
    { id: 'r07', traineeId: 't15', submittedDay: -30, emailVerifiedDay: -30, status: 'rejected', reviewedById: 'w01', decisionDay: -20,
      reason: 'The training record shows the workers’ training was not completed. Please join the next batch.',
      answers: { title: 'Sis.', firstName: 'Kemi', middleName: '', lastName: 'Adebayo', preferredName: '', birthMonth: 0, birthDay: 0,
        email: 'kemi.adebayo@example.org', phone: '0800 000 0307', address: '', city: '', state: '', country: '',
        departmentId: 'cho', team: 'Altos', secondaryDepartments: [], ministries: [], professionCategory: '', profession: '',
        responsibilities: '', consents: { processing: true, birthday: false, photo: false, email: false, location: false } } },
    { id: 'r08', traineeId: 't16', submittedDay: -1, emailVerifiedDay: null, status: 'email_pending',
      answers: { title: 'Bro.', firstName: 'Uche', middleName: '', lastName: 'Okoro', preferredName: '', birthMonth: 11, birthDay: 3,
        email: 'uche.okoro@example.org', phone: '0800 000 0308', address: '', city: 'Sample Town', state: '', country: 'Nigeria',
        departmentId: 'cho', team: 'Tenors', secondaryDepartments: [], ministries: [], professionCategory: 'IT and technology', profession: 'Developer',
        responsibilities: '', consents: { processing: true, birthday: true, photo: true, email: true, location: false } } }
  ],

  // Merges done in Duplicate Records (each can be undone). Starts empty.
  recordMerges: [],

  // ---- Events (Step 2.1) ------------------------------------------------------
  // Kinds of event. The Directorate edits this list on the Events page.
  eventCategories: [
    { id: 'cat-general',      name: 'General workers’ meeting',  active: true },
    { id: 'cat-department',   name: 'Departmental meeting',      active: true },
    { id: 'cat-team',         name: 'Team meeting',              active: true },
    { id: 'cat-ministry',     name: 'Ministry meeting',          active: true },
    { id: 'cat-prayer',       name: 'Prayer meeting',            active: true },
    { id: 'cat-training',     name: 'Training session',          active: true },
    { id: 'cat-workshop',     name: 'Workshop',                  active: true },
    { id: 'cat-conference',   name: 'Workers’ conference',       active: true },
    { id: 'cat-gettogether',  name: 'Departmental get-together', active: true },
    { id: 'cat-appreciation', name: 'Workers’ appreciation',     active: true },
    { id: 'cat-other',        name: 'Other',                     active: true }
  ],

  // Fictional events. departmentId empty = church-wide; teamId = one team's event.
  //   format: 'in_person', 'virtual' or 'hybrid'
  //   status: 'draft', 'scheduled' or 'cancelled' ("upcoming", "in progress" and
  //   "completed" follow from the session times). Times are in the church's
  //   time zone (APP.timeZone), written with their offset.
  //   audience (Step 2.2): who is invited, [{ kind, refId }]; left out = the event's
  //   own group (every worker, the department or the team). See events.js.
  events: [
    { id: 'e01', title: 'January general workers’ meeting', description: 'Our first meeting of the year: reports, plans and prayer.',
      categoryId: 'cat-general', format: 'in_person', location: 'Main Auditorium', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      sessions: [{ id: 'e01-s1', title: '', startsAt: '2027-01-10T15:00:00+01:00', endsAt: '2027-01-10T17:00:00+01:00' }] },
    { id: 'e02', title: 'First-quarter workers’ workshop', description: 'Two days of teaching and practical sessions for all workers.',
      categoryId: 'cat-workshop', format: 'hybrid', location: 'Main Auditorium', virtualLink: 'https://meet.example.org/msc-workshop', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      registration: { capacity: 8, closesAt: '2027-01-20T18:00:00+01:00' },
      sessions: [
        { id: 'e02-s1', title: 'Day 1 morning',   startsAt: '2027-01-23T09:00:00+01:00', endsAt: '2027-01-23T13:00:00+01:00' },
        { id: 'e02-s2', title: 'Day 1 afternoon', startsAt: '2027-01-23T14:00:00+01:00', endsAt: '2027-01-23T16:00:00+01:00' },
        { id: 'e02-s3', title: 'Day 2',           startsAt: '2027-01-24T09:00:00+01:00', endsAt: '2027-01-24T13:00:00+01:00' }] },
    { id: 'e03', title: 'Media department planning meeting', description: 'Rota and equipment for the new year.',
      categoryId: 'cat-department', format: 'virtual', location: '', virtualLink: 'https://meet.example.org/msc-media', organiserId: 'w02',
      departmentId: 'mnc', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: true,
      sessions: [{ id: 'e03-s1', title: '', startsAt: '2027-01-05T18:00:00+01:00', endsAt: '2027-01-05T19:30:00+01:00' }] },
    { id: 'e04', title: 'Ushering team briefing', description: 'Seating plan for the new service times.',
      categoryId: 'cat-team', format: 'in_person', location: 'Church foyer', virtualLink: '', organiserId: 'w14',
      departmentId: 'ush', teamId: 'ush-main', status: 'draft', cancelReason: '', rescheduled: false,
      sessions: [{ id: 'e04-s1', title: '', startsAt: '2027-01-17T07:30:00+01:00', endsAt: '2027-01-17T08:15:00+01:00' }] },
    { id: 'e05', title: 'Workers’ prayer meeting', description: '',
      categoryId: 'cat-prayer', format: 'in_person', location: 'Prayer Hall', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      audience: [{ kind: 'ministry', refId: 'pray' }, { kind: 'leaders', refId: '' }],
      sessions: [{ id: 'e05-s1', title: '', startsAt: '2026-12-18T18:00:00+01:00', endsAt: '2026-12-18T19:30:00+01:00' }] },
    { id: 'e06', title: 'Workers’ appreciation dinner', description: 'An evening to thank every worker.',
      categoryId: 'cat-appreciation', format: 'in_person', location: 'Fellowship Hall', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'cancelled', cancelReason: 'Moved to March; the new date will follow.', rescheduled: false,
      sessions: [{ id: 'e06-s1', title: '', startsAt: '2027-02-14T18:00:00+01:00', endsAt: '2027-02-14T21:00:00+01:00' }] },
    { id: 'e07', title: 'Audiovisual team rehearsal', description: 'New camera positions before the conference.',
      categoryId: 'cat-team', format: 'in_person', location: 'Media room', virtualLink: '', organiserId: 'w02',
      departmentId: 'mnc', teamId: 'mnc-av', status: 'draft', cancelReason: '', rescheduled: false,
      sessions: [{ id: 'e07-s1', title: '', startsAt: '2027-01-16T16:00:00+01:00', endsAt: '2027-01-16T18:00:00+01:00' }] },
    // A repeating event (Step 2.3): one event per date, linked by seriesId
    { id: 's1-1', title: 'Monthly workers’ prayer meeting', description: 'An hour of prayer before the first service.',
      categoryId: 'cat-prayer', format: 'in_person', location: 'Prayer Hall', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      seriesId: 's1', occurrenceOn: '2027-01-03', changedAlone: false,
      sessions: [{ id: 's1-1-s1', title: '', startsAt: '2027-01-03T07:00:00+01:00', endsAt: '2027-01-03T08:00:00+01:00' }] },
    { id: 's1-2', title: 'Monthly workers’ prayer meeting', description: 'An hour of prayer before the first service.',
      categoryId: 'cat-prayer', format: 'in_person', location: 'Prayer Hall', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      seriesId: 's1', occurrenceOn: '2027-02-07', changedAlone: false,
      sessions: [{ id: 's1-2-s1', title: '', startsAt: '2027-02-07T07:00:00+01:00', endsAt: '2027-02-07T08:00:00+01:00' }] },
    { id: 's1-3', title: 'Monthly workers’ prayer meeting', description: 'An hour of prayer before the first service.',
      categoryId: 'cat-prayer', format: 'in_person', location: 'Prayer Hall', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      seriesId: 's1', occurrenceOn: '2027-03-07', changedAlone: false,
      sessions: [{ id: 's1-3-s1', title: '', startsAt: '2027-03-07T07:00:00+01:00', endsAt: '2027-03-07T08:00:00+01:00' }] },
    { id: 's1-4', title: 'Monthly workers’ prayer meeting', description: 'An hour of prayer before the first service.',
      categoryId: 'cat-prayer', format: 'in_person', location: 'Prayer Hall', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      seriesId: 's1', occurrenceOn: '2027-04-04', changedAlone: false,
      sessions: [{ id: 's1-4-s1', title: '', startsAt: '2027-04-04T07:00:00+01:00', endsAt: '2027-04-04T08:00:00+01:00' }] },
    { id: 's1-5', title: 'Monthly workers’ prayer meeting', description: 'An hour of prayer before the first service.',
      categoryId: 'cat-prayer', format: 'in_person', location: 'Prayer Hall', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      seriesId: 's1', occurrenceOn: '2027-05-02', changedAlone: false,
      sessions: [{ id: 's1-5-s1', title: '', startsAt: '2027-05-02T07:00:00+01:00', endsAt: '2027-05-02T08:00:00+01:00' }] },
    { id: 's1-6', title: 'Monthly workers’ prayer meeting', description: 'An hour of prayer before the first service.',
      categoryId: 'cat-prayer', format: 'in_person', location: 'Prayer Hall', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      seriesId: 's1', occurrenceOn: '2027-06-06', changedAlone: false,
      sessions: [{ id: 's1-6-s1', title: '', startsAt: '2027-06-06T07:00:00+01:00', endsAt: '2027-06-06T08:00:00+01:00' }] }
  ],

  // Replies (Step 2.4): [{ eventId, workerId, response: attending | maybe | not_attending }].
  //   No entry = no reply yet. registration on an event (e02): { capacity, closesAt }.
  eventResponses: [
    { eventId: 'e02', workerId: 'w02', response: 'attending' }, { eventId: 'e02', workerId: 'w04', response: 'attending' },
    { eventId: 'e02', workerId: 'w05', response: 'attending' }, { eventId: 'e02', workerId: 'w08', response: 'attending' },
    { eventId: 'e02', workerId: 'w16', response: 'attending' }, { eventId: 'e02', workerId: 'w19', response: 'attending' },
    { eventId: 'e02', workerId: 'w03', response: 'maybe' },     { eventId: 'e02', workerId: 'w06', response: 'not_attending' },
    { eventId: 'e01', workerId: 'w02', response: 'attending' }, { eventId: 'e01', workerId: 'w04', response: 'attending' },
    { eventId: 'e01', workerId: 'w08', response: 'maybe' }
  ],

  // Repeating events (Step 2.3): the rule each series follows (see events.js, seriesDates)
  //   occurrenceOn: the date the rule gave the event; changedAlone: edited on its own since
  eventSeries: [
    { id: 's1', startsOn: '2027-01-03', rule: { freq: 'monthly', interval: 1, monthlyBy: 'weekday', count: 6 } }
  ],

  // Check-in (Step 2.5): [{ sessionId, workerId, checkInAt, checkOutAt, method: qr | search | correction }].
  //   checkin on an event: { checkout: true/false, opensMinutes } (left out = no check-out, opens 60 min before).
  //   Worker ID codes in the demo: "demo-" + the worker's id (the signed-in worker's is idToken above).
  attendance: [],
  attendanceCorrections: [],
  // Hand-set statuses (Step 2.6): excused, confirmed present or not applicable, each with a reason
  attendanceMarks: []
};

/* A session happening now, so the Check In page has something to try in the
   demo (fictional: made each time the page opens, starting 20 minutes ago). */
(function () {
  var start = new Date(Math.floor((Date.now() - 20 * 60000) / 300000) * 300000);
  var at = function (mins) { return new Date(start.getTime() + mins * 60000).toISOString(); };
  window.DEMO.events.push({ id: 'e08', title: 'Workers’ briefing before service', description: 'Notices and prayer before the service. (Demo: always happening now.)',
    categoryId: 'cat-general', format: 'in_person', location: 'Main Auditorium', virtualLink: '', organiserId: 'w01',
    departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
    checkin: { checkout: true, opensMinutes: 60 },
    sessions: [{ id: 'e08-s1', title: '', startsAt: at(0), endsAt: at(120) }] });
  window.DEMO.attendance.push(
    { sessionId: 'e08-s1', workerId: 'w02', checkInAt: at(-12), checkOutAt: '', method: 'qr' },
    { sessionId: 'e08-s1', workerId: 'w05', checkInAt: at(-6), checkOutAt: '', method: 'search' },
    { sessionId: 'e08-s1', workerId: 'w19', checkInAt: at(2), checkOutAt: '', method: 'qr' });
})();

/* Past sessions with fictional attendance (Step 2.6), so My Attendance and the
   Attendance page have something to show. Dates are counted back from today. */
(function () {
  var D = window.DEMO;
  // A date n days ago at the given Lagos time (UTC+1)
  var day = function (n, hh, mm) { var d = new Date(); d.setUTCDate(d.getUTCDate() - n); d.setUTCHours(hh - 1, mm || 0, 0, 0); return d; };
  var iso = function (d, plus) { return new Date(d.getTime() + (plus || 0) * 60000).toISOString(); };
  var base = { categoryId: 'cat-general', virtualLink: '', organiserId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false };
  function ev(id, title, extra, start, mins) {
    D.events.push(Object.assign({ id: id, title: title, description: '(Fictional past session.)', format: 'in_person', location: 'Main Auditorium', departmentId: '' }, base, extra,
      { sessions: [{ id: id + '-s1', title: '', startsAt: iso(start), endsAt: iso(start, mins) }] }));
  }
  var s09 = day(14, 15), s10 = day(10, 19), s11 = day(7, 7, 30), s12 = day(21, 17);
  ev('e09', 'December general workers’ meeting', {}, s09, 120);
  ev('e10', 'Media team prayer (online)', { format: 'virtual', location: '', virtualLink: 'https://example.invalid/media-prayer', departmentId: 'mnc' }, s10, 60);
  ev('e11', 'Sunday workers’ briefing', { checkin: { checkout: true, opensMinutes: 60, lateMinutes: 10 } }, s11, 90);
  ev('e12', 'Choir rehearsal', { departmentId: 'cho', location: 'Choir Room' }, s12, 120);
  var rec = function (sid, w, start, inn, out) { D.attendance.push({ sessionId: sid, workerId: w, checkInAt: iso(start, inn), checkOutAt: out == null ? '' : iso(start, out), method: 'qr' }); };
  rec('e09-s1', 'w01', s09, 5); rec('e09-s1', 'w02', s09, 25); rec('e09-s1', 'w05', s09, 0); rec('e09-s1', 'w19', s09, 2);
  rec('e11-s1', 'w01', s11, 0, 55); rec('e11-s1', 'w02', s11, 3, 90); rec('e11-s1', 'w04', s11, 20, 90);
  rec('e12-s1', 'w08', s12, 0);
  var mark = function (sid, w, status, reason, by) { D.attendanceMarks.push({ sessionId: sid, workerId: w, status: status, reason: reason, markedBy: by, markedAt: new Date().toISOString() }); };
  mark('e09-s1', 'w03', 'excused', 'Away for work (fictional)', 'w02');
  mark('e10-s1', 'w01', 'present', 'Seen on the call (fictional)', 'w02');
  mark('e01-s1', 'w01', 'excused', 'Travelling that weekend (fictional)', 'w02');
})();

/* Step 2.8 · demo notifications for the signed-in worker (fictional). In the
   live app the database makes these itself, and only the worker can read
   their own. Times are counted back from now so the demo always looks fresh. */
(function () {
  var D = window.DEMO, ago = function (mins) { return new Date(Date.now() - mins * 60000).toISOString(); };
  D.currentWorker.notify = { invitation: true, cancellation: true, reschedule: true, reminder: true };
  D.notifications = [
    { id: 'n1', kind: 'reminder', eventId: 'e08', title: 'Coming up: Workers’ briefing before service', body: 'Today · Main Auditorium', link: 'meetings.html', createdAt: ago(25), readAt: '' },
    { id: 'n2', kind: 'invitation', eventId: 'e02', title: 'You’re invited: First-quarter workers’ workshop', body: 'Sat, 23 Jan 2027, 09:00', link: 'meetings.html', createdAt: ago(60 * 5), readAt: '' },
    { id: 'n3', kind: 'cancellation', eventId: 'e06', title: 'Cancelled: Workers’ appreciation dinner', body: 'Sun, 14 Feb 2027, 18:00. The hall is being repaired; a new date will follow.', link: 'meetings.html', createdAt: ago(60 * 26), readAt: '' },
    { id: 'n4', kind: 'reschedule', eventId: 'e03', title: 'New time: Media department planning meeting', body: 'Now Tue, 5 Jan 2027, 18:00', link: 'meetings.html', createdAt: ago(60 * 24 * 3), readAt: ago(60 * 24 * 2) },
    { id: 'n5', kind: 'invitation', eventId: 'e01', title: 'You’re invited: January general workers’ meeting', body: 'Sun, 10 Jan 2027, 15:00', link: 'meetings.html', createdAt: ago(60 * 24 * 8), readAt: ago(60 * 24 * 7) }
  ];
  D.unreadNotifications = D.notifications.filter(function (n) { return !n.readAt; }).length;
})();
