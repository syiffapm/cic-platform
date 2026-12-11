/**
 * Member services seeds: data corrections, Central Bank information requests (MFI side), support requests,
 * access requests, membership subscription and the regulatory reporting templates.
 * Dates follow the workspace demo clock (today 24 Nov 2026). Every record is tagged by tenant.
 */

/* ---------- Data corrections on submitted data ---------- */
export const CORRECTION_FIELDS = [
  { id: 'outstanding_mmk', label: 'Outstanding balance' },
  { id: 'dpd', label: 'Days past due' },
  { id: 'loan_status', label: 'Loan status (active / closed)' },
  { id: 'closure_date', label: 'Closure date' },
  { id: 'classification', label: 'Loan classification' },
  { id: 'nrc', label: 'Borrower NRC' },
  { id: 'amount_mmk', label: 'Disbursed amount' },
  { id: 'other', label: 'Other field' },
];

export const CORRECTIONS = [
  {
    id: 'COR-2026-0131', tenant: 'MFI-001', loanId: 'PGMF-LN-220981', borrowerName: 'U Tun Tun Oo', field: 'dpd', current: '60', corrected: '0',
    reason: 'Flood moratorium granted for June–August 2026; instalments were deferred, not missed.', disputeId: 'DSP-2026-0405', batchId: 'BAT-PGMF-2026-09-A',
    requestedBy: 'Ma Ei Phyu', requestedAt: '2026-11-20 14:12', status: 'With CIC', evidence: ['moratorium-letter.pdf'],
    history: [{ at: '2026-11-20 14:12', by: 'Ma Ei Phyu', text: 'Correction requested and sent to CIC for review.' }],
  },
  {
    id: 'COR-2026-0127', tenant: 'MFI-001', loanId: 'PGMF-LN-104552', borrowerName: 'Daw Hnin Wai', field: 'loan_status', current: 'Active', corrected: 'Closed (2026-05-28)',
    reason: 'Loan fully repaid in May 2026; closure record was not included in the May file.', disputeId: 'DSP-2026-0398', batchId: 'BAT-PGMF-2026-05-A',
    requestedBy: 'Ma Ei Phyu', requestedAt: '2026-10-09 10:40', status: 'Applied', evidence: ['closure-letter.pdf'], appliedAt: '2026-10-14 16:02',
    history: [
      { at: '2026-10-09 10:40', by: 'Ma Ei Phyu', text: 'Correction requested.' },
      { at: '2026-10-14 16:02', by: 'CIC Data Quality', text: 'Approved and applied to the registry. Borrower notified.' },
    ],
  },
  {
    id: 'COR-2026-0119', tenant: 'MFI-001', loanId: 'PGMF-LN-298114', borrowerName: 'Ko Aung Kyaw', field: 'outstanding_mmk', current: '1,250,000', corrected: '1,050,000',
    reason: 'Prepayment of 200,000 MMK on 28 Sep was posted after the September extract.', disputeId: null, batchId: 'BAT-PGMF-2026-09-A',
    requestedBy: 'Ko Thiha Aung', requestedAt: '2026-10-03 09:15', status: 'Rejected', evidence: [],
    history: [
      { at: '2026-10-03 09:15', by: 'Ko Thiha Aung', text: 'Correction requested.' },
      { at: '2026-10-06 11:30', by: 'CIC Data Quality', text: 'Rejected: the October monthly file already carries the right balance. No change needed.' },
    ],
  },
];

/* ---------- Information requests from the Central Bank (MFI view) ---------- */
export const MFI_INFO_REQUESTS = [
  {
    id: 'IR-2026-122', mfiId: 'MFI-001', caseId: null, subject: 'Group loan exposure in flood-affected townships', sentAt: '2026-11-18', dueAt: '2026-12-02', status: 'Sent', sentBy: 'U Min Htet', answeredAt: null,
    detail: 'Please send outstanding balance, number of active group loans and PAR30 for Hlaingthaya and Pathein townships as of 31 Oct 2026, and describe any rescheduling offered after the September floods.',
    asks: ['Breakdown by township (Excel or CSV)', 'Short note on rescheduling policy'],
  },
  {
    id: 'IR-2026-111', mfiId: 'MFI-001', caseId: null, subject: 'Confirmation of branch closures in Sagaing Region', sentAt: '2026-10-28', dueAt: '2026-11-11', status: 'Sent', sentBy: 'Ko Zaw Lin', answeredAt: null,
    detail: 'Confirm which branches in Sagaing Region were temporarily closed in Q3 2026, the closure dates, and how borrowers of those branches can make repayments.',
    asks: ['List of branches with closure dates', 'Repayment arrangements for affected borrowers'],
  },
  {
    id: 'IR-2026-098', mfiId: 'MFI-001', caseId: null, subject: 'Quarterly governance attestation — Q3 2026', sentAt: '2026-10-01', dueAt: '2026-10-15', status: 'Answered', sentBy: 'U Min Htet', answeredAt: '2026-10-14',
    detail: 'Signed board attestation that the Q3 credit data submitted to CIC is complete and accurate.',
    asks: ['Signed attestation (PDF)'],
    response: { message: 'Signed board attestation for Q3 2026 attached.', attachments: ['PGMF-Q3-2026-board-attestation.pdf'], at: '2026-10-14 15:20', by: 'U Kyaw Zin' },
  },
];

/* ---------- Help & support ---------- */
export const SUPPORT_CATEGORIES = ['Reporting and submissions', 'Credit inquiry and reports', 'API and integration', 'Billing and subscription', 'Sign-in and user access', 'Other'];

export const SUPPORT_CONTACTS = [
  { team: 'CIC Member Helpdesk', what: 'Reporting, templates, validation errors', phone: '+95 1 230 5500', email: 'helpdesk@cic.mm', hours: 'Mon–Fri 09:00–17:00' },
  { team: 'CIC Technical Support', what: 'API keys, webhooks, sandbox, outages', phone: '+95 1 230 5510', email: 'api-support@cic.mm', hours: 'Every day 07:00–22:00' },
  { team: 'CIC Billing', what: 'Membership, invoices and payments', phone: '+95 1 230 5520', email: 'billing@cic.mm', hours: 'Mon–Fri 09:00–16:30' },
  { team: 'Central Bank — FRD Supervision', what: 'Information requests and regulatory questions', phone: '+95 67 341 0012', email: 'frd-supervision@cbm.gov.mm', hours: 'Mon–Fri 09:30–16:30' },
];

export const GUIDANCE = [
  { title: 'Monthly credit data return', text: 'Due by the 7th calendar day after month end. Use schema v3.2. A second person (data approver) must sign off before CIC loads the file.', to: '/mfi/reporting/submit', cta: 'Submit a report' },
  { title: 'Templates and schema versions', text: 'Download the current templates and field guide. v3.1 is accepted until the December cut-off.', to: '/mfi/reporting/regulatory', cta: 'Regulatory reports' },
  { title: 'Deadlines and on-time status', text: 'See every reporting obligation, its next deadline and whether past returns were on time.', to: '/mfi/reporting/compliance', cta: 'Compliance status' },
  { title: 'Fixing data already submitted', text: 'Ask CIC to correct a record that is already in the registry. Link it to the borrower dispute when there is one.', to: '/mfi/reporting/corrections', cta: 'Data corrections' },
  { title: 'Borrower disputes', text: 'Answer disputes within 10 working days. CIC checks your answer before the record changes.', to: '/mfi/disputes', cta: 'Dispute inbox' },
];

export const SUPPORT_TICKETS = [
  {
    id: 'SUP-2026-0388', tenant: 'MFI-001', subject: 'Validation error E-214 on guarantor_nrc', category: 'Reporting and submissions', priority: 'Normal', status: 'Waiting for you',
    createdAt: '2026-11-21 11:02', createdBy: 'Ko Thiha Aung', updatedAt: '2026-11-22 09:40',
    messages: [
      { at: '2026-11-21 11:02', by: 'Ko Thiha Aung', text: 'Rows with an empty guarantor_nrc fail with E-214 although the loan has no guarantor.' },
      { at: '2026-11-22 09:40', by: 'CIC Member Helpdesk', text: 'Leave the column empty and set guarantee_amount to 0. Can you send one example row so we can confirm?' },
    ],
  },
  {
    id: 'SUP-2026-0351', tenant: 'MFI-001', subject: 'Webhook retries for sandbox endpoint', category: 'API and integration', priority: 'Low', status: 'Resolved',
    createdAt: '2026-11-04 15:30', createdBy: 'U Kyaw Zin', updatedAt: '2026-11-06 10:05',
    messages: [
      { at: '2026-11-04 15:30', by: 'U Kyaw Zin', text: 'Sandbox webhook shows 503 retries.' },
      { at: '2026-11-06 10:05', by: 'CIC Technical Support', text: 'Your sandbox server was returning 503. Retries stop after 5 attempts. Closed.' },
    ],
  },
];

/* ---------- Staff access requests (approved by two administrators) ---------- */
export const ACCESS_REQUESTS = [
  { id: 'ACR-2026-031', tenant: 'MFI-001', type: 'New access', name: 'Ko Min Khant', email: 'min.khant@pgmf.org.mm', branch: 'Monywa branch', currentRole: null, requestedRole: 'mfi_officer', reason: 'New credit officer at Monywa branch from 1 Dec.', requestedAt: '2026-11-22 09:10', requestedBy: 'Branch manager, Monywa', status: 'Pending', approvals: [] },
  { id: 'ACR-2026-029', tenant: 'MFI-001', type: 'Role change', name: 'Ko Zaw Myo', email: 'zaw.myo@pgmf.org.mm', branch: 'Pathein branch', currentRole: 'mfi_officer', requestedRole: 'mfi_maker', reason: 'Moving to the head-office reporting team.', requestedAt: '2026-11-20 16:25', requestedBy: 'Ko Zaw Myo', status: 'Awaiting second approval', approvals: [{ by: 'Daw Thandar Hlaing', email: 'thandar.hlaing@pgmf.org.mm', at: '2026-11-21 10:02' }] },
  { id: 'ACR-2026-024', tenant: 'MFI-001', type: 'New access', name: 'Ma Hnin Ei', email: 'hnin.ei@pgmf.org.mm', branch: 'Head office', currentRole: null, requestedRole: 'mfi_viewer', reason: 'Internal audit review, November.', requestedAt: '2026-11-10 13:00', requestedBy: 'Head of internal audit', status: 'Approved', approvals: [{ by: 'U Kyaw Zin', email: 'kyaw.zin@pgmf.org.mm', at: '2026-11-10 15:12' }, { by: 'Daw Thandar Hlaing', email: 'thandar.hlaing@pgmf.org.mm', at: '2026-11-11 09:01' }] },
];

/* ---------- Membership subscription (annual CIC membership, separate from report fees) ---------- */
export const MEMBERSHIP_FEES = { 'Tier 1': 1500, 'Tier 2': 900, 'Tier 3': 450 };

export const MEMBERSHIP = {
  'MFI-001': {
    year: 2027, status: 'Due', invoiceNo: 'MEM-PGMF-2027', issuedOn: '2026-11-15', dueOn: '2026-12-31', currentUntil: '2026-12-31',
    payments: [
      { id: 'PAY-MEM-2026', year: 2026, amount: 1500, method: 'Bank transfer (CBM / KBZ / AYA)', ref: 'KBZ TT 77120931', receiptNo: 'RCT-2026-104421', paidAt: '2026-01-12 11:20', by: 'U Kyaw Zin', status: 'Paid' },
      { id: 'PAY-MEM-2025', year: 2025, amount: 1400, method: 'Bank transfer (CBM / KBZ / AYA)', ref: 'CBM 2025-00311', receiptNo: 'RCT-2025-099102', paidAt: '2025-01-08 10:05', by: 'U Kyaw Zin', status: 'Paid' },
      { id: 'PAY-MEM-2024', year: 2024, amount: 1400, method: 'Monthly invoice (postpaid)', ref: 'INV-PGMF-2024-01', receiptNo: 'RCT-2024-081550', paidAt: '2024-01-30 14:40', by: 'Daw Thandar Hlaing', status: 'Paid' },
    ],
  },
};

/* ---------- Regulatory reporting templates ---------- */
export const REG_TEMPLATES = [
  { id: 'monthly', name: 'Monthly credit data return', who: 'Data submitter', frequency: 'Monthly · by the 7th', schema: 'v3.2', formats: ['CSV', 'XML'], updated: '2026-11-20' },
  { id: 'daily', name: 'Daily disbursement update', who: 'Core banking (API) or data submitter', frequency: 'Within 24 hours of pay-out', schema: 'v3.2', formats: ['CSV', 'XML'], updated: '2026-11-20' },
  { id: 'census', name: 'Quarterly census (outreach by township)', who: 'Data submitter', frequency: 'Quarterly · by the end of the next quarter', schema: 'C-1.2', formats: ['CSV'], updated: '2026-07-01' },
  { id: 'correction', name: 'Data correction request', who: 'Dispute officer or data submitter', frequency: 'When needed', schema: 'DC-1.0', formats: ['CSV'], updated: '2026-03-10' },
];

export const SCHEMA_HISTORY = [
  { version: 'v3.2', status: 'Current', from: '2026-11-20', until: null, note: 'Adds guarantor_nrc and household_size. Mandatory from 1 Jan 2027.' },
  { version: 'v3.1', status: 'Deprecated', from: '2025-07-01', until: '2026-12-07', note: 'Accepted until the December 2026 cut-off.' },
  { version: 'v3.0', status: 'Retired', from: '2024-01-01', until: '2025-12-31', note: 'No longer accepted.' },
];
