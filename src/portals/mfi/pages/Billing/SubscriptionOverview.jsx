import { Link } from 'react-router-dom';
import { BadgeCheck, CalendarClock, CreditCard, RefreshCw } from 'lucide-react';
import { Alert, Badge, Card, CardBody, CardHeader, PageHeader } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { useTenant } from '../../components/MfiState';
import { PermButton } from '../../components/access';
import useMembership from '../../components/billing/useMembership';
import { useBillingPlan } from '../../components/reportAccess/billingPlan';
import { SUBSCRIPTION_OFFER } from '../../data/billingPlans';

const TONE = { Due: 'amber', 'Pending verification': 'blue', Paid: 'green' };
const RENEWAL = [
  'CIC issues the renewal invoice on 15 November for the next calendar year.',
  'Pay by 31 December by KBZPay, Wave Money, bank transfer, or add it to your CIC invoice.',
  'Paid by bank transfer outside the portal? Send the payment confirmation; CIC checks it within 2 working days.',
  'If the fee is not paid by 31 January, credit inquiries are paused until it is paid. Data submission is never paused.',
];

/** Membership subscription: plan, payment status and how renewal works. Usage & invoices is the second tab. */
export default function SubscriptionOverview() {
  const { institution } = useTenant();
  const { m, fee, due, daysLeft, invoiceNo } = useMembership();
  const { subscribed } = useBillingPlan();
  const last = m.payments?.[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Subscription & Billing"
        title="Subscription overview"
        subtitle={`${institution?.name ?? 'Your institution'}’s CIC membership. Membership gives access to the registry; credit reports are charged separately.`}
        actions={due && <PermButton feature="mfi.apiKeys" action="create" what="pay the membership" icon={CreditCard} to="/mfi/billing/pay">Pay membership</PermButton>}
      />
      {due && <Alert tone={daysLeft <= 14 ? 'warning' : 'info'} title={`${m.year} membership is due ${formatDate(m.dueOn)}`}>Invoice {invoiceNo} · USD {fee.toLocaleString('en-US')} · {daysLeft} days left.</Alert>}
      {m.status === 'Pending verification' && <Alert tone="info" title="Payment confirmation received">CIC is checking your bank transfer. Your membership stays active meanwhile.</Alert>}

      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader title="Current plan" icon={BadgeCheck} action={<Badge tone="navy">{institution?.tier ?? 'Member'}</Badge>} />
          <CardBody className="space-y-3 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
              <dt className="text-slate-500">Membership</dt><dd className="font-medium text-slate-900">{institution?.tier} member · annual</dd>
              <dt className="text-slate-500">Annual fee</dt><dd className="font-medium text-slate-900">USD {fee.toLocaleString('en-US')}</dd>
              <dt className="text-slate-500">Active until</dt><dd className="font-medium text-slate-900">{formatDate(m.currentUntil)}</dd>
              <dt className="text-slate-500">Credit reports</dt><dd className="text-slate-700">{subscribed ? `${SUBSCRIPTION_OFFER.plan} (USD ${SUBSCRIPTION_OFFER.priceMonthly}/month)` : 'Pay per report — Basic USD 2 · Full USD 4'}</dd>
            </dl>
            <Link to="/mfi/billing/usage" className="inline-block text-xs font-medium text-primary hover:underline">Usage, report fees and invoices →</Link>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Payment status" icon={CalendarClock} action={<Badge tone={TONE[m.status]}>{m.status}</Badge>} />
          <CardBody className="space-y-3 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
              <dt className="text-slate-500">Renewal year</dt><dd className="font-medium text-slate-900">{m.year}</dd>
              <dt className="text-slate-500">Invoice</dt><dd className="font-mono text-xs">{invoiceNo}</dd>
              <dt className="text-slate-500">Issued</dt><dd>{formatDate(m.issuedOn)}</dd>
              <dt className="text-slate-500">Due</dt><dd>{formatDate(m.dueOn)}</dd>
              <dt className="text-slate-500">Last payment</dt><dd>{last ? `USD ${last.amount.toLocaleString('en-US')} · ${last.paidAt.slice(0, 10)} · ${last.method}` : '—'}</dd>
            </dl>
            <Link to="/mfi/billing/payments" className="inline-block text-xs font-medium text-primary hover:underline">Payment history →</Link>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="How renewal works" icon={RefreshCw} />
        <CardBody>
          <ol className="space-y-2.5">
            {RENEWAL.map((t, i) => (
              <li key={t} className="flex gap-3 text-sm text-slate-700"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary">{i + 1}</span>{t}</li>
            ))}
          </ol>
        </CardBody>
      </Card>
    </div>
  );
}
