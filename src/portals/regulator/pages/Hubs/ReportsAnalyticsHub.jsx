import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, BookOpen, FileBarChart, Map, SatelliteDish, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Badge, Card, CardHeader, DataTable, PageHeader } from '@/components/ui';
import { useGovAccess } from '@/portals/government/lib/access';
import { REPORTS_CATALOGUE } from '../../data/supervision';

const AREAS = [
  { to: '/gov/reports', feature: 'gov.reports', icon: FileBarChart, title: 'Reports', text: 'Statutory and scheduled reports: generate, download and schedule.' },
  { to: '/gov/analytics', feature: 'gov.reports', create: true, icon: BarChart3, title: 'Ad-hoc builder', text: 'Build your own table or chart from anonymised sector data.' },
  { to: '/gov/census', feature: 'gov.census', icon: Map, title: 'Census & map', text: 'Borrowers, portfolio and access to credit by township.' },
  { to: '/gov/kpi-dictionary', feature: 'gov.kpi', icon: BookOpen, title: 'KPI dictionary', text: 'What every figure means, its source and how often it is measured.' },
  { to: '/gov/policy-simulation', feature: 'gov.policy', icon: SlidersHorizontal, title: 'Policy impact', text: 'Simulate the effect of a rule change (e.g. loan caps) before deciding.' },
  { to: '/gov/ai-insights', feature: 'gov.aiInsights', icon: Sparkles, title: 'AI insights', text: 'Patterns found automatically, each with its evidence.' },
  { to: '/gov/alt-data', feature: 'gov.altData', icon: SatelliteDish, title: 'Alternative data', text: 'Pilot data sources (utilities, mobile money) and their coverage.' },
];

/** Reports & analytics overview: the analysis areas the role can open and the report catalogue. */
export default function ReportsAnalyticsHub() {
  const { can } = useGovAccess();
  const areas = AREAS.filter((a) => can(a.feature, a.create ? 'create' : 'read'));
  const columns = [
    { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
    { key: 'name', header: 'Report', sortable: true, render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
    { key: 'frequency', header: 'Frequency', sortable: true },
    { key: 'nextRun', header: 'Next run', sortable: true },
    { key: 'classification', header: 'Classification', render: (r) => <Badge tone={r.classification === 'Public' ? 'green' : r.classification === 'Internal' ? 'slate' : 'violet'}>{r.classification}</Badge> },
  ];
  return (
    <div>
      <PageHeader title="Reports & analytics" subtitle="Statutory reports, statistics and analysis tools. Analysis uses anonymised aggregates; personal data never leaves the registry." />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {areas.map((a) => (
          <Link key={a.to} to={a.to} state={{ hub: 'reports' }} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-primary-300 hover:shadow-md">
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-900"><a.icon className="h-4 w-4 text-primary" aria-hidden="true" />{a.title}</span>
            <span className="mt-1 flex-1 text-xs text-slate-600">{a.text}</span>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
      {can('gov.reports', 'read') && (
        <Card>
          <CardHeader title="Available government reports" subtitle="Scheduled statutory reports" action={<Link to="/gov/reports" state={{ hub: 'reports' }} className="text-xs font-medium text-primary hover:underline">Open reports</Link>} />
          <DataTable columns={columns} rows={REPORTS_CATALOGUE} rowKey="code" pageSize={8} />
        </Card>
      )}
    </div>
  );
}
