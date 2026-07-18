// VarsityOS · Data Model & System Constants
export const ROLES = {
  admin:          { label: "Admin",          color: "#9C5CFF", rank: 100 },
  branch_manager: { label: "Branch Manager", color: "#FFC107", rank: 80 },
  team_member:    { label: "Team Member",    color: "#0080FF", rank: 50 },
  intern:         { label: "Intern",         color: "#22C0E8", rank: 30 },
  partner:        { label: "Partner",        color: "#FF6B9D", rank: 20 },
  aggregator:     { label: "Aggregator",     color: "#8B5CF6", rank: 15 },
  student:        { label: "Student",        color: "#00C896", rank: 10 },
};

export const DEFAULT_PERMISSIONS = {
  admin: {
    dashboard:true, leads:true, clients:true, tasks:true, team:true, branches:true,
    scholarships:true, marketing:true, coursefinder:true, appointments:true,
    payments:true, accounts:true, chat:true, blog:true, settings:true,
    seeAllBranches:true, manageSalary:true, manageCommission:true,
    approveDocuments:true, manageRoles:true, viewAgreements:true, manageAggregators:true, viewCommissionSheet:true,
  },
  branch_manager: {
    dashboard:true, leads:true, clients:true, tasks:true, team:true, branches:true,
    scholarships:true, marketing:true, coursefinder:true, appointments:true,
    payments:true, accounts:true, chat:true, blog:false, settings:false,
    seeAllBranches:false, manageSalary:true, manageCommission:false,
    approveDocuments:true, manageRoles:false, viewAgreements:true, manageAggregators:true, viewCommissionSheet:true,
  },
  team_member: {
    dashboard:true, leads:true, clients:true, tasks:true, team:false, branches:false,
    scholarships:true, marketing:false, coursefinder:true, appointments:true,
    payments:false, accounts:true, chat:true, blog:false, settings:false,
    seeAllBranches:false, manageSalary:false, manageCommission:false,
    approveDocuments:true, manageRoles:false, viewAgreements:true,
  },
  intern: {
    dashboard:true, leads:true, clients:true, tasks:true, team:false, branches:false,
    scholarships:true, marketing:false, coursefinder:true, appointments:true,
    payments:false, accounts:false, chat:true, blog:false, settings:false,
    seeAllBranches:false, manageSalary:false, manageCommission:false,
    approveDocuments:false, manageRoles:false, viewAgreements:true,
  },
  partner: {
    dashboard:true, leads:true, clients:false, tasks:false, team:false, branches:false,
    scholarships:true, marketing:false, coursefinder:true, appointments:false,
    payments:false, accounts:false, chat:true, blog:false, settings:false,
    seeAllBranches:false, manageSalary:false, manageCommission:false,
    approveDocuments:false, manageRoles:false, viewAgreements:true, seeReferralStatus:true,
  },
  aggregator: {
    dashboard:true, leads:false, clients:true, tasks:false, team:false, branches:false,
    scholarships:false, marketing:false, coursefinder:false, appointments:false,
    payments:false, accounts:false, chat:false, blog:false, settings:false,
    seeAllBranches:false, manageSalary:false, manageCommission:false,
    approveDocuments:false, manageRoles:false, viewAgreements:true,
  },
  student: {
    dashboard:true, leads:false, clients:true, tasks:false, team:false, branches:false,
    scholarships:true, marketing:false, coursefinder:true, appointments:true,
    payments:true, accounts:false, chat:true, blog:false, settings:false,
    seeAllBranches:false, manageSalary:false, manageCommission:false,
    approveDocuments:false, manageRoles:false, viewAgreements:true,
  },
};

export const DEFAULT_POSITIONS = [
  "Counselor", "Senior Counselor", "Admission Officer", "Visa Officer",
  "Documentation Officer", "Marketing Executive", "Branch Manager",
  "Accountant", "Front Desk", "IT Support",
];

export const LEAD_STATUSES = ["New","Contacted","Counseling","Interested","Documents","Ready to Convert","Converted","Lost"];
export const LEAD_STATUS_COLOR = {
  "New":"#5A7090","Contacted":"#0080FF","Counseling":"#FFC107","Interested":"#00C896",
  "Documents":"#9C5CFF","Ready to Convert":"#FF9800","Converted":"#4CAF50","Lost":"#F44336",
};

export const APPLICATION_STAGES = [
  "Document Collection","Documents Verified","University Applied",
  "Offer Received","Offer Accepted","CAS/COE Issued","Enrolled",
];

export const VISA_STAGES = [
  "Visa Prep","Documents Ready","Financial Docs","Application Submitted",
  "Biometrics/Interview","Visa Decision","Visa Approved",
];

export const DOC_STATUS = {
  pending:  { label:"Pending Upload",   color:"#5A7090" },
  uploaded: { label:"Uploaded",         color:"#0080FF" },
  review:   { label:"Under Review",     color:"#FFC107" },
  approved: { label:"Approved",         color:"#4CAF50" },
  rejected: { label:"Rejected",         color:"#F44336" },
};

export const DEFAULT_APP_DOCS = [
  { name:"Passport", note:"সব পাতা স্পষ্ট, মেয়াদ কমপক্ষে ৬ মাস থাকতে হবে।", required:true },
  { name:"Academic Transcripts", note:"সব সেমিস্টার/বছরের নম্বরপত্র, attested।", required:true },
  { name:"Certificates", note:"SSC, HSC/সমমান সব সার্টিফিকেট।", required:true },
  { name:"IELTS/English Test", note:"বৈধ score report, মেয়াদ ২ বছরের মধ্যে।", required:true },
  { name:"Statement of Purpose (SOP)", note:"কেন এই কোর্স/university — ৫০০-১০০০ শব্দ।", required:true },
  { name:"Recommendation Letters", note:"২টি — শিক্ষক/নিয়োগকর্তার কাছ থেকে।", required:false },
  { name:"CV/Resume", note:"সর্বশেষ, ১-২ পাতা।", required:false },
  { name:"Bank Statement", note:"টিউশন+খরচ কভার করার মতো, ২৮ দিন পুরনো।", required:true },
];

export const DEFAULT_VISA_DOCS = [
  { name:"Valid Passport", note:"মেয়াদ পুরো কোর্স সময় + ৬ মাস।", required:true },
  { name:"CAS/COE/Offer Letter", note:"University থেকে official।", required:true },
  { name:"Financial Proof", note:"ব্যাংক ব্যালেন্স/loan/sponsor।", required:true },
  { name:"Tuition Payment Proof", note:"প্রথম কিস্তি/deposit রসিদ।", required:true },
  { name:"Visa Application Form", note:"অনলাইন পূরণ করে print।", required:true },
  { name:"Visa Fee Payment", note:"ফি জমার রসিদ।", required:true },
  { name:"Medical/TB Certificate", note:"অনুমোদিত ক্লিনিক থেকে।", required:true },
  { name:"Biometrics Appointment", note:"VFS/embassy বুকিং।", required:false },
];

export const COUNTRIES = ["UK","USA","Canada","Australia","Germany","Ireland","Korea","Belgium","Japan","Sweden","New Zealand","Other"];

export const DEFAULT_COMMISSION_RULES = {
  UK:        { type:"fixed", amount:15000, currency:"BDT" },
  USA:       { type:"fixed", amount:20000, currency:"BDT" },
  Canada:    { type:"fixed", amount:18000, currency:"BDT" },
  Australia: { type:"fixed", amount:18000, currency:"BDT" },
  Germany:   { type:"fixed", amount:12000, currency:"BDT" },
  Korea:     { type:"fixed", amount:10000, currency:"BDT" },
  Other:     { type:"percent", amount:10,  currency:"BDT" },
};

export const DEFAULT_REFERRAL_RATES = { stage1: 1000, stage2: 10000 };

export const DEFAULT_VISA_PAYOUT_DELAY_MONTHS = {
  UK: 4, USA: 3, Canada: 3, Australia: 3, Germany: 2, Korea: 2, Other: 3,
};
export const DEFAULT_PARTNER_COMMISSION = {
  fileOpenAmount: 2000,
  visaAmount: 8000,
};

export const DEFAULT_PAYROLL_RULES = {
  latePerMinute: 20,
  gracePeriodMinutes: 15,
  leaveWithoutNoticeCut: 1000,
  noticeRequiredDays: 1,
  officeStartTime: "10:00",
  officeEndTime: "18:00",
  bonusOnTarget: 5000,
  workingDaysPerMonth: 26,
};

export const DEFAULT_BRANCH_REVENUE_SHARE = 15;

export const EXPENSE_CATEGORIES = [
  "Office Rent","Utilities","Salaries","Inventory","Digital Marketing",
  "Offline Marketing","Travel","Software/Tools","Miscellaneous",
];

export const PAYMENT_METHODS = ["SSLCommerz","bKash","Nagad","Bank Transfer","Cash","Card"];
export const PAYMENT_PURPOSES = ["Service Charge","Application Fee","Visa Fee","Tuition Deposit","Consultation","Other"];

export const SOCIAL_PLATFORMS = [
  { key:"facebook_group", label:"Facebook Group", icon:"👥", color:"#1877F2" },
  { key:"facebook_page",  label:"Facebook Page",  icon:"📘", color:"#1877F2" },
  { key:"whatsapp_group", label:"WhatsApp Group", icon:"💬", color:"#25D366" },
  { key:"youtube",        label:"YouTube",        icon:"▶️", color:"#FF0000" },
  { key:"instagram",      label:"Instagram",      icon:"📷", color:"#E4405F" },
  { key:"linkedin",       label:"LinkedIn",       icon:"💼", color:"#0A66C2" },
  { key:"tiktok",         label:"TikTok",         icon:"🎵", color:"#000000" },
];

export const COLLECTIONS = {
  profiles:      "profiles",
  leads:         "leads",
  clients:       "clients",
  applications:  "applications",
  visaApps:      "visaApplications",
  documents:     "documents",
  tasks:         "tasks",
  branches:      "branches",
  scholarships:  "scholarships",
  courses:       "courses",
  banners:       "banners",
  utmLinks:      "utmLinks",
  appointments:  "appointments",
  payments:      "payments",
  invoices:      "invoices",
  salaries:      "salaries",
  commissions:   "commissions",
  referrals:     "referrals",
  expenses:      "expenses",
  agreements:    "agreements",
  attendance:    "attendance",
  messages:      "messages",
  blogs:         "blogs",
  notifications: "notifications",
  settings:      "settings",
  activityLog:   "activityLog",
  aggregators:   "aggregators",
  universityAggregators: "universityAggregators",
  universityAggregatorHistory: "universityAggregatorHistory",
  aggregatorCommissions: "aggregatorCommissions",
  documentVersions: "documentVersions",
  communicationThreads: "communicationThreads", 
  agreementTemplates: "agreementTemplates", // Phase 3 — Template Engine
  studentDocuments: "studentDocuments", // Phase 5 — SSOT Universal Document store
  courseRankings: "courseRankings", // Phase 6 — Priority Ranking Engine
  financialItems: "financialItems", // Phase 4 — Finance Core (Unified Financial Item)
  financialLedger: "financialLedger", // Phase 4 — Append-only Ledger
};

export const DEFAULT_SETTINGS = {
  companyName: "Student Council",
  permissions: DEFAULT_PERMISSIONS,
  positions: DEFAULT_POSITIONS,
  departments: ["Marketing","Sales","Counselor","Admission","Visa","Documentation","Accounts","Other"],
  taskTypes: ["Call","Email","Document Review","Meeting","Follow-up","Internal","Other"],
  leadSources: ["Facebook","Walk-in","Referral","Website","WhatsApp","Agent","Coaching Partner","Other"],
  countries: ["UK","USA","Canada","Australia","Germany","Ireland","Korea","Belgium","Japan","Sweden","New Zealand","Other"],
  partnerTypes: ["Smart Partner","Sub-Agent","Other"],
  aggregatorCompanies: ["ApplyBoard","Edvoy","Study Reach","KC","Other"],
  paymentMethods: ["SSLCommerz","bKash","Nagad","Bank Transfer","Cash","Card"],
  paymentPurposes: ["Service Charge","Application Fee","Visa Fee","Tuition Deposit","Consultation","Other"],
  appointmentPurposes: ["General Counseling","Application Guidance","Visa Guidance","Document Review","Scholarship Discussion","Course Selection"],
  courseQuickFilters: ["Scholarship Available","Russell Group (UK)","Co-op & Internships","High Job Demand","Low Tuition Deposit","No Interview Required","STEM Programs","Affordable"],
  courseLevels: ["UG","PG","PhD","Diploma","Certificate"],
  scholarshipTags: ["Fully Funded","Partial","Merit-based","Need-based","IELTS Required","STEM","Business","Women Only","Country-specific"],
  scholarshipLevels: ["Bachelor","Master","PhD","Diploma","Any Level"],

  // ═══ Blueprint Phase 1 — Central Settings Engine Extension (config foundation) ═══
  agreementConfig: {
    reminderDays: [30, 15, 7, 1],
    versionNeverOverwrite: true,
    requiresApproval: false,
    accessControl: {
      admin:          { viewOwnOnly:false, canDownload:true, canEdit:true,  canDelete:true  },
      branch_manager: { viewOwnOnly:false, canDownload:true, canEdit:true,  canDelete:true  },
      team_member:    { viewOwnOnly:false, canDownload:true, canEdit:false, canDelete:false },
      intern:         { viewOwnOnly:true,  canDownload:true, canEdit:false, canDelete:false },
      partner:        { viewOwnOnly:true,  canDownload:true, canEdit:false, canDelete:false },
      aggregator:     { viewOwnOnly:true,  canDownload:true, canEdit:false, canDelete:false },
      student:        { viewOwnOnly:true,  canDownload:true, canEdit:false, canDelete:false },
    },
    branchTargets: {},
    partnerOnboardTarget: 0,
  },

  feeTypes: [
    { key:"application_fee", label:"Application Fee", workflow:"application" },
    { key:"tuition_fee", label:"Tuition Fee", workflow:"application" },
    { key:"visa_fee", label:"Visa Fee", workflow:"visa" },
    { key:"medical_fee", label:"Medical Fee", workflow:"visa" },
    { key:"insurance", label:"Insurance", workflow:"visa" },
    { key:"embassy_fee", label:"Embassy Fee", workflow:"visa" },
    { key:"accommodation", label:"Accommodation", workflow:"other" },
    { key:"airport_pickup", label:"Airport Pickup", workflow:"other" },
    { key:"courier", label:"Courier", workflow:"other" },
    { key:"other_services", label:"Other Services", workflow:"other" },
    { key:"service_charge", label:"Service Charge", workflow:"application" },
    { key:"file_open_fee", label:"File Open Fee", workflow:"application" },
  ],
  financeCurrencies: ["BDT","USD","GBP","CAD","AUD","EUR"],
  financeConfig: {
    accessControl: {
      admin:          { canCreateItem:true,  canRecordPayment:true,  canVerify:true,  canRefund:true,  canManageConfig:true  },
      branch_manager: { canCreateItem:true,  canRecordPayment:true,  canVerify:true,  canRefund:true,  canManageConfig:false },
      team_member:    { canCreateItem:true,  canRecordPayment:true,  canVerify:false, canRefund:false, canManageConfig:false },
      intern:         { canCreateItem:false, canRecordPayment:false, canVerify:false, canRefund:false, canManageConfig:false },
      partner:        { canCreateItem:false, canRecordPayment:false, canVerify:false, canRefund:false, canManageConfig:false },
      aggregator:     { canCreateItem:false, canRecordPayment:false, canVerify:false, canRefund:false, canManageConfig:false },
      student:        { canCreateItem:false, canRecordPayment:true,  canVerify:false, canRefund:false, canManageConfig:false },
    },
    paymentGateway: { mode: "sandbox", provider: "SSLCommerz", apiKey: "", apiSecret: "" },
  },
  agreementCategories: ["Student","Agent","Partner","University","Vendor","Employee"],
  agreementTypes: ["Service Agreement","Commission Agreement","MOU","NDA","Employment Contract","Franchise Agreement"],
  universalDocDefs: [
    { key:"passport", label:"Passport", universal:true, sampleFileUrl:"", suggestionMessages:[] },
    { key:"photo", label:"Photograph", universal:true, sampleFileUrl:"", suggestionMessages:[] },
    { key:"academic_transcripts", label:"Academic Transcripts", universal:true, sampleFileUrl:"", suggestionMessages:[] },
    { key:"english_test", label:"IELTS/English Test", universal:true, sampleFileUrl:"", suggestionMessages:[] },
    { key:"cv", label:"CV/Resume", universal:false, sampleFileUrl:"", suggestionMessages:[] },
    { key:"sop", label:"Statement of Purpose (SOP)", universal:false, sampleFileUrl:"", suggestionMessages:[] },
    { key:"recommendation_letters", label:"Recommendation Letters", universal:false, sampleFileUrl:"", suggestionMessages:[] },
    { key:"bank_statement", label:"Bank Statement", universal:false, sampleFileUrl:"", suggestionMessages:[] },
  ],
  visaChecklists: {
    UK: ["Valid Passport","CAS Letter","Financial Proof","TB Test","Visa Application Form"],
    USA: ["Valid Passport","I-20 Form","SEVIS Fee Receipt","DS-160 Form","Financial Proof"],
    Canada: ["Valid Passport","Letter of Acceptance","GIC Proof","Medical Exam","Biometrics"],
    Australia: ["Valid Passport","COE","GTE Statement","OSSHC Proof","Financial Proof"],
    Germany: ["Valid Passport","Blocked Account Proof","University Admission","Health Insurance"],
    Korea: ["Valid Passport","Certificate of Admission","Financial Proof","Health Check"],
    Other: ["Valid Passport","University Admission Letter","Financial Proof"],
  },
  applicationDocSchema: [
    { key:"passport", label:"Passport", scope:"universal", required:true, order:1 },
    { key:"academic_transcripts", label:"Academic Transcripts", scope:"universal", required:true, order:1 },
    { key:"photo", label:"Photograph", scope:"universal", required:true, order:1 },
    { key:"english_test", label:"IELTS/English Test", scope:"universal", required:true, order:1 },
    { key:"sop", label:"Statement of Purpose (SOP)", scope:"admission", required:true, order:2 },
    { key:"recommendation_letters", label:"Recommendation Letters", scope:"admission", required:false, order:2 },
    { key:"cv", label:"CV/Resume", scope:"admission", required:false, order:2 },
    { key:"bank_statement", label:"Bank Statement", scope:"admission", required:true, order:2 },
  ],
  courseDocSchema: [],

  dashboardWidgets: {
    admin:          { futureRevenue:true, branchRevenue:true, attendance:true, aiInsight:true, pipeline:true },
    branch_manager: { futureRevenue:true, branchRevenue:true, attendance:true, aiInsight:true, pipeline:true },
    team_member:    { futureRevenue:true, branchRevenue:false, attendance:false, aiInsight:true, pipeline:true },
    intern:         { futureRevenue:false, branchRevenue:false, attendance:false, aiInsight:false, pipeline:true },
    partner:        { futureRevenue:false, branchRevenue:false, attendance:false, aiInsight:false, pipeline:false },
    aggregator:     { futureRevenue:false, branchRevenue:false, attendance:false, aiInsight:false, pipeline:false },
    student:        {},
  },
  commissionRules: DEFAULT_COMMISSION_RULES,
  payrollRules: DEFAULT_PAYROLL_RULES,
  branchRevenueShare: DEFAULT_BRANCH_REVENUE_SHARE,
  expenseCategories: EXPENSE_CATEGORIES,
  scholarshipScrapeMode: "country",
  chatEnabled: true,
  socialLinks: {
    facebook_group: "", facebook_page: "", whatsapp_group: "",
    youtube: "", instagram: "", linkedin: "", tiktok: "",
  },
  youtubeVideos: [],
  sslcommerz: { storeId: "", storebet: "", sandbox: true },
  zoom: { apiKey: "", apiSecret: "" },
  updatedAt: null,
};

export const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
export const nowISO = () => new Date().toISOString();

export const fmtDate = (iso) => {
  if(!iso) return "—";
  try { return new Date(iso).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}); }
  catch { return iso; }
};
export const fmtDateTime = (iso) => {
  if(!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-GB",{day:"2-digit",month:"short"}) + " " +
           d.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});
  } catch { return iso; }
};
export const daysLeft = (dl) => { if(!dl) return null; return Math.ceil((new Date(dl)-new Date())/86400000); };
export const fmtMoney = (amount, currency="BDT") => {
  if(amount==null || amount==="") return "—";
  const n = Number(amount);
  if(isNaN(n)) return amount;
  return `${currency} ${n.toLocaleString("en-US")}`;
};
