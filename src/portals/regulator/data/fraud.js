/**
 * Anti-fraud rule set (FR) and the alerts it raised on live registry data. The versioned rule set itself
 * is maintained in Platform administration → Rules & scoring (family "Anti-fraud"); borrower IDs stay masked.
 */
export const FRAUD_RULESET = 'FR-2026.1';

export const FRAUD_RULES = [
  { id: 'F01', name: 'Loan stacking', severity: 'High', description: 'Two or more disbursements to the same borrower at different MFIs within 72 hours.' },
  { id: 'F02', name: 'Synthetic or duplicate identity', severity: 'High', description: 'Different NRCs sharing name, date of birth and phone, or one NRC with conflicting personal details.' },
  { id: 'F03', name: 'Unusual inquiry spike by one officer', severity: 'Medium', description: 'A loan officer makes more than 5 times their usual daily number of credit checks.' },
  { id: 'F04', name: 'Loan paid out without a prior credit check', severity: 'Medium', description: 'A disbursement reported with no credit inquiry by the lender in the 30 days before.' },
  { id: 'F05', name: 'Abnormal no-hit rate at one lender', severity: 'Medium', description: 'Share of credit checks returning "no file" more than twice the sector rate over 30 days.' },
];

export const fraudRuleById = (id) => FRAUD_RULES.find((r) => r.id === id);

export const FRAUD_ALERTS = [
  { id: 'FRA-2026-000001', ruleId: 'F01', severity: 'High', mfiId: 'MFI-003', township: 'Pathein', raisedAt: '2026-11-22', status: 'New', summary: 'BRW-••••16 received loans from 3 lenders within 72 hours (MMK 4.2 million in total)' },
  { id: 'FRA-2026-000002', ruleId: 'F01', severity: 'High', mfiId: 'MFI-003', township: 'Pathein', raisedAt: '2026-11-21', status: 'New', summary: 'BRW-••••15 received loans from 3 lenders within 72 hours (MMK 3.1 million in total)' },
  { id: 'FRA-2026-000003', ruleId: 'F02', severity: 'High', mfiId: 'MFI-005', township: 'Bago', raisedAt: '2026-11-20', status: 'New', summary: '2 NRCs share the same name, date of birth and phone number' },
  { id: 'FRA-2026-000004', ruleId: 'F03', severity: 'Medium', mfiId: 'MFI-001', township: 'Kamayut', raisedAt: '2026-11-19', status: 'New', summary: 'One loan officer made 34 credit checks on 18 Nov (usually 2.7 a day)' },
  { id: 'FRA-2026-000005', ruleId: 'F04', severity: 'Medium', mfiId: 'MFI-004', township: 'Magway', raisedAt: '2026-11-18', status: 'New', summary: 'Disbursement DSB-2026-300481 reported without a credit check in the 30 days before' },
  { id: 'FRA-2026-000006', ruleId: 'F04', severity: 'Medium', mfiId: 'MFI-003', township: 'Pathein', raisedAt: '2026-11-18', status: 'Investigating', summary: 'Disbursement DSB-2026-300480 reported without a credit check in the 30 days before' },
  { id: 'FRA-2026-000007', ruleId: 'F05', severity: 'Medium', mfiId: 'MFI-012', township: 'Hlaingthaya', raisedAt: '2026-11-17', status: 'New', summary: 'No-hit rate 32% at YWEF against 12% for the rest of the sector (30 days)' },
  { id: 'FRA-2026-000008', ruleId: 'F02', severity: 'Low', mfiId: 'MFI-008', township: 'Taunggyi', raisedAt: '2026-11-04', status: 'Dismissed', note: 'Twins with the same phone number — confirmed by branch visit', summary: '2 NRCs share date of birth and phone number' },
  { id: 'FRA-2026-000009', ruleId: 'F01', severity: 'High', mfiId: 'MFI-006', township: 'Monywa', raisedAt: '2026-11-23', status: 'New', summary: 'BRW-••••42 received loans from 2 lenders within 30 hours (MMK 2.6 million in total)' },
];

/** Alerts raised per week (last 8 weeks), for the trend line. */
export const FRAUD_WEEKLY = [3, 5, 4, 6, 4, 7, 5, 6];
