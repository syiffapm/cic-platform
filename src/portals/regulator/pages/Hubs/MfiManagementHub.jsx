import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, Hourglass, ShieldOff } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { AS_OF } from '@/data/kpis';
import { LICENCE_OPEN } from '@/data/licensing';
import { Badge, Card, CardHeader, DataTable, PageHeader, StatCard } from '@/components/ui';
import { ScopeChip } from '@/portals/government/components/FeatureGuard';
import { useGovAccess, useRegionScope } from '@/portals/government/lib/access';
import { LicenceStatusBadge, LicensingKpis, SlaBar } from '../../components/mfi/licensingWidgets';

/** MFI management overview: register totals, licensing status of every institution and the application pipeline. */
export default function MfiManagementHub() {
  const { institutions: all = [], licenceApplications = [] } = useStore();
  const { can } = useGovAccess();
  const { filterByRegion } = useRegionScope();
  const navigate = useNavigate();
  const institutions = useMemo(() => filterByRegion(all), [all, filterByRegion]);
  const n = (s) => institutions.filter((i) => i.status === s).length;
  const canInst = can('gov.institutions', 'read');
  const open = licenceApplications.filter((a) => LICENCE_OPEN.includes(a.status)).sort((a, b) => String(a.submittedAt).localeCompare(String(b.submittedAt)));

  const columns = [
    { key: 'name', header: 'Institution', sortable: true, render: (r) => <><p className="font-semibold text-slate-900">{r.name}</p><p className="text-[11px] text-slate-500">{r.short} · {r.type} · {r.region}</p></> },
    { key: 'licenceNo', header: 'Licence', sortable: true, render: (r) => <span className="font-mono text-xs">{r.licenceNo}</span> },
    { key: 'tier', header: 'Tier', sortable: true },
    { key: 'licensedSince', header: 'Licensed since', sortable: true },
    { key: 'status', header: 'Licence status', sortable: true, render: (r) => <Badge status={r.status}>{r.status}</Badge> },
    { key: 'publish', header: 'Public directory', render: (r) => <span className="text-xs text-slate-600">{r.publish ? 'Listed' : 'Hidden'}</span> },
  ];

  return (
    <div>
      <PageHeader
        title="MFI management"
        subtitle={`Licensed microfinance institutions, their licence status and new licence applications. The same records drive the public MFI directory. As of ${AS_OF}.`}
        actions={<ScopeChip />}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Registered institutions" value={institutions.length} icon={Building2} tone="navy" definition="All institutions in the Institution Master, whatever their licence status" asOf={AS_OF} />
        <StatCard label="Licensed" value={n('Licensed')} icon={CheckCircle2} tone="green" definition="Institutions allowed to lend (status Licensed)" asOf={AS_OF} />
        <StatCard label="Under review" value={n('Under Review')} icon={Hourglass} tone="warm" definition="Licensed institutions under supervisory review of their licence" asOf={AS_OF} />
        <StatCard label="Suspended or revoked" value={n('Suspended') + n('Revoked')} icon={ShieldOff} tone="red" definition="Institutions that may not take new borrowers (suspended) or have lost their licence (revoked)" asOf={AS_OF} />
      </div>

      <h2 className="mb-3 text-base font-semibold text-slate-900">New licence applications</h2>
      <LicensingKpis className="mb-4" />
      <Card className="mb-6">
        <CardHeader title="Applications in progress" subtitle="Oldest first — submitted on the public website"
          action={<Link to="/gov/licensing" state={{ hub: 'mfi' }} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">All applications <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>} />
        {open.length ? (
          <ul className="divide-y divide-slate-100">
            {open.slice(0, 5).map((a) => (
              <li key={a.id}>
                <Link to={`/gov/licensing/${a.id}`} className="flex flex-col gap-2 px-5 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{a.institution?.name}</p>
                    <p className="text-[11px] text-slate-500"><span className="font-mono">{a.id}</span> · {a.type} · {a.institution?.region} · officer {a.officer ?? 'not assigned'}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4"><SlaBar app={a} /><LicenceStatusBadge status={a.status} /></div>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="px-5 py-4 text-sm text-slate-500">No applications in progress.</p>}
      </Card>

      <Card>
        <CardHeader title="Institutions and licensing status" subtitle="Open an institution for its licence history and supervision record" />
        <DataTable columns={columns} rows={institutions} searchKeys={['name', 'short', 'licenceNo', 'region']} pageSize={8}
          onRowClick={canInst ? (r) => navigate(`/gov/mfi/${r.id}`) : undefined} />
      </Card>
    </div>
  );
}
