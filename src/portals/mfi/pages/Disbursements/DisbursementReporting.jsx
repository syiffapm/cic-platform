import { useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Clock, Send, ShieldCheck, Timer } from 'lucide-react';
import { Card, CardBody, CardHeader, DataTable, KpiTile, PageHeader, useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { achievement } from '@/data/kpiTargets';
import { formatMMK } from '@/lib/format';
import { nowStamp, useTenant } from '../../components/MfiState';
import { PermButton, ViewOnlyBanner } from '../../components/access';
import FilterChips from '../../components/FilterChips';
import useDisbursements, { LIMIT_HOURS } from '../../components/useDisbursements';
import { StatusPill } from '../../components/dashboard/FeedCard';
import { CountUp, hoursSince } from '../../components/dashboard/live';
import { REPORTING_24H_TREND } from '../../data/disbursements';

const fmtH = (h) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.floor(h)} h ${Math.round((h % 1) * 60)} min` : `${Math.floor(h / 24)} days`);

function State({ r }) {
  if (r.state === 'reported') return <StatusPill tone="green">Reported in {fmtH(r.hours)}</StatusPill>;
  if (r.state === 'late') return <StatusPill tone="red">Reported late · {fmtH(r.hours)}</StatusPill>;
  if (r.state === 'overdue') return <StatusPill tone="red">Not reported · past 24 h</StatusPill>;
  const l = Math.floor(r.left);
  return <StatusPill tone={l <= 6 ? 'amber' : 'green'}>{l} h left to report</StatusPill>;
}

/** Time bar: how much of the 24-hour window has gone. */
function Window({ r }) {
  const pct = Math.min(100, (r.hours / LIMIT_HOURS) * 100);
  const tone = r.state === 'late' || r.state === 'overdue' ? 'bg-red-500' : r.state === 'reported' ? 'bg-emerald-500' : r.left <= 6 ? 'bg-amber-500' : 'bg-teal-500';
  return (
    <div className="min-w-[7rem]">
      <p className="text-xs text-slate-700">{fmtH(r.hours)}{r.state === 'due' || r.state === 'overdue' ? ' since disbursement' : ''}</p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true"><div className={clsx('h-full rounded-full', tone)} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

/** New obligation: every disbursed loan must reach CIC within 24 hours. Lists the loans and lets staff report one now. */
export default function DisbursementReporting() {
  const { user, tenant } = useTenant();
  const { add, logAudit } = useStore();
  const toast = useToast();
  const { rows, target, pct, onTime, counted, pending } = useDisbursements();
  const [filter, setFilter] = useState(pending.length ? 'pending' : 'all');
  const ach = achievement(pct, target);
  const trend = [...(REPORTING_24H_TREND[tenant] ?? []).slice(0, -1), pct];
  const VIEWS = {
    pending: { label: 'Without an outcome', rows: pending, empty: 'All disbursements are reported — nothing waiting' },
    api: { label: 'Checked via API', rows: rows.filter((r) => r.reportedAt && (r.channel ?? 'API') === 'API'), empty: 'No disbursements reported by your core banking API in this period' },
    reported: { label: 'Reported', rows: rows.filter((r) => r.state === 'reported' || r.state === 'late'), empty: 'Nothing reported yet' },
    late: { label: 'Late', rows: rows.filter((r) => r.state === 'late' || r.state === 'overdue'), empty: 'No late reports — well done' },
    nocheck: { label: 'Not checked before pay-out', rows: rows.filter((r) => !r.checked), empty: 'Every loan had a CIC credit check before pay-out' },
    all: { label: 'All', rows, empty: 'No disbursements in the last 30 days' },
  };
  const list = (VIEWS[filter] ?? VIEWS.all).rows;

  const report = (r) => {
    const hoursToReport = hoursSince(r.disbursedAt);
    add('reportedLoans', {
      id: r.loanId, loanId: r.loanId, borrowerId: r.borrowerId, borrowerName: r.borrowerName, mfiId: tenant, product: r.product, role: 'Borrower',
      disbursed: r.disbursedAt.slice(0, 10), disbursedAt: r.disbursedAt, amount: r.amount, tenor: 12, rate: 28, frequency: 'Monthly', outstanding: r.amount,
      dpd: 0, maxDpd12: 0, status: 'Active', classification: 'Standard', dataDate: r.disbursedAt.slice(0, 10), history: '.......................0',
      reportedAt: nowStamp(), hoursToReport, reportedBy: user.name, reportedVia: 'Disbursement reporting',
    });
    logAudit({ actor: user.name, role: user.role, tenant, action: 'DISBURSEMENT_REPORTED', module: 'Disbursement reporting', target: r.loanId, outcome: hoursToReport <= LIMIT_HOURS ? 'Success — within 24 h' : 'Success — late' });
    toast(`${r.loanId} reported to CIC${hoursToReport <= LIMIT_HOURS ? ' within 24 hours' : ''} — other lenders can now see it`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Credit & Lending"
        title="Disbursement Reporting"
        subtitle="Every new loan must be reported to CIC within 24 hours of disbursement, so other lenders see it before lending again."
      />
      <ViewOnlyBanner feature="mfi.applications" />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <KpiTile
          label="Reported within 24 hours" termId="reporting24h" value={<CountUp value={pct} decimals={1} suffix="%" />} target={`${target?.target ?? 95}%`} pct={ach}
          delta={Math.round((pct - trend[trend.length - 2]) * 10) / 10} deltaLabel="pts vs Oct" spark={trend}
          meaning={`${onTime} of ${counted} disbursements in the last 30 days`} className="sm:col-span-2 xl:col-span-1"
        />
        <Tile icon={Timer} label="Waiting to be reported" value={pending.length} note={pending.length ? 'Report before the 24-hour window ends' : 'Nothing waiting'} tone={pending.some((r) => r.state === 'overdue') ? 'red' : pending.length ? 'amber' : 'green'} />
        <Tile icon={Clock} label="Reported late (30 days)" value={rows.filter((r) => r.state === 'late').length} note="Reported more than 24 hours after disbursement" tone={rows.some((r) => r.state === 'late') ? 'amber' : 'green'} />
        <Tile icon={ShieldCheck} label="Fastest channel" value="API" note="Core banking sends each disbursement automatically at 23:00" tone="green" />
      </div>

      <Card>
        <CardHeader title="Disbursed loans" subtitle="Last 30 days · loans disbursed in your branches and in this portal" icon={Send} />
        <div className="px-5 pb-1 pt-4">
          <FilterChips label="Filter disbursements" value={filter} onChange={setFilter} options={Object.entries(VIEWS).map(([id, v]) => ({ id, label: v.label, count: v.rows.length }))} />
          {filter === 'nocheck' && <p className="mt-3 text-xs text-slate-600">No CIC credit check by your institution was found for these borrowers before the money was paid out. Check before every new loan; the Central Bank reviews this figure.</p>}
        </div>
        <DataTable
          rows={list.map((r) => ({ ...r, name: r.borrowerName }))}
          searchKeys={['loanId', 'name', 'branch', 'product']}
          searchPlaceholder="Search loan, borrower or branch"
          emptyTitle={(VIEWS[filter] ?? VIEWS.all).empty}
          columns={[
            { key: 'loanId', header: 'Loan', sortable: true, render: (r) => <><span className="font-mono text-xs font-semibold text-primary">{r.loanId}</span><span className="block text-[11px] text-slate-500">{r.product}</span></> },
            { key: 'name', header: 'Borrower', sortable: true, render: (r) => <>{r.borrowerName}<span className="block text-[11px] text-slate-500">{r.branch} branch</span>{!r.checked && <span className="block text-[11px] font-medium text-red-700">No credit check before pay-out</span>}</> },
            { key: 'amount', header: 'Amount', sortable: true, render: (r) => <b className="whitespace-nowrap text-slate-900">{formatMMK(r.amount)}</b> },
            { key: 'disbursedAt', header: 'Disbursed', sortable: true, render: (r) => <span className="whitespace-nowrap text-xs">{r.disbursedAt}</span> },
            { key: 'hours', header: 'Time since disbursement', render: (r) => <Window r={r} /> },
            { key: 'state', header: 'Reported to CIC', render: (r) => <><State r={r} />{r.reportedAt && <span className="mt-1 block text-[11px] text-slate-500">{r.channel ?? 'API'} · {r.reportedAt}</span>}</> },
            {
              key: 'action', header: '', className: 'text-right', render: (r) => (r.state === 'due' || r.state === 'overdue') && (
                <PermButton feature="mfi.applications" action="update" what="report disbursements" size="sm" icon={Send} onClick={() => report(r)}>Report now</PermButton>
              ),
            },
          ]}
        />
      </Card>

      <Card>
        <CardBody className="flex flex-col gap-2 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <p>The target ({target?.target ?? 95}% within 24 hours) is set by {target?.owner ?? 'FRD Supervision'}. Monthly returns still carry every loan; this report only makes new loans visible sooner.</p>
          <Link to="/mfi/portfolio/loans" className="shrink-0 font-medium text-primary hover:underline">All loan records</Link>
        </CardBody>
      </Card>
    </div>
  );
}

function Tile({ icon: Icon, label, value, note, tone }) {
  const t = { red: 'bg-red-50 text-red-700', amber: 'bg-amber-50 text-amber-700', green: 'bg-emerald-50 text-emerald-700' }[tone];
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-slate-600">{label}</p>
        <span className={clsx('rounded-lg p-1.5', t)}><Icon className="h-4 w-4" aria-hidden="true" /></span>
      </div>
      <p className="mt-2 text-2xl font-bold leading-none tracking-tight text-slate-900">{typeof value === 'number' ? <CountUp value={value} /> : value}</p>
      <p className="mt-3 border-t border-slate-100 pt-2 text-[11px] leading-snug text-slate-500">{note}</p>
    </div>
  );
}
