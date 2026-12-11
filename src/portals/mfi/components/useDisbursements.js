import { useMemo } from 'react';
import { useStore } from '@/context/StoreContext';
import { useTenant } from './MfiState';
import { DISBURSEMENTS } from '../data/disbursements';
import { hoursSince } from './dashboard/live';

export const LIMIT_HOURS = 24;
const hoursBetween = (a, b) => Math.max(0, (new Date(b.replace(' ', 'T')) - new Date(a.replace(' ', 'T'))) / 3600000);

/**
 * Disbursed loans of the signed-in institution with their 24-hour reporting state, plus compliance.
 * state: 'reported' (on time) | 'late' (reported after 24 h) | 'due' (not reported, time left) | 'overdue'.
 * checked: false when no CIC credit check by the institution was found before pay-out.
 */
export default function useDisbursements() {
  const { tenant } = useTenant();
  const { reportedLoans, kpiTargets } = useStore();
  const target = kpiTargets.find((t) => t.id === 'reporting24h');

  return useMemo(() => {
    const own = reportedLoans.filter((l) => l.mfiId === tenant);
    const seed = (DISBURSEMENTS[tenant] ?? []).map((d) => {
      const filed = own.find((l) => l.loanId === d.loanId);
      return filed ? { ...d, reportedAt: filed.reportedAt, channel: 'Portal', hoursToReport: filed.hoursToReport, reportedBy: filed.reportedBy } : d;
    });
    // Loans disbursed from an application in this portal are reported at the moment of disbursement.
    const fromApps = own.filter((l) => l.applicationId).map((l) => ({
      id: l.loanId, loanId: l.loanId, borrowerId: l.borrowerId, borrowerName: l.borrowerName ?? l.borrowerId, branch: 'Portal', product: l.product, amount: l.amount,
      disbursedAt: l.disbursedAt ?? `${l.disbursed} 10:00`, reportedAt: l.disbursedAt ?? `${l.disbursed} 10:00`, channel: 'Portal', hoursToReport: 0,
    }));
    const rows = [...fromApps, ...seed].map((d) => {
      if (d.reportedAt) {
        const h = d.hoursToReport ?? hoursBetween(d.disbursedAt, d.reportedAt);
        return { ...d, hours: h, state: h <= LIMIT_HOURS ? 'reported' : 'late', checked: !d.noCheck };
      }
      const h = hoursSince(d.disbursedAt);
      return { ...d, hours: h, left: LIMIT_HOURS - h, state: h <= LIMIT_HOURS ? 'due' : 'overdue', checked: !d.noCheck };
    }).sort((a, b) => b.disbursedAt.localeCompare(a.disbursedAt));

    const counted = rows.filter((r) => r.state !== 'due');
    const onTime = counted.filter((r) => r.state === 'reported').length;
    const pct = counted.length ? Math.round((onTime / counted.length) * 1000) / 10 : 100;
    return {
      rows, target, pct, onTime, counted: counted.length,
      pending: rows.filter((r) => r.state === 'due' || r.state === 'overdue'),
      overdue: rows.filter((r) => r.state === 'overdue'),
    };
  }, [reportedLoans, tenant, target]);
}
