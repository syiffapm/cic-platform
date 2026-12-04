/** API management mock data (GOV-7): clients per institution, quotas, traffic and call log. */
import { API_CLIENTS } from './system';

export const ENDPOINTS = [
  { id: 'inquiry', method: 'POST', path: '/v1/inquiry', summary: 'Request a credit report for a borrower (consent and purpose code required)', scope: 'inquiry:basic / inquiry:full', rate: '60 / min' },
  { id: 'disbursement', method: 'POST', path: '/v1/disbursement', summary: 'Report a new loan within 24 hours of disbursement', scope: 'submission:write', rate: '120 / min' },
  { id: 'repayment', method: 'POST', path: '/v1/repayment-status', summary: 'Update repayment status and days past due of an active loan', scope: 'submission:write', rate: '120 / min' },
  { id: 'exposure', method: 'GET', path: '/v1/borrower/{id}/exposure', summary: 'Total active loans and outstanding amount of a borrower across all institutions', scope: 'inquiry:basic', rate: '60 / min' },
  { id: 'limits', method: 'GET', path: '/v1/limit-rules', summary: 'Current lending limit rules (maximum loans, debt-to-income ceiling)', scope: 'any', rate: '10 / min' },
];

const EXTRA = {
  cli_pgmf_prod: { env: 'production', quotaDay: 25_000, ratePerMin: 120, usedToday: 16_420, errorRate: 0.4, keyPrefix: 'cic_live_7Hq2' },
  cli_amm_prod: { env: 'production', quotaDay: 12_000, ratePerMin: 60, usedToday: 8_115, errorRate: 0.9, keyPrefix: 'cic_live_aM41' },
  cli_vfm_prod: { env: 'production', quotaDay: 12_000, ratePerMin: 60, usedToday: 6_980, errorRate: 0.6, keyPrefix: 'cic_live_V9fk' },
  cli_maha_prod: { env: 'production', quotaDay: 5_000, ratePerMin: 30, usedToday: 4_710, errorRate: 3.8, keyPrefix: 'cic_live_mH0z' },
  cli_gdf_prod: { env: 'production', quotaDay: 2_000, ratePerMin: 20, usedToday: 0, errorRate: 0, keyPrefix: 'cic_live_gD3x' },
  cli_cbm_sup: { env: 'production', quotaDay: 5_000, ratePerMin: 30, usedToday: 312, errorRate: 0.1, keyPrefix: 'cic_live_cB8s' },
  cli_kum_prod: { env: 'production', quotaDay: 0, ratePerMin: 0, usedToday: 0, errorRate: 0, keyPrefix: 'cic_live_kU2r' },
};

export const API_CLIENTS_EXT = [
  ...API_CLIENTS.map((c) => ({ ...c, ...EXTRA[c.id] })),
  { id: 'cli_smf_sbx', mfi: 'SMF', scopes: 'inquiry:basic submission:write', certExpiry: '2027-06-30', keyRotated: '2026-11-02', status: 'Active', env: 'sandbox', quotaDay: 1_000, ratePerMin: 10, usedToday: 184, errorRate: 6.1, keyPrefix: 'cic_test_s4Mf' },
  { id: 'cli_ywef_sbx', mfi: 'YWEF', scopes: 'inquiry:basic submission:write', certExpiry: '2027-04-18', keyRotated: '2026-10-21', status: 'Active', env: 'sandbox', quotaDay: 1_000, ratePerMin: 10, usedToday: 422, errorRate: 2.4, keyPrefix: 'cic_test_yW9e' },
  { id: 'cli_shcf_sbx', mfi: 'SHCF', scopes: 'submission:write', certExpiry: '2027-02-11', keyRotated: '2026-09-30', status: 'Active', env: 'sandbox', quotaDay: 1_000, ratePerMin: 10, usedToday: 37, errorRate: 11.3, keyPrefix: 'cic_test_sH2c' },
  { id: 'cli_trf_sbx', mfi: 'TRF', scopes: 'inquiry:basic', certExpiry: '2027-01-15', keyRotated: '2026-11-18', status: 'Active', env: 'sandbox', quotaDay: 500, ratePerMin: 5, usedToday: 12, errorRate: 0, keyPrefix: 'cic_test_tR5f' },
];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Daily calls and error rate, last 14 days (17–30 Nov 2026). */
export const TRAFFIC = (env) => {
  const r = rng(env === 'sandbox' ? 5 : 42);
  return Array.from({ length: 14 }, (_, i) => {
    const day = 17 + i;
    const weekend = [21, 22, 28, 29].includes(day);
    const base = env === 'sandbox' ? 650 : 41_000;
    const calls = Math.round(base * (weekend ? 0.35 : 1) * (1 + i * 0.006) * (0.92 + r() * 0.16));
    const spike = env === 'production' && day === 25 ? 2.6 : 0;
    const errorRate = Math.round(((env === 'sandbox' ? 4.5 : 0.7) + spike + (r() - 0.5) * 0.4) * 10) / 10;
    return { day: `${day} Nov`, calls, errors: Math.round(calls * errorRate / 100), errorRate };
  });
};

const STATUS_CODES = [200, 200, 200, 200, 200, 201, 200, 200, 422, 200, 429, 200, 200, 401, 200, 504];
/** Recent call log (sample of the last minutes); no borrower data — borrower ids are tokenised. */
export const CALL_LOG = (() => {
  const r = rng(9);
  const clients = API_CLIENTS_EXT.filter((c) => c.status === 'Active');
  return Array.from({ length: 60 }, (_, i) => {
    const c = clients[Math.floor(r() * clients.length)];
    const ep = ENDPOINTS[Math.floor(r() * ENDPOINTS.length)];
    const status = STATUS_CODES[Math.floor(r() * STATUS_CODES.length)];
    const sec = 3599 - i * 37;
    return {
      id: `req_${(8_812_440 - i * 13).toString(36)}`,
      at: `2026-11-30 10:${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`,
      clientId: c.id, mfi: c.mfi, env: c.env,
      method: ep.method, path: ep.path.replace('{id}', `tok_${Math.floor(r() * 9e5 + 1e5)}`),
      status, latency: Math.round((status === 504 ? 30_000 : 80 + r() * 420)),
    };
  });
})();
