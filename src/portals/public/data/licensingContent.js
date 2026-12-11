/** Public-facing copy for the MFI licence application service (/licensing). Rules live in @/data/licensing. */
import { LICENCE_SLA_DAYS } from '@/data/licensing';

export const WHO_NEEDS = [
  'Any company, NGO, international NGO or cooperative that wants to lend to people or small businesses as microfinance in Myanmar.',
  'Existing lenders that are not yet licensed and want to keep operating legally.',
  'Licensed institutions that change their legal form (for example, an NGO becoming a company) must apply again.',
];

export const ELIGIBILITY = [
  'Registered as a legal entity in Myanmar (company, NGO, INGO or cooperative).',
  'Paid-up capital at or above the minimum for your type, held in a Myanmar bank account.',
  'Directors and shareholders with 5% or more are fit and proper: no fraud, insolvency or sanctions record.',
  'Written credit, risk, anti-money-laundering and consumer-protection policies.',
  'Able to report every loan to CIC each month and new disbursements within 24 hours.',
];

export const PROCESS_STEPS = [
  { title: 'Submit', text: 'Fill in the online form, upload your documents and pay the application fee. You get an application ID straight away.' },
  { title: 'Screening', text: 'The licensing office checks that the application is complete. If something is missing, we ask you through the tracking page.' },
  { title: 'Review & inspection', text: 'Officers review your capital, owners, policies and business plan, and visit your head office.' },
  { title: 'Decision by the Central Bank', text: 'The Director of the Financial Regulatory Department decides. A second official confirms every decision.' },
  { title: 'Licence issued and CIC onboarding', text: 'You receive your licence number. Your institution is added to the MFI Directory and your administrator is invited to the MFI Member Portal.' },
];

/** Applicant-facing labels for the tracking stepper; index matches PROCESS_STEPS. */
export const STATUS_STEP = {
  Submitted: 0, Screening: 1, 'Information requested': 2, 'Under review': 2, Recommended: 2, Approved: 3, Rejected: 3, 'Licence issued': 4, Withdrawn: 0,
};

/** What each status means for the applicant, in plain words. */
export const STATUS_HELP = {
  Submitted: 'We have your application. The licensing office will screen it soon.',
  Screening: 'The licensing office is checking that your application is complete.',
  'Information requested': 'The licensing office needs more from you. Read the message below and reply.',
  'Under review': 'Officers are reviewing your application. An inspection of your head office may be arranged.',
  Recommended: 'The review is finished and your application has been sent to the Central Bank for a decision.',
  Approved: 'Your application is approved. Your licence is being issued.',
  Rejected: 'Your application was not approved. The reasons are shown below.',
  'Licence issued': 'Your licence has been issued. Welcome to the CIC network.',
  Withdrawn: 'You withdrew this application. You can submit a new one at any time.',
};

export const LICENCE_FAQ = [
  { q: 'How long does it take?', a: `We aim to decide within ${LICENCE_SLA_DAYS} working days of a complete application. The clock stops while we wait for information from you.` },
  { q: 'Can I save my application and finish later?', a: 'Yes. Your answers are saved in this browser as you go. Use the same device and browser to continue.' },
  { q: 'Is the application fee refunded if I am rejected?', a: 'No. The fee pays for the review and inspection, whatever the outcome. If you withdraw before screening starts, contact the licensing office about a refund.' },
  { q: 'What if my capital is below the minimum?', a: 'You can still apply, but the licence cannot be approved until you show the required paid-up capital. We will ask you for proof during the review.' },
  { q: 'Can I apply again after a rejection?', a: 'Yes, after six months, once the reasons given in the decision have been fixed.' },
  { q: 'What happens after the licence is issued?', a: 'Your institution appears in the public MFI Directory, your administrator gets an invitation to the MFI Member Portal, and you start reporting loans to CIC from your first disbursement.' },
];

export const LICENSING_OFFICE = {
  name: 'Licensing Office, Financial Regulatory Department',
  email: 'licensing@cbm.gov.mm',
  phone: '+95 67 3 418 204',
  hours: 'Mon–Fri 9:30–16:00',
};

export const PAYMENT_METHODS = [
  { id: 'KBZPay', label: 'KBZPay', hint: 'Pay from the KBZPay app. We show a QR code and a reference.' },
  { id: 'Wave', label: 'Wave Money', hint: 'Pay from the WavePay app or at any Wave agent.' },
  { id: 'Bank transfer', label: 'Bank transfer', hint: 'Transfer to the Central Bank collection account. Use your reference as the payment note.' },
];

/** Demo verification code sent by email when tracking an application. */
export const TRACK_DEMO_CODE = '123456';

/** Short tracking code derived from the application ID and contact email (no extra field on the record). */
export function trackingCode(id, email) {
  const s = `${id}|${(email ?? '').trim().toLowerCase()}`;
  let h = 5381;
  for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return h.toString(36).toUpperCase().padStart(6, '0').slice(-6);
}

/** Local time 'YYYY-MM-DD HH:MM' — the stamp format used on licence records. */
export function nowStamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Adds working days (Mon–Fri) to a date. */
export function addWorkingDays(from, days) {
  const d = new Date(from);
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1;
  }
  return d;
}

/** Working days from `a` to `b` (negative when b is before a). */
export function workingDaysBetween(a, b) {
  const start = new Date(a); start.setHours(0, 0, 0, 0);
  const end = new Date(b); end.setHours(0, 0, 0, 0);
  const sign = end >= start ? 1 : -1;
  const d = new Date(sign > 0 ? start : end);
  const stop = sign > 0 ? end : start;
  let n = 0;
  while (d < stop) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) n += 1;
  }
  return n * sign;
}
