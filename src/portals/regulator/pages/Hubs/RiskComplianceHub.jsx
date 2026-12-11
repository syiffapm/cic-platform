import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, ClipboardCheck, Gauge, ShieldAlert, Users } from 'lucide-react';
import { AS_OF } from '@/data/kpis';
import { formatNumber } from '@/lib/format';
import { Card, PageHeader } from '@/components/ui';
import { useGovAccess, useRegionScope } from '@/portals/government/lib/access';
import { COMPLIANCE, PRUDENTIAL } from '../../data/supervision';
import { TOWNSHIP_STATS } from '../../data/townships';
import { useRegulator } from '../../lib/RegulatorStore';

/** Risk & compliance overview: one card per monitoring area with its headline figure. */
export default function RiskComplianceHub() {
  const { can } = useGovAccess();
  const { filterByMfi, filterByRegion } = useRegionScope();
  const { alerts = [], fraudAlerts = [] } = useRegulator();
  const ews = filterByMfi(alerts);
  const fraud = filterByMfi(fraudAlerts);
  const lateNow = filterByMfi(COMPLIANCE).filter((c) => c.months.at(-1)?.daysLate !== 0).length;
  const parBreach = Object.entries(PRUDENTIAL).filter(([id, s]) => filterByMfi([{ mfiId: id }]).length && s.at(-1).par30 > 5).length;
  const multi = filterByRegion(TOWNSHIP_STATS).reduce((s, t) => s + t.multi, 0);

  const areas = [
    { feature: 'gov.ews', to: '/gov/ews', icon: AlertTriangle, title: 'Early-warning alerts', value: ews.filter((a) => a.status === 'New').length, unit: 'new alerts to triage', text: `${ews.filter((a) => ['Critical', 'High'].includes(a.severity) && a.status !== 'Dismissed').length} critical or high alerts open. Portfolio rules on PAR, capital and reporting.` },
    { feature: 'gov.ews', to: '/gov/fraud-alerts', icon: ShieldAlert, title: 'Fraud alerts', value: fraud.filter((a) => a.status !== 'Dismissed').length, unit: 'open fraud alerts', text: 'Loan stacking, synthetic identities, unusual credit checks and loans without a prior check.' },
    { feature: 'gov.overIndebtedness', to: '/gov/over-indebtedness', icon: Users, title: 'Over-indebtedness', value: formatNumber(multi), unit: 'borrowers with 3 or more active loans', text: 'By township, with debt-to-income bands and drill-down for authorised roles.' },
    { feature: 'gov.compliance', to: '/gov/compliance', icon: ClipboardCheck, title: 'Reporting compliance', value: lateNow, unit: 'institutions late or missing last cut-off', text: 'Monthly returns and 24-hour disbursement reporting per institution.' },
    { feature: 'gov.prudential', to: '/gov/prudential', icon: Gauge, title: 'Prudential metrics', value: parBreach, unit: 'institutions with PAR30 above 5%', text: 'PAR30, NPL, loan-to-deposit and concentration trends.' },
  ].filter((a) => can(a.feature, 'read'));

  return (
    <div>
      <PageHeader title="Risk & compliance" subtitle={`Where risk is building in the sector and which institutions are not meeting their reporting and prudential obligations. Data as of ${AS_OF}; alerts are live.`} />
      <h2 className="mb-3 text-base font-semibold text-slate-900">Risk monitoring areas</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {areas.map((a) => (
          <Card key={a.to} className="flex flex-col p-5">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-primary-50 p-2 text-primary"><a.icon className="h-4 w-4" aria-hidden="true" /></span>
              <h3 className="text-sm font-semibold text-slate-900">{a.title}</h3>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">{a.value}</p>
            <p className="text-xs text-slate-500">{a.unit}</p>
            <p className="mt-2 flex-1 text-sm text-slate-600">{a.text}</p>
            <Link to={a.to} state={{ hub: 'risk' }} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Open {a.title.toLowerCase()} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
