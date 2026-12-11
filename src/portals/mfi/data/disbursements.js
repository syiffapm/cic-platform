/**
 * Loans disbursed by the institution's branches (from its core banking system) and when each one was
 * reported to CIC. New obligation: every disbursement must reach CIC within 24 hours, so other lenders
 * see it before lending again. Times are in the demo clock (today 24 Nov 2026).
 */
const row = (loanId, borrowerId, borrowerName, branch, product, amount, disbursedAt, reportedAt, channel = 'API', noCheck = false) => ({
  id: loanId, loanId, borrowerId, borrowerName, branch, product, amount, disbursedAt, reportedAt, channel: reportedAt ? channel : null, noCheck,
});
/** `noCheck`: the loan system found no CIC credit check by the institution for this borrower before pay-out. */

export const DISBURSEMENTS = {
  'MFI-001': [
    row('PGMF-LN-300418', 'BRW-018220', 'Daw Khin Myo', 'Hlaingthaya', 'Group loan', 600_000, '2026-11-24 08:15', null),
    row('PGMF-LN-300417', 'BRW-021904', 'U Zaw Min', 'Pathein', 'Agriculture loan', 1_200_000, '2026-11-23 16:40', null, 'API', true),
    row('PGMF-LN-300415', 'BRW-033871', 'Ma Thida', 'Monywa', 'Individual loan', 1_500_000, '2026-11-23 13:30', null),
    row('PGMF-LN-300411', 'BRW-040112', 'Ko Htet Aung', 'North Okkalapa', 'SME loan', 3_500_000, '2026-11-22 11:05', '2026-11-22 23:04'),
    row('PGMF-LN-300409', 'BRW-012775', 'Daw Aye Aye', 'Hlaingthaya', 'Group loan', 500_000, '2026-11-21 09:20', '2026-11-21 23:05'),
    row('PGMF-LN-300404', 'BRW-027430', 'U Kyaw Soe', 'Pathein', 'Agriculture loan', 900_000, '2026-11-20 14:10', '2026-11-20 23:04'),
    row('PGMF-LN-300398', 'BRW-031008', 'Ma Ei Phyu', 'Monywa', 'Education loan', 450_000, '2026-11-19 10:45', '2026-11-20 17:50', 'Portal', true),
    row('PGMF-LN-300391', 'BRW-019442', 'Ko Min Thu', 'Head office', 'Individual loan', 1_800_000, '2026-11-18 15:30', '2026-11-18 23:05'),
    row('PGMF-LN-300385', 'BRW-044160', 'Daw San San', 'North Okkalapa', 'Group loan', 700_000, '2026-11-17 08:50', '2026-11-17 23:05'),
    row('PGMF-LN-300380', 'BRW-038215', 'U Myint Oo', 'Pathein', 'Emergency loan', 300_000, '2026-11-15 13:15', '2026-11-15 23:04'),
    row('PGMF-LN-300372', 'BRW-025519', 'Ma Yu Yu', 'Hlaingthaya', 'Group loan', 550_000, '2026-11-13 09:00', '2026-11-13 23:05'),
    row('PGMF-LN-300366', 'BRW-016203', 'Ko Naing Lin', 'Monywa', 'SME loan', 2_800_000, '2026-11-11 11:40', '2026-11-11 23:04'),
    row('PGMF-LN-300359', 'BRW-047781', 'Daw Mya Mya', 'Head office', 'Individual loan', 1_300_000, '2026-11-08 16:20', '2026-11-09 09:12', 'Portal'),
    row('PGMF-LN-300351', 'BRW-030094', 'U Tun Tun', 'Pathein', 'Agriculture loan', 1_100_000, '2026-11-05 10:30', '2026-11-05 23:05'),
    row('PGMF-LN-300344', 'BRW-022861', 'Ma Hnin Si', 'North Okkalapa', 'Group loan', 600_000, '2026-11-02 09:10', '2026-11-02 23:04'),
    row('PGMF-LN-300338', 'BRW-041537', 'Ko Wai Yan', 'Hlaingthaya', 'Housing improvement', 2_000_000, '2026-10-29 14:00', '2026-10-29 23:05'),
  ],
};

/** % of disbursements reported within 24 hours, last 6 months (Jun–Nov 2026). */
export const REPORTING_24H_TREND = { 'MFI-001': [84, 88, 90, 92, 91, 93] };
