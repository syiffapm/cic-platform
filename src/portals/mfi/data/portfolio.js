import { BORROWERS } from '@/data/registry';

/**
 * Loan book of the signed-in institution: loans it reported to the registry plus loans it disbursed
 * from applications in this portal. The illustrative book is generated per tenant so every MFI sees
 * a realistic portfolio; in production this comes from the institution's monthly submissions.
 */
const NAMES = ['Daw Khin Myo', 'U Zaw Min', 'Ma Thida', 'Ko Htet Aung', 'Daw Aye Aye', 'U Kyaw Soe', 'Ma Ei Phyu', 'Ko Min Thu', 'Daw San San', 'U Myint Oo', 'Ma Yu Yu', 'Ko Naing Lin', 'Daw Mya Mya', 'U Tun Tun', 'Ma Hnin Si', 'Ko Wai Yan'];
const TOWNSHIPS = ['Hlaingthaya', 'Insein', 'Mandalay Chanmyathazi', 'Bago', 'Pathein', 'Monywa', 'Taunggyi', 'Mawlamyine', 'Pyay', 'Meiktila'];
const PRODUCTS = [['Group loan', 600_000], ['Individual loan', 1_500_000], ['Agriculture loan', 1_000_000], ['SME loan', 3_500_000], ['Emergency loan', 300_000], ['Education loan', 500_000]];
const DPDS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 12, 21, 28, 35, 47, 64, 78, 95, 130, 0, 0, 0, 0];

export const classify = (dpd, status = 'Active') => (status === 'Closed' ? 'Closed' : dpd === 0 ? 'Standard' : dpd <= 30 ? 'Watch' : dpd <= 90 ? 'Substandard' : dpd <= 180 ? 'Doubtful' : 'Loss');
export const bucketOf = (dpd) => (dpd <= 0 ? 'current' : dpd <= 30 ? '1-30' : dpd <= 60 ? '31-60' : dpd <= 90 ? '61-90' : '90+');
export const BUCKETS = [
  { id: '1-30', label: '1–30 days' },
  { id: '31-60', label: '31–60 days' },
  { id: '61-90', label: '61–90 days' },
  { id: '90+', label: 'Over 90 days' },
];

function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

function illustrativeBook(tenant, short) {
  const rnd = seeded(tenant);
  return Array.from({ length: 40 }, (_, i) => {
    const [product, base] = PRODUCTS[Math.floor(rnd() * PRODUCTS.length)];
    const amount = Math.round((base * (0.6 + rnd() * 0.9)) / 50_000) * 50_000;
    const tenor = [6, 9, 12, 12, 18, 24][Math.floor(rnd() * 6)];
    const month = 1 + Math.floor(rnd() * 20); // months before Nov 2026
    const d = new Date(2026, 10 - month, 1 + Math.floor(rnd() * 27));
    const closed = month > tenor;
    const dpd = closed ? 0 : DPDS[i % DPDS.length];
    const paidShare = closed ? 1 : Math.min(0.95, month / tenor);
    return {
      loanId: `${short}-LN-${String(200100 + i * 37).padStart(6, '0')}`,
      borrowerId: `BRW-${String(10400 + Math.floor(rnd() * 80000)).padStart(6, '0')}`,
      borrowerName: NAMES[Math.floor(rnd() * NAMES.length)],
      township: TOWNSHIPS[Math.floor(rnd() * TOWNSHIPS.length)],
      product, amount, tenor, rate: 28,
      disbursed: d.toISOString().slice(0, 10),
      outstanding: closed ? 0 : Math.round((amount * (1 - paidShare)) / 1000) * 1000,
      dpd, status: closed ? 'Closed' : 'Active', source: 'Monthly submission',
    };
  });
}

/** All loans of one institution, newest first, with classification and arrears bucket. */
export function loanBook(tenant, short = 'MFI', reportedLoans = []) {
  const registry = BORROWERS.flatMap((b) => b.loans.filter((l) => l.mfiId === tenant).map((l) => ({
    ...l, borrowerId: b.borrowerId, borrowerName: b.nameEn, township: b.township, source: 'Registry',
  })));
  const fromPortal = reportedLoans.filter((l) => l.mfiId === tenant).map((l) => {
    const b = BORROWERS.find((x) => x.borrowerId === l.borrowerId);
    return { ...l, borrowerName: b?.nameEn ?? l.borrowerId, township: b?.township ?? '—', source: 'Disbursed in portal' };
  });
  return [...fromPortal, ...registry, ...illustrativeBook(tenant, short)]
    .map((l) => ({ ...l, id: l.loanId, classification: classify(l.dpd, l.status), bucket: bucketOf(l.dpd) }))
    .sort((a, b) => b.disbursed.localeCompare(a.disbursed));
}
