/**
 * Content of the "For institutions & developers" page (PUB-2). Endpoint examples mirror
 * public/api/openapi.json (also in docs/api/openapi.json) — keep both in step.
 */
export const SPEC_URL = '/api/openapi.json';
export const SANDBOX_BASE = 'https://sandbox.api.cic.cbm.gov.mm';

export const OBLIGATIONS = [
  { icon: 'CalendarClock', title: 'Monthly return by the 7th', text: 'Send the full loan and repayment file for the previous month by the 7th of every month (data date = last day of the month).' },
  { icon: 'Timer', title: 'New loans within 24 hours', text: 'Report every disbursement within 24 hours with POST /v1/disbursement. Late reports are counted in your supervision scorecard.' },
  { icon: 'FileCheck2', title: 'Purpose and consent on every check', text: 'Every inquiry carries a purpose code and the reference of the borrower’s signed consent. Calls without both are refused and still logged.' },
  { icon: 'Scale', title: 'Answer disputes in 10 working days', text: 'When a borrower disputes a record you reported, investigate and send the correction or your evidence within 10 working days.' },
];

/** Synthetic sandbox borrowers — never real people. */
export const SANDBOX_BORROWERS = {
  '99/SANDBOX(N)000001': { borrower_id: 'BRW-SBX-0001', active_loan_count: 3, total_exposure_mmk: 2900000, monthly_repayment_mmk: 395900, max_days_past_due: 12, limit_status: 'BREACH', limit_reasons: ['ACTIVE_LOANS_GTE_3'], credit_grade: 'B' },
  '99/SANDBOX(N)000002': { borrower_id: 'BRW-SBX-0002', active_loan_count: 1, total_exposure_mmk: 640000, monthly_repayment_mmk: 128000, max_days_past_due: 0, limit_status: 'PASS', limit_reasons: [], credit_grade: 'A' },
};

const RULES = {
  rule_version: 'LR-2026.3',
  effective_from: '2026-07-01',
  rules: [
    { code: 'ACTIVE_LOANS_GTE_3', description: 'Borrower has 3 or more active loans across all institutions', threshold: 3, unit: 'loans' },
    { code: 'REPAYMENT_TO_INCOME_GT_50', description: 'Total monthly repayments exceed 50% of declared monthly income', threshold: 50, unit: 'percent' },
  ],
};

export const ENDPOINTS = [
  {
    id: 'inquiry', method: 'POST', path: '/v1/inquiry', scope: 'inquiry', status: 200,
    title: 'Run a credit check',
    summary: 'Hit / no-hit, active loans, total exposure, limit check (pass / breach), credit grade, rule version and data date.',
    request: {
      nrc: '99/SANDBOX(N)000001', full_name: 'Sandbox Borrower One', date_of_birth: '1987-04-12', report_type: 'BASIC',
      purpose_code: 'P01', consent_reference: 'CNS-TEST-0001', requested_amount_mmk: 1500000, declared_monthly_income_mmk: 800000,
    },
    response: {
      inquiry_id: 'INQ-261204-000731', hit: true, borrower_id: 'BRW-SBX-0001', active_loan_count: 3, total_exposure_mmk: 2900000,
      monthly_repayment_mmk: 395900, limit_status: 'BREACH', limit_reasons: ['ACTIVE_LOANS_GTE_3'], credit_grade: 'B',
      rule_version: 'LR-2026.3', data_date: '2026-10-31', report_type: 'BASIC', billing: { charged: true, amount_usd: 2, shared_until: '2027-01-03' },
    },
  },
  {
    id: 'disbursement', method: 'POST', path: '/v1/disbursement', scope: 'reporting', status: 201,
    title: 'Report a disbursement',
    summary: 'Within 24 hours of paying out a loan. Returns an acknowledgement and the borrower’s updated exposure.',
    request: {
      loan_id: 'TEST-LN-120114', nrc: '99/SANDBOX(N)000001', inquiry_id: 'INQ-261204-000731', product: 'Group loan', amount_mmk: 1500000,
      interest_rate_pa: 28, tenor_months: 12, repayment_frequency: 'FORTNIGHTLY', disbursed_at: '2026-12-04T09:30:00+06:30',
      purpose_code: 'P01', consent_reference: 'CNS-TEST-0001',
    },
    response: {
      ack_id: 'ACK-DSB-261204-00412', status: 'ACCEPTED', received_at: '2026-12-04T09:31:12+06:30', on_time: true,
      updated_exposure: { borrower_id: 'BRW-SBX-0001', active_loan_count: 4, total_exposure_mmk: 4400000, limit_status: 'BREACH', rule_version: 'LR-2026.3' },
    },
  },
  {
    id: 'repayment', method: 'POST', path: '/v1/repayment-status', scope: 'reporting', status: 202,
    title: 'Update repayment status',
    summary: 'Intra-month updates: a loan closed, fell into arrears or was restructured. The monthly return is still due by the 7th.',
    request: {
      purpose_code: 'P05', consent_reference: 'CNS-TEST-0002', data_date: '2026-11-30',
      loans: [{ loan_id: 'TEST-LN-33019', outstanding_mmk: 340000, days_past_due: 0, status: 'ACTIVE', classification: 'STANDARD' }],
    },
    response: { ack_id: 'ACK-RPS-261204-00088', accepted: 1, rejected: 0, errors: [] },
  },
  {
    id: 'exposure', method: 'GET', path: '/v1/borrower/{id}/exposure', scope: 'inquiry', status: 200,
    title: 'Exposure of an existing customer',
    summary: 'Portfolio monitoring for a borrower already in your book. Purpose code and consent reference go in the query string.',
    query: '/v1/borrower/BRW-SBX-0001/exposure?purpose_code=P05&consent_reference=CNS-TEST-0002',
    response: { borrower_id: 'BRW-SBX-0001', active_loan_count: 3, total_exposure_mmk: 2900000, max_days_past_due: 12, limit_status: 'BREACH', rule_version: 'LR-2026.3', data_date: '2026-10-31' },
  },
  {
    id: 'rules', method: 'GET', path: '/v1/limit-rules', scope: 'inquiry', status: 200,
    title: 'Current limit rules',
    summary: 'The over-indebtedness rules behind limit_status. Cache by rule_version.',
    query: '/v1/limit-rules?purpose_code=P05&consent_reference=CNS-TEST-0002',
    response: RULES,
  },
];

export const ONBOARDING = [
  { title: 'Ask for sandbox access', text: 'Your compliance officer emails the MFI support desk with your licence number and a technical contact.' },
  { title: 'Get your test credentials', text: 'You send a certificate signing request (CSR); CIC returns a sandbox client ID, secret and client certificate within 2 working days.' },
  { title: 'Build and test', text: 'Call the sandbox with the synthetic test borrowers. No real personal data is ever available in the sandbox.' },
  { title: 'Pass the conformance test', text: 'CIC checks purpose and consent on every call, 24-hour disbursement reporting, retries with Idempotency-Key and error handling.' },
  { title: 'Go live', text: 'You receive production credentials and certificate. Your first monthly return through the API is reviewed by CIC.' },
];

export const TARIFF = [
  { name: 'Basic report', price: 'USD 2', unit: 'per report', items: ['Active loans and total exposure', 'Limit check (pass / breach)', 'Hit / no-hit'] },
  { name: 'Full report', price: 'USD 4', unit: 'per report', items: ['Everything in Basic', '24-month repayment history', 'Credit grade with reasons, guarantees, open disputes'] },
  { name: 'Unlimited subscription', price: 'Fixed monthly fee', unit: 'by institution size', items: ['Unlimited Basic and Full reports', 'Portfolio monitoring alerts', 'Agreed with CIC once a year'] },
];

export const TARIFF_NOTES = [
  'A report is shared by everyone in your institution for 30 days: checking the same borrower again within 30 days is free.',
  'Reporting (monthly return, disbursements, repayment status) and the sandbox are always free.',
  'Invoices are issued monthly in USD; the usage detail is in your MFI portal.',
];

export const SLA = [
  { label: 'Availability (production)', value: '99.5%', note: 'per calendar month, excluding announced maintenance' },
  { label: 'Credit check response', value: '≤ 5 s', note: '95% of inquiries; median under 1 s' },
  { label: 'Disbursement acknowledgement', value: '≤ 2 s', note: '95% of calls' },
  { label: 'Planned maintenance', value: 'Sun 00:00–04:00', note: 'Myanmar time, announced 5 days ahead' },
  { label: 'Rate limit', value: '600 / min', note: 'per institution; see X-RateLimit-* headers' },
  { label: 'Support response', value: '4 working hours', note: 'priority incidents: 1 hour, 24/7 hotline' },
];
