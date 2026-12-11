import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { Card, CardBody, CardHeader, KpiTile, PageHeader } from '@/components/ui';
import { CountUp, DATA_AS_OF_LABEL } from '../../components/dashboard/live';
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
        eyebrow="Portfolio"
        title="Loan Portfolio"
        subtitle="Size, quality and mix of your active loan book, from the loans your institution reports to CIC."
        actions={<PermButton feature="mfi.monitoring" action="read" what="export the portfolio" variant="ghost" size="sm" icon={Download} onClick={exportSummary}>Export summary</PermButton>}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <KpiTile label="Active loans" value={<CountUp value={active.length} />} unit={`${formatNumber(book.length - active.length)} closed`} meaning="Loans still being repaid" to="/mfi/portfolio/loans" />
        <KpiTile label="Outstanding balance" termId="portfolio" value={formatMMK(outstanding, { compact: true })} meaning="Principal still to be repaid" asOf={DATA_AS_OF_LABEL} />
        <KpiTile label="Portfolio at risk (PAR30)" termId="par30" value={<CountUp value={outstanding ? (par30 / outstanding) * 100 : 0} decimals={1} suffix="%" />} target="≤ 3.0%" pct={outstanding ? Math.min(100, Math.round((3 / Math.max(0.01, (par30 / outstanding) * 100)) * 100)) : 100} direction="down" meaning="Outstanding on loans over 30 days late" to="/mfi/portfolio/overdue" />
        <KpiTile label="Disbursed in 2026" value={formatMMK(ytd, { compact: true })} meaning="Year to date" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader title="Outstanding by product" subtitle="Active loans" />
          <CardBody><Bars rows={group('product')} total={outstanding} colour="bg-primary" /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Loan classification" subtitle="By days past due" action={<Link to="/mfi/portfolio/overdue" className="text-xs font-medium text-primary hover:underline">Overdue loans</Link>} />
          <CardBody><Bars rows={byClass} total={outstanding} /></CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Outstanding by township" subtitle="Top 6" action={<Link to="/mfi/portfolio/loans" className="text-xs font-medium text-primary hover:underline">All loan records</Link>} />
          <CardBody><Bars rows={group('township').slice(0, 6)} total={outstanding} colour="bg-teal-600" /></CardBody>
        </Card>
      </div>
      <p className="text-[11px] text-slate-500">Signed in as {user.name} · data as of the last loaded submission.</p>
    </div>
  );
}
