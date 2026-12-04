/**
 * Credit officer performance inside ONE institution (never compared across institutions).
 * Month: November 2026, up to the last snapshot (24 Nov 2026 08:00); live checks are added on top.
 * dq = share of the officer's captured borrower and application data accepted by CIC without correction.
 */
export const TEAM_PERFORMANCE = {
  'MFI-001': [
    { userId: 'U-M002', name: 'Ma Su Myat', branch: 'Head office', checks: 106, checksPrev: 97, checkedBeforeDecision: 100, dq: 99.4, spark: [82, 88, 91, 95, 97, 106] },
    { userId: 'U-M007', name: 'Ko Zaw Myo', branch: 'Pathein branch', checks: 131, checksPrev: 118, checkedBeforeDecision: 94, dq: 96.8, spark: [101, 110, 108, 115, 118, 131] },
    { userId: 'U-M011', name: 'Daw Yin Yin Mar', branch: 'Monywa branch', checks: 104, checksPrev: 109, checkedBeforeDecision: 100, dq: 98.9, spark: [96, 99, 104, 107, 109, 104] },
    { userId: 'U-M012', name: 'Ko Htet Lin', branch: 'North Okkalapa branch', checks: 78, checksPrev: 70, checkedBeforeDecision: 88, dq: 97.5, spark: [55, 61, 64, 66, 70, 78] },
  ],
};

/** Institution totals behind the officer KPIs (same month). */
export const TEAM_TRENDS = {
  checkedBeforeDecision: [93, 95, 94, 96, 97, 97],
};

/**
 * Balanced score used for the in-team position: speed alone is never rewarded.
 * 40% checks vs target (capped at 100%), 30% applications checked before decision, 30% data quality.
 */
export function balancedScore(p, target = 120) {
  const speed = Math.min(100, (p.checks / target) * 100);
  return Math.round((speed * 0.4 + p.checkedBeforeDecision * 0.3 + p.dq * 0.3) * 10) / 10;
}

/** Monthly report budget set by each institution (USD), used for "spend vs budget". */
export const REPORT_BUDGET_USD = { 'MFI-001': 60 };

/** Disputes on this institution's data answered within the 10-working-day standard, last 6 months (Jun–Nov 2026). */
export const DISPUTE_SLA_TREND = { 'MFI-001': [88, 90, 86, 91, 93, 92] };
