import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Building2, Landmark, PieChart } from 'lucide-react';
import { Badge, Card, CardBody, CardHeader } from '@/components/ui';
import { formatDate, formatMMK, formatNumber } from '@/lib/format';
import { useTenant } from '../MfiState';
import useLoanBook from '../useLoanBook';
import useInfoRequests from '../useInfoRequests';
import useMembership from '../billing/useMembership';
import { cardLink } from './FeedCard';
import { DATA_AS_OF_LABEL } from './live';

function Stat({ label, value, note, tone }) {
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className={clsx('mt-1 text-lg font-bold leading-tight', tone === 'red' ? 'text-red-700' : tone === 'amber' ? 'text-amber-700' : 'text-slate-900')}>{value}</p>
      {note && <p className="text-[11px] text-slate-500">{note}</p>}
    </div>
  );
}

/** Size and quality of the active loan book at a glance. */
export function PortfolioSnapshotCard({ className }) {
  const { can } = useTenant();
  const book = useLoanBook();
  const active = book.filter((l) => l.status === 'Active');
  const outstanding = active.reduce((s, l) => s + l.outstanding, 0);
  const par30 = active.filter((l) => l.dpd > 30).reduce((s, l) => s + l.outstanding, 0);
  const late = active.filter((l) => l.dpd > 0).length;
  const parPct = outstanding ? (par30 / outstanding) * 100 : 0;
  return (
    <Card className={className}>
      <CardHeader title="Portfolio snapshot" subtitle={`Active loan book · data as of ${DATA_AS_OF_LABEL}`} icon={PieChart} action={can('mfi.monitoring', 'read') && cardLink('/mfi/portfolio', 'Loan portfolio')} />
      <CardBody className="grid grid-cols-2 gap-2">
        <Stat label="Active loans" value={formatNumber(active.length)} />
        <Stat label="Outstanding" value={formatMMK(outstanding, { compact: true })} />
        <Stat label="PAR30" value={`${parPct.toFixed(1)}%`} note="Target 3.0% or less" tone={parPct > 3 ? 'red' : undefined} />
        <Stat label="Loans with a late payment" value={formatNumber(late)} note={can('mfi.monitoring', 'read') ? <Link to="/mfi/portfolio/overdue" className="text-primary hover:underline">See overdue loans</Link> : null} tone={late ? 'amber' : undefined} />
      </CardBody>
    </Card>
  );
}

/** Licence and registration facts the Central Bank holds about the institution. */
export function InstitutionDetailsCard({ className }) {
  const { institution, can } = useTenant();
  const { m } = useMembership();
  if (!institution) return null;
  const rows = [
    ['Licence number', <span className="font-mono">{institution.licenceNo}</span>],
    ['Tier', institution.tier],
    ['Licence status', <Badge status={institution.status}>{institution.status}</Badge>],
    ['Branches', formatNumber(institution.branches)],
    ['Type', institution.type],
    ['Licensed since', formatDate(institution.licensedSince)],
    ['CIC membership', <Badge tone={m.status === 'Due' ? 'amber' : 'green'}>{m.status === 'Due' ? `${m.year} due ${formatDate(m.dueOn)}` : `Active · ${m.status}`}</Badge>],
  ];
  return (
    <Card className={className}>
      <CardHeader title="Institution details" subtitle={institution.name} icon={Building2} action={can('mfi.billing', 'read') && cardLink('/mfi/billing', 'Subscription')} />
      <CardBody>
        <dl className="divide-y divide-slate-100 text-sm">
          {rows.map(([k, v]) => <div key={k} className="flex items-center justify-between gap-3 py-2"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-800">{v}</dd></div>)}
        </dl>
      </CardBody>
    </Card>
  );
}

/** Open requests from the Central Bank with their due dates. */
export function InfoRequestsCard({ className }) {
  const { list, open, overdue } = useInfoRequests();
  const shown = (open.length ? open : list).slice(0, 3);
  return (
    <Card className={className}>
      <CardHeader title="Information requests from the Central Bank" subtitle={open.length ? `${open.length} open${overdue.length ? ` · ${overdue.length} overdue` : ''}` : 'Nothing open'} icon={Landmark} action={cardLink('/mfi/info-requests', 'All requests')} />
      {shown.length ? (
        <ul className="divide-y divide-slate-100">
          {shown.map((r) => (
            <li key={r.id}>
              <Link to="/mfi/info-requests" className="flex items-start justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-900">{r.subject}</span>
                  <span className="block font-mono text-[11px] text-slate-500">{r.id} · from {r.sentBy}</span>
                </span>
                <span className="shrink-0 text-right">
                  <Badge tone={r.status === 'Overdue' ? 'red' : r.status === 'Answered' ? 'green' : r.left <= 3 ? 'amber' : 'blue'}>{r.status === 'Overdue' ? `${Math.abs(r.left)} days late` : r.status === 'Answered' ? 'Answered' : `Due ${formatDate(r.dueAt, { year: undefined })}`}</Badge>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <CardBody><p className="text-sm text-slate-500">No requests from the Central Bank.</p></CardBody>}
    </Card>
  );
}
