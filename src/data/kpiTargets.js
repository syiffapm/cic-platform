/**
 * Targets behind every headline KPI (standard A3: a number without a target is not a KPI).
 * Seeded here, held in the shared store and edited by CIC in Government Portal → Master data
 * (maker-checker), so a target change never needs a deploy.
 * direction: 'up' = higher is better, 'down' = lower is better.
 */
export const KPI_TARGETS = [
  { id: 'revenue', label: 'Revenue collected (year to date)', target: 1_450_000_000, unit: 'MMK', period: 'FY 2026 (Jan–Dec)', direction: 'up', owner: 'CIC Finance' },
  { id: 'inquiries', label: 'Credit checks this month', target: 55_000, unit: 'inquiries', period: 'Monthly', direction: 'up', owner: 'CIC Operations' },
  { id: 'coverage', label: 'Licensed institutions reporting', target: 14, unit: 'institutions', period: 'Monthly', direction: 'up', owner: 'FRD Supervision' },
  { id: 'borrowers', label: 'Borrowers covered', target: 1_500_000, unit: 'borrowers', period: 'National target 2027', direction: 'up', owner: 'CBM Financial inclusion' },
  { id: 'overIndebted', label: 'Over-indebted borrowers', target: 90_000, unit: 'borrowers', period: 'Ceiling by Dec 2026', direction: 'down', owner: 'FRD Consumer protection' },
  { id: 'reporting24h', label: 'Disbursements reported within 24 hours', target: 95, unit: '%', period: 'Monthly', direction: 'up', owner: 'FRD Supervision' },
  { id: 'par30', label: 'PAR30 (sector)', target: 3.0, unit: '%', period: 'Ceiling', direction: 'down', owner: 'FRD Supervision' },
  { id: 'disputeSla', label: 'Disputes closed within SLA', target: 95, unit: '%', period: 'Monthly', direction: 'up', owner: 'CIC Service desk' },
  { id: 'officerChecks', label: 'Credit checks per officer (monthly)', target: 120, unit: 'checks', period: 'Monthly, per credit officer', direction: 'up', owner: 'Each MFI' },
  { id: 'checkedBeforeDecision', label: 'Applications checked before decision', target: 100, unit: '%', period: 'Monthly', direction: 'up', owner: 'Each MFI' },
];

/** Achievement against a target, 0–100+, respecting direction. */
export function achievement(value, t) {
  if (!t || !t.target) return null;
  if (t.direction === 'down') return value <= t.target ? 100 : Math.max(0, Math.round((t.target / value) * 100));
  return Math.round((value / t.target) * 100);
}
