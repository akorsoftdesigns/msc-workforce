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
  recordMerges: []
};
