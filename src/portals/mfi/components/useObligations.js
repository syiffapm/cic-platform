import { useMemo } from 'react';
import { useStore } from '@/context/StoreContext';
import { SUBMISSION_HISTORY } from '../data/census';
import { DISPUTE_SLA_TREND } from '../data/performance';
import { useMfi, useTenant } from './MfiState';
import useDisbursements from './useDisbursements';
import useInfoRequests from './useInfoRequests';
import { PERIOD, daysUntil } from './dashboard/live';

const DONE = ['Approved', 'Identity resolution', 'Loaded'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const label = (p) => `${MONTHS[Number(p.slice(5, 7)) - 1]} ${p.slice(0, 4)}`;

/**
 * The institution's reporting obligations, built from live data:
 * `due` — returns to submit now (Submit reports), `obligations` — one row per obligation with its
 * on-time status (Compliance status), `history` — past monthly returns with on-time flags.
 */
export default function useObligations() {
  const { tenant } = useTenant();
  const { batches, census = [] } = useMfi();
  const { kpiTargets } = useStore();
  const disb = useDisbursements();
  const ir = useInfoRequests();

  return useMemo(() => {
    const own = batches.filter((b) => b.tenant === tenant && !b.id.includes('-D')).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
    const current = own.find((b) => b.period === PERIOD.id);
    const curDone = current && DONE.includes(current.status);
    const q3 = census.filter((c) => c.tenant === tenant && c.period === '2026 Q3').sort((a, b) => b.version - a.version)[0];
    const lastCensus = census.filter((c) => c.tenant === tenant && c.status === 'Accepted').sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
    const t24 = kpiTargets.find((t) => t.id === 'reporting24h')?.target ?? 95;
    const sla = DISPUTE_SLA_TREND[tenant] ?? [];
    const slaNow = sla[sla.length - 1];
    const answered = ir.list.filter((r) => r.status === 'Answered');
    const history = SUBMISSION_HISTORY.map((h) => ({ ...h, id: h.period, onTime: h.flag === 'On time' }));
    const onTime6 = history.slice(0, 6).filter((h) => h.onTime).length;

    const due = [
      {
        id: 'monthly-current', name: 'Monthly credit data return', period: PERIOD.label, dueAt: PERIOD.cutoff, kind: 'upload',
        status: current ? current.status : 'Not submitted', tone: curDone ? 'green' : current?.status === 'Validation failed' ? 'red' : 'amber',
        batchId: current?.id ?? null, left: daysUntil(PERIOD.cutoff),
      },
      {
        id: 'daily', name: 'Daily disbursement updates', period: 'November 2026', dueAt: null, kind: 'disbursements',
        status: disb.pending.length ? `${disb.pending.length} waiting to report` : 'Up to date', tone: disb.overdue.length ? 'red' : disb.pending.length ? 'amber' : 'green', left: null,
      },
      {
        id: 'census-q3', name: 'Quarterly census (outreach by township)', period: '2026 Q3', dueAt: '2026-12-31', kind: 'census',
        status: q3 ? q3.status : 'Not submitted', tone: q3?.status === 'Accepted' ? 'green' : 'amber', left: daysUntil('2026-12-31'),
      },
      {
        id: 'monthly-next', name: 'Monthly credit data return', period: label('2026-11'), dueAt: '2027-01-07', kind: 'later',
        status: 'Opens 1 Dec 2026', tone: 'slate', left: daysUntil('2027-01-07'),
      },
    ];

    const obligations = [
      {
        id: 'monthly', name: 'Monthly credit data return', rule: 'By the 7th calendar day after month end', next: PERIOD.cutoff,
        lastResult: `${onTime6} of 6 recent months on time`, status: onTime6 === 6 ? 'On track' : onTime6 >= 5 ? 'Watch' : 'Behind',
        detail: current ? `${PERIOD.label}: ${current.status.toLowerCase()}` : `${PERIOD.label}: not submitted yet`, to: '/mfi/submissions',
      },
      {
        id: 'daily', name: 'Disbursement reporting', rule: 'Each new loan within 24 hours of pay-out', next: null,
        lastResult: `${disb.pct}% within 24 hours (target ${t24}%)`, status: disb.pct >= t24 ? 'On track' : disb.pct >= t24 - 5 ? 'Watch' : 'Behind',
        detail: disb.pending.length ? `${disb.pending.length} loan(s) waiting now` : 'Nothing waiting', to: '/mfi/credit/disbursements',
      },
      {
        id: 'census', name: 'Quarterly census', rule: 'By the end of the next quarter', next: '2026-12-31',
        lastResult: lastCensus ? `${lastCensus.period} accepted (version ${lastCensus.version})` : 'No accepted census yet', status: 'On track',
        detail: q3 ? `2026 Q3: ${q3.status.toLowerCase()}` : '2026 Q3: not submitted yet', to: '/mfi/reporting/regulatory/census',
      },
      {
        id: 'disputes', name: 'Dispute responses', rule: 'Answer within 10 working days', next: null,
        lastResult: slaNow == null ? 'No disputes in the last 6 months' : `${slaNow}% answered in time last month`, status: slaNow == null || slaNow >= 95 ? 'On track' : slaNow >= 85 ? 'Watch' : 'Behind',
        detail: 'Borrower disputes on your data', to: '/mfi/disputes',
      },
      {
        id: 'info', name: 'Central Bank information requests', rule: 'By the due date in each request', next: ir.open.map((r) => r.dueAt).sort()[0] ?? null,
        lastResult: `${answered.filter((r) => !r.answeredLate).length} of ${answered.length} answered on time`, status: ir.overdue.length ? 'Behind' : ir.open.length ? 'Watch' : 'On track',
        detail: ir.overdue.length ? `${ir.overdue.length} overdue` : ir.open.length ? `${ir.open.length} open` : 'Nothing open', to: '/mfi/info-requests',
      },
    ];
    return { due, obligations, history, onTime6, current };
  }, [batches, census, tenant, kpiTargets, disb, ir]);
}
