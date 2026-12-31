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
    firstName: 'Adaeze',
    middleName: '',
    lastName: 'Okafor',
    preferredName: 'Adaeze',
    birthYear: 1997,
    birthMonth: 3,
    birthDay: 14,
    photo: 'assets/images/people/adaeze-okafor.webp',

    email: 'adaeze.okafor@example.org',
    phone: '0800 000 0001',
    address: '12 Example Street',
    city: 'Gaithersburg',
    state: 'MD',
    zip: '20877',
    country: 'United States',

    regNo: 'MSC-MUL-0001',
    status: 'active',              // 'active', 'pending' or 'suspended'
    approvedOn: '2026-12-15',
    departmentId: 'mul',
    department: 'Multimedia',
    team: 'Audiovisuals',
    secondaryDepartments: ['cho'],
    ministries: ['Pillars of Mercy'],
    profession: 'Graphic designer',
    responsibilities: 'Camera operator at Sunday services',

    consents: { processing: true, birthday: true, photo: true, email: true, location: true },

    // Random code held by the ID's QR code. It contains no personal details;
    // in the live app it is made by the database and can be cancelled.
    idToken: 'demo-7Kq2xP9mVt4Lw8Rz'
  },

  unreadNotifications: 3,

  // Shown on Home and My Worker ID with ?status=info (registration waiting for
  // more information from the worker)
  infoRequestExample: 'Please tell us which team you serve in at Multimedia.',

  // The six departments on mercyseatchapel.org (30 Dec 2026). The website doesn't list
  // teams: these come from the work each department's page describes, to be confirmed.
  //   leaders: worker id per position key in APP.positions (null = vacant)
  //   teams:   leaderId = the worker who leads the team (null = no leader yet)
  departments: [
    { id: 'mul', name: 'Multimedia', abbr: 'MUL', active: true,
      leaders: { moc: 'w03', hod: 'w02', ahod: null },
      teams: [
        { id: 'mul-av', name: 'Audiovisuals', active: true, leaderId: 'w02' },
        { id: 'mul-rec', name: 'Impact News Network (INN)', active: true, leaderId: 'w06' },
        { id: 'mul-ph', name: 'Photography', active: true, leaderId: 'w05' },
        { id: 'mul-gr', name: 'Media Prints', active: true, leaderId: null },
        { id: 'mul-sm', name: 'Social Media', active: true, leaderId: 'w04' }
      ] },
    { id: 'cho', name: 'Choir', abbr: 'CHO', active: true,
      leaders: { moc: 'w09', hod: 'w08', ahod: null },
      teams: [
        { id: 'cho-pw', name: 'Praise and Worship', active: true, leaderId: 'w08' },
        { id: 'cho-hy', name: 'Hymns', active: true, leaderId: 'w10' },
        { id: 'cho-ins', name: 'Instruments', active: true, leaderId: 'w12' }
      ] },
    { id: 'evg', name: 'Evangelism', abbr: 'EVG', active: true,
      leaders: { moc: null, hod: 'w14', ahod: 'w15' },
      teams: [
        { id: 'evg-one', name: 'One on One Evangelism', active: true, leaderId: 'w14' },
        { id: 'evg-out', name: 'Outdoor Events', active: true, leaderId: 'w15' },
        { id: 'evg-tr', name: 'Tracts and Newsletters', active: true, leaderId: 'w16' },
        { id: 'evg-vis', name: 'Visitation', active: true, leaderId: null }
      ] },
    { id: 'drm', name: 'Drama', abbr: 'DRM', active: true,
      leaders: { moc: null, hod: 'w22', ahod: null },
      teams: [
        { id: 'drm-act', name: 'Acting', active: true, leaderId: 'w21' },
        { id: 'drm-scr', name: 'Script Writing', active: true, leaderId: 'w22' }
      ] },
    { id: 'itd', name: 'Information Technology', abbr: 'ITD', active: true,
      leaders: { moc: null, hod: 'w23', ahod: 'w19' },
      teams: [
        { id: 'itd-net', name: 'Networking', active: true, leaderId: null },
        { id: 'itd-sys', name: 'Systems', active: true, leaderId: 'w23' },
        { id: 'itd-str', name: 'Video Streaming', active: true, leaderId: 'w19' }
      ] },
    { id: 'mar', name: 'Marriage Counselling', abbr: 'MAR', active: true,
      leaders: { moc: 'w18', hod: 'w20', ahod: null },
      teams: [
        { id: 'mar-int', name: 'Intending Couples', active: true, leaderId: 'w20' },
        { id: 'mar-mrd', name: 'Married Couples', active: true, leaderId: null }
      ] }
  ],

  // The ministries on mercyseatchapel.org
  ministries: [
    { id: 'kids', name: 'Children & Teenagers', active: true },
    { id: 'youth', name: 'Revive', active: true },
    { id: 'women', name: 'Pillars of Mercy', active: true },
    { id: 'men', name: 'FundaMENtals', active: true },
    { id: 'emp', name: 'Empowerment', active: true },
    { id: 'fnd', name: 'Foundation Class', active: true }
  ],

  // Other fictional workers (the signed-in worker above is 'w01').
  //   registration: 'approved' or 'pending' · status: 'active', 'on_leave',
  //   'suspended', 'inactive' or 'former' · team and ministries use names.
  // Only approved + active workers count in official figures (see workforce.js).
  workers: [
    { id: 'w02', title: 'Bro.', firstName: 'Babatunde', lastName: 'Adeyemi', email: 'babatunde.adeyemi@example.org', phone: '0800 000 0202', birthYear: 1989, birthMonth: 10, birthDay: 8, gender: 'Male', maritalStatus: 'Married',
      city: 'Germantown', state: 'MD', country: 'United States', departmentId: 'mul', team: 'Audiovisuals', secondaryDepartments: [], ministries: ['FundaMENtals'],
      registration: 'approved', status: 'active', regNo: 'MSC-MUL-0002', photo: 'assets/images/people/babatunde-adeyemi.webp' },
    { id: 'w03', title: 'Rev.', firstName: 'Yakubu', lastName: 'Haruna', email: 'yakubu.haruna@example.org', phone: '0800 000 0203', birthYear: 1980, birthMonth: 5, birthDay: 19, gender: 'Male', maritalStatus: 'Married',
      city: 'Rockville', state: 'MD', country: 'United States', departmentId: 'mul', team: '', secondaryDepartments: [], ministries: ['Empowerment'],
      registration: 'approved', status: 'active', regNo: 'MSC-MUL-0003', photo: 'assets/images/people/yakubu-haruna.webp' },
    { id: 'w04', title: 'Sis.', firstName: 'Idara', lastName: 'Udoh', email: 'idara.udoh@example.org', phone: '0800 000 0204', birthYear: 2002, birthMonth: 4, birthDay: 6, gender: 'Female', maritalStatus: 'Single',
      city: 'Gaithersburg', state: 'MD', country: 'United States', departmentId: 'mul', team: 'Social Media', secondaryDepartments: [], ministries: ['Revive'],
      registration: 'approved', status: 'active', regNo: 'MSC-MUL-0004', photo: 'assets/images/people/idara-udoh.webp' },
    { id: 'w05', title: 'Bro.', firstName: 'Tosan', lastName: 'Mogbeyi', email: 'tosan.mogbeyi@example.org', phone: '0800 000 0005', birthYear: 1997, birthMonth: 11, birthDay: 23, gender: 'Male', maritalStatus: 'Single',
      city: 'Montgomery Village', state: 'MD', country: 'United States', departmentId: 'mul', team: 'Photography', secondaryDepartments: ['evg'], ministries: ['Revive'],
      registration: 'approved', status: 'active', regNo: 'MSC-MUL-0005', photo: 'assets/images/people/tosan-mogbeyi.webp' },
    { id: 'w06', title: 'Sis.', firstName: 'Onome', lastName: 'Akpofure', email: 'onome.akpofure@example.org', phone: '0800 000 0206', birthYear: 1995, birthMonth: 8, birthDay: 17, gender: 'Female', maritalStatus: 'Single',
      city: 'Frederick', state: 'MD', country: 'United States', departmentId: 'mul', team: 'Impact News Network (INN)', secondaryDepartments: [], ministries: [],
      registration: 'approved', status: 'active', regNo: 'MSC-MUL-0006', photo: 'assets/images/people/onome-akpofure.webp' },
    { id: 'w07', title: 'Bro.', firstName: 'Ndagi', lastName: 'Kolo', email: 'ndagi.kolo@example.org', phone: '0800 000 0207', birthYear: 1986, birthMonth: 7, birthDay: 22, gender: 'Male', maritalStatus: 'Married',
      city: 'Germantown', state: 'MD', country: 'United States', departmentId: 'mul', team: 'Media Prints', secondaryDepartments: [], ministries: [],
      registration: 'pending', status: 'active', photo: 'assets/images/people/ndagi-kolo.webp' },
    { id: 'w08', title: 'Sis.', firstName: 'Folake', lastName: 'Ojo', email: 'folake.ojo@example.org', phone: '0800 000 0208', birthYear: 1993, birthMonth: 2, birthDay: 25, gender: 'Female', maritalStatus: 'Married',
      city: 'Gaithersburg', state: 'MD', country: 'United States', departmentId: 'cho', team: 'Praise and Worship', secondaryDepartments: [], ministries: ['Pillars of Mercy'],
      registration: 'approved', status: 'active', regNo: 'MSC-CHO-0001', photo: 'assets/images/people/folake-ojo.webp' },
    { id: 'w09', title: 'Pst.', firstName: 'Davou', lastName: 'Gyang', email: 'davou.gyang@example.org', phone: '0800 000 0209', birthYear: 1974, birthMonth: 9, birthDay: 30, gender: 'Male', maritalStatus: 'Married',
      city: 'Rockville', state: 'MD', country: 'United States', departmentId: 'cho', team: '', secondaryDepartments: [], ministries: ['FundaMENtals'],
      registration: 'approved', status: 'active', regNo: 'MSC-CHO-0002', photo: 'assets/images/people/davou-gyang.webp' },
    { id: 'w10', title: 'Sis.', firstName: 'Mwuese', lastName: 'Iorfa', email: 'mwuese.iorfa@example.org', phone: '0800 000 0210', birthYear: 2001, birthMonth: 6, birthDay: 2, gender: 'Female', maritalStatus: 'Single',
      city: 'Germantown', state: 'MD', country: 'United States', departmentId: 'cho', team: 'Hymns', secondaryDepartments: [], ministries: ['Revive'],
      registration: 'approved', status: 'active', regNo: 'MSC-CHO-0003', photo: 'assets/images/people/mwuese-iorfa.webp' },
    { id: 'w11', title: 'Bro.', firstName: 'Effiong', lastName: 'Bassey', email: 'effiong.bassey@example.org', phone: '0800 000 0211', birthYear: 1994, birthMonth: 1, birthDay: 27, gender: 'Male', maritalStatus: 'Married',
      city: 'Gaithersburg', state: 'MD', country: 'United States', departmentId: 'cho', team: 'Praise and Worship', secondaryDepartments: ['mul'], ministries: ['FundaMENtals'],
      registration: 'approved', status: 'active', regNo: 'MSC-CHO-0004', photo: 'assets/images/people/effiong-bassey.webp' },
    { id: 'w12', title: 'Bro.', firstName: 'Tonye', lastName: 'Briggs', email: 'tonye.briggs@example.org', phone: '0800 000 0212', birthYear: 1995, birthMonth: 12, birthDay: 4, gender: 'Male', maritalStatus: 'Single',
      city: 'Montgomery Village', state: 'MD', country: 'United States', departmentId: 'cho', team: 'Instruments', secondaryDepartments: [], ministries: ['Children & Teenagers'],
      registration: 'approved', status: 'active', regNo: 'MSC-CHO-0005', photo: 'assets/images/people/tonye-briggs.webp' },
    { id: 'w13', title: 'Sis.', firstName: 'Ene', lastName: 'Adakole', email: 'ene.adakole@example.org', phone: '0800 000 0213', birthYear: 1995, birthMonth: 3, birthDay: 9, gender: 'Female', maritalStatus: 'Married',
      city: 'Frederick', state: 'MD', country: 'United States', departmentId: 'mar', team: 'Married Couples', secondaryDepartments: ['cho'], ministries: [],
      registration: 'approved', status: 'on_leave', regNo: 'MSC-MAR-0001', photo: 'assets/images/people/ene-adakole.webp' },
    { id: 'w14', title: 'Bro.', firstName: 'Obinna', lastName: 'Eze', email: 'obinna.eze@example.org', phone: '0800 000 0214', birthYear: 1981, birthMonth: 6, birthDay: 15, gender: 'Male', maritalStatus: 'Married',
      city: 'Gaithersburg', state: 'MD', country: 'United States', departmentId: 'evg', team: 'One on One Evangelism', secondaryDepartments: [], ministries: ['Foundation Class'],
      registration: 'approved', status: 'active', regNo: 'MSC-EVG-0001', photo: 'assets/images/people/obinna-eze.webp' },
    { id: 'w15', title: 'Sis.', firstName: 'Isoken', lastName: 'Osagie', email: 'isoken.osagie@example.org', phone: '0800 000 0215', birthYear: 1998, birthMonth: 5, birthDay: 3, gender: 'Female', maritalStatus: 'Single',
      city: 'Germantown', state: 'MD', country: 'United States', departmentId: 'evg', team: 'Outdoor Events', secondaryDepartments: [], ministries: ['Revive'],
      registration: 'approved', status: 'active', regNo: 'MSC-EVG-0002', photo: 'assets/images/people/isoken-osagie.webp' },
    { id: 'w16', title: 'Bro.', firstName: 'Ozovehe', lastName: 'Onimisi', email: 'ozovehe.onimisi@example.org', phone: '0800 000 0216', birthYear: 2002, birthMonth: 2, birthDay: 18, gender: 'Male', maritalStatus: 'Single',
      city: 'Rockville', state: 'MD', country: 'United States', departmentId: 'evg', team: 'Tracts and Newsletters', secondaryDepartments: [], ministries: [],
      registration: 'approved', status: 'active', regNo: 'MSC-EVG-0003', photo: 'assets/images/people/ozovehe-onimisi.webp' },
    { id: 'w17', title: 'Bro.', firstName: 'Ojonugwa', lastName: 'Ameh', email: 'ojonugwa.ameh@example.org', phone: '0800 000 0217', birthYear: 1999, birthMonth: 7, birthDay: 11, gender: 'Male', maritalStatus: 'Single',
      city: 'Gaithersburg', state: 'MD', country: 'United States', departmentId: 'drm', team: 'Acting', secondaryDepartments: [], ministries: [],
      registration: 'approved', status: 'suspended', regNo: 'MSC-DRM-0001', photo: 'assets/images/people/ojonugwa-ameh.webp' },
    { id: 'w18', title: 'Dcn.', firstName: 'Adebayo', lastName: 'Ogunleye', email: 'adebayo.ogunleye@example.org', phone: '0800 000 0218', birthYear: 1962, birthMonth: 4, birthDay: 21, gender: 'Male', maritalStatus: 'Married',
      city: 'Rockville', state: 'MD', country: 'United States', departmentId: 'mar', team: '', secondaryDepartments: [], ministries: ['FundaMENtals'],
      registration: 'approved', status: 'active', regNo: 'MSC-MAR-0002', photo: 'assets/images/people/adebayo-ogunleye.webp' },
    { id: 'w19', title: 'Sis.', firstName: 'Rifkatu', lastName: 'Garba', email: 'rifkatu.garba@example.org', phone: '0800 000 0219', birthYear: 2000, birthMonth: 8, birthDay: 29, gender: 'Female', maritalStatus: 'Single',
      city: 'Gaithersburg', state: 'MD', country: 'United States', departmentId: 'itd', team: 'Video Streaming', secondaryDepartments: ['cho'], ministries: ['Empowerment'],
      registration: 'approved', status: 'active', regNo: 'MSC-ITD-0001', photo: 'assets/images/people/rifkatu-garba.webp' },
    { id: 'w20', title: 'Dcns.', firstName: 'Ekaette', lastName: 'Umoh', email: 'ekaette.umoh@example.org', phone: '0800 000 0220', birthYear: 1988, birthMonth: 10, birthDay: 16, gender: 'Female', maritalStatus: 'Married',
      city: 'Germantown', state: 'MD', country: 'United States', departmentId: 'mar', team: 'Intending Couples', secondaryDepartments: [], ministries: ['Pillars of Mercy'],
      registration: 'approved', status: 'active', regNo: 'MSC-MAR-0003', photo: 'assets/images/people/ekaette-umoh.webp' },
    { id: 'w21', title: 'Sis.', firstName: 'Chiamaka', lastName: 'Obi', email: 'chiamaka.obi@example.org', phone: '0800 000 0221', birthYear: 2001, birthMonth: 11, birthDay: 12, gender: 'Female', maritalStatus: 'Single',
      city: 'Montgomery Village', state: 'MD', country: 'United States', departmentId: 'drm', team: 'Acting', secondaryDepartments: [], ministries: ['Children & Teenagers'],
      registration: 'approved', status: 'active', regNo: 'MSC-DRM-0002', photo: 'assets/images/people/chiamaka-obi.webp' },
    { id: 'w22', title: 'Bro.', firstName: 'Kayode', lastName: 'Akinwale', email: 'kayode.akinwale@example.org', phone: '0800 000 0222', birthYear: 1979, birthMonth: 1, birthDay: 8, gender: 'Male', maritalStatus: 'Married',
      city: 'Frederick', state: 'MD', country: 'United States', departmentId: 'drm', team: 'Script Writing', secondaryDepartments: ['mul'], ministries: ['FundaMENtals'],
      registration: 'approved', status: 'active', regNo: 'MSC-DRM-0003', photo: 'assets/images/people/kayode-akinwale.webp' },
    // w23 is the record behind a possible duplicate registration (Bitrus Sunday Audu).
    // w24 and w25 are one person registered twice before the Data Call: try "merge".
    { id: 'w23', title: 'Bro.', firstName: 'Bitrus', middleName: 'S.', lastName: 'Audu', email: 'bitrus.audu@example.org', phone: '0800 000 0123', birthYear: 1994, birthMonth: 9, birthDay: 5, gender: 'Male', maritalStatus: 'Married',
      city: 'Gaithersburg', state: 'MD', country: 'United States', departmentId: 'itd', team: 'Systems', secondaryDepartments: [], ministries: ['FundaMENtals'],
      registration: 'approved', status: 'active', regNo: 'MSC-ITD-0002', approvedOn: '2026-12-01', photo: 'assets/images/people/bitrus-audu.webp' },
    { id: 'w24', title: 'Bro.', firstName: 'Emeka', lastName: 'Nwosu', email: 'emeka.nwosu@example.org', phone: '0800 000 0124', birthYear: 1972, birthMonth: 2, birthDay: 11, gender: 'Male', maritalStatus: 'Married',
      city: 'Rockville', state: 'MD', country: 'United States', departmentId: 'itd', team: 'Networking', secondaryDepartments: [], ministries: ['FundaMENtals'],
      registration: 'approved', status: 'active', regNo: 'MSC-ITD-0003', approvedOn: '2026-12-02', photo: 'assets/images/people/emeka-nwosu.webp' },
    { id: 'w25', title: 'Bro.', firstName: 'Emeka', middleName: 'C.', lastName: 'Nwosu', email: 'e.nwosu@example.org', phone: '+234 800 000 0124', birthYear: 1972, birthMonth: 2, birthDay: 11, gender: 'Male', maritalStatus: 'Married',
      city: 'Rockville', state: 'MD', country: 'United States', departmentId: 'evg', team: 'Visitation', secondaryDepartments: [], ministries: ['FundaMENtals'],
      registration: 'approved', status: 'active', regNo: 'MSC-EVG-0004', approvedOn: '2026-12-09', photo: 'assets/images/people/emeka-nwosu.webp' }
  ],

  // Emails and phone numbers that are "already registered": try one on the
  // registration form to see the "You may already be registered" message.
  existingEmails: ['adaeze.okafor@example.org'],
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
    { id: 't01', batchId: 'b1', firstName: 'Uduak',      lastName: 'Ekpo',   email: 'uduak.ekpo@example.org',      phone: '0800 000 0101', departmentId: 'mul', training: 'eligible' },
    { id: 't02', batchId: 'b1', firstName: 'Obiora',   lastName: 'Ani',    email: 'obiora.ani@example.org',    phone: '0800 000 0102', departmentId: 'cho', training: 'eligible' },
    { id: 't03', batchId: 'b1', firstName: 'Amaka',    lastName: 'Obi',    email: 'amaka.obi@example.org',     phone: '',              departmentId: 'evg', training: 'eligible' },
    { id: 't04', batchId: 'b1', firstName: 'Kunle',    lastName: 'Bada',   email: 'kunle.bada@example.org',    phone: '0800 000 0104', departmentId: 'itd', training: 'not_eligible' },
    { id: 't05', batchId: 'b2', firstName: 'Ese',      lastName: 'Ovie',  email: 'ese.ovie@example.org',     phone: '0800 000 0105', departmentId: 'drm', training: 'eligible' },
    { id: 't06', batchId: 'b2', firstName: 'Tunde',    lastName: 'Ojo',    email: 'tunde.ojo@example.org',     phone: '0800 000 0106', departmentId: 'mul', training: 'eligible' },
    { id: 't07', batchId: 'b2', firstName: 'Arit', lastName: 'Edet',   email: 'arit.edet@example.org', phone: '0800 000 0107', departmentId: 'cho', training: 'eligible' },
    { id: 't08', batchId: 'b2', firstName: 'Ibrahim',  lastName: 'Sani',   email: 'ibrahim.sani@example.org',  phone: '0800 000 0108', departmentId: 'evg', training: 'completed' },
    { id: 't09', batchId: 'b2', firstName: 'Zainab',   lastName: 'Lawal',  email: 'zainab.lawal@example.org',  phone: '',              departmentId: 'mul', training: 'completed' },
    { id: 't10', batchId: 'existing', firstName: 'Chinedu', lastName: 'Okoro', email: 'chinedu.okoro@example.org', phone: '0800 000 0110', departmentId: 'cho', training: 'eligible' },
    // These people have used their invitation: see Registrations to review
    { id: 't11', batchId: 'existing', firstName: 'Bitrus', lastName: 'Audu',  email: 'bitrus.s.audu@example.org', phone: '', departmentId: 'evg', training: 'eligible' },
    { id: 't12', batchId: 'b1', firstName: 'Okafor',   lastName: 'Adaeze',  email: 'okafor.a@example.org',    phone: '', departmentId: 'mul', training: 'eligible' },
    { id: 't13', batchId: 'b2', firstName: 'Mwuese',   lastName: 'Iorfa',  email: 'mwuese.iorfa2@example.org', phone: '', departmentId: 'drm', training: 'eligible' },
    { id: 't14', batchId: 'b2', firstName: 'Yetunde',     lastName: 'Lawal',  email: 'yetunde.lawal@example.org',  phone: '', departmentId: 'drm', training: 'eligible' },
    { id: 't15', batchId: 'b1', firstName: 'Kemi',     lastName: 'Adebayo', email: 'kemi.adebayo@example.org', phone: '', departmentId: 'cho', training: 'eligible' },
    { id: 't16', batchId: 'existing', firstName: 'Uche', lastName: 'Okoro', email: 'uche.okoro@example.org', phone: '', departmentId: 'cho', training: 'eligible' }
  ],

  // Invitations. In the live app the code is long and random, made by the
  // database, and only a scrambled (hashed) copy of it is stored.
  invitations: [
    // The worker's code (no names): any number of people can use it
    { id: 'i00', shared: true, code: 'MSC-HOPE-2027', createdDay: -2, expiresDay: 28 },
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
      answers: { title: 'Bro.', firstName: 'Ndagi', middleName: '', lastName: 'Kolo', birthMonth: 7, birthDay: 22, birthYear: 1986, gender: 'Male', maritalStatus: 'Married',
        email: 'ndagi.kolo@example.org',
        consents: { processing: true, birthday: true, email: true } } },
    { id: 'r02', traineeId: 't01', submittedDay: -44, emailVerifiedDay: -44, status: 'under_review', reviewedById: 'w01',
      answers: { title: 'Sis.', firstName: 'Uduak', middleName: '', lastName: 'Ekpo', birthMonth: 1, birthDay: 30, birthYear: 2001, gender: 'Female', maritalStatus: 'Single',
        email: 'uduak.ekpo@example.org',
        consents: { processing: true, birthday: true, email: true } } },
    { id: 'r03', traineeId: 't11', submittedDay: -5, emailVerifiedDay: -5, status: 'submitted',
      answers: { title: 'Bro.', firstName: 'Bitrus', middleName: 'Sunday', lastName: 'Audu', birthMonth: 9, birthDay: 5, birthYear: 1994, gender: 'Male', maritalStatus: 'Married',
        email: 'bitrus.s.audu@example.org',
        consents: { processing: true, birthday: true, email: true } } },
    { id: 'r04', traineeId: 't12', submittedDay: -4, emailVerifiedDay: -4, status: 'submitted',
      answers: { title: 'Sis.', firstName: 'Okafor', middleName: '', lastName: 'Adaeze', birthMonth: 3, birthDay: 14, birthYear: 1997, gender: 'Female', maritalStatus: 'Single',
        email: 'okafor.a@example.org',
        consents: { processing: true, birthday: true, email: true } } },
    { id: 'r05', traineeId: 't13', submittedDay: -7, emailVerifiedDay: -7, status: 'info_needed', reviewedById: 'w01',
      infoRequest: 'Please tell us which team you serve in at Drama.', infoRequestedDay: -6,
      answers: { title: 'Sis.', firstName: 'Mwuese', middleName: '', lastName: 'Iorfa', birthMonth: 6, birthDay: 2, birthYear: 2001, gender: 'Female', maritalStatus: 'Single',
        email: 'mwuese.iorfa2@example.org',
        consents: { processing: true, birthday: true, email: true } } },
    { id: 'r06', traineeId: 't14', submittedDay: -2, emailVerifiedDay: -2, status: 'submitted',
      answers: { title: 'Sis.', firstName: 'Yetunde', middleName: '', lastName: 'Lawal', birthMonth: 4, birthDay: 18, birthYear: 1987, gender: 'Female', maritalStatus: 'Married', workerKind: 'serving', trainedYear: 2016,
        email: 'yetunde.lawal@example.org',
        consents: { processing: true, birthday: true, email: true } } },
    { id: 'r07', traineeId: 't15', submittedDay: -30, emailVerifiedDay: -30, status: 'rejected', reviewedById: 'w01', decisionDay: -20,
      reason: 'The training record shows the workers’ training was not completed. Please join the next batch.',
      answers: { title: 'Sis.', firstName: 'Kemi', middleName: '', lastName: 'Adebayo', birthMonth: 5, birthDay: 9, birthYear: 1999, gender: 'Female', maritalStatus: 'Single',
        email: 'kemi.adebayo@example.org',
        consents: { processing: true, birthday: true, email: true } } },
    { id: 'r08', traineeId: 't16', submittedDay: -1, emailVerifiedDay: null, status: 'email_pending',
      answers: { title: 'Bro.', firstName: 'Uche', middleName: '', lastName: 'Okoro', birthMonth: 11, birthDay: 3, birthYear: 1998, gender: 'Male', maritalStatus: 'Single',
        email: 'uche.okoro@example.org',
        consents: { processing: true, birthday: true, email: true } } },
    // Approved, finished their details, waiting for the Worker ID · approved, still finishing
    { id: 'r09', workerId: 'w90', invitationId: 'i00', submittedDay: -4, emailVerifiedDay: -4, status: 'approved', reviewedById: 'w01', decisionDay: -3,
      answers: { title: '', firstName: 'Tega', middleName: '', lastName: 'Umukoro', birthMonth: 8, birthDay: 12, birthYear: 2001, gender: 'Male', maritalStatus: 'Single',
        email: 'tega.umukoro@example.org', consents: { processing: true, birthday: true, email: true } } },
    { id: 'r10', workerId: 'w91', invitationId: 'i00', submittedDay: -2, emailVerifiedDay: -2, status: 'approved', reviewedById: 'w01', decisionDay: -1,
      answers: { title: '', firstName: 'Ebiere', middleName: '', lastName: 'Dokubo', birthMonth: 10, birthDay: 21, birthYear: 1999, gender: 'Female', maritalStatus: 'Single',
        email: 'ebiere.dokubo@example.org', consents: { processing: true, birthday: true, email: true } } }
  ],

  // Merges done in Duplicate Records (each can be undone). Starts empty.
  recordMerges: [],

  // ---- Events (Step 2.1) ------------------------------------------------------
  // Kinds of event. The Directorate edits this list on the Events page.
  eventCategories: [
    { id: 'cat-service',      name: 'Church service',            active: true },   // Step 3.5 (fictional services for duty rosters)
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
    { id: 'e03', title: 'Multimedia planning meeting', description: 'Rota and equipment for the new year.',
      categoryId: 'cat-department', format: 'virtual', location: '', virtualLink: 'https://meet.example.org/msc-media', organiserId: 'w02',
      departmentId: 'mul', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: true,
      sessions: [{ id: 'e03-s1', title: '', startsAt: '2027-01-05T18:00:00+01:00', endsAt: '2027-01-05T19:30:00+01:00' }] },
    { id: 'e04', title: 'One on One Evangelism briefing', description: 'Where we’re going, who goes together and what to bring.',
      categoryId: 'cat-team', format: 'in_person', location: 'Church foyer', virtualLink: '', organiserId: 'w14',
      departmentId: 'evg', teamId: 'evg-one', status: 'draft', cancelReason: '', rescheduled: false,
      sessions: [{ id: 'e04-s1', title: '', startsAt: '2027-01-17T07:30:00+01:00', endsAt: '2027-01-17T08:15:00+01:00' }] },
    { id: 'e05', title: 'Workers’ prayer meeting', description: '',
      categoryId: 'cat-prayer', format: 'in_person', location: 'Prayer Hall', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      audience: [{ kind: 'ministry', refId: 'emp' }, { kind: 'leaders', refId: '' }],
      sessions: [{ id: 'e05-s1', title: '', startsAt: '2026-12-18T18:00:00+01:00', endsAt: '2026-12-18T19:30:00+01:00' }] },
    { id: 'e06', title: 'Workers’ appreciation dinner', description: 'An evening to thank every worker.',
      categoryId: 'cat-appreciation', format: 'in_person', location: 'Fellowship Hall', virtualLink: '', organiserId: 'w01',
      departmentId: '', teamId: '', status: 'cancelled', cancelReason: 'Moved to March; the new date will follow.', rescheduled: false,
      sessions: [{ id: 'e06-s1', title: '', startsAt: '2027-02-14T18:00:00+01:00', endsAt: '2027-02-14T21:00:00+01:00' }] },
    { id: 'e07', title: 'Camera and sound rehearsal', description: 'New camera positions before the conference.',
      categoryId: 'cat-team', format: 'in_person', location: 'Media room', virtualLink: '', organiserId: 'w02',
      departmentId: 'mul', teamId: 'mul-av', status: 'draft', cancelReason: '', rescheduled: false,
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

  // Check-in (Step 2.5): [{ sessionId, workerId, checkInAt, checkOutAt, method: qr | search | correction | location (Step 5.3) }].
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
  window.DEMO.events.push({ id: 'e08', title: 'Workers’ briefing before service', description: 'Notices and prayer before the service.',
    categoryId: 'cat-general', format: 'in_person', location: 'Main Auditorium', virtualLink: '', organiserId: 'w01',
    departmentId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
    // Location check-in (Step 5.3): a fictional venue point, 150 m
    checkin: { checkout: true, opensMinutes: 60, location: { on: true, lat: 6.5, lng: 3.35, radius: 150 } },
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
  // A date n days ago at the given time on this device's clock
  var day = function (n, hh, mm) { var d = new Date(); d.setDate(d.getDate() - n); d.setHours(hh, mm || 0, 0, 0); return d; };
  var iso = function (d, plus) { return new Date(d.getTime() + (plus || 0) * 60000).toISOString(); };
  var base = { categoryId: 'cat-general', virtualLink: '', organiserId: '', teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false };
  function ev(id, title, extra, start, mins) {
    D.events.push(Object.assign({ id: id, title: title, description: '', format: 'in_person', location: 'Main Auditorium', departmentId: '' }, base, extra,
      { sessions: [{ id: id + '-s1', title: '', startsAt: iso(start), endsAt: iso(start, mins) }] }));
  }
  var s09 = day(14, 15), s10 = day(10, 19), s11 = day(7, 7, 30), s12 = day(21, 17);
  ev('e09', 'December general workers’ meeting', {}, s09, 120);
  ev('e10', 'Multimedia team prayer (online)', { format: 'virtual', location: '', virtualLink: 'https://example.invalid/media-prayer', departmentId: 'mul' }, s10, 60);
  ev('e11', 'Sunday workers’ briefing', { checkin: { checkout: true, opensMinutes: 60, lateMinutes: 10 } }, s11, 90);
  ev('e12', 'Choir rehearsal', { departmentId: 'cho', location: 'Choir Room' }, s12, 120);
  var rec = function (sid, w, start, inn, out) { D.attendance.push({ sessionId: sid, workerId: w, checkInAt: iso(start, inn), checkOutAt: out == null ? '' : iso(start, out), method: 'qr' }); };
  rec('e09-s1', 'w01', s09, 5); rec('e09-s1', 'w02', s09, 25); rec('e09-s1', 'w05', s09, 0); rec('e09-s1', 'w19', s09, 2);
  rec('e11-s1', 'w01', s11, 0, 55); rec('e11-s1', 'w02', s11, 3, 90); rec('e11-s1', 'w04', s11, 20, 90);
  rec('e12-s1', 'w08', s12, 0);
  var mark = function (sid, w, status, reason, by) { D.attendanceMarks.push({ sessionId: sid, workerId: w, status: status, reason: reason, markedBy: by, markedAt: new Date().toISOString() }); };
  mark('e09-s1', 'w03', 'excused', 'Away for work', 'w02');
  mark('e10-s1', 'w01', 'present', 'Seen on the call', 'w02');
  mark('e01-s1', 'w01', 'excused', 'Travelling that weekend', 'w02');
})();

/* A year of fictional past events with attendance (31 Dec 2026), so Statistics has
   something to show. The same "dice" every time. Some workers joined during those months
   (joined, below); the newest have no attendance yet. w04 missed the last event. */
(function () {
  // Suspended or on leave for a while: not expected at anything then. [worker, status, days ago from, to, why]
  var OFF = [['w17', 'suspended', 18, null, 'Paused while a concern is looked into.'], ['w13', 'on_leave', 27, null, 'Away for six months.'], ['w23', 'suspended', 164, 133, 'Paused for one month after a disagreement in the team.'],
    ['w08', 'on_leave', 213, 184, 'Family visit overseas.'], ['w12', 'suspended', 304, 243, 'Missed duties three times without telling the team.']];
  var D = window.DEMO, NEW = { w04: 170, w21: 140, w10: 105, w19: 75, w16: 50 }, back = function (n, h) { var d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, 0, 0, 0); return d; };
  var iso = function (d, plus) { return new Date(d.getTime() + (plus || 0) * 60000).toISOString(); };
  var dice = function (t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  var all = [D.currentWorker].concat(D.workers).filter(function (w) { return w.id && !w.office && (!w.registration || w.registration === 'approved') && !w.setupPending && !w.idPending; });
  all.forEach(function (w) { if (!w.approvedOn || NEW[w.id]) w.approvedOn = iso(NEW[w.id] ? back(NEW[w.id], 9) : back(400 + Math.floor(dice(w.id) * 700), 9)).slice(0, 10); });
  D.workers.forEach(function (w) { if (w.idPending || w.setupPending) w.approvedOn = iso(new Date()).slice(0, 10); });
  var list = [];
  D.statusBreaks = OFF.map(function (o) { return { worker: o[0], status: o[1], from: iso(back(o[2], 12)).slice(0, 10), to: o[3] == null ? null : iso(back(o[3], 12)).slice(0, 10), reason: o[4] }; });
  var LAST = 355;
  for (var n = 3; n < LAST; n += 14) list.push(['Sunday workers’ briefing', n + (back(n, 8).getDay()), 8, 45, '']);
  for (n = 12; n < LAST; n += 30) { list.push(['General workers’ meeting', n, 10, 120, '']); list.push(['Workers’ prayer night', n + 13, 19, 90, '']); list.push(['Multimedia monthly meeting', n + 6, 19, 90, 'mul']); list.push(['Choir rehearsal', n + 4, 18, 120, 'cho']); list.push(['Evangelism planning meeting', n + 8, 18, 90, 'evg']); }
  list.push(['Year-end workers’ meeting', 1, 19, 90, ''], ['Community outreach day', 75, 9, 300, ''], ['Community outreach day', 257, 9, 300, ''], ['Workers’ conference', 187, 9, 420, ''], ['Easter Sunday service', 270, 8, 180, ''], ['Thanksgiving workers’ dinner', 37, 18, 150, ''],
    ['Workers’ orientation', 341, 9, 180, ''], ['First aid and safety training', 103, 10, 180, ''], ['Leadership workshop', 215, 10, 180, ''], ['Christmas carol service', 8, 18, 120, '']);
  var kind = function (t) { return /briefing|service/.test(t) ? 'cat-service' : /prayer/.test(t) ? 'cat-prayer' : /training|orientation/.test(t) ? 'cat-training' : /workshop/.test(t) ? 'cat-workshop' : /conference/.test(t) ? 'cat-conference' : /dinner/.test(t) ? 'cat-appreciation' : /outreach/.test(t) ? 'cat-other' : 'cat-general'; };
  list.forEach(function (x, i) {
    var start = back(x[1], x[2]), sid = 'past' + i + '-s1';
    D.events.push({ id: 'past' + i, title: x[0], description: '', categoryId: x[4] ? 'cat-department' : kind(x[0]), format: 'in_person', location: 'Main Auditorium', virtualLink: '', organiserId: '', departmentId: x[4], teamId: '', status: 'scheduled', cancelReason: '', rescheduled: false,
      sessions: [{ id: sid, title: '', startsAt: iso(start), endsAt: iso(start, x[3]) }] });
    [D.currentWorker].concat(D.workers).forEach(function (w) {
      if (!w.id) return;
      if (all.indexOf(w) === -1 || w.approvedOn > iso(start).slice(0, 10)) { D.attendanceMarks.push({ sessionId: sid, workerId: w.id, status: 'not_applicable', reason: 'Not a worker yet', markedBy: '', markedAt: iso(start) }); return; }
      if (OFF.some(function (o) { return o[0] === w.id && x[1] <= o[2] && (o[3] == null || x[1] > o[3]); })) { D.attendanceMarks.push({ sessionId: sid, workerId: w.id, status: 'not_applicable', reason: 'Suspended or on leave', markedBy: '', markedAt: iso(start) }); return; }
      if (x[4] && w.departmentId !== x[4] && (w.secondaryDepartments || []).indexOf(x[4]) === -1) return;
      var a = dice(sid + w.id + x[0]), b = dice(w.id + x[0] + sid);
      if (x[1] === 1 && w.id === 'w04') return;
      if (a < 0.72 + 0.24 * dice('w' + w.id) + 0.12 * (dice('d' + x[0] + x[1]) - 0.5) - (w.id === 'w12' ? 0.2 : 0)) D.attendance.push({ sessionId: sid, workerId: w.id, checkInAt: iso(start, b > 0.87 ? 20 : b * 20 - 15), checkOutAt: '', method: 'qr' });
      else if (b < 0.38) D.attendanceMarks.push({ sessionId: sid, workerId: w.id, status: 'excused', reason: 'Traveling', markedBy: '', markedAt: iso(start) });
    });
  });
  // The older sample programs (before the year was filled in) had only a few check-ins: give them the rest
  var has = {}; D.attendance.concat(D.attendanceMarks).forEach(function (r) { has[r.sessionId + '|' + r.workerId] = 1; });
  D.events.forEach(function (e) {
    if (/^past/.test(e.id) || e.departmentId || e.status !== 'scheduled') return;
    e.sessions.forEach(function (s) {
      if (new Date(s.endsAt) > new Date()) return;
      all.forEach(function (w) {
        if (!w.approvedOn || w.approvedOn > s.startsAt.slice(0, 10) || has[s.id + '|' + w.id]) return;
        if (D.statusBreaks.some(function (b) { return b.worker === w.id && b.from <= s.startsAt.slice(0, 10) && (!b.to || b.to > s.startsAt.slice(0, 10)); })) return;
        if (dice(s.id + w.id) < 0.85) D.attendance.push({ sessionId: s.id, workerId: w.id, checkInAt: iso(new Date(s.startsAt), dice(w.id + s.id) * 14 - 12), checkOutAt: '', method: 'qr' });
      });
    });
  });
})();

/* Step 2.8 · demo notifications for the signed-in worker (fictional). In the
   live app the database makes these itself, and only the worker can read
   their own. Times are counted back from now so the demo always looks fresh. */
(function () {
  var D = window.DEMO, ago = function (mins) { return new Date(Date.now() - mins * 60000).toISOString(); };
  D.currentWorker.notify = { invitation: true, cancellation: true, reschedule: true, reminder: true, announcement: true };
  D.notifications = [
    { id: 'n0', kind: 'announcement', announcementId: 'a3', title: 'Announcement: Multimedia team: camera rota for January', body: 'The January camera rota is ready. Please check your dates and tell your team leader by Sunday if you can’t make one.', link: 'announcements.html#a-a3', createdAt: ago(60 * 3), readAt: '' },
    { id: 'n1', kind: 'reminder', eventId: 'e08', title: 'Coming up: Workers’ briefing before service', body: 'Today · Main Auditorium', link: 'meetings.html', createdAt: ago(25), readAt: '' },
    { id: 'n2', kind: 'invitation', eventId: 'e02', title: 'You’re invited: First-quarter workers’ workshop', body: 'Sat, Jan 23, 2027, 9:00 AM', link: 'meetings.html', createdAt: ago(60 * 5), readAt: '' },
    { id: 'n3', kind: 'cancellation', eventId: 'e06', title: 'Cancelled: Workers’ appreciation dinner', body: 'Sun, Feb 14, 2027, 6:00 PM. The hall is being repaired; a new date will follow.', link: 'meetings.html', createdAt: ago(60 * 26), readAt: '' },
    { id: 'n4', kind: 'reschedule', eventId: 'e03', title: 'New time: Multimedia planning meeting', body: 'Now Tue, Jan 5, 2027, 6:00 PM', link: 'meetings.html', createdAt: ago(60 * 24 * 3), readAt: ago(60 * 24 * 2) },
    { id: 'n5', kind: 'invitation', eventId: 'e01', title: 'You’re invited: January general workers’ meeting', body: 'Sun, Jan 10, 2027, 3:00 PM', link: 'meetings.html', createdAt: ago(60 * 24 * 8), readAt: ago(60 * 24 * 7) }
  ];
  D.unreadNotifications = D.notifications.filter(function (n) { return !n.readAt; }).length;
})();

/* Step 3.2 · demo announcements (fictional). departmentId / teamId: whose
   announcement it is (both empty = church-wide); audience: who it is for,
   the same shape as an event's. Dates are counted from now, so some are
   showing, one has ended and one was withdrawn. In the live app the database
   sends each person only the announcements for them (my_announcements). */
(function () {
  var D = window.DEMO, day = 86400000;
  var at = function (days) { return new Date(Date.now() + days * day).toISOString(); };
  function a(id, title, body, group, opts) {
    return Object.assign({ id: id, title: title, body: body, departmentId: group.dept || '', teamId: group.team || '',
      pinned: false, startsAt: at(-1), endsAt: at(30), postedBy: 'Sis. Adaeze Okafor', withdrawnAt: '', withdrawnReason: '',
      audience: group.team ? [{ kind: 'team', refId: group.team }] : group.dept ? [{ kind: 'department', refId: group.dept }] : [{ kind: 'all', refId: '' }] }, opts || {});
  }
  D.announcements = [
    a('a1', 'Workers’ retreat registration is open',
      'The annual workers’ retreat is on February 20. Please register on the Meetings page by January 31 so we can plan meals and transport.\n\nBring your Bible, a notebook and comfortable shoes.',
      {}, { pinned: true, startsAt: at(-2), endsAt: at(40) }),
    a('a2', 'New uniform for the Choir',
      'From the first Sunday in January, Choir members wear the navy and white uniform. Your head of department has the details.',
      {}, { startsAt: at(-5), endsAt: at(25) }),
    a('a3', 'Multimedia team: camera rota for January',
      'The January camera rota is ready. Please check your dates and tell your team leader by Sunday if you can’t make one.',
      { dept: 'mul' }, { startsAt: at(-0.125), endsAt: at(14), postedBy: 'Bro. Babatunde Adeyemi' }),
    a('a4', 'Cameras and sound: sound check moves to 7:15am',
      'From this Sunday, sound check starts at 7:15am so we finish before the workers’ briefing.',
      { team: 'mul-av' }, { startsAt: at(-3), endsAt: at(10), postedBy: 'Bro. Babatunde Adeyemi' }),
    a('a5', 'Choir: extra rehearsal on Thursday',
      'An extra rehearsal for the carol service, Thursday at 6pm in the Choir Room.',
      { dept: 'cho' }, { startsAt: at(-4), endsAt: at(6), postedBy: 'Sis. Folake Ojo' }),
    a('a6', 'Christmas carol service volunteers',
      'Thank you to everyone who served at the carol service.',
      {}, { startsAt: at(-20), endsAt: at(-2) }),
    a('a7', 'Multimedia meeting moved to Saturday',
      'The Multimedia meeting is now on Saturday at 4pm.',
      { dept: 'mul' }, { startsAt: at(-6), endsAt: at(8), postedBy: 'Bro. Babatunde Adeyemi',
        withdrawnAt: at(-5), withdrawnReason: 'The meeting went back to its usual day.' })
  ];
})();

/* Demo talk under announcements, and messages (30 Dec 2026, fictional). The
   signed-in worker is w01; talk: { 'announcement|id' or 'message|id' }. */
(function () {
  var D = window.DEMO, ago = function (min) { return new Date(Date.now() - min * 60000).toISOString(); };
  var c = function (id, by, min, body, parent, tags) { return { tags: tags || [], id: id, authorId: by, at: ago(min), body: body, parentId: parent || null }; };
  D.currentWorker.notify.message = true;
  D.talk = {
    'announcement|a3': { noted: ['w03', 'w04', 'w05', 'w06'], comments: [
      c('k1', 'w05', 150, 'Noted, sir 👍🏿'), c('k2', 'w04', 120, 'Please can I swap January 17 with someone?'),
      c('k3', 'w02', 95, 'Yes. @Bro. Tosan Mogbeyi can you take it?', 'k2', [{ id: 'w05', name: 'Bro. Tosan Mogbeyi' }]), c('k4', 'w05', 60, 'I can 🙌🏿', 'k2')] },
    'announcement|a1': { noted: ['w02', 'w07', 'w08'], comments: [c('k5', 'w07', 900, 'Can we come with our children?')] },
    'message|m1': { noted: ['w05'], comments: [c('k6', 'w04', 40, 'Should we bring the long HDMI cable too?'), c('k7', 'w02', 22, 'Yes please, both of them.', 'k6')] },
    'message|m2': { noted: [], comments: [c('k8', 'w01', 170, 'Good evening, sir. Yes, I’ll be there by 7.'), c('k9', 'w02', 165, 'Thank you. Please bring the spare batteries 🔋')] },
    'message|m3': { noted: ['w01'], comments: [] }
  };
  D.messages = [
    { id: 'm1', kind: 'department', departmentId: 'mul', fromId: 'w02', body: 'Good morning, team. Sunday’s setup starts at 6:30am. Please come with your cables.', at: ago(75), unread: true },
    { id: 'm2', kind: 'person', fromId: 'w02', toId: 'w01', body: 'Adaeze, can you operate camera 2 this Sunday?', at: ago(190), unread: true },
    { id: 'm3', kind: 'team', departmentId: 'mul', teamId: 'mul-av', fromId: 'w02', body: 'The new microphones have arrived. We’ll test them on Thursday at 6pm.', at: ago(60 * 26), unread: false }
  ];
})();

/* A year of fictional announcements that have ended, with their comments (31 Dec 2026):
   [days ago, days shown, department, title, body, [[worker, words, reply to]…]] */
(function () {
  var D = window.DEMO, day = 86400000, at = function (n, min) { return new Date(Date.now() - n * day + (min || 0) * 60000).toISOString(); };
  [[363,21,"","Happy New Year, workers!","Thank you for serving in every department last year. Our first general workers’ meeting is on Saturday, January 10 at 10 AM.",[["w09","Happy New Year, family! Let’s give God our best this year.",""],["w01","Amen 🙏 See you all on the 10th.","y0-0"],["w11","Happy New Year! The choir is ready.",""],["w20","Thank you. Will there be a link for those traveling?",""],["w01","This one is in person only, Dcns. We’ll share the notes after.","y0-3"]]],
    [346,20,"","Workers’ orientation on January 24","A short morning on how we serve, how to check in with your Worker ID and who to speak to. Breakfast is provided.",[["w15","Please can I bring someone who wants to join us?",""],["w01","Yes, bring them along.","y1-0"],["w17","Noted, thank you.",""]]],
    [328,12,"cho","Two new songs for February","The words and recordings are ready. Please learn both before the rehearsal on Tuesday.",[["w11","I love the second one 🎶",""],["w12","Which key are we singing it in?",""],["w08","We’ll start in G and see how it feels.","y2-1"]]],
    [325,7,"","Couples’ dinner on February 14","Married and engaged couples are welcome. Please tell the Marriage Counselling team if you are coming.",[["w18","It will be a lovely evening. Come hungry!",""],["w05","My wife and I will be there.",""],["w03","Count us in 😊",""]]],
    [304,14,"","Evangelism training on March 7","We go through how to welcome people, listen well and follow up. Open to every department.",[["w14","Please come with a pen and a friend.",""],["w23","Will it be recorded?",""],["w15","Yes, the recording will be in Resources.","y4-1"],["w06","Thank you, that helps those of us on duty.",""]]],
    [283,14,"","Easter weekend: who serves when","Good Friday prayer is at 6 PM on April 3. On Easter Sunday, please arrive by 7:30 AM.",[["w22","Drama team will be there from 6:45 for the last practice.",""],["w20","He is risen! Looking forward to it.",""],["w02","Cameras will be set by 7.",""],["w24","I can help carry the chairs on Saturday.",""],["w01","Thank you Emeka, please come for 4 PM.","y5-3"]]],
    [268,14,"","Thank you for Easter","What a weekend! Many families came for the first time. Thank you to every worker who stayed late.",[["w09","To God be the glory 🙌",""],["w14","We have 14 people to call this week. Who can help?",""],["w15","I’ll take five.","y6-1"],["w08","I can take three.","y6-1"],["w11","Glory to God!",""]]],
    [262,10,"","Community outreach day on April 18","We’re giving out food and clothes in the car park from 9 AM. Please bring good, clean clothes this week.",[["w05","I have two boxes. Where do I leave them?",""],["w14","In the foyer, thank you!","y7-0"],["w13","I’ll come with my children. They want to help ❤️",""]]],
    [241,12,"","Mother’s Day service on May 10","We’re honoring every mother. Ushers, please arrive at 8:15 AM.",[["w06","Beautiful. I’m bringing my mom.",""],["w03","Happy Mother’s Day in advance to all our mothers 💐",""]]],
    [220,10,"","Leadership workshop on May 30","For heads, assistants and team leads: planning a month, running a short meeting, and caring for your team.",[["w22","Much needed. Thank you.",""],["w20","Can assistants come too?",""],["w01","Yes, assistants are expected.","y9-1"]]],
    [206,21,"","Workers’ conference, June 26 and 27","Two days of teaching, prayer and rest together. Friday at 6 PM and Saturday from 9 AM.",[["w11","Can’t wait 🔥",""],["w23","Is there somewhere for children on Saturday?",""],["w15","Yes, the children’s room is open all day.","y10-1"],["w12","I’ll be on duty Friday but I’m coming on Saturday.",""]]],
    [185,14,"","Conference: tell us how it went","What should we keep, and what should we change next year?",[["w18","Keep the prayer hour. It was powerful.",""],["w02","More time for questions, please.",""],["w06","The food was excellent 😄",""],["w24","Start a little earlier on Saturday.",""]]],
    [178,14,"","Mid-year general meeting on July 11","We look at attendance so far and plan the retreat in August.",[["w14","I’ll bring the outreach numbers.",""],["w05","Noted.",""],["w20","Is the retreat still in person?",""],["w01","Yes, in the Fellowship Hall.","y12-2"]]],
    [143,14,"","Workers’ retreat on August 22","Bring your Bible, a notebook and comfortable shoes. Lunch is provided.",[["w04","My first retreat here! What time should I arrive?",""],["w01","8:30 is perfect. Welcome, Idara 🤗","y13-0"],["w22","Drama has a short surprise for everyone.",""],["w11","I need the retreat already 😅",""]]],
    [108,10,"","First aid training on September 19","Every department needs at least two trained people. A certificate is given on the day.",[["w21","I’m a nurse. I’d be glad to help teach.",""],["w01","That’s wonderful, thank you Chiamaka!","y14-0"],["w12","Please save me a place.",""]]],
    [87,14,"","Community outreach day on October 17","Same as April: food, clothes and prayer from 9 AM in the church car park.",[["w15","We served 120 people in April. Let’s go for 200.",""],["w10","Happy to join the welcome table.",""],["w05","My boxes are ready again 📦",""],["w23","I can drive the van.",""]]],
    [73,10,"","Thank you for the outreach","213 people were served and 9 asked for a visit. Well done, everyone!",[["w14","God is faithful!",""],["w19","It was a joy to serve on my first outreach.",""],["w03","Photos will be ready on Wednesday 📸",""]]],
    [45,10,"","Thanksgiving dinner on November 24","A thank-you dinner for every worker and your family. Tell us about food allergies by Friday.",[["w13","I can’t eat peanuts, please.",""],["w01","Noted, thank you for telling us.","y17-0"],["w16","Thank you for the warm welcome this month.",""],["w06","I’m making jollof rice 🍚",""],["w20","Then I’m coming early 😂","y17-3"]]],
    [24,16,"","Christmas carol service on December 23","Choir and Drama rehearse together on Saturday, December 19 at 4 PM.",[["w08","Choir, please bring your folders.",""],["w21","Costumes are ready 🎭",""],["w04","Inviting my neighbors!",""],["w09","Let’s fill the house.",""]]],
    [10,7,"","Year-end workers’ meeting on December 29","We close the year together: thanks, attendance and plans for 2027. 7 PM in the Main Auditorium.",[["w18","What a year. Thank you, everyone.",""],["w15","I’ll be there.",""],["w12","I’m traveling and may miss it.",""],["w01","Safe journey, Tonye.","y19-2"]]]].forEach(function (p, i) {
    var id = 'year' + i;
    D.announcements.push({ id: id, title: p[3], body: p[4], departmentId: p[2], teamId: '', pinned: false, startsAt: at(p[0]), endsAt: at(p[0] - p[1]), postedBy: p[2] ? 'Sis. Folake Ojo' : 'Workers’ Directorate',
      withdrawnAt: '', withdrawnReason: '', audience: [p[2] ? { kind: 'department', refId: p[2] } : { kind: 'all', refId: '' }] });
    D.talk['announcement|' + id] = { noted: D.workers.filter(function (w, j) { return w.approvedOn && w.approvedOn < at(p[0]).slice(0, 10) && (!p[2] || w.departmentId === p[2]) && (i * 7 + j * 5) % 11 < 7; }).map(function (w) { return w.id; }),
      comments: p[5].map(function (c, j) { return { id: 'y' + i + '-' + j, authorId: c[0], at: at(p[0], 72 + 47 * j * j), body: c[1], parentId: c[2] || null, tags: [] }; }) };
  });
})();

/* Step 3.3 · demo birthdays (fictional), counted from today so the
   Birthdays page always has some: Babatunde today, Idara in 2 days, w19 in 5,
   Tosan in 12. Onome in 3. Everyone is celebrated (27 Dec 2026). */
(function () {
  var D = window.DEMO;
  var p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: (window.APP || {}).timeZone || undefined, year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(new Date()).forEach(function (x) { p[x.type] = +x.value; });
  var on = function (n) { var d = new Date(Date.UTC(p.year, p.month - 1, p.day + n)); return { m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
  var set = function (id, n, yes) {
    var w = D.workers.filter(function (x) { return x.id === id; })[0], b = on(n);
    if (!w) return;
    w.birthMonth = b.m; w.birthDay = b.d; w.consents = Object.assign({}, w.consents, { birthday: yes });
  };
  set('w02', 0, true); set('w14', -1, true); set('w04', 2, true); set('w19', 5, true); set('w05', 12, true); set('w06', 3, false);
  D.workers.forEach(function (w) { if (w.id === 'w10' || w.id === 'w23') w.consents = Object.assign({}, w.consents, { birthday: true }); });
  D.currentWorker.notify.birthday = true;
  D.notifications.unshift({ id: 'n-bd', kind: 'birthday_notice', title: 'Birthday today: Bro. Babatunde Adeyemi',
    body: 'Multimedia. Wish them a happy birthday.', link: 'birthdays.html', createdAt: new Date(Date.now() - 40 * 60000).toISOString(), readAt: '' });
  D.unreadNotifications = D.notifications.filter(function (n) { return !n.readAt; }).length;
  var ago = function (min) { return new Date(Date.now() - min * 60000).toISOString(); };
  D.birthdayComments = [
    { id: 'bc1', workerId: 'w02', authorId: 'w04', body: 'Happy birthday, sir! Thank you for leading us so well.', at: ago(52) },
    { id: 'bc2', workerId: 'w02', authorId: 'w03', body: 'God bless your new age!', at: ago(31) }
  ];
})();

/* Step 3.4 · demo agenda, minutes and action items (fictional).
   e05 prayer meeting (past): published minutes, minute-taker Yakubu (w03),
   three action items; one is Adaeze's and overdue. e03 Media meeting: agenda
   and draft minutes, minute-taker Idara (w04), one item for Adaeze.
   e01 general meeting: agenda only. Due dates are counted from today. */
(function () {
  var D = window.DEMO;
  var day = function (n) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: (window.APP || {}).timeZone || undefined, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date(Date.now() + n * 86400000)).forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  };
  D.meetingNotes = {
    e05: {
      agenda: '1. Opening prayer\n2. Prayer points for the new year\n3. Prayer rota for January\n4. Closing prayer',
      minuteTakerId: 'w03',
      minutes: { status: 'published', publishedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        body: 'Present: Empowerment members and department leaders.\n\n1. Opening prayer led by the Empowerment ministry.\n2. Prayer points agreed: unity among workers, the new building, and the retreat.\n3. Prayer rota: each department leads one Friday in January.\n4. Closed in prayer at 7:25pm.' }
    },
    e03: {
      agenda: '1. Review of December services\n2. January camera and sound rota\n3. Equipment needs: new microphone stands\n4. Any other business',
      minuteTakerId: 'w04',
      minutes: { status: 'draft', publishedAt: '', body: 'Draft: rota discussed, to be confirmed at the meeting.' }
    },
    e01: {
      agenda: '1. Welcome and opening prayer\n2. Reports from each department\n3. Plans for the first quarter\n4. Workers’ retreat: dates and registration\n5. Closing prayer',
      minuteTakerId: '', minutes: null
    }
  };
  D.actionItems = [
    { id: 'act1', eventId: 'e05', description: 'Send the agreed prayer points to every head of department.', assigneeId: 'w01', dueOn: day(-2), status: 'open' },
    { id: 'act2', eventId: 'e05', description: 'Book the prayer hall for the January Fridays.', assigneeId: 'w03', dueOn: day(-4), status: 'done' },
    { id: 'act3', eventId: 'e05', description: 'Draw up the January prayer rota and share it.', assigneeId: 'w02', dueOn: day(7), status: 'open' },
    { id: 'act4', eventId: 'e03', description: 'Check which Sundays you can cover on camera in January.', assigneeId: 'w01', dueOn: day(5), status: 'open' }
  ];
  D.currentWorker.notify.action_item = true;
  D.notifications.unshift({ id: 'n-act', kind: 'action_item', title: 'Action item: Multimedia planning meeting',
    body: 'Check which Sundays you can cover on camera in January.', link: 'meeting-notes.html?e=e03#actions',
    createdAt: new Date(Date.now() - 90 * 60000).toISOString(), readAt: '' });
  D.unreadNotifications = D.notifications.filter(function (n) { return !n.readAt; }).length;
})();

/* Step 3.5 · fictional Sunday services and duty rosters. The next two
   Sundays (08:00 to 10:30, church time) are made each time the page opens.
   dr0: last week's Sunday briefing (Media, published): Adaeze on Sound desk,
        checked in, so My Schedule shows her as present.
   dr1: next Sunday (Media, published): Camera 1 Tosan (confirmed), Camera 2
        Onome (asked to swap), Sound desk Adaeze and Idara, Projection empty.
   dr2: next Sunday (Evangelism, published): Tosan is also at the welcome table, so both
        rosters warn about the clash.
   dr3: the Sunday after (Media, draft): Camera 1 Babatunde. */
(function () {
  var D = window.DEMO;
  var sunday = function (weeks) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: (window.APP || {}).timeZone || undefined, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    var d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + (7 - dow) + 7 * weeks));
    return d.toISOString().slice(0, 10);
  };
  var svc = function (id, date) {
    D.events.push({ id: id, title: 'Sunday service', description: 'Sunday worship service.', categoryId: 'cat-service',
      format: 'in_person', location: 'Main Auditorium', virtualLink: '', organiserId: 'w01', departmentId: '', teamId: '',
      status: 'scheduled', cancelReason: '', rescheduled: false,
      sessions: [{ id: id + '-s1', title: '', startsAt: date + 'T08:00:00+01:00', endsAt: date + 'T10:30:00+01:00' }] });
  };
  svc('svc1', sunday(0));
  svc('svc2', sunday(1));
  var person = function (id, w, status, reason) { return { id: id, workerId: w, status: status || 'assigned', swapReason: reason || '', decisionNote: '' }; };
  var pos = function (id, name, needed, sort, people) { return { id: id, name: name, needed: needed, sort: sort, people: people || [] }; };
  D.dutyRosters = [
    { id: 'dr0', sessionId: 'e11-s1', departmentId: 'mul', teamId: '', notes: '', status: 'published',
      positions: [pos('dr0-p1', 'Sound desk', 1, 0, [person('d0', 'w01', 'confirmed')])] },
    { id: 'dr1', sessionId: 'svc1-s1', departmentId: 'mul', teamId: '', notes: 'Arrive by 7:15am for the sound check.', status: 'published',
      positions: [pos('dr1-p1', 'Camera 1', 1, 0, [person('d1', 'w05', 'confirmed')]),
                  pos('dr1-p2', 'Camera 2', 1, 1, [person('d2', 'w06', 'swap_requested', 'Travelling that weekend.')]),
                  pos('dr1-p3', 'Sound desk', 2, 2, [person('d3', 'w01'), person('d4', 'w04')]),
                  pos('dr1-p4', 'Projection', 1, 3)] },
    { id: 'dr2', sessionId: 'svc1-s1', departmentId: 'evg', teamId: '', notes: '', status: 'published',
      positions: [pos('dr2-p1', 'Welcome table', 2, 0, [person('d5', 'w05'), person('d6', 'w14', 'confirmed')]),
                  pos('dr2-p2', 'Handing out flyers', 1, 1, [person('d7', 'w15')])] },
    { id: 'dr3', sessionId: 'svc2-s1', departmentId: 'mul', teamId: '', notes: '', status: 'draft',
      positions: [pos('dr3-p1', 'Camera 1', 1, 0, [person('d8', 'w02')])] }
  ];
  D.currentWorker.notify.duty = true;
  D.notifications.unshift({ id: 'n-duty', kind: 'duty', title: 'You’re on duty',
    body: 'Sound desk · Sunday service, ' + new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(sunday(0) + 'T12:00:00Z')) + ', 8:00 AM.', link: 'schedule.html#d-d3',
    createdAt: new Date(Date.now() - 40 * 60000).toISOString(), readAt: '' });
  D.unreadNotifications = D.notifications.filter(function (n) { return !n.readAt; }).length;
})();

/* Step 3.6 · fictional department resources and SOPs (made up for testing).
   Media: a guide edited once, a link, a leaders-only guide and an archived
   guide. Evangelism: one guide. versions = every saved copy, oldest first. */
(function () {
  var D = window.DEMO, ago = function (days) { return new Date(Date.now() - days * 86400000).toISOString(); };
  var v = function (version, change, by, days, extra) { return Object.assign({ version: version, change: change, by: by, at: ago(days) }, extra); };
  var item = function (r) {
    r.versions = r.versions.map(function (x) {
      return Object.assign({ title: r.title, kind: r.kind, body: r.body, url: r.url, audience: r.audience }, x);
    });
    r.version = r.versions.length;
    r.updatedAt = r.versions[r.versions.length - 1].at;
    return r;
  };
  D.resources = [
    item({ id: 'res1', departmentId: 'mul', title: 'Sunday service sound check', kind: 'guide', url: '', audience: 'all', archived: false,
      body: '1. Arrive by 7:15am and switch on the mixer, then the amplifiers.\n2. Check every microphone with the person who will use it.\n3. Play the walk-in music at a low level from 7:45am.\n4. Tell the service coordinator when everything is ready.\n\nIf a microphone fails, swap it for a spare from the blue case and note it in the equipment book.',
      versions: [v(1, 'created', 'Bro. Babatunde Adeyemi', 30, { body: '1. Arrive by 7:30am and switch on the mixer.\n2. Check every microphone.\n3. Tell the service coordinator when ready.' }),
                 v(2, 'edited', 'Rev. Yakubu Haruna', 6)] }),
    item({ id: 'res2', departmentId: 'mul', title: 'Camera rota spreadsheet', kind: 'link', url: 'https://example.invalid/media/camera-rota', audience: 'all', archived: false,
      body: 'The shared rota for camera and projection volunteers.', versions: [v(1, 'created', 'Bro. Babatunde Adeyemi', 20)] }),
    item({ id: 'res3', departmentId: 'mul', title: 'If the live stream fails', kind: 'guide', url: '', audience: 'leaders', archived: false,
      body: 'For leaders on duty.\n\n1. Keep the room recording running.\n2. Restart the streaming computer once.\n3. If it still fails after five minutes, post the agreed message on the church page and tell the Directorate.',
      versions: [v(1, 'created', 'Bro. Babatunde Adeyemi', 15)] }),
    item({ id: 'res4', departmentId: 'evg', title: 'How we visit a nursing home', kind: 'guide', url: '', audience: 'all', archived: false,
      body: '1. Meet in the foyer 30 minutes before we leave, and pray together.\n2. Go in twos and sign in at the front desk.\n3. Listen first, then share a short scripture and a song.\n4. Write down any prayer requests and give them to the head of department.',
      versions: [v(1, 'created', 'Bro. Obinna Eze', 10)] }),
    item({ id: 'res5', departmentId: 'mul', title: 'Old projector start-up steps', kind: 'guide', url: '', audience: 'all', archived: true,
      body: 'Switch on at the wall, wait two minutes, then press the power button twice. (Replaced by the new projector.)',
      versions: [v(1, 'created', 'Bro. Babatunde Adeyemi', 60), v(2, 'archived', 'Rev. Yakubu Haruna', 3)] })
  ];
})();

/* Step 3.7 · fictional profession categories and approval dates (made up for
   testing), so the Statistics page has something to count. The categories
   match the database seed; a few are left blank on purpose ("Not given").
   Approval dates are spread over the last few months, counted back from today. */
(function () {
  var D = window.DEMO;
  var ago = function (days) { return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10); };
  var facts = {
    w01: ['Administration and office work', 150], w02: ['IT and technology', 140], w03: ['Education and training', 140],
    w04: ['Student', 120], w05: ['Arts, design and media', 95], w06: ['Arts, design and media', 70],
    w07: ['Business and sales', 60], w08: ['Health care', 130], w09: ['Education and training', 125],
    w10: ['Student', 40], w11: ['Building, engineering and trades', 88], w12: ['Self-employed or trader', 33],
    w13: ['', 110], w14: ['Public service', 100], w15: ['Health care', 52], w16: ['Student', 20],
    w17: ['', 90], w18: ['Retired', 145], w19: ['IT and technology', 65], w20: ['Education and training', 135],
    w21: ['Health care', 12], w22: ['Arts, design and media', 6], w23: ['IT and technology', 80], w24: ['Building, engineering and trades', 160], w25: ['Building, engineering and trades', 75]
  };
  [D.currentWorker].concat(D.workers || []).forEach(function (w) {
    var f = w && facts[w.id];
    if (!f) return;
    if (w.professionCategory == null) w.professionCategory = f[0];
    if (!w.approvedOn) w.approvedOn = ago(f[1]);
    var n = +w.id.slice(1);                                       // made-up training years; every seventh isn't known
    if (n % 7) w.trainedYear = Math.max([2026, 2024, 2025, 2022, 2026, 2019, 2024, 2015][n % 8], (w.birthYear || 0) + 20);
    if (w.trainedYear && n % 2) { w.trainedMonth = 1 + n % 12; w.trainedDay = 1 + n; }
  });
})();

/* Step 4.1 · fictional volunteer slots and applications (made up for testing).
   Workshop e02: Registration desk (3 needed: Tosan accepted, Onome and Idara
   waiting), Car park marshals (2 needed: Obinna accepted) and Tea and
   refreshments on Day 2 (4 needed: Adaeze accepted). General meeting e01:
   Seating and welcome, closed (Nkem not accepted). This Sunday's service:
   Welcome team, 07:30–08:30, while Adaeze is on the Sound desk (a clash).
   Step 4.2: Mrs. Nkechi Nnaji, a visiting speaker's assistant, helps with Tea. */
(function () {
  var D = window.DEMO, ago = function (hours) { return new Date(Date.now() - hours * 3600000).toISOString(); };
  var app = function (id, w, status, hours, note, decision) {
    return { id: id, workerId: w, status: status, note: note || '', decisionNote: decision || '', appliedAt: ago(hours) };
  };
  var svc = (D.events || []).filter(function (e) { return e.id === 'svc1'; })[0];
  var sunday = svc ? svc.sessions[0].startsAt.slice(0, 10) : '2027-01-03';
  D.volunteerSlots = [
    { id: 'vo1', eventId: 'e02', sessionId: 'e02-s1', title: 'Registration desk', status: 'open', needed: 3,
      description: 'Welcome people, tick them off the list and hand out name badges.',
      startsAt: '2027-01-23T08:00:00+01:00', endsAt: '2027-01-23T10:00:00+01:00',
      applications: [app('va1', 'w05', 'accepted', 72), app('va2', 'w06', 'applied', 30, 'I can stay until 10 but not after.'), app('va3', 'w04', 'applied', 5)] },
    { id: 'vo2', eventId: 'e02', sessionId: 'e02-s1', title: 'Car park marshals', status: 'open', needed: 2,
      description: 'Guide cars into the side car park. High-visibility vests are provided.',
      startsAt: '2027-01-23T08:00:00+01:00', endsAt: '2027-01-23T09:30:00+01:00',
      applications: [app('va4', 'w14', 'accepted', 50)] },
    { id: 'vo3', eventId: 'e02', sessionId: 'e02-s3', title: 'Tea and refreshments', status: 'open', needed: 4,
      description: 'Set out tea, water and snacks for the break, then tidy up.',
      startsAt: '2027-01-24T10:30:00+01:00', endsAt: '2027-01-24T11:30:00+01:00',
      applications: [app('va6', 'w01', 'accepted', 20)],
      // Step 4.2: a helper from outside the church (fictional; not a real number)
      externals: [{ id: 'xv1', name: 'Mrs. Nkechi Nnaji', contact: '0800 000 0101', contactKind: 'phone', consentBy: 'w01', addedAt: ago(40) }] },
    { id: 'vo4', eventId: 'e01', sessionId: 'e01-s1', title: 'Seating and welcome', status: 'closed', needed: 2,
      description: 'Show people to their seats.', startsAt: '2027-01-10T14:15:00+01:00', endsAt: '2027-01-10T15:15:00+01:00',
      applications: [app('va5', 'w15', 'declined', 90, '', 'We have enough people. Thank you!')] },
    { id: 'vo5', eventId: 'svc1', sessionId: 'svc1-s1', title: 'Welcome team', status: 'open', needed: 2,
      description: 'Greet people at the main door before the service.',
      startsAt: sunday + 'T07:30:00+01:00', endsAt: sunday + 'T08:30:00+01:00', applications: [] }
  ];
  // Step 4.3: last week's Sunday briefing (e11), for the Volunteers report.
  // Chairs: Babatunde checked in on time, Idara late, Tosan didn't check in; Mr.
  // Femi Ojo (from outside) was marked present, Mrs. Bola Ade was not.
  // Car park: Adaeze checked in (and left early, which still counts). All fictional.
  var e11 = (D.events || []).filter(function (e) { return e.id === 'e11'; })[0];
  if (e11) {
    var s11 = e11.sessions[0];
    D.volunteerSlots.push({ id: 'vo6', eventId: 'e11', sessionId: s11.id, title: 'Chairs and welcome desk', status: 'open', needed: 5,
      description: 'Set out the chairs and welcome people at the door.', startsAt: s11.startsAt, endsAt: s11.endsAt,
      applications: [app('va7', 'w02', 'accepted', 240), app('va8', 'w04', 'accepted', 230), app('va9', 'w05', 'accepted', 220)],
      externals: [
        { id: 'xv2', name: 'Mr. Femi Ojo', contact: '0800 000 0102', contactKind: 'phone', consentBy: 'w01', addedAt: ago(250), presentAt: s11.startsAt },
        { id: 'xv3', name: 'Mrs. Bola Ade', contact: 'bola.ade@example.org', contactKind: 'email', consentBy: 'w01', addedAt: ago(250) }] });
    var park = new Date(new Date(s11.startsAt).getTime() - 30 * 60000).toISOString();
    D.volunteerSlots.push({ id: 'vo7', eventId: 'e11', sessionId: s11.id, title: 'Car park marshals', status: 'open', needed: 2,
      description: 'Guide cars into the side car park.', startsAt: park, endsAt: s11.startsAt,
      applications: [app('va10', 'w01', 'accepted', 240)] });
  }
  D.currentWorker.notify.volunteer = true;
})();

/* Step 4.4 · fictional breakout groups (made up for testing), as in the
   database seed. Workshop e02, Day 1 afternoon, workers choose: Track A
   (Room 2, 3 places: Tosan, Idara, Folake, so full), Track B (Main Auditorium,
   4 places, nobody yet) and Track C (Media Room, 2 places: Babatunde). Adaeze,
   the demo's signed-in worker, has registered so she can choose. */
(function () {
  var D = window.DEMO;
  var e02 = (D.events || []).filter(function (e) { return e.id === 'e02'; })[0];
  if (!e02) return;
  e02.breakoutChoose = true;
  D.eventResponses = D.eventResponses || [];
  if (!D.eventResponses.some(function (r) { return r.eventId === 'e02' && r.workerId === 'w01'; })) {
    D.eventResponses.push({ eventId: 'e02', workerId: 'w01', response: 'attending' });
  }
  D.breakoutGroups = [
    { id: 'bg1', sessionId: 'e02-s2', name: 'Track A: Leadership', room: 'Room 2', places: 3 },
    { id: 'bg2', sessionId: 'e02-s2', name: 'Track B: Evangelism and visitation', room: 'Main Auditorium', places: 4 },
    { id: 'bg3', sessionId: 'e02-s2', name: 'Track C: Media and sound', room: 'Media Room', places: 2 }
  ];
  D.breakoutChoices = [
    { id: 'bc1', groupId: 'bg1', sessionId: 'e02-s2', workerId: 'w05', how: 'chosen' },
    { id: 'bc2', groupId: 'bg1', sessionId: 'e02-s2', workerId: 'w04', how: 'chosen' },
    { id: 'bc3', groupId: 'bg1', sessionId: 'e02-s2', workerId: 'w08', how: 'chosen' },
    { id: 'bc4', groupId: 'bg3', sessionId: 'e02-s2', workerId: 'w02', how: 'chosen' }
  ];
})();

/* Step 4.5 · fictional meal options (made up for testing), as in the database
   seed. Workshop e02, Day 1 morning (lunch), choices close Wed 20 Jan 2027,
   18:00: Jollof rice and chicken (Tosan, Babatunde), Vegetarian: beans and
   plantain (Idara), No meal (Folake). Adaeze (registered in the 4.4 block above)
   hasn't chosen yet. */
(function () {
  var D = window.DEMO;
  D.mealOptions = [
    { id: 'mo1', sessionId: 'e02-s1', name: 'Jollof rice and chicken', noMeal: false },
    { id: 'mo2', sessionId: 'e02-s1', name: 'Vegetarian: beans and plantain', noMeal: false },
    { id: 'mo3', sessionId: 'e02-s1', name: 'No meal', noMeal: true }
  ];
  D.mealDeadlines = { 'e02-s1': '2027-01-20T17:00:00Z' };
  D.mealChoices = [
    { id: 'mc1', optionId: 'mo1', sessionId: 'e02-s1', workerId: 'w05' },
    { id: 'mc2', optionId: 'mo1', sessionId: 'e02-s1', workerId: 'w02' },
    { id: 'mc3', optionId: 'mo2', sessionId: 'e02-s1', workerId: 'w04' },
    { id: 'mc4', optionId: 'mo3', sessionId: 'e02-s1', workerId: 'w08' }
  ];
})();

/* Step 4.6 · fictional fee and payments (made up for testing), as in the
   database seed. Workshop e02: fee $25, concessions Student $12.50 and
   Waived 0. Tosan paid 5,000 cash; Idara (Student) paid 2,500 by transfer;
   Babatunde's 5,000 transfer was entered twice and the second entry reversed;
   Folake is waived; Ozovehe Onimisi and Rifkatu Garba haven't paid. In the demo
   only, Adaeze (the signed-in worker) has paid 2,000 of her 5,000, so her own
   Payments page has something to show. */
(function () {
  var D = window.DEMO;
  D.eventFees = { e02: { amount: 25, concessions: [{ key: 'student', name: 'Student', amount: 12.5 }, { key: 'waived', name: 'Waived', amount: 0 }] } };
  D.feeConcessions = { 'e02|w04': 'student', 'e02|w08': 'waived' };
  D.payments = [
    { id: 'pay1', receiptNo: 1, eventId: 'e02', workerId: 'w05', kind: 'payment', amount: 25, method: 'cash', reference: '', paidOn: '2026-12-13', corrects: null, reason: '', recordedBy: null, recordedAt: '2026-12-13T10:00:00Z' },
    { id: 'pay2', receiptNo: 2, eventId: 'e02', workerId: 'w04', kind: 'payment', amount: 12.5, method: 'transfer', reference: 'TRF-118204', paidOn: '2026-12-15', corrects: null, reason: '', recordedBy: null, recordedAt: '2026-12-16T08:30:00Z' },
    { id: 'pay3', receiptNo: 3, eventId: 'e02', workerId: 'w02', kind: 'payment', amount: 25, method: 'transfer', reference: 'TRF-120771', paidOn: '2026-12-18', corrects: null, reason: '', recordedBy: null, recordedAt: '2026-12-18T16:10:00Z' },
    { id: 'pay4', receiptNo: 4, eventId: 'e02', workerId: 'w02', kind: 'payment', amount: 25, method: 'transfer', reference: 'TRF-120771', paidOn: '2026-12-18', corrects: null, reason: '', recordedBy: null, recordedAt: '2026-12-18T16:12:00Z' },
    { id: 'pay5', receiptNo: 5, eventId: 'e02', workerId: 'w02', kind: 'reversal', amount: -25, method: 'transfer', reference: 'TRF-120771', paidOn: '2026-12-18', corrects: 'pay4', reason: 'Duplicate entry', recordedBy: null, recordedAt: '2026-12-19T09:00:00Z' },
    { id: 'pay6', receiptNo: 6, eventId: 'e02', workerId: 'w01', kind: 'payment', amount: 10, method: 'cash', reference: '', paidOn: '2026-12-20', corrects: null, reason: '', recordedBy: null, recordedAt: '2026-12-20T12:00:00Z' }
  ];
})();

/* Step 4.7 · fictional merchandise (made up for testing), as in the database
   seed. Church shop: Workers' T-shirt, 6,000, S 10, M 15, L 15, XL 8.
   Workshop (e02): Workshop notebook, 1,500, 40 in stock. Tosan ordered a
   T-shirt (not paid); Idara's T-shirt is paid, to collect; Babatunde's two
   notebooks are paid and collected; Folake cancelled hers. In the demo only,
   Adaeze (the signed-in worker) has a paid notebook waiting to collect. Order
   payments go in DEMO.payments with orderId and no eventId. */
(function () {
  var D = window.DEMO;
  D.merchItems = [
    { id: 'mi3', eventId: null, name: 'MSC cap', price: 15, photo: 'assets/images/shop/cap.svg', description: 'One size, with a strap to adjust at the back.', sizes: [{ size: '', stock: 24 }], onSaleUntil: null, closed: false, createdAt: '2026-12-11T08:00:00Z' },
    { id: 'mi4', eventId: null, name: 'MSC mug', price: 12, photo: 'assets/images/shop/mug.svg', description: 'A white 11 oz mug for the office or home.', sizes: [{ size: '', stock: 4 }], onSaleUntil: null, closed: false, createdAt: '2026-12-11T08:05:00Z' },
    { id: 'mi1', eventId: null, name: 'Workers’ T-shirt', price: 30, photo: 'assets/images/shop/tshirt.svg', description: 'Soft navy cotton with the MSC mark on the front. For services, outreach and rehearsals.', sizes: [{ size: 'S', stock: 10 }, { size: 'M', stock: 15 }, { size: 'L', stock: 15 }, { size: 'XL', stock: 8 }], onSaleUntil: null, closed: false, createdAt: '2026-12-10T08:00:00Z' },
    { id: 'mi2', eventId: 'e02', name: 'Workshop notebook', price: 7.5, photo: 'assets/images/shop/notebook.svg', description: 'Lined, 120 pages, with a ribbon marker.', sizes: [{ size: '', stock: 40 }], onSaleUntil: null, closed: false, createdAt: '2026-12-10T08:05:00Z' },
    // Multimedia's own shop, run by its head (30 Dec 2026)
    { id: 'mi5', eventId: 'mul', name: 'Media crew lanyard', price: 6, photo: 'assets/images/shop/lanyard.svg', description: 'Woven navy lanyard with a clip for your Worker ID.', sizes: [{ size: '', stock: 30 }], onSaleUntil: null, closed: false, createdAt: '2026-12-12T08:00:00Z' }
  ];
  D.merchOrders = [
    { id: 'mo1', orderNo: 1, eventId: null, workerId: 'w05', status: 'ordered', total: 30, lines: [{ itemId: 'mi1', size: 'M', quantity: 1, unitPrice: 30 }], placedAt: '2026-12-14T09:00:00Z' },
    { id: 'mo2', orderNo: 2, eventId: null, workerId: 'w04', status: 'paid', total: 30, lines: [{ itemId: 'mi1', size: 'S', quantity: 1, unitPrice: 30 }], placedAt: '2026-12-15T10:00:00Z', paidAt: '2026-12-16T08:00:00Z' },
    { id: 'mo3', orderNo: 3, eventId: 'e02', workerId: 'w02', status: 'collected', total: 15, lines: [{ itemId: 'mi2', size: '', quantity: 2, unitPrice: 7.5 }], placedAt: '2026-12-16T11:00:00Z', paidAt: '2026-12-17T09:00:00Z', collectedAt: '2026-12-20T11:00:00Z' },
    { id: 'mo4', orderNo: 4, eventId: null, workerId: 'w08', status: 'cancelled', total: 60, lines: [{ itemId: 'mi1', size: 'L', quantity: 2, unitPrice: 30 }], placedAt: '2026-12-17T07:00:00Z', cancelledAt: '2026-12-18T07:00:00Z', cancelReason: 'Cancelled by the worker' },
    { id: 'mo5', orderNo: 5, eventId: 'e02', workerId: 'w01', status: 'paid', total: 7.5, lines: [{ itemId: 'mi2', size: '', quantity: 1, unitPrice: 7.5 }], placedAt: '2026-12-19T09:00:00Z', paidAt: '2026-12-20T10:00:00Z' },
    { id: 'mo6', orderNo: 6, eventId: 'mul', workerId: 'w14', status: 'ordered', total: 12, lines: [{ itemId: 'mi5', size: '', quantity: 2, unitPrice: 6 }], placedAt: '2026-12-28T09:00:00Z' }
  ];
  D.payments = (D.payments || []).concat([
    { id: 'mpay1', receiptNo: 7, eventId: null, orderId: 'mo2', workerId: 'w04', kind: 'payment', amount: 30, method: 'cash', reference: '', paidOn: '2026-12-16', corrects: null, reason: '', recordedBy: null, recordedAt: '2026-12-16T08:00:00Z' },
    { id: 'mpay2', receiptNo: 8, eventId: null, orderId: 'mo3', workerId: 'w02', kind: 'payment', amount: 15, method: 'transfer', reference: 'TRF-121905', paidOn: '2026-12-17', corrects: null, reason: '', recordedBy: null, recordedAt: '2026-12-17T09:00:00Z' },
    { id: 'mpay3', receiptNo: 9, eventId: null, orderId: 'mo5', workerId: 'w01', kind: 'payment', amount: 7.5, method: 'cash', reference: '', paidOn: '2026-12-20', corrects: null, reason: '', recordedBy: null, recordedAt: '2026-12-20T10:00:00Z' }
  ]);
})();

/* 27 Dec 2026 · friendly registration (fictional): one person whose Worker ID
   waits for the Directorate, and one approved person still finishing. */
(function () {
  var D = window.DEMO;
  D.workers.push(
    { id: 'w90', title: 'Bro.', firstName: 'Tega', lastName: 'Umukoro', email: 'tega.umukoro@example.org', phone: '0800 000 0390', birthYear: 2001, birthMonth: 8, birthDay: 12, gender: 'Male', maritalStatus: 'Single',
      city: 'Gaithersburg', state: 'MD', country: 'United States', departmentId: 'mul', team: 'Photography', secondaryDepartments: [], ministries: [],
      registration: 'approved', status: 'active', regNo: '', address: '8 Palm Road', department: 'Multimedia', professionCategory: 'Education and training', profession: 'Teacher', idPending: true, approvedOn: new Date().toISOString().slice(0, 10), photoStatus: 'waiting', photo: 'assets/images/people/tega-umukoro.webp' },
    { id: 'w91', title: 'Sis.', firstName: 'Ebiere', lastName: 'Dokubo', email: 'ebiere.dokubo@example.org', phone: '0800 000 0291', birthYear: 1999, birthMonth: 10, birthDay: 21, gender: 'Female', maritalStatus: 'Single',
      city: 'Germantown', state: 'MD', country: 'United States', departmentId: '', team: '', secondaryDepartments: [], ministries: [],
      registration: 'pending', status: 'active', regNo: '', setupPending: true, photo: 'assets/images/people/ebiere-dokubo.webp' });
  D.notifications.unshift({ id: 'n-reg', kind: 'registration', title: 'Bro. Tega Umukoro has finished registering', body: 'Check their details and photo, then release their Worker ID.',
    link: 'registrations.html?show=release', createdAt: new Date(Date.now() - 6e5).toISOString(), readAt: '' });
  D.unreadNotifications += 1;
})();

/* 30 Dec 2026 · times follow each device's own clock. The hours above are
   written as T09:00:00+01:00 and mean 9:00 AM wherever the demo is opened. */
(function () {
  var seen = [];
  (function walk(o) {
    if (!o || typeof o !== 'object' || seen.indexOf(o) !== -1) return;
    seen.push(o);
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+01:00$/.test(v)) o[k] = new Date(v.slice(0, 19)).toISOString();
      else walk(v);
    });
  })(window.DEMO);
})();
