import { useCallback } from 'react';
import { MEMBERSHIP_FEES } from '../../data/memberServices';
import { useMfi, useTenant } from '../MfiState';
import { daysUntil } from '../dashboard/live';

const blank = (year = 2027) => ({ year, status: 'Due', invoiceNo: null, issuedOn: '2026-11-15', dueOn: '2026-12-31', currentUntil: '2026-12-31', payments: [] });

/**
 * Annual CIC membership of the signed-in institution (separate from credit report fees).
 * status: 'Due' (renewal invoice open) · 'Pending verification' (bank slip sent) · 'Paid'.
 */
export default function useMembership() {
  const { membership = {}, update } = useMfi();
  const { tenant, institution } = useTenant();
  const m = membership[tenant] ?? blank();
  const fee = MEMBERSHIP_FEES[institution?.tier] ?? MEMBERSHIP_FEES['Tier 3'];
  const set = useCallback((fn) => update('membership', (all = {}) => ({ ...all, [tenant]: fn(all[tenant] ?? blank()) })), [tenant, update]);

  /** Records a payment (or a payment confirmation awaiting CIC verification) for the renewal year. */
  const record = (payment) => set((x) => ({
    ...x,
    status: payment.status === 'Paid' ? 'Paid' : payment.status,
    currentUntil: payment.status === 'Paid' ? `${x.year}-12-31` : x.currentUntil,
    payments: [{ id: `PAY-MEM-${x.year}-${(x.payments?.length ?? 0) + 1}`, year: x.year, amount: fee, ...payment }, ...(x.payments ?? [])],
  }));

  return { m, fee, set, record, due: m.status === 'Due', daysLeft: daysUntil(m.dueOn), invoiceNo: m.invoiceNo ?? `MEM-${institution?.short ?? 'MFI'}-${m.year}` };
}
