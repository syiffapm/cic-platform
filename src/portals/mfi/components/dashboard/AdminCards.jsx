import clsx from 'clsx';
import { Link } from 'react-router-dom';
import { PlugZap, Receipt, ShieldCheck, Users } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { formatDate, formatMMK, formatNumber } from '@/lib/format';
import { spendFor } from '@/lib/reportAccess';
import { useMfi, useTenant } from '../MfiState';
import { INVOICES, TARIFF } from '../../data/institution';
import { REPORT_BUDGET_USD } from '../../data/performance';
import { API_USAGE, KEY_REQUESTS } from '../../data/integration';
import { StatusPill, cardLink } from './FeedCard';
import { CountUp, PulseDot, WORK_MONTH, daysUntil, relTime } from './live';

const USED_BEFORE_TODAY = 16_842; // billable inquiries this month up to the last billing snapshot

function Bar({ pct, tone }) {
  return (
    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
      <div className={clsx('h-full rounded-full transition-all duration-700 motion-reduce:transition-none', tone)} style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

/** "Are we within budget?" — report spend vs budget, inquiry quota and invoices due. */
export function UsageCard({ className }) {
  const { tenant } = useTenant();
  const { inquiries, reportPurchases } = useStore();
  const spend = spendFor(reportPurchases, tenant, WORK_MONTH.id);
  const budget = REPORT_BUDGET_USD[tenant] ?? 50;
  const spendPct = (spend.amount / budget) * 100;
  const used = USED_BEFORE_TODAY + inquiries.filter((q) => q.mfiId === tenant && q.at >= '2026-11-24' && q.billable).length;
  const quotaPct = (used / TARIFF.quota) * 100;
  const due = INVOICES.filter((i) => i.status === 'Unpaid');
  const tone = (p) => (p > 90 ? 'bg-red-500' : p > 75 ? 'bg-amber-500' : 'bg-teal-600');

  return (
    <Card className={clsx('flex flex-col', className)}>
      <CardHeader title="Spend and usage" subtitle={WORK_MONTH.label} icon={Receipt} action={cardLink('/mfi/institution/billing', 'Usage & billing')} />
      <CardBody className="flex-1 space-y-4">
        <div>
          <div className="flex items-baseline justify-between gap-2 text-sm"><span className="text-slate-600">Credit reports bought</span><span><b className="text-slate-900">USD <CountUp value={spend.amount} decimals={2} /></b> <span className="text-xs text-slate-500">of USD {budget} budget</span></span></div>
          <Bar pct={spendPct} tone={tone(spendPct)} />
          <p className="mt-1 text-[11px] text-slate-500">{spend.count} report{spend.count === 1 ? '' : 's'} · Basic {spend.basic}, Full {spend.full} · budget set by your institution</p>
        </div>
        <div>
          <div className="flex items-baseline justify-between gap-2 text-sm"><span className="text-slate-600">Inquiries vs plan quota</span><span><b className="text-slate-900"><CountUp value={used} /></b> <span className="text-xs text-slate-500">of {formatNumber(TARIFF.quota)}</span></span></div>
          <Bar pct={quotaPct} tone={tone(quotaPct)} />
          <p className="mt-1 text-[11px] text-slate-500">{quotaPct.toFixed(1)}% used · {TARIFF.tier} · retries are never counted</p>
        </div>
        {due.map((i) => {
          const left = daysUntil(i.due);
          return (
            <div key={i.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
              <span>Invoice <b>{i.period}</b> · due {formatDate(i.due)}</span>
              <span className="flex items-center gap-2"><b className="text-slate-900">{formatMMK(i.amount)}</b><StatusPill tone={left < 0 ? 'red' : left <= 7 ? 'amber' : 'green'}>{left < 0 ? 'Overdue' : `${left} days`}</StatusPill></span>
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}

/** "Is our system connected?" — integration health in one glance. */
export function IntegrationCard({ className }) {
  const { tenant } = useTenant();
  const { apiClients, keyRequests = KEY_REQUESTS, webhooks } = useMfi();
  const usage = API_USAGE[tenant];
  const active = apiClients.filter((c) => c.tenant === tenant && c.status === 'Active');
  const waiting = keyRequests.filter((r) => r.tenant === tenant && r.status === 'Pending').length;
  const hooksOk = webhooks.filter((w) => w.lastStatus.startsWith('200')).length;
  return (
    <Card className={clsx('flex flex-col', className)}>
      <CardHeader title="Integration" subtitle="Your systems ↔ CIC" icon={PlugZap} action={cardLink('/mfi/institution/integration', 'Open')} />
      <CardBody className="flex-1 space-y-3 text-sm">
        <p className="flex items-center gap-2 font-medium text-slate-800"><PulseDot tone="green" />Production connected{usage?.lastSync && <span className="text-xs font-normal text-slate-500">· last call {relTime(usage.lastSync)}</span>}</p>
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500">API calls</dt><dd className="mt-0.5 font-bold text-slate-900">{usage ? `${formatNumber(usage.calls)} / ${formatNumber(usage.quota)}` : '—'}</dd></div>
          <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500">Error rate</dt><dd className={clsx('mt-0.5 font-bold', usage && usage.errorRate > usage.errorTarget ? 'text-red-700' : 'text-emerald-700')}>{usage ? `${usage.errorRate}%` : '—'}</dd></div>
          <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500">Active keys</dt><dd className="mt-0.5 font-bold text-slate-900">{active.length}</dd></div>
          <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500">Webhooks OK</dt><dd className={clsx('mt-0.5 font-bold', hooksOk < webhooks.length ? 'text-amber-700' : 'text-emerald-700')}>{hooksOk} of {webhooks.length}</dd></div>
        </dl>
        {waiting > 0 && <Link to="/mfi/institution/integration" className="block rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 hover:underline">{waiting} API key request waiting for a second administrator</Link>}
      </CardBody>
    </Card>
  );
}

/** "Who can get in?" — user accounts that need the administrator. */
export function UsersCard({ className }) {
  const { tenant } = useTenant();
  const { users } = useMfi();
  const own = users.filter((u) => u.tenant === tenant);
  const count = (s) => own.filter((u) => u.status === s).length;
  const noMfa = own.filter((u) => u.status === 'Active' && u.mfa === 'Not enrolled').length + own.filter((u) => u.status === 'Invited').length;
  return (
    <Card className={clsx('flex flex-col', className)}>
      <CardHeader title="Users" subtitle="Accounts at your institution" icon={Users} action={cardLink('/mfi/institution/users', 'Manage')} />
      <CardBody className="flex-1">
        <dl className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500">Active</dt><dd className="mt-0.5 text-lg font-bold text-slate-900">{count('Active')}</dd></div>
          <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500">Invited</dt><dd className="mt-0.5 text-lg font-bold text-slate-900">{count('Invited')}</dd></div>
          <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500">Suspended</dt><dd className="mt-0.5 text-lg font-bold text-slate-900">{count('Suspended')}</dd></div>
        </dl>
        <p className={clsx('mt-3 flex items-center gap-2 text-xs', noMfa ? 'text-amber-800' : 'text-emerald-700')}><ShieldCheck className="h-4 w-4" aria-hidden="true" />{noMfa ? `${noMfa} account${noMfa === 1 ? '' : 's'} without two-step sign-in yet` : 'Every active account uses two-step sign-in'}</p>
      </CardBody>
    </Card>
  );
}
