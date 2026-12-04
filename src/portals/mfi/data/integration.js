/** API connection health and usage per institution (November 2026, up to 24 Nov 10:00). */
export const API_USAGE = {
  'MFI-001': {
    month: 'November 2026',
    calls: 18_420, quota: 50_000, errorRate: 0.6, errorTarget: 1, p95ms: 420, lastSync: '2026-11-24 09:57',
    daily: [610, 702, 655, 690, 730, 512, 380, 744, 801, 776, 790, 812, 560, 402, 820, 845, 798, 866, 870, 590, 431, 902, 915, 640],
    errorsByCode: [
      { code: '401', label: 'Expired or wrong credentials', count: 41 },
      { code: '422', label: 'Record failed validation', count: 52 },
      { code: '429', label: 'Too many requests (rate limit)', count: 12 },
      { code: '5xx', label: 'CIC service error (retried)', count: 6 },
    ],
  },
};

export const ENVIRONMENTS = [
  { id: 'Production', baseUrl: 'https://api.cic.gov.mm', status: 'Connected', note: 'Real borrowers · billed' },
  { id: 'Sandbox', baseUrl: 'https://sandbox.api.cic.gov.mm', status: 'Connected', note: 'Synthetic borrowers · never billed' },
];

/** Key changes waiting for a second administrator (maker-checker). */
export const KEY_REQUESTS = [
  { id: 'KRQ-2026-0007', tenant: 'MFI-001', kind: 'create', name: 'Mobile field app — inquiry', env: 'Production', scopes: ['inquiry'], requestedBy: 'Daw Nwe Ni', requestedById: 'U-M010', requestedAt: '2026-11-23 15:10', reason: 'Field officers check borrowers from the new tablet app', status: 'Pending' },
];
