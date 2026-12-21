export const DEMO_USERS = {
  candidate: {
    id: 'cand-user-0001-4000-8000-000000000001',
    email: 'candidate@kakehashi-bridge.example',
    role: 'candidate',
    portal: 'candidate' as const,
    candidate_id: 'cand-10',
    employer_org_id: undefined,
    user_metadata: {
      full_name: 'Rina Wijaya',
      name: 'Rina Wijaya',
      avatar_url: '/images/character-1.svg',
      portal: 'candidate',
    },
  },
  employer: {
    id: 'emp-user-0002-4000-8000-000000000002',
    email: 'employer@mirai-precision.example',
    role: 'company',
    portal: 'employer' as const,
    candidate_id: undefined,
    employer_org_id: 'org-mirai',
    user_metadata: {
      full_name: 'Kenji Sato (Mirai Precision)',
      name: 'Kenji Sato',
      avatar_url: '/images/partner-mirai.svg',
      portal: 'employer',
      employer_org_id: 'org-mirai',
    },
  },
  admin: {
    id: 'adm-user-0003-4000-8000-000000000003',
    email: 'admin@kakehashi-bridge.example',
    role: 'admin',
    portal: 'admin' as const,
    candidate_id: undefined,
    employer_org_id: undefined,
    user_metadata: {
      full_name: 'Kakehashi Ops Admin',
      name: 'Kakehashi Ops Admin',
      avatar_url: '/images/kb-mark.svg',
      portal: 'admin',
    },
  },
};

export interface KbDataset {
  roles: any[];
  permissions: any[];
  role_permissions: any[];
  user_role: any[];
  profiles: any[];
  profile_educations: any[];
  profile_work_experiences: any[];
  generated_cv: any[];
  user_documents: any[];
  master_document_types: any[];
  companies: any[];
  companies_translation: any[];
  company_branches: any[];
  company_profiles: any[];
  company_profiles_translation: any[];
  company_logos: any[];
  company_jobs: any[];
  job_postings: any[];
  job_posting_translations: any[];
  job_photos: any[];
  job_banner: any[];
  job_applications: any[];
  application_files: any[];
  job_archive: any[];
  company_interview_reservation: any[];
  interview_reservation: any[];
  payment_plans: any[];
  payment_invoices: any[];
  master_bank_accounts: any[];
  conversations: any[];
  messages: any[];
  faq_categories: any[];
  faq: any[];
  news_categories: any[];
  news: any[];
  guides: any[];
  guides_translation: any[];
  steps: any[];
  steps_translation: any[];
  step_guides: any[];
  whyjapan: any[];
  whyjapan_images: any[];
  whyjapan_translation: any[];
  landing_why_kakehashi: any[];
  landing_why_kakehashi_translation: any[];
  why_kakehashi: any[];
  program_stats: any[];
  program_stats_translation: any[];
  landing_page_settings: any[];
  landing_page_settings_translation: any[];
  instagram: any[];
  settings: any[];
  privacy_policy: any[];
  newsletter_subscribers: any[];
  page_banner: any[];
  company_violations: any[];
  talent_showcases: any[];
  talent_showcases_translation: any[];
  talent_showcase_hobbies: any[];
  talent_showcase_hobbies_translation: any[];
  admin_activity_logs: any[];
}

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

export function createSeedKbDataset(): KbDataset {
  const permissions = [
    { id: 'perm-user-login', name: 'user_login_register' },
    { id: 'perm-comp-login', name: 'company_login_register' },
    { id: 'perm-admin-ops', name: 'admin_portal_access' },
  ];

  const roles = [
    { id: 'role-cand', name: 'candidate' },
    { id: 'role-emp', name: 'company' },
    { id: 'role-adm', name: 'admin' },
  ];

  const role_permissions = [
    { id: 'rp-1', role_id: 'role-cand', permission_id: 'perm-user-login' },
    { id: 'rp-2', role_id: 'role-emp', permission_id: 'perm-comp-login' },
    { id: 'rp-3', role_id: 'role-adm', permission_id: 'perm-user-login' },
    { id: 'rp-4', role_id: 'role-adm', permission_id: 'company_login_register' },
    { id: 'rp-5', role_id: 'role-adm', permission_id: 'perm-admin-ops' },
  ];
  role_permissions[3]!.permission_id = 'perm-comp-login';

  const user_role = [
    { id: 'ur-1', user_id: DEMO_USERS.candidate.id, role_id: 'role-cand', role_name: 'candidate' },
    { id: 'ur-2', user_id: DEMO_USERS.employer.id, role_id: 'role-emp', role_name: 'company' },
    { id: 'ur-3', user_id: DEMO_USERS.admin.id, role_id: 'role-adm', role_name: 'admin' },
  ];

  const profiles = [
    {
      id: DEMO_USERS.candidate.id,
      full_name: 'Rina Wijaya',
      email: DEMO_USERS.candidate.email,
      gender: 'female',
      birth_date: '1999-05-14',
      phone: '+62-812-5555-0192',
      address: 'Jl. Sudirman No. 45',
      province: 'DKI Jakarta',
      city: 'Jakarta Selatan',
      jlpt_level: 'N3',
      country: 'Indonesia',
      picture: '/images/character-1.svg',
      cv: '/api/storage/v1/object/public/Uploads/cv/rina-wijaya-demo.pdf',
      registration_method: 'email',
      created_at: daysAgo(45),
    },
    {
      id: 'cand-user-minh',
      full_name: 'Nguyen Quang Minh',
      email: 'minh.nguyen@client.example',
      gender: 'male',
      birth_date: '1998-09-21',
      phone: '+84-90-555-0144',
      jlpt_level: 'N2',
      country: 'Vietnam',
      picture: '/images/character-2.svg',
      registration_method: 'email',
      created_at: daysAgo(30),
    },
  ];

  const companies = [
    {
      id: 'org-mirai',
      company_name: 'Mirai Precision Manufacturing Co., Ltd.',
      company_logo: '/images/partner-mirai.svg',
      industry_sector: 'Industrial Robotics & CNC',
      city: 'Nagoya',
      prefecture: 'Aichi',
      company_status: 'active',
      deleted_at: null,
      created_at: daysAgo(180),
    },
    {
      id: 'org-aoi',
      company_name: 'Aoi Elder Care Group',
      company_logo: '/images/partner-aoi.svg',
      industry_sector: 'Healthcare & Caregiving',
      city: 'Namba',
      prefecture: 'Osaka',
      company_status: 'active',
      deleted_at: null,
      created_at: daysAgo(150),
    },
    {
      id: 'org-setouchi',
      company_name: 'Setouchi Smart Logistics Inc.',
      company_logo: '/images/partner-setouchi.svg',
      industry_sector: 'Maritime & Cold-Chain Logistics',
      city: 'Kobe',
      prefecture: 'Hyogo',
      company_status: 'active',
      deleted_at: null,
      created_at: daysAgo(120),
    },
  ];

  const job_postings = [
    {
      id: 'job-001',
      company_id: 'org-mirai',
      job_title: 'Robotics Cell & CNC Precision Operator',
      job_description: 'Operate multi-axis automated CNC production lines in Nagoya with full SSW visa sponsorship and housing support.',
      industry: 'Industrial Robotics & CNC',
      job_type: 'Tokutei Ginou',
      prefecture: 'Aichi',
      city: 'Nagoya',
      salary_min: 245000,
      salary_max: 310000,
      japanese_level: 'N4',
      recommended: true,
      status: 'active',
      created_at: daysAgo(14),
    },
    {
      id: 'job-002',
      company_id: 'org-aoi',
      job_title: 'Certified Care Specialist (Kaigo)',
      job_description: 'Provide supportive assisted living care in Osaka residential facilities with JLPT study stipends.',
      industry: 'Healthcare & Caregiving',
      job_type: 'Tokutei Ginou',
      prefecture: 'Osaka',
      city: 'Namba',
      salary_min: 230000,
      salary_max: 275000,
      japanese_level: 'N3',
      recommended: true,
      status: 'active',
      created_at: daysAgo(10),
    },
    {
      id: 'job-003',
      company_id: 'org-setouchi',
      job_title: 'Automated Warehouse Systems Coordinator',
      job_description: 'Coordinate barcode sorting and cold-chain dispatch hubs in Kobe Port District.',
      industry: 'Maritime & Cold-Chain Logistics',
      job_type: 'Work Visa',
      prefecture: 'Hyogo',
      city: 'Kobe',
      salary_min: 265000,
      salary_max: 340000,
      japanese_level: 'N2',
      recommended: false,
      status: 'active',
      created_at: daysAgo(4),
    },
  ];

  const company_jobs = [
    {
      id: 'cjob-001',
      company_id: 'org-mirai',
      title: 'Robotics Cell & CNC Precision Operator',
      job_name: 'CNC & Robotics Technician',
      industry: 'Manufacturing & Robotics',
      job_type: 'Full-time (SSW)',
      prefecture: 'Aichi',
      city: 'Nagoya',
      min_jlpt: 'N4',
      salary_min: 245000,
      salary_max: 310000,
      recruitment_count: 12,
      recommended: true,
      status: 'published',
      description: '<p>Full-time technical role operating 5-axis precision machining cells with bilingual onboarding mentors.</p>',
      created_at: daysAgo(12),
      deleted_at: null,
    },
    {
      id: 'cjob-002',
      company_id: 'org-aoi',
      title: 'Clinical Care & Wellness Associate',
      job_name: 'Healthcare Specialist',
      industry: 'Healthcare & Caregiving',
      job_type: 'Full-time (SSW)',
      prefecture: 'Osaka',
      city: 'Osaka City',
      min_jlpt: 'N3',
      salary_min: 230000,
      salary_max: 275000,
      recruitment_count: 18,
      recommended: true,
      status: 'published',
      description: '<p>Supportive care role across modern Osaka assisted living residences with housing allowance.</p>',
      created_at: daysAgo(8),
      deleted_at: null,
    },
    {
      id: 'cjob-003',
      company_id: 'org-setouchi',
      title: 'Port Cold-Chain Inventory Specialist',
      job_name: 'Supply Chain Coordinator',
      industry: 'Logistics',
      job_type: 'Engineer / Specialist Visa',
      prefecture: 'Hyogo',
      city: 'Kobe',
      min_jlpt: 'N2',
      salary_min: 265000,
      salary_max: 340000,
      recruitment_count: 6,
      recommended: false,
      status: 'published',
      description: '<p>Oversee automated temperature-controlled inventory dispatch schedules in Kobe.</p>',
      created_at: daysAgo(5),
      deleted_at: null,
    },
    {
      id: 'cjob-004',
      company_id: 'org-mirai',
      title: 'Quality Assurance Metrology Inspector (Pending Moderation)',
      job_name: 'QA Inspector',
      industry: 'Manufacturing & Robotics',
      job_type: 'Full-time (SSW)',
      prefecture: 'Aichi',
      city: 'Toyota City',
      min_jlpt: 'N3',
      salary_min: 255000,
      salary_max: 300000,
      recruitment_count: 4,
      recommended: false,
      status: 'pending_review',
      description: '<p>Optical inspection and ISO compliance verification role awaiting Admin publication review.</p>',
      created_at: daysAgo(1),
      deleted_at: null,
    },
  ];

  const job_applications = [
    {
      id: 'app-demo-001',
      application_id: 'app-demo-001',
      job_id: 'job-001',
      user_id: DEMO_USERS.candidate.id,
      candidate_id: 'cand-10',
      employer_org_id: 'org-mirai',
      candidate_name: 'Rina Wijaya',
      candidate_jlpt: 'N3',
      candidate_country: 'Indonesia',
      job_title: 'Robotics Cell & CNC Precision Operator',
      stage: 'interview',
      status: 'company_interview_scheduled',
      interview_room: 'kb-mirai-nagoya-01',
      interview_schedule: '2026-12-28 14:00 JST / 12:00 WIB',
      payment_proof_url: null,
      created_at: daysAgo(6),
      updated_at: daysAgo(1),
      audit_log: [
        {
          fromStage: null,
          toStage: 'submitted',
          actorPortal: 'candidate',
          actorUserId: DEMO_USERS.candidate.id,
          timestampIso: daysAgo(6),
          note: 'Initial candidate submission with JLPT N3 certificate',
        },
        {
          fromStage: 'submitted',
          toStage: 'screening',
          actorPortal: 'employer',
          actorUserId: DEMO_USERS.employer.id,
          timestampIso: daysAgo(4),
          note: 'Passed technical screening by Mirai Precision HR',
        },
        {
          fromStage: 'screening',
          toStage: 'interview',
          actorPortal: 'employer',
          actorUserId: DEMO_USERS.employer.id,
          timestampIso: daysAgo(1),
          note: 'Scheduled live Jitsi video interview (kb-mirai-nagoya-01)',
        },
      ],
    },
    {
      id: 'app-demo-002',
      application_id: 'app-demo-002',
      job_id: 'job-002',
      user_id: 'cand-user-minh',
      candidate_id: 'cand-20',
      employer_org_id: 'org-aoi',
      candidate_name: 'Nguyen Quang Minh',
      candidate_jlpt: 'N2',
      candidate_country: 'Vietnam',
      job_title: 'Certified Care Specialist (Kaigo)',
      stage: 'screening',
      status: 'company_interview',
      interview_room: null,
      interview_schedule: null,
      payment_proof_url: null,
      created_at: daysAgo(3),
      updated_at: daysAgo(2),
      audit_log: [
        {
          fromStage: null,
          toStage: 'submitted',
          actorPortal: 'candidate',
          actorUserId: 'cand-user-minh',
          timestampIso: daysAgo(3),
          note: 'Submitted application with JLPT N2 & healthcare experience',
        },
        {
          fromStage: 'submitted',
          toStage: 'screening',
          actorPortal: 'employer',
          actorUserId: 'emp-aoi-user',
          timestampIso: daysAgo(2),
          note: 'Aoi Elder Care Group reviewing credentials',
        },
      ],
    },
  ];

  const landing_page_settings = [
    {
      id: 'lps-1',
      header_logo: '/images/kb-logo.svg',
      footer_logo: '/svg/white-logo.svg',
      banner_title: 'Build Your Global Career Across Borders in Japan',
      banner_subtitle: 'Direct placement with verified Japanese employers across Manufacturing, Caregiving, and Smart Logistics.',
      tagline_title: '<h2>Trusted Cross-Border Placement</h2><p>Zero opaque broker fees &middot; 5-language support</p>',
      why_kakehashi_title: 'Why Japan for Global Talent?',
      why_kakehashi_subtitle: 'Clear visa pathways, workplace safety standards, and structured technical growth.',
      quotes: 'Connecting verified talent in Indonesia, Vietnam, and China with responsible employers across Japan.',
      email: 'contact@kakehashi-bridge.example',
      phone: '+81 3-5555-0188',
      line: 'kakehashi_support',
      line_qr: '/images/qr-code.svg',
      address: '6-10-1 Chiyoda-ku, Tokyo 100-0001, Japan',
      facebook: 'https://kakehashi-bridge.example/social/fb',
      x: 'https://kakehashi-bridge.example/social/x',
      youtube: 'https://kakehashi-bridge.example/social/yt',
      linkedin: 'https://kakehashi-bridge.example/social/in',
      instagram: 'https://kakehashi-bridge.example/social/ig',
      instagram_url: 'https://kakehashi-bridge.example/social/ig',
    },
  ];

  return {
    roles,
    permissions,
    role_permissions,
    user_role,
    profiles,
    profile_educations: [
      { id: 'edu-1', user_id: DEMO_USERS.candidate.id, school_name: 'Politeknik Negeri Jakarta', degree: 'Diploma III Mechanical Engineering', graduation_year: 2022 },
    ],
    profile_work_experiences: [
      { id: 'exp-1', user_id: DEMO_USERS.candidate.id, company_name: 'Nusantara Precision Tools', position: 'CNC Operator', start_date: '2022-08-01', end_date: '2025-12-01' },
    ],
    generated_cv: [
      { id: 'cv-1', profiles_id: DEMO_USERS.candidate.id, created_at: daysAgo(10) },
    ],
    user_documents: [
      {
        id: 'doc-1',
        user_id: DEMO_USERS.candidate.id,
        document_name: 'JLPT N3 Certificate',
        original_name: 'jlpt-n3-certificate.pdf',
        file_path: 'documents/demo/jlpt-n3-certificate.pdf',
        file_size: 245120,
        mime_type: 'application/pdf',
        step_context: 'upload_document',
        created_at: daysAgo(5),
        updated_at: daysAgo(5),
      },
    ],
    master_document_types: [
      { id: 'mdt-1', raw_name: 'jlpt_certificate', name: 'JLPT Language Certificate', step_context: 'upload_document' },
      { id: 'mdt-2', raw_name: 'passport_scan', name: 'Valid Passport Copy', step_context: 'upload_document' },
    ],
    companies,
    companies_translation: [
      { id: 'ct-1', company_id: 'org-mirai', lang: 'en', company_name: 'Mirai Precision Manufacturing Co., Ltd.' },
      { id: 'ct-2', company_id: 'org-aoi', lang: 'en', company_name: 'Aoi Elder Care Group' },
      { id: 'ct-3', company_id: 'org-setouchi', lang: 'en', company_name: 'Setouchi Smart Logistics Inc.' },
    ],
    company_branches: [
      { id: 'br-1', company_id: 'org-mirai', branch_name: 'Nagoya Robotics Plant', prefecture: 'Aichi', city: 'Nagoya' },
    ],
    company_profiles: [
      { id: 'cp-1', business_permit: '有料職業紹介事業 13-ユ-310999 (Demo Synthetic Permit)' },
    ],
    company_profiles_translation: [],
    company_logos: [
      { id: 'cl-1', type: 'ja', image: '/images/partner-mirai.svg' },
      { id: 'cl-2', type: 'ja', image: '/images/partner-aoi.svg' },
      { id: 'cl-3', type: 'ja', image: '/images/partner-setouchi.svg' },
      { id: 'cl-4', type: 'ja', image: '/images/partner-hokuto.svg' },
      { id: 'cl-5', type: 'id', image: '/images/partner-mirai.svg' },
      { id: 'cl-6', type: 'id', image: '/images/partner-setouchi.svg' },
      { id: 'cl-7', type: 'id', image: '/images/partner-aoi.svg' },
      { id: 'cl-8', type: 'id', image: '/images/partner-hokuto.svg' },
    ],
    company_jobs,
    job_postings,
    job_posting_translations: [],
    job_photos: [
      { id: 'jp-1', job_posting_id: 'job-001', image: '/images/cta-han.svg' },
      { id: 'jp-2', job_posting_id: 'job-002', image: '/images/cta-rai.svg' },
      { id: 'jp-3', job_posting_id: 'job-003', image: '/images/cta-sel.svg' },
    ],
    job_banner: [
      { id: 'jb-1', image: '/images/hero.svg', sort: 1 },
    ],
    job_applications,
    application_files: [],
    job_archive: [],
    company_interview_reservation: [
      {
        id: 'cir-1',
        job_application_id: 'app-demo-001',
        start_time_japan: '14:00',
        end_time_japan: '14:45',
        start_time_indo: '12:00',
        end_time_indo: '12:45',
        date: '2026-12-28',
        room_name: 'kb-mirai-nagoya-01',
        reminder_sent: true,
        created_at: daysAgo(1),
        updated_at: daysAgo(1),
      },
    ],
    interview_reservation: [],
    payment_plans: [
      { id: 'pp-1', name: 'COE Documentation Package', amount: 0, currency: 'JPY' },
    ],
    payment_invoices: [],
    master_bank_accounts: [],
    conversations: [
      {
        id: 'conv-1',
        participant_a: DEMO_USERS.candidate.id,
        participant_b: DEMO_USERS.admin.id,
        last_message: 'Your interview room kb-mirai-nagoya-01 is confirmed for 14:00 JST.',
        last_message_at: daysAgo(1),
        created_at: daysAgo(2),
      },
    ],
    messages: [
      {
        id: 'msg-1',
        conversation_id: 'conv-1',
        sender_id: DEMO_USERS.admin.id,
        content: 'Your interview room kb-mirai-nagoya-01 is confirmed for 14:00 JST.',
        is_read: false,
        created_at: daysAgo(1),
      },
    ],
    faq_categories: [
      { id: 'faqc-1', name: 'Visa & Eligibility', sort_order: 1 },
      { id: 'faqc-2', name: 'Interviews & Placement', sort_order: 2 },
    ],
    faq: [
      {
        id: 'faq-1',
        category_id: 'faqc-1',
        question: 'What JLPT level is required for SSW placement?',
        answer: 'Most roles accept JLPT N4 or N3 depending on workplace safety requirements.',
        is_active: true,
      },
      {
        id: 'faq-2',
        category_id: 'faqc-2',
        question: 'How does tenant isolation protect candidate & employer records?',
        answer: 'Each portal request is validated against portal role claims and employer organization IDs at the Edge API.',
        is_active: true,
      },
    ],
    news_categories: [{ id: 'nc-1', name: 'Policy Updates' }],
    news: [
      {
        id: 'news-1',
        slug: '2026-ssw-sectors-expansion',
        title: '2026 Cross-Border Skilled Worker Sector Expansion Overview',
        summary: 'New pathways opened across automated logistics and eldercare robotics support.',
        image: '/images/hero-news.svg',
        category_id: 'nc-1',
        published_at: daysAgo(7),
        created_at: daysAgo(7),
      },
    ],
    guides: [
      {
        id: 'guide-1',
        slug: 'jlpt-n4-interview-prep',
        title: 'Preparing for Your First Technical Interview in Japan',
        content: '<p>Key self-introduction phrases and workplace safety vocabulary.</p>',
        image: '/images/training-learning.svg',
        created_at: daysAgo(12),
      },
    ],
    guides_translation: [],
    steps: [
      { id: 1, title: 'Create Multilingual Profile', content: 'Complete education, skills, and JLPT credentials once.', image: 'join-program' },
      { id: 2, title: 'Interview Online', content: 'Meet verified employers directly with JST/local timezone sync.', image: 'training' },
      { id: 3, title: 'Visa & Relocation', content: 'Track COE paperwork and onboarding milestones transparently.', image: 'working-in-japan' },
    ],
    steps_translation: [],
    step_guides: [],
    whyjapan: [
      { id: 'wj-1', title: 'Clear Visa Pathways', content: 'Structured multi-year SSW & Specialist statuses.', sort_order: 1 },
      { id: 'wj-2', title: 'Workplace Safety', content: 'Strict statutory labor protections and overtime rules.', sort_order: 2 },
      { id: 'wj-3', title: 'Social Insurance Parity', content: 'Health insurance and pension coverage equal to domestic staff.', sort_order: 3 },
      { id: 'wj-4', title: 'Technical Mastery', content: 'Hands-on precision robotics and kaizen practices.', sort_order: 4 },
    ],
    whyjapan_images: [
      { id: 'wji-1', whyjapan_id: 'wj-1', image: '/images/why-japan-1.svg' },
      { id: 'wji-2', whyjapan_id: 'wj-2', image: '/images/why-japan-2.svg' },
      { id: 'wji-3', whyjapan_id: 'wj-3', image: '/images/why-japan-3.svg' },
      { id: 'wji-4', whyjapan_id: 'wj-4', image: '/images/why-japan-4.svg' },
    ],
    whyjapan_translation: [],
    landing_why_kakehashi: [
      { id: 'lwk-1', title: 'Direct Verified Employers', description: 'Apply directly without opaque middleman broker fees.', icon: 'certified', is_active: true, sort_order: 1 },
      { id: 'lwk-2', title: '5-Language Experience', description: 'Native UI across EN, JA, ID, VI, and ZH.', icon: 'join-program', is_active: true, sort_order: 2 },
      { id: 'lwk-3', title: 'End-to-End Visa Tracking', description: 'Real-time milestone updates from screening to departure.', icon: 'working-in-japan', is_active: true, sort_order: 3 },
    ],
    landing_why_kakehashi_translation: [],
    why_kakehashi: [
      {
        id: 'wk-1',
        title: 'Strict Multi-Portal Isolation & Transparent Fees',
        description: 'Candidate profiles are shared only with employers you explicitly apply to, with auditable stage changes.',
        image: '/images/apply-review.svg',
        is_active: true,
        created_at: daysAgo(20),
      },
      {
        id: 'wk-2',
        title: 'Real-Time JST Interview & Relocation Scheduling',
        description: 'Synchronized Japan / Jakarta / Hanoi slot coordination built into every application pipeline.',
        image: '/images/Interview.svg',
        is_active: true,
        created_at: daysAgo(18),
      },
    ],
    program_stats: [
      { id: 'ps-1', name: 'Verified Partner Employers', amount: '140+', order: 1 },
      { id: 'ps-2', name: 'Active Skilled Placements', amount: '1,280+', order: 2 },
      { id: 'ps-3', name: 'Supported Locales', amount: '5', order: 3 },
      { id: 'ps-4', name: 'Visa Approval Rate', amount: '96.4%', order: 4 },
    ],
    program_stats_translation: [],
    landing_page_settings,
    landing_page_settings_translation: [],
    instagram: [
      {
        id: 'ig-1',
        username: '@kakehashi_bridge',
        caption: 'Inside Mirai Precision Nagoya robotics orientation week!',
        media_url: '/images/cta-han.svg',
        permalink: 'https://kakehashi-bridge.example/community/1',
        created_at: daysAgo(2),
      },
      {
        id: 'ig-2',
        username: '@kakehashi_bridge',
        caption: 'Osaka Kaigo team celebrates JLPT N3 exam milestones.',
        media_url: '/images/cta-rai.svg',
        permalink: 'https://kakehashi-bridge.example/community/2',
        created_at: daysAgo(5),
      },
      {
        id: 'ig-3',
        username: '@kakehashi_bridge',
        caption: 'Kobe smart warehouse tour with our Setouchi engineers.',
        media_url: '/images/cta-sel.svg',
        permalink: 'https://kakehashi-bridge.example/community/3',
        created_at: daysAgo(9),
      },
    ],
    settings: [
      { key: 'support_email', value: 'contact@kakehashi-bridge.example' },
    ],
    privacy_policy: [
      { id: 'pp-user', type: 'user', content: '<p>Synthetic demo privacy policy for Kakehashi Bridge.</p>' },
    ],
    newsletter_subscribers: [],
    page_banner: [
      { id: 'pb-why', slug: 'why-kakehashi', image: '/images/banner-company-detail-pc.svg', overlay_opacity: 0.45 },
      { id: 'pb-news', slug: 'news', image: '/images/hero-news.svg', overlay_opacity: 0.45 },
      { id: 'pb-guides', slug: 'guides', image: '/images/training-learning.svg', overlay_opacity: 0.45 },
    ],
    company_violations: [],
    talent_showcases: [],
    talent_showcases_translation: [],
    talent_showcase_hobbies: [],
    talent_showcase_hobbies_translation: [],
    admin_activity_logs: [
      {
        id: 'aal-1',
        action: 'interview_scheduled',
        resource: 'job_applications',
        detail: 'Employer Mirai Precision scheduled Jitsi room kb-mirai-nagoya-01 for candidate Rina Wijaya.',
        created_at: daysAgo(1),
      },
      {
        id: 'aal-2',
        action: 'tenant_guard_verified',
        resource: 'security',
        detail: 'Edge Guard policy verified active across 3 portal scopes (candidate, employer, admin).',
        created_at: daysAgo(2),
      },
    ],
  };
}
