import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { Card, CardBody, CardHeader, PageHeader, StatCard } from '@/components/ui';
import { formatMMK, formatNumber } from '@/lib/format';
import { useTenant } from '../../components/MfiState';
import { PermButton } from '../../components/access';
import { downloadFile, toCsv } from '../../components/download';
import useLoanBook from '../../components/useLoanBook';

const CLASSES = [
  { id: 'Standard', bar: 'bg-emerald-500' },
  { id: 'Watch', bar: 'bg-amber-400' },
  { id: 'Substandard', bar: 'bg-orange-500' },
  { id: 'Doubtful', bar: 'bg-red-500' },
  { id: 'Loss', bar: 'bg-red-800' },
];

function Bars({ rows, total, colour }) {
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-slate-700">{r.label}</span>
            <span className="text-xs text-slate-500">{formatMMK(r.value, { compact: true })} · {r.count} loan{r.count === 1 ? '' : 's'}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full ${r.bar ?? colour}`} style={{ width: `${total ? (r.value / total) * 100 : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Snapshot of the institution's active loan book: size, quality and mix. */
export default function LoanPortfolio() {
  const { user, tenant } = useTenant();
  const book = useLoanBook();
  const active = book.filter((l) => l.status === 'Active');
  const outstanding = active.reduce((s, l) => s + l.outstanding, 0);
  const par30 = active.filter((l) => l.dpd > 30).reduce((s, l) => s + l.outstanding, 0);
  const ytd = book.filter((l) => l.disbursed.startsWith('2026')).reduce((s, l) => s + l.amount, 0);

  const group = (key) => Object.values(active.reduce((acc, l) => {
    const k = l[key];
    acc[k] ??= { label: k, value: 0, count: 0 };
    acc[k].value += l.outstanding; acc[k].count += 1;
    return acc;
  }, {})).sort((a, b) => b.value - a.value);
  const byClass = CLASSES.map((c) => {
    const rows = active.filter((l) => l.classification === c.id);
    return { label: c.id, bar: c.bar, value: rows.reduce((s, l) => s + l.outstanding, 0), count: rows.length };
  }).filter((r) => r.count);

  const exportSummary = () => downloadFile(`loan-portfolio-${tenant}.csv`, toCsv(group('product'), [
    { key: 'label', header: 'Product' }, { key: 'count', header: 'Active loans' }, { key: 'value', header: 'Outstanding (MMK)' },
  ]));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Credit & Lending"
        title="Loan Portfolio"
        subtitle="Size, quality and mix of your active loan book, from the loans your institution reports to CIC."
        actions={<PermButton feature="mfi.monitoring" action="read" what="export the portfolio" variant="outline" icon={Download} onClick={exportSummary}>Export Summary</PermButton>}
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Active loans" value={formatNumber(active.length)} note={`${formatNumber(book.length - active.length)} closed`} />
        <StatCard label="Outstanding balance" value={formatMMK(outstanding, { compact: true })} note="Principal still to be repaid" />
        <StatCard label="Portfolio at risk (PAR30)" value={`${outstanding ? ((par30 / outstanding) * 100).toFixed(1) : '0.0'}%`} note="Outstanding on loans over 30 days late" />
        <StatCard label="Disbursed in 2026" value={formatMMK(ytd, { compact: true })} note="Year to date" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader title="Outstanding by product" subtitle="Active loans" />
          <CardBody><Bars rows={group('product')} total={outstanding} colour="bg-primary" /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Loan classification" subtitle="By days past due" action={<Link to="/mfi/credit/overdue" className="text-xs font-medium text-primary hover:underline">Overdue loans</Link>} />
          <CardBody><Bars rows={byClass} total={outstanding} /></CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Outstanding by township" subtitle="Top 6" action={<Link to="/mfi/credit/records" className="text-xs font-medium text-primary hover:underline">All loan records</Link>} />
          <CardBody><Bars rows={group('township').slice(0, 6)} total={outstanding} colour="bg-teal-600" /></CardBody>
        </Card>
      </div>
      <p className="text-[11px] text-slate-500">Signed in as {user.name} · data as of the last loaded submission.</p>
    </div>
  );
}
