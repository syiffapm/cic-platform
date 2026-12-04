import { useMemo } from 'react';
import { estimateInstalment, useMyFile } from './myFile';
import { mfiName, useOwnApplications } from './borrower';

/** Over-indebtedness rule used by CIC and every lender (same as GET /v1/limit-rules, LR-2026.3). */
export const MAX_ACTIVE_LOANS = 3;
export const MAX_REPAYMENT_SHARE = 50;

/** Money in plain words, e.g. "395,900 MMK". */
export const mmk = (n) => `${new Intl.NumberFormat('en-US').format(Math.round(n))} MMK`;

/**
 * The signed-in borrower's own active loans with an estimated monthly repayment, from their credit file.
 * Bullet loans (repaid in one go at the end) have no monthly repayment.
 */
export function useAdvisorFile() {
  const { file, loans, dataAsOf } = useMyFile();
  const apps = useOwnApplications();
  return useMemo(() => {
    const active = loans.filter((l) => l.status === 'Active' && l.role !== 'Guarantor').map((l) => ({
      ...l,
      lender: mfiName(l.mfiId),
      monthly: l.frequency === 'Bullet' ? 0 : estimateInstalment(l.amount, l.rate, l.tenor),
    }));
    const monthlyTotal = active.reduce((s, l) => s + l.monthly, 0);
    const declaredIncome = apps.find((a) => a.applicant?.monthlyIncome)?.applicant.monthlyIncome ?? null;
    return { file, active, monthlyTotal, declaredIncome, dataAsOf };
  }, [file, loans, apps]);
}

/** Repayment order: overdue loans first (most days late), then the highest interest rate. */
export function repaymentOrder(active) {
  return [...active].sort((a, b) => (b.dpd > 0) - (a.dpd > 0) || b.dpd - a.dpd || b.rate - a.rate || a.balance - b.balance);
}

export const shareOfIncome = (monthly, income) => (income > 0 ? Math.round((monthly / income) * 100) : null);

/** Which over-indebtedness rules the borrower meets now (and would meet with one more loan). */
export function indebtedness(active, monthlyTotal, income) {
  const share = shareOfIncome(monthlyTotal, income);
  return {
    count: active.length,
    share,
    tooManyLoans: active.length >= MAX_ACTIVE_LOANS,
    tooMuchRepayment: share != null && share > MAX_REPAYMENT_SHARE,
  };
}

/** Suggested question chips (ids map to answer builders in AdvisorPage). */
export const QUESTIONS = [
  { id: 'repayments', label: 'How much do I repay each month?' },
  { id: 'order', label: 'Which loan should I repay first?' },
  { id: 'fourth', label: 'What happens if I take another loan?' },
  { id: 'collection', label: 'A lender is pressuring me. Where can I complain?' },
  { id: 'human', label: 'I want to talk to a person' },
];

/** Very small keyword matcher for typed questions — deterministic, no external AI. */
export function matchQuestion(text) {
  const t = text.toLowerCase();
  if (/(person|human|call|phone|helpdesk|talk|speak)/.test(t)) return 'human';
  if (/(complain|harass|threat|unfair|collector|pressure|abuse|shout|collection)/.test(t)) return 'collection';
  if (/(another|new loan|4th|fourth|more loan|extra loan|borrow more|take a loan)/.test(t)) return 'fourth';
  if (/(first|which loan|priorit|order|pay off|repay first)/.test(t)) return 'order';
  if (/(month|repay|instal|income|how much|afford|salary)/.test(t)) return 'repayments';
  return null;
}
