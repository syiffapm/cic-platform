import { Download, Printer } from 'lucide-react';
import { Button, Card, CardHeader, DataTable, PageHeader } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { formatDate, formatMMK, formatNumber } from '@/lib/format';
import { useMfi, useTenant } from '../../components/MfiState';
import { downloadFile, toCsv } from '../../components/download';
import useLoanBook from '../../components/useLoanBook';
import useObligations from '../../components/useObligations';
import { BUCKETS } from '../../data/portfolio';
import { DATA_AS_OF_LABEL } from '../../components/dashboard/live';

const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '0.0%');

function Section({ title, subtitle, rows, columns, file, onDownload }) {
  return (
    <Card className="break-inside-avoid">
      <CardHeader title={title} subtitle={subtitle} action={<Button size="sm" variant="outline" icon={Download} onClick={() => onDownload(file, rows, columns)} className="print:hidden">Download CSV</Button>} />
      <DataTable dense rows={rows} columns={columns.map((c) => ({ ...c, render: c.fmt ? (r) => c.fmt(r[c.key]) : undefined }))} emptyTitle="No data" />
    </Card>
  );
}

/** Four standard reports built from the institution's own data, each downloadable as CSV or printable. */
export default function FinancialReports() {
  const { user, tenant, institution, can } = useTenant();
  const { batches } = useMfi();
  const { logAudit } = useStore();
  const book = useLoanBook();
  const { history } = useObligations();
  const short = institution?.short ?? tenant;
  const active = book.filter((l) => l.status === 'Active');
  const outstanding = active.reduce((s, l) => s + l.outstanding, 0);
  const showLoans = can('mfi.monitoring', 'read');

  const products = Object.values(active.reduce((acc, l) => {
    acc[l.product] ??= { id: l.product, product: l.product, loans: 0, outstanding: 0, par30: 0 };
    acc[l.product].loans += 1; acc[l.product].outstanding += l.outstanding; if (l.dpd > 30) acc[l.product].par30 += l.outstanding;
    return acc;
  }, {})).map((r) => ({ ...r, share: pct(r.outstanding, outstanding), parPct: pct(r.par30, r.outstanding) })).sort((a, b) => b.outstanding - a.outstanding);

  const overdue = BUCKETS.map((b) => {
    const rows = active.filter((l) => l.bucket === b.id);
    const amt = rows.reduce((s, l) => s + l.outstanding, 0);
    return { id: b.id, bucket: b.label, loans: rows.length, outstanding: amt, share: pct(amt, outstanding) };
  });

  const monthly = batches.filter((b) => b.tenant === tenant && !b.id.includes('-D'));
  const reporting = history.map((h) => {
    const p = `${h.period.slice(-4)}-${String(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(h.period.slice(0, 3)) + 1).padStart(2, '0')}`;
    const b = monthly.filter((x) => x.period === p).sort((x, y) => y.uploadedAt.localeCompare(x.uploadedAt))[0];
    return { id: h.period, period: h.period, due: formatDate(h.due), received: formatDate(h.submitted), onTime: h.flag, status: b?.status ?? 'Loaded', rows: b?.accepted ? formatNumber(b.accepted) : '—' };
  });

  const inst = [
    ['Institution', institution?.name], ['Licence number', institution?.licenceNo], ['Tier', institution?.tier], ['Licence status', institution?.status],
    ['Type', institution?.type], ['Branches', formatNumber(institution?.branches ?? 0)], ['Active borrowers (registry)', formatNumber(institution?.borrowers ?? 0)],
    ['Gross loan portfolio', formatMMK(institution?.portfolio ?? 0, { compact: true })], ['PAR30', `${institution?.par30 ?? 0}%`], ['NPL', `${institution?.npl ?? 0}%`],
    ['Data quality score', `${institution?.dqScore ?? 0}%`], ['Licensed since', institution?.licensedSince ? formatDate(institution.licensedSince) : '—'],
  ].map(([item, value]) => ({ id: item, item, value: value ?? '—' }));

  const onDownload = (file, rows, columns) => {
    downloadFile(`${file}-${short}-${DATA_AS_OF_LABEL.replace(/ /g, '')}.csv`, toCsv(rows, columns));
    logAudit({ actor: user.name, role: user.role, tenant, action: 'REPORT_EXPORT', module: 'Financial reports', target: file, outcome: 'Success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Portfolio"
        title="Financial reports"
        subtitle={`Standard summaries of ${short}’s loan book and reporting, as of ${DATA_AS_OF_LABEL}. Download each one as CSV or print the page.`}
        actions={<Button variant="outline" icon={Printer} onClick={() => window.print()} className="print:hidden">Print all</Button>}
      />
      {showLoans && (
        <>
          <Section title="Loan portfolio summary" subtitle={`${formatNumber(active.length)} active loans · ${formatMMK(outstanding, { compact: true })} outstanding`} file="loan-portfolio-summary" rows={products} onDownload={onDownload}
            columns={[{ key: 'product', header: 'Product' }, { key: 'loans', header: 'Active loans', fmt: formatNumber }, { key: 'outstanding', header: 'Outstanding (MMK)', fmt: (v) => formatMMK(v) }, { key: 'share', header: 'Share' }, { key: 'parPct', header: 'PAR30' }]} />
          <Section title="Overdue loan summary" subtitle="Active loans with a payment late, by days past due" file="overdue-loan-summary" rows={overdue} onDownload={onDownload}
            columns={[{ key: 'bucket', header: 'Days past due' }, { key: 'loans', header: 'Loans', fmt: formatNumber }, { key: 'outstanding', header: 'Outstanding (MMK)', fmt: (v) => formatMMK(v) }, { key: 'share', header: 'Share of portfolio' }]} />
        </>
      )}
      <Section title="Reporting status" subtitle="Monthly returns and whether they reached CIC on time" file="reporting-status" rows={reporting} onDownload={onDownload}
        columns={[{ key: 'period', header: 'Period' }, { key: 'due', header: 'Due' }, { key: 'received', header: 'Received' }, { key: 'onTime', header: 'On time?' }, { key: 'status', header: 'Batch status' }, { key: 'rows', header: 'Rows accepted' }]} />
      <Section title="Institution summary" subtitle="From the Central Bank institution register" file="institution-summary" rows={inst} onDownload={onDownload}
        columns={[{ key: 'item', header: 'Item' }, { key: 'value', header: 'Value' }]} />
      {!showLoans && <p className="text-xs text-slate-500">Loan-level summaries are shown to roles with access to the loan portfolio.</p>}
    </div>
  );
}
