import { useState } from 'react';
import { Download } from 'lucide-react';
import { Badge, Card, CardHeader, DataTable, KpiTile, PageHeader } from '@/components/ui';
import { CountUp } from '../../components/dashboard/live';
import { formatMMK } from '@/lib/format';
import { useTenant } from '../../components/MfiState';
import { PermButton } from '../../components/access';
import { downloadFile, toCsv } from '../../components/download';
import FilterChips from '../../components/FilterChips';
import useLoanBook from '../../components/useLoanBook';
import { BUCKETS } from '../../data/portfolio';
import { classTone } from './LoanRecords';

/** Active loans with a missed instalment, latest first, grouped by arrears bucket. */
export default function OverdueLoans() {
  const { tenant } = useTenant();
  const overdue = useLoanBook().filter((l) => l.status === 'Active' && l.dpd > 0).sort((a, b) => b.dpd - a.dpd);
  const [bucket, setBucket] = useState('all');
  const rows = bucket === 'all' ? overdue : overdue.filter((l) => l.bucket === bucket);
  const inBucket = (id) => overdue.filter((l) => l.bucket === id);
  const sum = (list) => list.reduce((s, l) => s + l.outstanding, 0);

  const exportCsv = () => downloadFile(`overdue-loans-${tenant}.csv`, toCsv(rows, [
    { key: 'loanId', header: 'Loan' }, { key: 'borrowerName', header: 'Borrower' }, { key: 'township', header: 'Township' }, { key: 'product', header: 'Product' },
    { key: 'outstanding', header: 'Outstanding (MMK)' }, { key: 'dpd', header: 'Days past due' }, { key: 'classification', header: 'Classification' },
  ]));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Credit & Lending"
        title="Overdue Loans"
        subtitle="Active loans with a missed instalment, most overdue first. Follow up early — loans over 30 days late count towards PAR30."
        actions={<PermButton feature="mfi.monitoring" action="read" what="export overdue loans" variant="outline" icon={Download} onClick={exportCsv} disabled={!rows.length}>Export CSV</PermButton>}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {BUCKETS.map((b) => {
          const list = inBucket(b.id);
          return <KpiTile key={b.id} label={`${b.label} late`} termId={b.id === '1-30' ? undefined : 'par30'} value={<CountUp value={list.length} />} unit={`loan${list.length === 1 ? '' : 's'}`} meaning={`${formatMMK(sum(list), { compact: true })} outstanding`} />;
        })}
      </div>
      <Card>
        <CardHeader title="Arrears follow-up" subtitle={`${overdue.length} overdue loan${overdue.length === 1 ? '' : 's'} · ${formatMMK(sum(overdue), { compact: true })} outstanding`} />
        <div className="px-5 pb-1">
          <FilterChips label="Filter by days past due" value={bucket} onChange={setBucket} options={[{ id: 'all', label: 'All overdue', count: overdue.length }, ...BUCKETS.map((b) => ({ id: b.id, label: b.label, count: inBucket(b.id).length }))]} />
        </div>
        <DataTable
          rows={rows.map((l) => ({ ...l, name: l.borrowerName }))}
          searchKeys={['loanId', 'name', 'township', 'product']}
          searchPlaceholder="Search loan, borrower or township"
          emptyTitle="No overdue loans in this view"
          columns={[
            { key: 'loanId', header: 'Loan', sortable: true, render: (l) => <span className="font-mono text-xs font-semibold text-primary">{l.loanId}</span> },
            { key: 'name', header: 'Borrower', sortable: true, render: (l) => <>{l.borrowerName}<span className="block text-[11px] text-slate-500">{l.township}</span></> },
            { key: 'product', header: 'Product' },
            { key: 'outstanding', header: 'Outstanding', sortable: true, render: (l) => formatMMK(l.outstanding) },
            { key: 'dpd', header: 'Days past due', sortable: true, render: (l) => <span className={l.dpd > 30 ? 'font-semibold text-red-700' : 'font-semibold text-amber-700'}>{l.dpd} days</span> },
            { key: 'classification', header: 'Classification', render: (l) => <Badge tone={classTone(l.classification)}>{l.classification}</Badge> },
          ]}
        />
      </Card>
    </div>
  );
}
