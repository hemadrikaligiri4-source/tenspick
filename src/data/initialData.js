// Tenspick Client Portal — Clean Production Schema & Reference Data
// All operational records (users, projects, deliverables, invoices, etc.) are stored live in Google Sheets.

export const ROLES = {
  CLIENT: 'client',
  CLIENT_TEAM: 'client_team',
  PROJECT_MANAGER: 'project_manager',
  TEAM_MEMBER: 'team_member',
  ADMIN: 'admin',
};

// Initial starter Admin account (additional clients, team members, and PMs are added live in Admin -> Users & Logins)
export const PERSONAS = [
  {
    id: 'user_admin_1',
    role: ROLES.ADMIN,
    name: 'Tenspick Admin',
    email: 'admin@tenspick.com',
    company: 'Tenspick',
    title: 'Administrator',
    avatar: '',
    canApprove: true,
    phone: '',
    whatsapp: '',
    gstNumber: '',
  },
];

export const DEFAULT_HANDOVER_CHECKLIST = [
  { id: 'hc-1', item: 'All final source files and repository transferred', checked: false },
  { id: 'hc-2', item: 'Production cloud hosting, SSL, and DNS credentials handed over', checked: false },
  { id: 'hc-3', item: 'Admin panel login and walkthrough training completed', checked: false },
  { id: 'hc-4', item: 'Final project invoice settled in full', checked: false },
  { id: 'hc-5', item: 'Warranty & SLA support period activated', checked: false },
  { id: 'hc-6', item: 'Maintenance plan (AMC) proposal reviewed', checked: false },
];

export const INITIAL_PROJECTS = [];
export const INITIAL_DELIVERABLES = [];
export const INITIAL_FEEDBACK_ITEMS = [];
export const INITIAL_MILESTONE_CHECKINS = [];
export const INITIAL_FINAL_FEEDBACK = [];
export const INITIAL_MESSAGES = [];
export const INITIAL_FILES = [];
export const INITIAL_INVOICES = [];
export const INITIAL_TICKETS = [];
export const INITIAL_MEETINGS = [];
export const INITIAL_TESTIMONIALS = [];

// Deliverables Templates per Service (Section 7.2 of Requirements)
export const SERVICE_DELIVERABLES_TEMPLATES = {
  'Web Development and E-commerce': [
    { title: 'Sitemap and wireframes', description: 'Information architecture and low-fidelity user flow layouts.' },
    { title: 'UI design mockups (Figma link or PDF)', description: 'Visual screens, responsive breakpoints, and design tokens.' },
    { title: 'Staging / test website link', description: 'Staging environment for client review and testing.' },
    { title: 'Final live website URL', description: 'Production deployment with SSL certificate and custom domain.' },
    { title: 'Source code or repository access', description: 'Git repository transfer with complete commit history.' },
    { title: 'Admin panel login and user guide', description: 'CMS credentials, content editing instructions, and walkthrough.' },
    { title: 'Domain, hosting and SSL details', description: 'Hosting configuration, DNS records, and SSL setup.' },
    { title: 'SEO basics setup', description: 'Meta tags, Open Graph cards, sitemap.xml, and analytics setup.' },
    { title: 'Testing report (mobile, browser, speed)', description: 'Mobile responsiveness, cross-browser, and speed report.' },
  ],
  'Mobile / Application Development and SaaS': [
    { title: 'Requirement document (SRS) and feature list', description: 'Functional specifications, API schemas, and user roles.' },
    { title: 'App design screens and prototype', description: 'Interactive mobile Figma prototype and user flows.' },
    { title: 'Test build (APK / TestFlight link)', description: 'Beta build deployment for iOS TestFlight and Android APK.' },
    { title: 'Play Store / App Store publishing details', description: 'Store metadata, privacy declarations, and submission.' },
    { title: 'API documentation and source code handover', description: 'API docs and source repository handover.' },
    { title: 'User manual and training session recording', description: 'End-user guide and recorded training walkthrough.' },
  ],
  'CRM, POS and Custom Software': [
    { title: 'Process flow and database design', description: 'Entity diagrams, table structure, and workflow logic.' },
    { title: 'Module-wise walkthrough videos', description: 'Walkthroughs covering each core module.' },
    { title: 'Test environment and live system access', description: 'UAT test environment and production access.' },
    { title: 'User roles, credentials and permissions sheet', description: 'Role matrix and access credentials sheet.' },
    { title: 'Data migration report', description: 'Verification report for imported records.' },
    { title: 'Training material and video tutorials', description: 'Operator manuals and onboarding guides.' },
    { title: 'Support and maintenance period details', description: 'SLA response times and support contacts.' },
  ],
  'AI Automation': [
    { title: 'Workflow diagram (what triggers what)', description: 'Node diagram showing triggers, filters, and actions.' },
    { title: 'Tools and integrations used (WhatsApp, Sheets, CRM)', description: 'Inventory of API connectors and fallback paths.' },
    { title: 'Test results and sample outputs', description: 'Test run outputs and accuracy checks.' },
    { title: 'Access details and a how-to-use guide', description: 'Dashboard access and usage instructions.' },
    { title: 'Monitoring and error-handling notes', description: 'Alert thresholds, retry logic, and escalation notes.' },
  ],
  'Creative and Branding (Logo, Video Editing, Thumbnails)': [
    { title: 'Logo Suite & Brand Guidelines', description: 'Concept options, vector PNG/SVG/PDF files, color codes, and fonts.' },
    { title: 'Video Editing Deliverables', description: 'Script/storyboard, draft cut, final video (1080p/4K), and subtitles.' },
    { title: 'Thumbnails & Graphic Assets', description: 'Draft options and final JPG/PNG files in required sizes.' },
    { title: 'Social media creatives', description: 'Post and reel templates with caption notes.' },
  ],
  'Digital Marketing': [
    { title: 'Strategy and content calendar', description: 'Scheduled content roadmap with hooks and briefs.' },
    { title: 'Ad creatives and copy for approval', description: 'Ad variations and copy for review.' },
    { title: 'Campaign reports (reach, clicks, leads, CPL)', description: 'Weekly performance report across reach, clicks, and leads.' },
    { title: 'Monthly performance summary and next-month plan', description: 'Monthly recap and next-month action plan.' },
  ],
};

// Legal and Policy Documents (Section 11 of Requirements)
export const LEGAL_POLICIES = {
  terms: {
    title: 'Terms and Conditions',
    lastUpdated: 'November 2026',
    summary: 'Master conditions governing project scope, client obligations, milestone approvals, and delivery warranties at Tenspick.',
    sections: [
      { heading: '1. Project Scope & Deliverables', content: 'Tenspick agrees to deliver services in accordance with the agreed Scope of Work documented in your Project Details page. Any work requested outside the agreed scope will be evaluated as a separate feature or billed at our standard hourly change rate.' },
      { heading: '2. Client Responsibilities', content: 'Timely project execution relies on client cooperation, including provision of necessary brand assets, API credentials, domain access, and feedback responses within 3 business days of deliverable submissions.' },
      { heading: '3. Acceptance and Approvals', content: 'Deliverables are reviewed through this portal. Clicking "Approve" creates a binding record of delivery acceptance, enabling Tenspick to proceed to subsequent milestones.' },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    lastUpdated: 'November 2026',
    summary: 'How client confidential data, proprietary codebases, credentials, and uploaded files are protected and isolated.',
    sections: [
      { heading: '1. Data Isolation & Role-Based Access', content: 'Your files, deliverables, and invoices are scoped to authorized members of your organization and assigned Tenspick team specialists.' },
      { heading: '2. Encryption & Secure Storage', content: 'All project files, communication logs, and credentials are transmitted over HTTPS/TLS and stored in access-controlled cloud storage.' },
      { heading: '3. Data Retention and Deletion', content: 'Upon final project handover and full contract settlement, clients may request archival or deletion of staging copies.' },
    ],
  },
  revisions: {
    title: 'Revision Policy',
    lastUpdated: 'November 2026',
    summary: 'Clear guidelines on included revisions, what constitutes a revision cycle, and extra revision rates.',
    sections: [
      { heading: '1. Included Revisions', content: 'Every standard Tenspick project contract includes three (3) full revision cycles per major deliverable milestone. A revision cycle encompasses all consolidated feedback provided within that iteration.' },
      { heading: '2. Scope of Revisions', content: 'Revisions encompass visual tweaks, layout rebalancing, typography, color adjustments, copy updates, and minor workflow tuning within the agreed scope. Net-new feature additions are quoted separately.' },
      { heading: '3. Additional Revisions', content: 'If additional revision rounds are requested beyond the 3 included cycles, they are quoted transparently upfront with client consent before work begins.' },
    ],
  },
  handover: {
    title: 'Delivery and Handover Policy',
    lastUpdated: 'November 2026',
    summary: 'Step-by-step process of transitioning production assets, code, hosting accounts, and ownership to your organization.',
    sections: [
      { heading: '1. Final Handover Checklist', content: 'Every project concludes with our 6-point Handover Checklist: source code repository transfer, cloud hosting and SSL credentials transfer, walkthrough training, final invoice clearance, and warranty activation.' },
      { heading: '2. Acceptance Sign-Off', content: 'When all deliverables are marked Approved, the project transitions to "Completed" status and the Final Project Feedback Form opens.' },
    ],
  },
  ownership: {
    title: 'Ownership of Work (IP Rights)',
    lastUpdated: 'November 2026',
    summary: 'Intellectual property rights transfer upon 100% contract payment clearance.',
    sections: [
      { heading: '1. Full Intellectual Property Transfer', content: 'Tenspick assigns 100% of the intellectual property, design copyrights, and custom source code created specifically for the client upon full settlement of all project invoices.' },
      { heading: '2. Third-Party Licenses', content: 'Any open-source components, licensed fonts, or commercial stock media incorporated retain their respective licenses and are declared in your handover package.' },
      { heading: '3. Portfolio Display Rights', content: 'Tenspick showcases completed work in our portfolio only if explicit permission is granted in your Final Feedback Form.' },
    ],
  },
  support: {
    title: 'Support, Warranty & Maintenance (AMC)',
    lastUpdated: 'November 2026',
    summary: 'Post-launch warranty coverage, SLA response windows, and Annual Maintenance options.',
    sections: [
      { heading: '1. Complimentary Warranty Period', content: 'Custom development projects include a complimentary bug-fix warranty starting from the final delivery date. Defects within the agreed scope are fixed at no additional cost.' },
      { heading: '2. Support SLA Response Times', content: 'Critical blockers: response within 4 hours. General bugs and UI inquiries: response within 24 hours. Tickets are tracked live in the Support Tickets tab.' },
      { heading: '3. Annual Maintenance Contracts (AMC)', content: 'Post-warranty retainer plans cover server monitoring, security patching, dependency updates, backups, and dedicated monthly hours.' },
    ],
  },
  confidentiality: {
    title: 'Confidentiality Statement',
    lastUpdated: 'November 2026',
    summary: 'Strict non-disclosure commitments safeguarding your proprietary trade secrets and business strategy.',
    sections: [
      { heading: '1. Strict Non-Disclosure', content: 'Tenspick maintains strict confidentiality regarding all client proprietary information, customer data, product roadmaps, and business operations.' },
      { heading: '2. Non-Compete Guarantee', content: 'Tenspick will never repurpose or reuse your custom proprietary code or confidential client data for any third party.' },
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    lastUpdated: 'November 2026',
    summary: 'Fair milestone-based termination and prorated compensation policies.',
    sections: [
      { heading: '1. Milestone-Based Protection', content: 'Projects are structured in clear milestones (Discover, Design & Build, Launch). In the event of termination before a subsequent milestone begins, unworked milestone funds are refunded.' },
      { heading: '2. Cancellation Notice', content: 'Either party may initiate project termination with 7 days written notice. Payment is due only for deliverables completed, approved, or in active production up to the notice date.' },
    ],
  },
};

export const INITIAL_ADMIN_METRICS = {
  averageRating: 0,
  nps: 0,
  onTimeDeliveryRate: 0,
  pendingApprovalsCount: 0,
  activeRevisionsCount: 0,
  totalProjects: 0,
  completedProjects: 0,
  activeClients: 0,
  totalRevenue: 0,
};
