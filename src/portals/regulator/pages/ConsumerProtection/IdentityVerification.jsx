import { useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Fingerprint, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatNumber } from '@/lib/format';
import { Alert, Card, CardBody, CardHeader, PageHeader, StatCard } from '@/components/ui';
import ChartCard from '@/portals/government/components/ChartCard';
import { CITIZEN_ACCOUNT_SEED, CITIZEN_AS_OF, CITIZEN_OPS } from '@/portals/admin/data/citizens';
import { ExportButtons } from '../../components/common';

const METHODS = [
  { id: 'otp', label: 'One-time code to the phone on record at an MFI', match: /OTP|phone on record/i },
  { id: 'selfie', label: 'NRC photo + selfie check', match: /selfie|NRC photo/i },
  { id: 'desk', label: 'In person at a CIC help desk', match: /person|help desk|walk-in/i },
];
const methodOf = (via = '') => METHODS.find((m) => m.match.test(via))?.id ?? 'desk';

/** Verified self-service accounts at month-end (CIC data warehouse). */
const MONTHLY = [
  ['Dec 25', 92_400], ['Jan 26', 101_800], ['Feb 26', 110_300], ['Mar 26', 118_900], ['Apr 26', 127_600], ['May 26', 136_200],
  ['Jun 26', 145_100], ['Jul 26', 153_700], ['Aug 26', 162_900], ['Sep 26', 171_400], ['Oct 26', 179_800], ['Nov 26', 186_240],
].map(([month, verified]) => ({ month, verified }));

/** How citizens prove their identity before seeing their own credit report (aggregates only). */
export default function IdentityVerification() {
  const { accounts = [] } = useStore();
  const register = useMemo(() => {
    const live = [...accounts, ...CITIZEN_ACCOUNT_SEED.filter((s) => !accounts.some((a) => a.id === s.id))];
    return METHODS.map((m) => {
      const rows = live.filter((a) => methodOf(a.verifiedVia) === m.id);
      return { ...m, total: rows.length, active: rows.filter((a) => a.status === 'Active').length, pending: rows.filter((a) => a.status === 'Pending verification').length, locked: rows.filter((a) => a.status === 'Locked').length };
    });
  }, [accounts]);
  const sum = (k) => register.reduce((s, r) => s + r[k], 0);

  return (
    <div>
      <PageHeader
        title="Identity verification for self-service"
        subtitle="How citizens who register for borrower self-service prove who they are before they can see their own credit report."
        actions={<ExportButtons />}
      />
      <Alert tone="info" className="mb-6" title="What this is — and is not">
        CIC checks the identity of citizens who register for self-service so that a credit report is only shown to the person it belongs to. CIC does not offer identity checks to lenders: each institution verifies its own customers.
      </Alert>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Verified self-service accounts" value={formatNumber(MONTHLY.at(-1).verified)} icon={ShieldCheck} tone="green" definition="Accounts whose holder proved their identity, at month-end" asOf="30 Nov 2026" />
        <StatCard label="All citizen accounts" value={formatNumber(CITIZEN_OPS.totalAccounts)} icon={UserCheck} tone="navy" note={`+${formatNumber(CITIZEN_OPS.newThisWeek)} this week`} definition="Borrower portal accounts, verified and pending, excluding closed accounts" asOf={CITIZEN_AS_OF} />
        <StatCard label="Awaiting verification" value={formatNumber(CITIZEN_OPS.pendingVerification)} icon={Fingerprint} tone="warm" definition="Registrations waiting for a selfie review or a walk-in check" asOf={CITIZEN_AS_OF} />
        <StatCard label="Locked accounts" value={formatNumber(CITIZEN_OPS.locked)} icon={Lock} tone="red" definition="Accounts locked after repeated failed sign-ins; unlocked by the helpdesk after an identity check" asOf={CITIZEN_AS_OF} />
      </div>
      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="How citizens prove their identity" subtitle={`Share of verified accounts by method · as of ${CITIZEN_AS_OF}`} />
          <CardBody className="space-y-4">
            {CITIZEN_OPS.verificationSplit.map((v, i) => (
              <div key={v.method}>
                <div className="flex justify-between gap-3 text-sm"><span className="text-slate-700">{METHODS[i]?.label ?? v.method}</span><span className="font-semibold text-slate-900">{v.pct}%</span></div>
                <div className="mt-1 h-2.5 rounded-full bg-slate-100" role="img" aria-label={`${v.pct}%`}><div className="h-2.5 rounded-full bg-primary" style={{ width: `${v.pct}%` }} /></div>
              </div>
            ))}
          </CardBody>
        </Card>
        <ChartCard title="Verified accounts, month-end" subtitle="Self-service accounts with a verified identity" asOf="30 Nov 2026">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={MONTHLY} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} interval={1} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(v) => [formatNumber(v), 'Verified accounts']} />
              <Area type="monotone" dataKey="verified" stroke="#1f3a5f" strokeWidth={2} fill="#1f3a5f" fillOpacity={0.12} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
      <Card>
        <CardHeader title="Live account register by method" subtitle="Counts only — no names, NRC or phone numbers. Citizen accounts are national: regional scope does not apply." />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
              <tr><th className="px-5 py-2 font-semibold">Method</th><th className="px-5 py-2 text-right font-semibold">Accounts</th><th className="px-5 py-2 text-right font-semibold">Active</th><th className="px-5 py-2 text-right font-semibold">Awaiting</th><th className="px-5 py-2 text-right font-semibold">Locked</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {register.map((r) => (
                <tr key={r.id}><td className="px-5 py-2 text-slate-800">{r.label}</td><td className="px-5 py-2 text-right tabular-nums">{r.total}</td><td className="px-5 py-2 text-right tabular-nums">{r.active}</td><td className="px-5 py-2 text-right tabular-nums">{r.pending}</td><td className="px-5 py-2 text-right tabular-nums">{r.locked}</td></tr>
              ))}
              <tr className="bg-slate-50 font-semibold"><td className="px-5 py-2">Total</td><td className="px-5 py-2 text-right tabular-nums">{sum('total')}</td><td className="px-5 py-2 text-right tabular-nums">{sum('active')}</td><td className="px-5 py-2 text-right tabular-nums">{sum('pending')}</td><td className="px-5 py-2 text-right tabular-nums">{sum('locked')}</td></tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
