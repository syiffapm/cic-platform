/**
 * MFI licence applications (new institutions applying to the Central Bank / FRD for a microfinance licence).
 * Shared contract between the public website (apply + track) and the Government Portal (review + decide).
 * Held in the shared store as `licenceApplications`; the public applicant tracks with application ID + email code.
 *
 * Status flow:
 *   Draft (applicant side only) → Submitted → Screening → Information requested ⇄ Under review
 *   → Recommended (licensing officer) → Approved | Rejected (decision by Director FRD / Governor, maker-checker)
 *   → Licence issued (licence number, institution added to the register + public directory, admin invitation sent)
 *   Applicant may Withdraw any time before a decision.
 */
export const LICENCE_STATUSES = ['Submitted', 'Screening', 'Information requested', 'Under review', 'Recommended', 'Approved', 'Rejected', 'Licence issued', 'Withdrawn'];
export const LICENCE_OPEN = ['Submitted', 'Screening', 'Information requested', 'Under review', 'Recommended'];

/** Service standard published to applicants (working days from complete application). */
export const LICENCE_SLA_DAYS = 60;
export const APPLICATION_FEE_MMK = 500_000;

export const INSTITUTION_TYPES = ['Company', 'NGO', 'INGO', 'Cooperative'];
/** Minimum paid-up capital by type (illustrative, MMK). */
export const MIN_CAPITAL_MMK = { Company: 300_000_000, NGO: 50_000_000, INGO: 300_000_000, Cooperative: 50_000_000 };

/** Documents every application must carry; `who` = which review check uses it. */
export const REQUIRED_DOCUMENTS = [
  { id: 'incorporation', label: 'Certificate of incorporation / registration', check: 'legal' },
  { id: 'articles', label: 'Memorandum & articles of association (or by-laws)', check: 'legal' },
  { id: 'capital', label: 'Bank statement proving paid-up capital', check: 'capital' },
  { id: 'business-plan', label: 'Three-year business plan with financial projections', check: 'business' },
  { id: 'directors', label: 'Directors and shareholders (≥ 5%) list with NRC/passport copies', check: 'fitProper' },
  { id: 'fit-proper', label: 'Fit-and-proper declarations of directors and senior managers', check: 'fitProper' },
  { id: 'policies', label: 'Credit, risk, AML/CFT and consumer-protection policies', check: 'policies' },
  { id: 'it', label: 'IT systems and data-reporting readiness (CIC schema v3.2)', check: 'reporting' },
];

/** Review checklist for the licensing officer. */
export const REVIEW_CHECKS = [
  { id: 'complete', label: 'Application complete and fee paid' },
  { id: 'legal', label: 'Legal entity and constitution in order' },
  { id: 'capital', label: 'Paid-up capital meets the minimum for the type' },
  { id: 'fitProper', label: 'Directors and shareholders are fit and proper (incl. sanctions screening)' },
  { id: 'business', label: 'Business plan viable; target townships and products stated' },
  { id: 'policies', label: 'Credit, risk, AML/CFT and consumer-protection policies adequate' },
  { id: 'reporting', label: 'Able to report to CIC (monthly return + 24-hour disbursement reporting)' },
  { id: 'inspection', label: 'Head-office inspection completed' },
];

const docs = (ids, status = 'Received') => REQUIRED_DOCUMENTS.map((d) => ({ id: d.id, name: `${d.id}.pdf`, status: ids.includes(d.id) ? status : 'Missing' }));
const allDocs = REQUIRED_DOCUMENTS.map((d) => d.id);

export const LICENCE_APPLICATIONS = [
  {
    id: 'LIC-2026-0007', submittedAt: '2026-11-18 10:12', status: 'Under review', type: 'Company',
    institution: { name: 'Golden Lotus Microfinance Co., Ltd.', short: 'GLMF', companyRegNo: '114892733', region: 'Mandalay', township: 'Pyin Oo Lwin', address: 'No. 12, Mandalay–Lashio Road, Pyin Oo Lwin', phone: '+95 85 2201 330', email: 'licensing@goldenlotus.com.mm', website: 'goldenlotus.com.mm' },
    contact: { name: 'Daw Myat Noe Aung', position: 'Managing Director', email: 'myatnoe@goldenlotus.com.mm', phone: '+959 450 112 233' },
    capitalMmk: 420_000_000, plannedTownships: ['Pyin Oo Lwin', 'Kyaukme', 'Mogok'], products: ['Group loan', 'Agriculture loan', 'SME loan'], plannedBranches: 4,
    directors: [{ name: 'Daw Myat Noe Aung', role: 'Managing Director', share: 40 }, { name: 'U Kyaw Swar Win', role: 'Director', share: 35 }, { name: 'U Hla Tun', role: 'Independent director', share: 0 }],
    documents: docs(allDocs), feePaid: true, feeRef: 'PAY-LIC-88213',
    checks: { complete: true, legal: true, capital: true, fitProper: null, business: true, policies: null, reporting: null, inspection: null },
    officer: 'Ma Thandar',
    timeline: [
      { at: '2026-11-18 10:12', by: 'Applicant', text: 'Application submitted with 8 documents and fee paid (PAY-LIC-88213)' },
      { at: '2026-11-19 09:30', by: 'Ma Thandar', text: 'Screening passed — application complete' },
      { at: '2026-11-21 14:05', by: 'Ma Thandar', text: 'Under review — sanctions screening of directors requested' },
    ],
    messages: [],
  },
  {
    id: 'LIC-2026-0006', submittedAt: '2026-11-04 15:40', status: 'Information requested', type: 'NGO',
    institution: { name: 'Rakhine Rural Livelihoods Fund', short: 'RRLF', companyRegNo: 'NGO-4471/2019', region: 'Rakhine', township: 'Sittwe', address: 'Main Road, Sittwe', phone: '+95 43 2300 18', email: 'office@rrlf.org.mm', website: '' },
    contact: { name: 'U Aung Thein', position: 'Executive Director', email: 'aungthein@rrlf.org.mm', phone: '+959 260 778 901' },
    capitalMmk: 46_000_000, plannedTownships: ['Sittwe', 'Mrauk-U'], products: ['Group loan', 'Emergency loan'], plannedBranches: 2,
    directors: [{ name: 'U Aung Thein', role: 'Executive Director', share: 0 }, { name: 'Daw Hla Hla May', role: 'Board chair', share: 0 }],
    documents: docs(['incorporation', 'articles', 'capital', 'business-plan', 'directors', 'fit-proper']), feePaid: true, feeRef: 'PAY-LIC-87644',
    checks: { complete: false, legal: true, capital: false, fitProper: true, business: null, policies: null, reporting: null, inspection: null },
    officer: 'Ma Thandar',
    timeline: [
      { at: '2026-11-04 15:40', by: 'Applicant', text: 'Application submitted with 6 of 8 documents' },
      { at: '2026-11-06 11:20', by: 'Ma Thandar', text: 'Information requested: AML/CFT and credit policies, IT readiness statement; paid-up capital below the MMK 50,000,000 minimum for NGOs' },
    ],
    messages: [{ at: '2026-11-06 11:20', from: 'MCIC Licensing', text: 'Please upload your credit, risk, AML/CFT and consumer-protection policies and your IT/data-reporting readiness statement, and show paid-up capital of at least MMK 50,000,000. Reply within 15 working days.' }],
  },
  {
    id: 'LIC-2026-0005', submittedAt: '2026-10-09 09:05', status: 'Recommended', type: 'Company',
    institution: { name: 'Ayeyar Green Finance Co., Ltd.', short: 'AGF', companyRegNo: '113760298', region: 'Ayeyarwady', township: 'Myaungmya', address: 'Strand Road, Myaungmya', phone: '+95 45 2211 45', email: 'info@ayeyargreen.com', website: 'ayeyargreen.com' },
    contact: { name: 'U Min Thu Kyaw', position: 'CEO', email: 'minthu@ayeyargreen.com', phone: '+959 791 223 344' },
    capitalMmk: 650_000_000, plannedTownships: ['Myaungmya', 'Labutta', 'Bogale', 'Pyapon'], products: ['Agriculture loan', 'Individual loan'], plannedBranches: 6,
    directors: [{ name: 'U Min Thu Kyaw', role: 'CEO', share: 55 }, { name: 'Daw Ei Mon', role: 'Director', share: 45 }],
    documents: docs(allDocs), feePaid: true, feeRef: 'PAY-LIC-86011',
    checks: { complete: true, legal: true, capital: true, fitProper: true, business: true, policies: true, reporting: true, inspection: true },
    officer: 'Ma Thandar', recommendation: { by: 'Ma Thandar', at: '2026-11-20 16:00', outcome: 'Approve', note: 'All checks passed; inspection 14 Nov satisfactory. Recommend Tier 3 licence with condition: 24-hour disbursement reporting via API from day one.' },
    timeline: [
      { at: '2026-10-09 09:05', by: 'Applicant', text: 'Application submitted' },
      { at: '2026-10-10 10:00', by: 'Ma Thandar', text: 'Screening passed' },
      { at: '2026-11-14 11:30', by: 'Ma Thandar', text: 'Head-office inspection completed — satisfactory' },
      { at: '2026-11-20 16:00', by: 'Ma Thandar', text: 'Recommended for approval — sent to Director FRD for decision' },
    ],
    messages: [],
  },
  {
    id: 'LIC-2026-0003', submittedAt: '2026-07-22 13:15', status: 'Licence issued', type: 'Cooperative',
    institution: { name: 'Bago Farmers Cooperative Finance', short: 'BFCF', companyRegNo: 'COOP-2231/2018', region: 'Bago', township: 'Taungoo', address: 'Yangon–Mandalay Road, Taungoo', phone: '+95 54 2400 21', email: 'bfcf@coop.mm', website: '' },
    contact: { name: 'U Tin Win', position: 'Chairman', email: 'tinwin@coop.mm', phone: '+959 420 111 909' },
    capitalMmk: 80_000_000, plannedTownships: ['Taungoo', 'Oktwin'], products: ['Agriculture loan'], plannedBranches: 2,
    directors: [{ name: 'U Tin Win', role: 'Chairman', share: 0 }],
    documents: docs(allDocs), feePaid: true, feeRef: 'PAY-LIC-82110',
    checks: Object.fromEntries(['complete', 'legal', 'capital', 'fitProper', 'business', 'policies', 'reporting', 'inspection'].map((k) => [k, true])),
    officer: 'Ma Thandar', decision: { by: 'Dr. Than Than Nwe', at: '2026-10-28 10:00', outcome: 'Approved', licenceNo: 'MFI-0121/2026', tier: 'Tier 3', conditions: 'Report monthly by the 7th; disbursements within 24 hours.' },
    timeline: [
      { at: '2026-07-22 13:15', by: 'Applicant', text: 'Application submitted' },
      { at: '2026-10-28 10:00', by: 'Dr. Than Than Nwe', text: 'Approved — licence MFI-0121/2026 (Tier 3)' },
      { at: '2026-10-28 10:05', by: 'System', text: 'Institution added to the register; administrator invitation sent to tinwin@coop.mm' },
    ],
    messages: [],
  },
  {
    id: 'LIC-2026-0002', submittedAt: '2026-06-03 10:40', status: 'Rejected', type: 'Company',
    institution: { name: 'Quick Cash Myanmar Co., Ltd.', short: 'QCM', companyRegNo: '112009871', region: 'Yangon', township: 'Mingaladon', address: 'Mingaladon, Yangon', phone: '+95 9 777 000 111', email: 'admin@quickcash.mm', website: '' },
    contact: { name: 'U Zaw Zaw', position: 'Director', email: 'zawzaw@quickcash.mm', phone: '+959 777 000 111' },
    capitalMmk: 120_000_000, plannedTownships: ['Mingaladon'], products: ['Emergency loan'], plannedBranches: 1,
    directors: [{ name: 'U Zaw Zaw', role: 'Director', share: 100 }],
    documents: docs(['incorporation', 'capital', 'business-plan']), feePaid: true, feeRef: 'PAY-LIC-80422',
    checks: { complete: false, legal: true, capital: false, fitProper: false, business: false, policies: false, reporting: false, inspection: null },
    officer: 'Ma Thandar', decision: { by: 'Dr. Than Than Nwe', at: '2026-08-15 09:30', outcome: 'Rejected', reason: 'Paid-up capital below the MMK 300,000,000 minimum for companies; director failed fit-and-proper screening; no consumer-protection policy.' },
    timeline: [
      { at: '2026-06-03 10:40', by: 'Applicant', text: 'Application submitted' },
      { at: '2026-08-15 09:30', by: 'Dr. Than Than Nwe', text: 'Rejected — reasons sent to applicant; may re-apply after 6 months' },
    ],
    messages: [],
  },
];

export const licenceStatusTone = (s) => ({ Submitted: 'blue', Screening: 'blue', 'Information requested': 'amber', 'Under review': 'amber', Recommended: 'teal', Approved: 'green', 'Licence issued': 'green', Rejected: 'red', Withdrawn: 'slate' }[s] ?? 'slate');
export const nextLicenceId = (list) => `LIC-2026-${String(Math.max(0, ...list.map((a) => Number(a.id.slice(-4)) || 0)) + 1).padStart(4, '0')}`;
