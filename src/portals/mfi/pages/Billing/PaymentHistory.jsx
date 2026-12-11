import { Download, Receipt } from 'lucide-react';
import { Badge, Card, CardHeader, DataTable, PageHeader } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { formatMMK } from '@/lib/format';
import { useTenant } from '../../components/MfiState';
import { PermButton } from '../../components/access';
import { downloadFile } from '../../components/download';
import useMembership from '../../components/billing/useMembership';
import { useBillingPlan } from '../../components/reportAccess/billingPlan';
import { INVOICES } from '../../data/institution';

const TONE = { Paid: 'green', 'Pending verification': 'blue', Unpaid: 'amber' };

/** Every payment to CIC: membership, wallet top-ups and monthly invoices, with receipts. */
export default function PaymentHistory() {
  const { user, tenant, institution } = useTenant();
  const { logAudit } = useStore();
  const { m } = useMembership();
  const { plan } = useBillingPlan();

  const rows = [
    ...(m.payments ?? []).map((p) => ({ id: p.id, at: p.sentAt ?? p.paidAt, what: `Membership ${p.year}`, amount: `USD ${p.amount.toLocaleString('en-US')}`, method: p.method, ref: p.receiptNo ?? p.ref, by: p.by, status: p.status })),
    ...(plan.walletLedger ?? []).filter((w) => w.type === 'Top-up').map((w) => ({ id: w.id, at: w.at, what: 'Prepaid wallet top-up', amount: `USD ${w.amount.toFixed(2)}`, method: w.method, ref: w.ref, by: w.by, status: 'Paid' })),
    ...INVOICES.map((i) => ({ id: i.id, at: i.paidOn ? `${i.paidOn} 00:00` : `${i.issued} 00:00`, what: `Inquiry invoice ${i.period}`, amount: formatMMK(i.amount), method: i.paidOn ? 'Bank transfer' : '—', ref: i.id, by: '—', status: i.status })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const receipt = (r) => {
    downloadFile(`${r.id}-receipt.txt`, ['CREDIT INFORMATION CENTRE — PAYMENT RECORD', `Customer: ${institution?.name} (${tenant})`, `Item: ${r.what}`, `Amount: ${r.amount}`, `Method: ${r.method}`, `Reference: ${r.ref ?? '—'}`, `Date: ${r.at}`, `Status: ${r.status}`].join('\n'), 'text/plain');
    logAudit({ actor: user.name, role: user.role, tenant, action: 'RECEIPT_DOWNLOAD', module: 'Billing', target: r.id, outcome: 'Success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Subscription & Billing" title="Payment history" subtitle="Membership payments, wallet top-ups and inquiry invoices for your institution." />
      <Card>
        <CardHeader title="Payments" subtitle={`${rows.length} records`} icon={Receipt} />
        <DataTable
          rows={rows}
          searchKeys={['id', 'what', 'method', 'ref', 'status']}
          emptyTitle="No payments yet"
          columns={[
            { key: 'what', header: 'Item', render: (r) => <><span className="font-medium text-slate-900">{r.what}</span><span className="block font-mono text-[11px] text-slate-500">{r.id}</span></> },
            { key: 'at', header: 'Date', sortable: true, render: (r) => <span className="text-xs">{r.at.slice(0, 10)}</span> },
            { key: 'amount', header: 'Amount', render: (r) => <b className="whitespace-nowrap">{r.amount}</b> },
            { key: 'method', header: 'Method', render: (r) => <span className="text-xs">{r.method}<span className="block text-[11px] text-slate-500">{r.ref}</span></span> },
            { key: 'status', header: 'Status', render: (r) => <Badge tone={TONE[r.status]}>{r.status}</Badge> },
            { key: 'dl', header: '', className: 'text-right', render: (r) => (r.status === 'Paid' ? <PermButton feature="mfi.billing" action="export" what="download receipts" size="sm" variant="ghost" icon={Download} onClick={() => receipt(r)} aria-label={`Download receipt ${r.id}`}>Receipt</PermButton> : null) },
          ]}
        />
      </Card>
    </div>
  );
}
