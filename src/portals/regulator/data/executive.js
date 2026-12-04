/**
 * Executive dashboard series (anonymised aggregates). Monthly figures are as of 31 Oct 2026; daily and
 * weekly series run to the end of November 2026 and are generated deterministically (seeded) from the
 * monthly sector trend so every reload shows the same numbers.
 */
import { SECTOR_TREND } from '@/data/kpis';
import { USAGE, TARIFF_PLANS, PRICE } from '@/portals/admin/data/billing';

/** Small deterministic pseudo-random generator (mulberry32). */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

/* ---------------- Revenue (fees collected by CIC from institutions) ---------------- */

/** Average fee collected per billable inquiry, subscriptions included (MMK). */
export const FEE_PER_INQUIRY = 2_350;
const BILLABLE_SHARE = 0.968; // retries and duplicates within 5 minutes are not billed

export const REVENUE_MONTHLY = SECTOR_TREND.map((m, i) => {
  const billable = Math.round(m.inquiries * 1000 * BILLABLE_SHARE);
  const wobble = 1 + (seeded(91 + i)() - 0.5) * 0.04;
  return { month: m.month, billable, revenue: Math.round(billable * FEE_PER_INQUIRY * wobble), fy2026: m.month.endsWith('26') };
});

export const REVENUE_YTD = REVENUE_MONTHLY.filter((m) => m.fy2026).reduce((s, m) => s + m.revenue, 0);
export const BILLABLE_YTD = REVENUE_MONTHLY.filter((m) => m.fy2026).reduce((s, m) => s + m.billable, 0);
/** Share of the financial year elapsed at the data cut-off (10 of 12 months). */
export const FY_ELAPSED = 10 / 12;

/** Revenue share per institution, from each institution's plan and usage mix in the billing ledger. */
const weights = Object.entries(USAGE).map(([mfiId, u]) => {
  const plan = TARIFF_PLANS.find((p) => p.id === u.plan);
  return [mfiId, plan.monthly + u.basic * PRICE.Basic + u.full * PRICE.Full];
});
const wTotal = weights.reduce((s, [, w]) => s + w, 0);
export const REVENUE_SHARE = Object.fromEntries(weights.map(([id, w]) => [id, w / wTotal]));

/* ---------------- Reporting status (24-hour disbursement reporting) ---------------- */

/**
 * Simulated per institution (Estimate): how each institution sends data and the share of new loans
 * reported to CIC within 24 hours of disbursement last month.
 */
export const INSTITUTION_REPORTING = {
  'MFI-001': { channel: 'API', within24h: 99.2, lastReportMin: 3 },
  'MFI-002': { channel: 'API', within24h: 98.1, lastReportMin: 6 },
  'MFI-003': { channel: 'API', within24h: 96.4, lastReportMin: 11 },
  'MFI-004': { channel: 'Batch', within24h: 84.0, lastReportMin: 610 },
  'MFI-005': { channel: 'API', within24h: 95.6, lastReportMin: 9 },
  'MFI-006': { channel: 'Batch', within24h: 61.0, lastReportMin: 2_940 },
  'MFI-007': { channel: 'Batch', within24h: 22.0, lastReportMin: 9_800 },
  'MFI-008': { channel: 'Batch', within24h: 88.5, lastReportMin: 380 },
  'MFI-009': { channel: 'API', within24h: 79.5, lastReportMin: 1_720 },
  'MFI-010': { channel: 'Batch', within24h: 91.0, lastReportMin: 450 },
  'MFI-012': { channel: 'API', within24h: 97.3, lastReportMin: 14 },
};

export const REPORTING_STATUS = {
  green: { bg: '#10b981', fg: '#fff', label: 'Connected', text: 'Connected by API and reports new loans within 24 hours' },
  amber: { bg: '#f59e0b', fg: '#1f2937', label: 'Batch only', text: 'Sends files in batches (not live); some loans reported after 24 hours' },
  red: { bg: '#dc2626', fg: '#fff', label: 'Late', text: 'Many new loans reported after 24 hours, or no report in the last day' },
};

export function reportingStatus(r) {
  if (!r) return null;
  if (r.within24h < 85 || r.lastReportMin > 24 * 60) return 'red';
  if (r.channel === 'Batch' || r.within24h < 95) return 'amber';
  return 'green';
}

/** Reporting status per state / region (share of disbursements in the region reported within 24 h). */
export const REGION_REPORTING = {
  Yangon: { channel: 'API', within24h: 98.2, apiShare: 91 },
  Mandalay: { channel: 'API', within24h: 96.8, apiShare: 84 },
  'Nay Pyi Taw': { channel: 'API', within24h: 96.1, apiShare: 80 },
  Bago: { channel: 'API', within24h: 95.4, apiShare: 77 },
  Ayeyarwady: { channel: 'Batch', within24h: 91.2, apiShare: 58 },
  Shan: { channel: 'Batch', within24h: 88.6, apiShare: 41 },
  Magway: { channel: 'Batch', within24h: 86.3, apiShare: 47 },
  Tanintharyi: { channel: 'Batch', within24h: 90.4, apiShare: 35 },
  Mon: { channel: 'API', within24h: 80.2, apiShare: 62 },
  Sagaing: { channel: 'Batch', within24h: 71.5, apiShare: 29 },
  Kachin: { channel: 'Batch', within24h: 87.9, apiShare: 33 },
  Kayin: { channel: 'Batch', within24h: 83.1, apiShare: 25 },
  Kayah: { channel: 'Batch', within24h: 89.0, apiShare: 20 },
  Rakhine: { channel: 'Batch', within24h: 78.4, apiShare: 18 },
};
export const regionReporting = (region) => {
  const r = REGION_REPORTING[region];
  return r ? { ...r, status: reportingStatus({ ...r, lastReportMin: 0 }) } : null;
};

/** Monthly trend of licensed institutions reporting to CIC and of 24-hour reporting (sector). */
export const COVERAGE_TREND = [8, 8, 9, 9, 9, 10, 10, 10, 10, 11, 11, 11];
export const REPORTING24H_TREND = [71.4, 73.0, 74.8, 76.1, 78.3, 80.2, 82.0, 83.5, 85.1, 86.8, 88.4, 89.9];

/* ---------------- Day / Week / Month series ---------------- */

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDay = (d) => `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
const last = SECTOR_TREND[SECTOR_TREND.length - 1];
/** Share of inquiries arriving by API (rest through the institution web portal). */
const API_SHARE_MONTHLY = [48, 50, 52, 53, 55, 57, 58, 60, 61, 62, 63, 64];
const NO_HIT_MONTHLY = [11.8, 11.4, 11.1, 10.7, 10.4, 10.0, 9.7, 9.4, 9.1, 8.8, 8.6, 8.3];

/** Last 30 days, 1–30 Nov 2026. */
export const DAILY = (() => {
  const rnd = seeded(2026);
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 10, 1 + i));
    const weekend = [0, 6].includes(d.getUTCDay());
    const inquiries = Math.round((weekend ? 640 : 2_080) * (1 + i * 0.004) * (0.9 + rnd() * 0.2));
    const apiPct = 64 + rnd() * 3;
    return {
      label: fmtDay(d),
      portfolio: Math.round(last.portfolio + i * 0.62 + (rnd() - 0.5) * 2),
      par30: r2(last.par30 - i * 0.002 + (rnd() - 0.5) * 0.08),
      inquiries,
      api: Math.round(inquiries * apiPct / 100),
      portal: inquiries - Math.round(inquiries * apiPct / 100),
      noHit: r1(8.2 + (rnd() - 0.5) * 0.8),
    };
  });
})();

/** Last 12 weeks, week commencing 8 Sep – 24 Nov 2026. */
export const WEEKLY = (() => {
  const rnd = seeded(77);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 8, 7 + i * 7));
    const inquiries = Math.round(10_600 * (1 + i * 0.009) * (0.95 + rnd() * 0.1));
    const apiPct = 61 + i * 0.3 + rnd();
    return {
      label: `w/c ${fmtDay(d)}`,
      portfolio: Math.round(1_362 + i * 4.3 + (rnd() - 0.5) * 3),
      par30: r2(3.31 - i * 0.012 + (rnd() - 0.5) * 0.05),
      inquiries,
      api: Math.round(inquiries * apiPct / 100),
      portal: inquiries - Math.round(inquiries * apiPct / 100),
      noHit: r1(8.9 - i * 0.05 + (rnd() - 0.5) * 0.4),
    };
  });
})();

export const MONTHLY = SECTOR_TREND.map((m, i) => {
  const inquiries = Math.round(m.inquiries * 1000);
  const api = Math.round(inquiries * API_SHARE_MONTHLY[i] / 100);
  return { label: m.month, portfolio: m.portfolio, par30: m.par30, inquiries, api, portal: inquiries - api, noHit: NO_HIT_MONTHLY[i] };
});

export const GRANULARITY = [['day', 'Day'], ['week', 'Week'], ['month', 'Month']];
export const GRANULARITY_NOTE = { day: 'Last 30 days to 30 Nov 2026', week: 'Last 12 weeks to 30 Nov 2026', month: 'Monthly, as of 31 Oct 2026' };
export const seriesFor = (g) => (g === 'day' ? DAILY : g === 'week' ? WEEKLY : MONTHLY);

/** Live counters at page load (Dec 2026, today so far). */
export const LIVE_BASE = { inquiriesToday: 1_284, disbursementsToday: 3_912, lastSyncMin: 2 };
