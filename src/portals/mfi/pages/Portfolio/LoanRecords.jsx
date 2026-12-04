import { useState } from 'react';
import { Download } from 'lucide-react';
import { Badge, Card, CardHeader, DataTable, PageHeader } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { formatMMK } from '@/lib/format';
import { useTenant } from '../../components/MfiState';
import { PermButton } from '../../components/access';
import { downloadFile, toCsv } from '../../components/download';
import FilterChips from '../../components/FilterChips';
import useLoanBook from '../../components/useLoanBook';

export const classTone = (c) => ({ Standard: 'green', Watch: 'amber', Substandard: 'amber', Doubtful: 'red', Loss: 'red', Closed: 'slate' }[c] ?? 'slate');

/** Every loan of the institution, active and closed. */
export default function LoanRecords() {
  const { user, tenant } = useTenant();
  const { logAudit } = useStore();
  const book = useLoanBook();
  const [status, setStatus] = useState('Active');
  const rows = status === 'All' ? book : book.filter((l) => l.status === status);
  const count = (s) => (s === 'All' ? book.length : book.filter((l) => l.status === s).length);

  const exportCsv = () => {
    downloadFile(`loan-records-${tenant}.csv`, toCsv(rows, [
      { key: 'loanId', header: 'Loan' }, { key: 'borrowerId', header: 'Borrower ID' }, { key: 'borrowerName', header: 'Borrower' }, { key: 'township', header: 'Township' },
      { key: 'product', header: 'Product' }, { key: 'disbursed', header: 'Disbursed' }, { key: 'amount', header: 'Amount (MMK)' }, { key: 'outstanding', header: 'Outstanding (MMK)' },
      { key: 'dpd', header: 'Days past due' }, { key: 'classification', header: 'Classification' }, { key: 'status', header: 'Status' },
    ]));
    logAudit({ actor: user.name, role: user.role, tenant, action: 'LOAN_RECORDS_EXPORT', module: 'Loan records', target: `${rows.length} loans`, outcome: 'Success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Credit & Lending"
        title="Loan Records"
        subtitle="All loans your institution has disbursed and reported to CIC, with their current balance and status."
        actions={<PermButton feature="mfi.monitoring" action="read" what="export loan records" variant="outline" icon={Download} onClick={exportCsv} disabled={!rows.length}>Export CSV</PermButton>}
      />
      <Card>
        <CardHeader title="Loan register" subtitle="Click a column header to sort." />
        <div className="px-5 pb-1"><FilterChips label="Filter by loan status" value={status} onChange={setStatus} options={['Active', 'Closed', 'All'].map((s) => ({ id: s, label: s, count: count(s) }))} /></div>
        <DataTable
          rows={rows.map((l) => ({ ...l, name: l.borrowerName }))}
          searchKeys={['loanId', 'borrowerId', 'name', 'township', 'product']}
          searchPlaceholder="Search loan, borrower or township"
          emptyTitle="No loans in this view"
          columns={[
            { key: 'loanId', header: 'Loan', sortable: true, render: (l) => <span className="font-mono text-xs font-semibold text-primary">{l.loanId}</span> },
            { key: 'name', header: 'Borrower', sortable: true, render: (l) => <>{l.borrowerName}<span className="block text-[11px] text-slate-500">{l.township}</span></> },
            { key: 'product', header: 'Product', sortable: true },
            { key: 'disbursed', header: 'Disbursed', sortable: true },
            { key: 'amount', header: 'Amount', sortable: true, render: (l) => formatMMK(l.amount) },
            { key: 'outstanding', header: 'Outstanding', sortable: true, render: (l) => formatMMK(l.outstanding) },
            { key: 'classification', header: 'Classification', render: (l) => <Badge tone={classTone(l.classification)}>{l.classification}</Badge> },
          ]}
        />
      </Card>
    </div>
  );
}
