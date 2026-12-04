import { parseNrc } from '@/lib/nrc';
import { BORROWERS, findById, findByNrc } from '../data/borrowers';
import { isoDate } from './applications/appUtils';

export const SEARCH_MODES = [
  { id: 'nrc', label: 'NRC' },
  { id: 'phone', label: 'Phone' },
  { id: 'id', label: 'Borrower ID' },
];

export const PLACEHOLDER = { nrc: '12/OUKAMA(N)245781', phone: '09 421 005 678', id: 'BRW-000184' };

/** Signed consent forms (template v2) can be reused for this many days after they were recorded. */
export const CONSENT_VALID_DAYS = 90;

/** Myanmar mobile number in +959… form. */
export function normalisePhone(raw = '') {
  let d = raw.replace(/[^\d+]/g, '');
  if (d.startsWith('09')) d = `+959${d.slice(2)}`;
  else if (d.startsWith('959')) d = `+${d}`;
  return d;
}

/** Checks the identity entered for a search mode. Returns { ok, value (normalised), error, hint }. */
export function checkIdentity(mode, raw = '') {
  const v = raw.trim();
  if (!v) return { ok: false };
  if (mode === 'nrc') {
    const r = parseNrc(v);
    return r.valid ? { ok: true, value: r.normalised, hint: `Valid: state ${r.state}, township ${r.township}, ${r.typeLabel}` } : { ok: false, error: r.error };
  }
  if (mode === 'phone') {
    const p = normalisePhone(v);
    return /^\+959\d{7,9}$/.test(p) ? { ok: true, value: p, hint: `Searching ${p}` } : { ok: false, error: 'Enter a Myanmar mobile number, e.g. 09 421 005 678' };
  }
  return /^BRW-\d{6}$/i.test(v) ? { ok: true, value: v.toUpperCase() } : { ok: false, error: 'Format: BRW- followed by 6 digits' };
}

/** CIC borrower ID for a normalised identity, or null. Phone numbers match the registry and verified citizen accounts. */
export function lookupBorrowerId(mode, value, { accounts = [] } = {}) {
  if (!value) return null;
  if (mode === 'nrc') {
    const acc = accounts.find((a) => a.nrc?.toUpperCase() === value.toUpperCase());
    return findByNrc(value)?.borrowerId ?? acc?.borrowerId ?? null;
  }
  if (mode === 'phone') {
    return BORROWERS.find((b) => b.phone === value)?.borrowerId ?? accounts.find((a) => a.phone === value)?.borrowerId ?? null;
  }
  return findById(value)?.borrowerId ?? accounts.find((a) => a.borrowerId === value)?.borrowerId ?? null;
}

const addDays = (iso, n) => { const d = new Date(`${iso.slice(0, 10)}T00:00:00`); d.setDate(d.getDate() + n); return isoDate(d); };

/**
 * The newest still-valid consent this institution recorded for the borrower: from an earlier inquiry
 * (valid CONSENT_VALID_DAYS days) or from an unused digital consent on a loan application.
 */
export function consentOnFile({ inquiries = [], loanApplications = [] }, tenant, borrowerId, today = isoDate()) {
  if (!borrowerId) return null;
  const fromInquiries = inquiries
    .filter((q) => q.mfiId === tenant && q.borrowerId === borrowerId && q.consentRef && !q.consentRef.startsWith('UPLOAD:'))
    .map((q) => ({ ref: q.consentRef, recordedAt: q.at.slice(0, 10), expiresAt: addDays(q.at, CONSENT_VALID_DAYS), source: `inquiry ${q.id}` }));
  const fromApps = loanApplications
    .filter((a) => a.mfiId === tenant && a.borrowerId === borrowerId && a.consent?.ref && !a.inquiryId)
    .map((a) => ({ ref: a.consent.ref, recordedAt: a.consent.grantedAt.slice(0, 10), expiresAt: a.consent.expiresAt, source: `application ${a.id}` }));
  return [...fromInquiries, ...fromApps].filter((c) => c.expiresAt >= today).sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0] ?? null;
}

/** Link into the credit inquiry page, pre-filled. `auto` runs the search at once when consent is on file. */
export const inquiryLink = ({ mode, value, purpose, auto }) => `/mfi/credit/inquiry?${new URLSearchParams({ mode, value, ...(purpose ? { purpose } : {}), ...(auto ? { auto: '1' } : {}) }).toString()}`;
