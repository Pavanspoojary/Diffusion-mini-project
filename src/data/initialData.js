/**
 * Campus Notice & Event Hub
 * Clean X.com Theme - Zero Emojis Policy
 */

export const COMMUNITIES = [
  {
    id: 'AI&DS',
    label: 'AI & Data Science',
    code: 'AI&DS',
    slug: 's/AI&DS',
    members: '280 members',
    description: 'Artificial Intelligence & Data Science Community',
    avatarBg: 'linear-gradient(135deg, #7856ff, #1d9bf0)'
  },
  {
    id: 'AI-ML',
    label: 'AI & Machine Learning',
    code: 'AI-ML',
    slug: 's/AIML',
    members: '240 members',
    description: 'Machine Learning, Neural Systems & Robotics',
    avatarBg: 'linear-gradient(135deg, #f91880, #ff7a00)'
  },
  {
    id: 'CS',
    label: 'Computer Science',
    code: 'CS',
    slug: 's/CS',
    members: '410 members',
    description: 'Computer Science, Systems & Cloud Architecture',
    avatarBg: 'linear-gradient(135deg, #00ba7c, #1d9bf0)'
  },
  {
    id: 'EC',
    label: 'Electronics & Comm.',
    code: 'EC',
    slug: 's/EC',
    members: '320 members',
    description: 'Electronics, VLSI Design & Embedded Systems',
    avatarBg: 'linear-gradient(135deg, #ffd400, #f91880)'
  },
  {
    id: 'MECH',
    label: 'Mechanical Engg.',
    code: 'MECH',
    slug: 's/MECH',
    members: '190 members',
    description: 'Mechanical Engineering, CAD & Automotive Systems',
    avatarBg: 'linear-gradient(135deg, #ff7a00, #ffd400)'
  },
  {
    id: 'CIVIL',
    label: 'Civil Engineering',
    code: 'CIVIL',
    slug: 's/CIVIL',
    members: '140 members',
    description: 'Structural, Environmental & Infrastructure Engineering',
    avatarBg: 'linear-gradient(135deg, #10b981, #059669)'
  }
];

export const BRANCHES = [
  ...COMMUNITIES,
  {
    id: 'MBA',
    label: 'Management Studies (MBA)',
    code: 'MBA',
    department: 'Dept. of Management Studies (MBA)',
    avatarBg: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    isCommunity: false
  },
  {
    id: 'MATHS',
    label: 'Mathematics',
    code: 'MATHS',
    department: 'Dept. of Mathematics',
    avatarBg: 'linear-gradient(135deg, #06b6d4, #0284c7)',
    isCommunity: false
  },
  {
    id: 'PHY',
    label: 'Physics',
    code: 'PHY',
    department: 'Dept. of Physics',
    avatarBg: 'linear-gradient(135deg, #ec4899, #f43f5e)',
    isCommunity: false
  },
  {
    id: 'CHEM',
    label: 'Chemistry',
    code: 'CHEM',
    department: 'Dept. of Chemistry',
    avatarBg: 'linear-gradient(135deg, #14b8a6, #0d9488)',
    isCommunity: false
  }
];

export const CATEGORIES = [
  'All',
  'Academic',
  'Exam',
  'Club',
  'Workshop',
  'Hackathon',
  'Placement'
];

// Structured category menu (supports right-side flyout subcategories)
export const CATEGORY_MENU = [
  { label: 'All' },
  { label: 'Academic' },
  { label: 'Exam' },
  {
    label: 'Club',
    children: [
      'All Clubs',
      'IEEE',
      'ISTE',
      'CSI',
      'IIC',
      'NSS',
      'NCC'
    ]
  },
  { label: 'Workshop' },
  { label: 'Hackathon' },
  { label: 'Placement' },
  {
    label: 'Semester',
    children: [
      '1st Semester',
      '2nd Semester',
      '3rd Semester',
      '4th Semester',
      '5th Semester',
      '6th Semester',
      '7th Semester',
      '8th Semester'
    ]
  },
  {
    label: 'Branch',
    children: [
      'All Branches',
      'Artificial Intelligence & Data Science',
      'Artificial Intelligence & Machine Learning',
      'Computer Science & Engineering',
      'Electronics & Communication Engineering',
      'Electronics Engineering',
      'Mechanical Engineering',
      'Civil Engineering'
    ]
  }
];

export const USERS = {
  student: {
    id: 'user-student',
    name: 'Nishan D Shetty',
    usn: '4MW24AD023',
    email: 'nishan.24ad023@sode-edu.in',
    role: 'Student',
    roleKey: 'student',
    branch: 'AI&DS',
    department: 'Dept. of AI & Data Science',
    handle: '@nishan_ad',
    avatarChar: 'N',
    avatarBg: 'linear-gradient(135deg, #1d9bf0, #7856ff)',
    verified: true,
    verifiedType: 'blue'
  },
  faculty: {
    id: 'user-faculty',
    name: 'Dr. Tejaswini H',
    usn: 'FAC-AI-001',
    role: 'Faculty',
    roleKey: 'faculty',
    branch: 'AI&DS',
    department: 'Dept. of AI & Data Science',
    handle: '@tejaswini_aids',
    avatarChar: 'T',
    avatarBg: '#8e24aa',
    verified: true,
    verifiedType: 'gold',
    lecturerId: 'lec-aids-1'
  },
  coordinator: {
    id: 'user-coordinator',
    name: 'Prof. Sudarshan K',
    usn: 'FAC-COORD-02',
    email: 'sudarshan.ds@sode-edu.in',
    role: 'Event Coordinator',
    roleKey: 'coordinator',
    branch: 'AI&DS',
    department: 'Campus Events Office',
    handle: '@events_coord',
    avatarChar: 'S',
    avatarBg: '#00897b',
    verified: true,
    verifiedType: 'blue'
  },
  admin: {
    id: 'user-admin',
    name: 'Campus Admin',
    email: '01pavan06@gmail.com',
    usn: 'DEV',
    role: 'Dev',
    roleKey: 'admin',
    branch: 'ALL',
    department: 'Campus Hub Admin',
    handle: '@campus_admin',
    avatarChar: 'A',
    avatarBg: '#0f0f11',
    verified: true,
    verifiedType: 'gold',
    canAccessAllDepts: true
  }
};

export const TEACHING_YEAR_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year'
];

export const INITIAL_ANNOUNCEMENTS = [
  {
    id: 'post-algorhythm-2026',
    author: 'Campus Events Office',
    authorRole: 'Event Coordinator',
    handle: '@campus_events',
    department: 'Student Welfare & Cultural Affairs',
    verified: true,
    verifiedType: 'blue',
    avatarChar: 'E',
    avatarBg: '#00897b',
    branch: 'ALL',
    category: 'Club',
    isImportant: true,
    time: 'Just now',
    timestamp: Date.now(),
    articleTitle: 'Introducing ALGO RHYTHM 2K26: A Day of Talent, Rhythm and Celebration',
    text: 'The vibe. The energy. The rhythm. Introducing ALGO RHYTHM 2K26 — where creativity meets culture and memories turn iconic. Join us on November 7, 2026, from 10:00 AM to 4:30 PM at the Open Air Auditorium. Scan to register and get ready for music, dance, and campus celebration.',
    media: '/events/algo-rhythm-2026.jpg',
    mediaKind: 'image',
    linkUrl: 'https://www.instagram.com/reel/De9IDZuyW5v/',
    linkLabel: 'Watch Fest Teaser on Instagram',
    replies: 0,
    reposts: 12,
    likes: 48,
    views: '1.1K',
    isLiked: false,
    isBookmarked: false
  },
  {
    id: 'post-1',
    author: 'Faculty Coordinator',
    authorRole: 'Faculty',
    handle: '@faculty_aids',
    department: 'Dept. of AI & Data Science',
    verified: true,
    verifiedType: 'gold',
    avatarChar: 'F',
    avatarBg: '#8e24aa',
    branch: 'AI&DS',
    category: 'Academic',
    isImportant: true,
    time: '2h',
    timestamp: Date.now() - 7200000,
    text: 'Final Year Project Phase-1 Synopsis Submission & Review Schedule: All 7th & 5th semester AI&DS student batches must upload their project proposals along with literature review matrices before Monday 5:00 PM.',
    linkUrl: 'https://vtu.ac.in',
    replies: 14,
    reposts: 28,
    likes: 86,
    views: '1.2K',
    isLiked: false,
    isBookmarked: true
  },
  {
    id: 'post-2',
    author: 'Campus Events Office',
    authorRole: 'Event Coordinator',
    handle: '@campus_events',
    department: 'Dept. of AI & Data Science',
    verified: true,
    verifiedType: 'blue',
    avatarChar: 'E',
    avatarBg: '#00897b',
    branch: 'AI&DS',
    category: 'Hackathon',
    time: '4h',
    timestamp: Date.now() - 14400000,
    text: 'DevHacks 2026: 24-Hour AI & Edge Intelligence Hackathon. Cash prize pool worth INR 50,000 with industry internship opportunities. Internal event with digital QR attendance tracking at entry and exit.',
    media: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    replies: 32,
    reposts: 74,
    likes: 210,
    views: '3.4K',
    isLiked: true,
    isBookmarked: false
  },
  {
    id: 'post-3',
    author: 'Campus Admin',
    authorRole: 'Administrator',
    handle: '@campus_admin',
    department: 'Campus Administration',
    verified: true,
    verifiedType: 'gold',
    avatarChar: 'A',
    avatarBg: '#0f0f11',
    branch: 'ALL',
    category: 'Exam',
    time: '8h',
    timestamp: Date.now() - 28800000,
    text: 'Semester End Theory Examination Timetable announced for B.E. 3rd, 5th, and 7th semesters. Check the Examination section on the college ERP for lab examination batch allocations and hall ticket issuance requirements.',
    media: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80',
    replies: 9,
    reposts: 112,
    likes: 178,
    views: '4.8K',
    isLiked: false,
    isBookmarked: false
  },
  {
    id: 'post-4',
    author: 'Training & Placement Cell',
    authorRole: 'Placement Coordinator',
    handle: '@placement_cell',
    department: 'T&P Department',
    verified: true,
    verifiedType: 'gold',
    avatarChar: 'P',
    avatarBg: '#1565c0',
    branch: 'ALL',
    category: 'Placement',
    time: '1d',
    timestamp: Date.now() - 86400000,
    text: 'Campus Placement Drive: Bosch & Infosys on-campus pool drives for 2026 graduating batches (AI&DS, CS, and EC). Eligible students must update their verified resume profiles and ensure minimum 7.0 CGPA criteria by Wednesday.',
    media: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
    replies: 19,
    reposts: 63,
    likes: 195,
    views: '2.9K',
    isLiked: false,
    isBookmarked: false
  },
  {
    id: 'post-5',
    author: 'Robotics & IoT Club',
    authorRole: 'Club Coordinator',
    handle: '@robotics_club',
    department: 'Dept. of Electronics & Comm.',
    verified: true,
    verifiedType: 'blue',
    avatarChar: 'R',
    avatarBg: '#2e7d32',
    branch: 'EC',
    category: 'Workshop',
    time: '1d',
    timestamp: Date.now() - 95000000,
    text: 'Hands-on Bootcamp on Embedded Robotics and ARM Cortex Microcontrollers this Saturday in IoT Lab 3. Hardware component kits and development boards will be provided to all registered student teams.',
    replies: 6,
    reposts: 18,
    likes: 72,
    views: '1.1K',
    isLiked: false,
    isBookmarked: false
  },
  {
    id: 'post-6',
    author: 'CSE Department HOD',
    authorRole: 'Faculty',
    handle: '@cse_dept',
    department: 'Dept. of Computer Science & Engg.',
    verified: true,
    verifiedType: 'gold',
    avatarChar: 'C',
    avatarBg: '#00ba7c',
    branch: 'CS',
    category: 'Workshop',
    time: '1d',
    timestamp: Date.now() - 105000000,
    text: 's/CS Deep Dive: Cloud Native Infrastructure & Kubernetes Architecture workshop with industry architects this Friday. All 5th and 7th semester students are requested to complete Docker pre-requisites.',
    replies: 11,
    reposts: 34,
    likes: 142,
    views: '2.1K',
    isLiked: false,
    isBookmarked: false
  },
  {
    id: 'post-7',
    author: 'AI Research Lab',
    authorRole: 'Faculty',
    handle: '@aiml_research',
    department: 'Dept. of AI & Machine Learning',
    verified: true,
    verifiedType: 'blue',
    avatarChar: 'M',
    avatarBg: '#f91880',
    branch: 'AI-ML',
    category: 'Club',
    time: '2d',
    timestamp: Date.now() - 172800000,
    text: 's/AIML Research Circle: Weekly paper reading group on Diffusion Models and Reinforcement Learning from Human Feedback (RLHF). Meets every Thursday at 4:30 PM in Turing Lab.',
    replies: 8,
    reposts: 26,
    likes: 98,
    views: '1.8K',
    isLiked: false,
    isBookmarked: true
  },
  {
    id: 'post-8',
    author: 'Mech Design Center',
    authorRole: 'Faculty',
    handle: '@mech_cad',
    department: 'Dept. of Mechanical Engineering',
    verified: true,
    verifiedType: 'blue',
    avatarChar: 'M',
    avatarBg: '#ff7a00',
    branch: 'MECH',
    category: 'Academic',
    time: '3d',
    timestamp: Date.now() - 259200000,
    text: 's/MECH Certification: Industrial SolidWorks 3D Modeling and FEA Stress Analysis certification batches starting next week. Registration open at the Department CAD Center.',
    replies: 4,
    reposts: 15,
    likes: 64,
    views: '950',
    isLiked: false,
    isBookmarked: false
  }
];

export const INTERNAL_GOOGLE_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSfPzeFRunxDAwmcZNHQDBOziyT3qCQ327DA-4tWFjiGFsvDsg/viewform?usp=publish-editor';

export const INITIAL_EVENTS = [
  {
    id: 'evt-algorhythm-2026',
    type: 'internal',
    title: 'Algo-Rhythm 2026: Annual Cultural & Talent Fest',
    organizer: 'Student Welfare & Cultural Committee, SMVITM',
    date: 'Nov 07, 2026',
    time: '10:00 AM - 04:30 PM',
    venue: 'College Open Air Auditorium',
    poster: '/events/algo-rhythm-2026.jpg',
    banner: '/events/algo-highlight-banner.jpg',
    badge: 'Cultural & Talent Fest',
    highlightTag: 'Live DJ & Stage Events',
    deadline: 'Nov 06, 2026 05:00 PM',
    description: 'The vibe. The energy. The rhythm. Introducing ALGO RHYTHM 2K26 — where creativity meets culture and memories turn iconic. A day of talent, rhythm, and celebration at the Open Air Auditorium.',
    isRegistered: false,
    qrPayload: 'EVENT_ALGORHYTHM_2026',
    link: INTERNAL_GOOGLE_FORM_URL,
    attendance: [
      { usn: '4MW24AD023', name: 'Nishan D Shetty', checkIn: '09:45 AM', checkOut: 'In Progress', status: 'Checked In' },
      { usn: '4MW24AD030', name: 'Prathik Devadiga', checkIn: '09:50 AM', checkOut: 'In Progress', status: 'Checked In' },
      { usn: '4MW23AI012', name: 'Pavan S Poojary', checkIn: '10:02 AM', checkOut: 'In Progress', status: 'Checked In' },
      { usn: '4MW23CS045', name: 'Ananya Hegde', checkIn: '10:15 AM', checkOut: 'In Progress', status: 'Checked In' }
    ]
  },
  {
    id: 'evt-cisc-2026',
    type: 'internal',
    title: 'CISC 2026: Student Symposium Poster Presentation',
    organizer: 'Shri Madhwa Vadiraja Institute of Technology & Management (SMVITM), Bantakal',
    date: 'Dec 19, 2026',
    time: '09:30 AM - 04:30 PM',
    venue: 'SMVITM Campus, Bantakal (Hybrid Mode)',
    poster: '/events/cisc-2026-poster.jpg',
    banner: '/events/cisc-highlight-banner.jpg',
    badge: 'Poster Presentation',
    highlightTag: 'Hybrid Mode',
    deadline: 'Dec 04, 2026',
    description: '2nd International Conference on Computational Intelligence & Smart Communication. The Student Symposium Poster Presentation provides a platform for UG & PG students from all disciplines to showcase research, innovative ideas, and prototypes in AI, Data Analytics, Computer Vision, Cybersecurity, IoT, and Next-Gen Communication. Registration fee: ₹500 per team.',
    isRegistered: false,
    qrPayload: 'EVENT_CISC_POSTER_2026',
    link: INTERNAL_GOOGLE_FORM_URL,
    attendance: [
      { usn: '4MW24AD023', name: 'Nishan D Shetty', checkIn: '09:20 AM', checkOut: 'In Progress', status: 'Checked In' },
      { usn: '4MW24AD030', name: 'Prathik Devadiga', checkIn: '09:25 AM', checkOut: 'In Progress', status: 'Checked In' }
    ]
  },
  {
    id: 'evt-cmr-hackfest-2027',
    type: 'internal',
    title: 'CMR Hackfest 4.0: 36-Hour National Level Hackathon',
    organizer: 'IDEA LAB-CMRCET & Centre for Engineering Education Research (CEER)',
    date: 'Jan 08 - 09, 2027',
    time: '36 Hours Non-Stop (Starts 09:00 AM)',
    venue: 'CMRCET Campus, Medchal Road, Hyderabad',
    poster: '/events/cmr-hackfest-2027.jpg',
    banner: '/events/cmr-highlight-banner.jpg',
    badge: '36-Hour Hackathon',
    highlightTag: '₹2.22 Lakh Prizes',
    deadline: 'Nov 25, 2026',
    description: '36-Hour National Level Hackathon ("It\'s not a bug, It\'s a future"). Industry problem statements across Generative AI, Healthtech, Clean Energy, Robotics & Drones, Smart Education, and IoT. Cash prize pool upto ₹2,22,000 (Winner: ₹1,00,000). Team size: 3-6 students. Registration fee: Rs. 575 per student (includes food & accommodation).',
    isRegistered: false,
    qrPayload: 'EVENT_CMR_HACKFEST_2027',
    link: INTERNAL_GOOGLE_FORM_URL,
    attendance: [
      { usn: '4MW24AD023', name: 'Nishan D Shetty', checkIn: '09:10 AM', checkOut: 'In Progress', status: 'Checked In' }
    ]
  },
  {
    id: 'evt-ideatex-2027',
    type: 'external',
    title: 'IdeateX 2026-27: National Innovation & Grand Challenge Hackathon',
    organizer: 'Kishkinda University & BITM (Ballari)',
    date: 'Feb 27, 2027',
    time: 'Hybrid Mode (Online + Offline)',
    venue: 'Kishkinda University Campus, Ballari',
    poster: '/events/ideatex-2027-poster.jpg',
    banner: '/events/ideatex-highlight-banner.jpg',
    badge: 'Grand Challenge Hackathon',
    highlightTag: '₹10 Lakh Prizes',
    deadline: 'Dec 01, 2026 (Extended)',
    link: 'https://www.ideatex.in',
    description: 'National Innovation & Grand Challenge Competition across Six Frontiers: MedTech, Industry Problems, AgriTech, Smart Spaces, GreenTech, and EdTech. Take real-world problems from idea to working prototype with industry mentorship. Total prize pool ₹10 Lakh. Team size: 4-5 students. Registration fee: ₹1,000 per team. Official website: www.ideatex.in',
    isRegistered: false
  }
];

export const PORTAL_LOGOS = {
  'web-1': '/portals/printin.svg',
  'web-2': '/portals/edmin.svg',
  'web-3': '/portals/vtu.png',
  'web-7': '/portals/smvitm.png',
  'web-8': '/portals/aasare.ico',
  'web-10': '/portals/varnothsava.ico',
  'web-12': '/portals/techfest.png',
  'web-13': '/portals/projecthub.svg',
  'web-14': '/portals/instagram.svg',
  'web-15': '/portals/instagram.svg',
  'web-16': '/portals/instagram.svg',
  'web-17': '/portals/instagram.svg',
  'web-18': '/portals/instagram.svg',
  'web-19': '/portals/instagram.svg',
  'web-20': '/portals/instagram.svg',
  'web-21': '/portals/instagram.svg',
  'web-22': '/portals/instagram.svg',
  'web-23': '/portals/instagram.svg',
  'web-24': '/portals/instagram.svg',
  'web-25': '/portals/instagram.svg'
};

export const INITIAL_WEBSITES = [
  {
    id: 'web-1',
    name: 'PRINTIN PORTAL',
    category: 'Student Utilities',
    description: 'Upload documents from phone or laptop directly to the college reprography centre. Check daily free page quota and queue status.',
    url: 'https://printin.buildwithtba.in/',
    badge: 'Campus Service',
    iconType: 'printer',
    logo: '/portals/printin.svg'
  },
  {
    id: 'web-2',
    name: 'SMVITM EDMIN PORTAL',
    category: 'Academic',
    description: 'Subject-wise attendance tracking, continuous internal evaluation (CIE) scores, and updated class timetables.',
    url: 'https://smvitm.edmin.co/#/login',
    badge: 'Academic ERP',
    iconType: 'database',
    logo: '/portals/edmin.svg'
  },
  {
    id: 'web-3',
    name: 'VTU Exam Results & University Circulars',
    category: 'University',
    description: 'Official Visvesvaraya Technological University circulars, academic calendar, syllabus schemes, and semester grade cards.',
    url: 'https://vtu.ac.in',
    badge: 'University Portal',
    iconType: 'external',
    logo: '/portals/vtu.png'
  },
  {
    id: 'web-4',
    name: 'Digital Central Library (DELNET & IEEE)',
    category: 'Academic',
    description: 'Access 10,000+ technical journals, e-books, previous VTU examination question papers, and reserve library titles.',
    url: 'https://smvitm.ac.in/library',
    badge: 'Library Portal',
    iconType: 'book'
  },
  {
    id: 'web-5',
    name: 'ASV PORTAL',
    category: 'Volunteering',
    description: 'Student volunteering hours logging, blood donation camp registrations, environmental drives, and certificate downloads.',
    url: 'https://asv.sode-edu.in/login',
    badge: 'Volunteering',
    iconType: 'users'
  },
  {
    id: 'web-6',
    name: 'Menntr Portal',
    category: 'Career',
    description: 'Campus hiring drives, placement test preparation material, mock interviews, and technical internship announcements.',
    url: 'https://menntr.in/',
    badge: 'Career & Placement',
    iconType: 'briefcase'
  },
  {
    id: 'web-7',
    name: 'SMVITM Grievance Portal',
    category: 'Student Utilities',
    description: 'Official SMVITM grievance redressal mechanism for students and staff to submit complaints, inquiries, or feedback securely.',
    url: 'https://sode-edu.in/smvitm/grievance/grievance_form/',
    badge: 'Grievance Portal',
    iconType: 'shield',
    logo: '/portals/smvitm.png'
  },
  {
    id: 'web-8',
    name: 'AASARE PORTAL',
    category: 'Student Utilities',
    description: 'Student counseling, mental health guidance, and institutional support services.',
    url: 'https://aasare.sode-edu.in/',
    badge: 'Student Support',
    iconType: 'shield',
    logo: '/portals/aasare.ico'
  },
  {
    id: 'web-9',
    name: 'STUDENT COUNCIL ELECTION PORTAL',
    category: 'Campus Life',
    description: 'Official SMVITM student council digital election and voting authentication portal.',
    url: 'https://smvitm-election.vercel.app/auth/signin',
    badge: 'Elections',
    iconType: 'users'
  },
  {
    id: 'web-10',
    name: 'VARNOTHSAV PORTAL',
    category: 'Campus Life',
    description: 'National-level annual intercollegiate cultural and talent fest of SMVITM.',
    url: 'https://varnothsava.sode-edu.in/',
    badge: 'Cultural Fest',
    iconType: 'external',
    logo: '/portals/varnothsava.ico'
  },
  {
    id: 'web-11',
    name: 'VICHAARA PORTAL',
    category: 'Academic',
    description: 'Research publications, student forum for intellectual discussions, and academic exchange.',
    url: 'https://vichaara.vercel.app/',
    badge: 'Academic Forum',
    iconType: 'book'
  },
  {
    id: 'web-12',
    name: 'TECHFEST 2026 PORTAL',
    category: 'Events',
    description: 'Annual college technical festival website for hackathons, technical paper presentations, and competitions.',
    url: 'https://techfest-26.vercel.app/',
    badge: 'Tech Fest',
    iconType: 'external',
    logo: '/portals/techfest.png'
  },
  {
    id: 'web-13',
    name: 'PROJECT HUB PORTAL',
    category: 'Academic',
    description: 'Collaborative student project workspace for code repositories, submission tracking, and project reviews.',
    url: 'https://wrokspace.vercel.app/',
    badge: 'Project Workspace',
    iconType: 'database',
    logo: '/portals/projecthub.svg'
  },
  {
    id: 'web-14',
    name: 'SMVITM Official Instagram',
    category: 'Social Media',
    description: 'Official Instagram handle of Shri Madhwa Vadiraja Institute of Technology & Management (SMVITM), Bantakal. Campus updates, announcements, and events.',
    url: 'https://www.instagram.com/smvitm.sode/',
    badge: 'Official Instagram',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-15',
    name: 'UTKARSH SMVITM',
    category: 'Social Media',
    description: 'Official Instagram page of Utkarsh — the cultural, literary, and student talent club of SMVITM.',
    url: 'https://www.instagram.com/utkarsh.smvitm/',
    badge: 'Cultural Club',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-16',
    name: 'SPL SMVITM (Premier League)',
    category: 'Social Media',
    description: 'Official Instagram account for SMVITM Premier League — cricket tournament fixtures, player auctions, and live match scores.',
    url: 'https://www.instagram.com/spl.smvitm/',
    badge: 'Sports League',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-17',
    name: 'AIKYA SMVITM',
    category: 'Social Media',
    description: 'Official Instagram page of Aikya SMVITM — youth forum for community service, cultural unity, and social awareness.',
    url: 'https://www.instagram.com/aikya.smvitm/',
    badge: 'Youth Forum',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-18',
    name: 'CODE TROOPERS',
    category: 'Social Media',
    description: 'Student coding community and developer club of Computer Science & Engineering department at SMVITM.',
    url: 'https://www.instagram.com/code.troopers/',
    badge: 'Tech Community',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-19',
    name: 'MBA SMVITM',
    category: 'Social Media',
    description: 'Official Instagram page for Department of Management Studies (MBA) at SMVITM Bantakal.',
    url: 'https://www.instagram.com/mba.smvitm/',
    badge: 'MBA Dept',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-20',
    name: 'VARNOTHSAVA 2026',
    category: 'Social Media',
    description: 'Official Instagram handle for Varnothsava 2026 — the annual national-level intercollegiate techno-cultural fest of SMVITM.',
    url: 'https://www.instagram.com/varnothsava.2026/',
    badge: 'Cultural Fest',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-21',
    name: 'NIRAMAYA SMVITM',
    category: 'Social Media',
    description: 'Official Instagram account of Niramaya — student health, wellness, hygiene awareness, and blood donation wing of SMVITM.',
    url: 'https://www.instagram.com/niramayabantakal/',
    badge: 'Health & Wellness',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-22',
    name: 'TECHNOCRATORS ECE',
    category: 'Social Media',
    description: 'Official Instagram page of Technocrators, the Electronics & Communication Engineering student association of SMVITM.',
    url: 'https://www.instagram.com/technocrators_ece/',
    badge: 'ECE Association',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-23',
    name: 'THE LEGITTS 2026',
    category: 'Social Media',
    description: 'Official Instagram account for The Legitts (Batch of 2026) student community, celebrations, and campus memories.',
    url: 'https://www.instagram.com/the_legittts_2026/',
    badge: 'Student Community',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-24',
    name: 'MOTOMANIA 2K26',
    category: 'Social Media',
    description: 'Official Instagram page of Motomania — the automotive and mechanical engineering enthusiast club of SMVITM.',
    url: 'https://www.instagram.com/motomania_2k26/',
    badge: 'Auto & Mech Club',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  },
  {
    id: 'web-25',
    name: 'IGNITE AI&DS',
    category: 'Social Media',
    description: 'Official Instagram page of Ignite — Department of Artificial Intelligence & Data Science student association at SMVITM.',
    url: 'https://www.instagram.com/ignite.ai_ds/',
    badge: 'AI&DS Forum',
    iconType: 'instagram',
    logo: '/portals/instagram.svg'
  }
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    type: 'notice',
    title: 'New Notice for AI&DS',
    body: 'Faculty Coordinator posted: Final Year Project Phase-1 Synopsis Submission Schedule.',
    time: '2h ago',
    unread: true
  },
  {
    id: 'notif-2',
    type: 'event',
    title: 'Event Registration Reminder',
    body: 'DevHacks 2026 registration deadline is approaching on Oct 26, 2026.',
    time: '4h ago',
    unread: true
  },
  {
    id: 'notif-3',
    type: 'attendance',
    title: 'Attendance Recorded',
    body: 'QR Check-In confirmed for Student (USN202601) at DevHacks 2026 entry.',
    time: '1d ago',
    unread: false
  }
];
