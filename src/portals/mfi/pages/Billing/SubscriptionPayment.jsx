import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileCheck2, Landmark, Smartphone } from 'lucide-react';
import { Alert, Button, Card, CardBody, CardHeader, Input, PageHeader, Select, useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { formatDate } from '@/lib/format';
import { useTenant, nowStamp } from '../../components/MfiState';
import { PermButton } from '../../components/access';
import useMembership from '../../components/billing/useMembership';
import { checkoutUrl } from '../../components/reportAccess/billingPlan';
import { OrderSummary } from '../../components/reportAccess/CheckoutParts';

const BANKS = ['CBM — CIC collection account', 'KBZ Bank', 'AYA Bank', 'CB Bank'];

/** Pay the annual membership online (Checkout) or send a confirmation of a bank transfer made outside the portal. */
export default function SubscriptionPayment() {
  const { user, tenant, institution, can } = useTenant();
  const { logAudit } = useStore();
  const { m, fee, due, record, invoiceNo } = useMembership();
  const navigate = useNavigate();
  const toast = useToast();
  const [slip, setSlip] = useState({ bank: BANKS[0], ref: '', date: '', file: null });
  const [touched, setTouched] = useState(false);
  const admin = can('mfi.apiKeys', 'create');

  const confirm = () => {
    setTouched(true);
    if (!slip.ref.trim() || !slip.date) return;
    record({ method: `Bank transfer — ${slip.bank}`, ref: slip.ref.trim(), receiptNo: null, paidAt: `${slip.date} 00:00`, sentAt: nowStamp(), by: user.name, slip: slip.file, status: 'Pending verification' });
    logAudit({ actor: user.name, role: user.role, tenant, action: 'MEMBERSHIP_PAYMENT_CONFIRMATION', module: 'Billing', target: `${invoiceNo} · ${slip.ref.trim()}`, outcome: 'Sent to CIC Billing for verification' });
    toast('Payment confirmation sent — CIC Billing checks it within 2 working days', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Subscription & Billing" title="Subscription payment" subtitle={`Pay ${institution?.short ?? 'your institution'}’s CIC membership for ${m.year}. You receive a receipt at once.`} />
      {!admin && <Alert tone="info" title="View only">Only an MFI Administrator or General Manager can pay the membership. You can see what is due.</Alert>}

      {!due ? (
        <Card>
          <CardBody className="flex flex-col items-center py-10 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-semibold text-slate-900">{m.status === 'Paid' ? `${m.year} membership is paid` : 'Payment confirmation received'}</h2>
            <p className="mt-1 max-w-md text-sm text-slate-600">{m.status === 'Paid' ? `Active until ${formatDate(m.currentUntil)}.` : 'CIC Billing is checking your bank transfer. Nothing else to do.'}</p>
            <Link to="/mfi/billing/payments" className="mt-4 inline-flex"><Button variant="outline" tabIndex={-1}>Payment history</Button></Link>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5 [&>*]:min-w-0">
          <div className="space-y-6 lg:col-span-3">
            <Card>
              <CardHeader title="Pay online" subtitle="KBZPay, Wave Money, online banking, or add to your CIC invoice" icon={Smartphone} />
              <CardBody className="space-y-3">
                <ul className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                  {['KBZPay', 'Wave Money', 'Bank transfer (CBM / KBZ / AYA)', 'Monthly CIC invoice'].map((x) => <li key={x} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2"><CheckCircle2 className="h-4 w-4 text-teal-700" aria-hidden="true" />{x}</li>)}
                </ul>
                <PermButton feature="mfi.apiKeys" action="create" what="pay the membership" icon={ArrowRight} onClick={() => navigate(checkoutUrl({ kind: 'membership' }))}>Choose payment method — USD {fee.toLocaleString('en-US')}</PermButton>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Already paid by bank transfer?" subtitle="Send the payment confirmation so CIC can match it to your invoice" icon={Landmark} />
              <CardBody className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select label="Paid into" value={slip.bank} onChange={(e) => setSlip({ ...slip, bank: e.target.value })} options={BANKS} disabled={!admin} />
                  <Input label="Bank reference" required value={slip.ref} onChange={(e) => setSlip({ ...slip, ref: e.target.value })} placeholder="e.g. KBZ TT 88230117" disabled={!admin} error={touched && !slip.ref.trim() ? 'Enter the bank reference' : null} />
                  <Input label="Date paid" type="date" required value={slip.date} onChange={(e) => setSlip({ ...slip, date: e.target.value })} disabled={!admin} error={touched && !slip.date ? 'Enter the date' : null} />
                  <Input label="Bank slip (optional)" type="file" onChange={(e) => setSlip({ ...slip, file: e.target.files?.[0]?.name ?? null })} disabled={!admin} />
                </div>
                <PermButton feature="mfi.apiKeys" action="create" what="send payment confirmations" variant="outline" icon={FileCheck2} onClick={confirm}>Submit payment confirmation</PermButton>
              </CardBody>
            </Card>
          </div>
          <div className="lg:col-span-2">
            <OrderSummary title={`CIC membership ${m.year}`} total={fee} lines={[['Institution', institution?.name], ['Tier', institution?.tier], ['Invoice', invoiceNo], ['Due', formatDate(m.dueOn)]]} />
          </div>
        </div>
      )}
    </div>
  );
}
