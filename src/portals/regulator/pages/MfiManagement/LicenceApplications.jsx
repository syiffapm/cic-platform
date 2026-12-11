import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { LICENCE_OPEN, LICENCE_SLA_DAYS, LICENCE_STATUSES, MIN_CAPITAL_MMK } from '@/data/licensing';
import { formatMMK } from '@/lib/format';
import { Alert, Card, DataTable, PageHeader, Tabs } from '@/components/ui';
import { useInitialParam } from '@/portals/government/components/FocusBanner';
import { ExportButtons } from '../../components/common';
import { LicenceStatusBadge, LicensingKpis, SlaBar } from '../../components/mfi/licensingWidgets';
import { capitalCheck, checksPassed, missingDocuments, slaOf } from '../../lib/licensing';
import { downloadCsv } from '../../lib/util';
import { useGovAccess } from '@/portals/government/lib/access';

const TAB_IDS = ['open', 'all', ...LICENCE_STATUSES];

/** Licence applications from new MFIs (public "Apply for a licence" form) — the licensing pipeline. */
export default function LicenceApplications() {
  const { licenceApplications = [] } = useStore();
  const { can } = useGovAccess();
  const navigate = useNavigate();
  const [tab, setTab] = useState(useInitialParam('status', TAB_IDS, 'open'));

  const rows = useMemo(() => licenceApplications
    .filter((a) => (tab === 'all' ? true : tab === 'open' ? LICENCE_OPEN.includes(a.status) : a.status === tab))
    .map((a) => {
      const cap = capitalCheck(a);
      return { ...a, name: a.institution?.name, region: a.institution?.region, township: a.institution?.township, days: slaOf(a).days, capital: cap.capital, capOk: cap.ok, capMin: cap.min, missing: missingDocuments(a).length };
    })
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt))), [licenceApplications, tab]);

  const count = (s) => licenceApplications.filter((a) => a.status === s).length;
  const decideCount = can('gov.institutions', 'approve') ? count('Recommended') : 0;

  const columns = [
    { key: 'id', header: 'Application', sortable: true, render: (r) => <><p className="font-mono text-xs text-slate-700">{r.id}</p><p className="text-[11px] text-slate-500">Submitted {String(r.submittedAt).slice(0, 10)}</p></> },
    { key: 'name', header: 'Institution', sortable: true, render: (r) => <><p className="font-semibold text-slate-900">{r.name}</p><p className="text-[11px] text-slate-500">{r.type} · {r.township}, {r.region}</p></> },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <><LicenceStatusBadge status={r.status} />{r.missing > 0 && LICENCE_OPEN.includes(r.status) && <p className="mt-1 text-[11px] text-amber-800">{r.missing} document{r.missing > 1 ? 's' : ''} missing</p>}</> },
    { key: 'days', header: 'Service standard', sortable: true, render: (r) => <SlaBar app={r} /> },
    {
      key: 'capital', header: 'Capital vs minimum', sortable: true, className: 'text-right',
      render: (r) => (
        <div className="text-right">
          <p className={`tabular-nums text-sm ${r.capOk ? 'text-slate-800' : 'font-semibold text-red-700'}`}>{formatMMK(r.capital, { compact: true })}</p>
          <p className="text-[11px] text-slate-500">min {formatMMK(r.capMin, { compact: true })}</p>
          {!r.capOk && <p className="inline-flex items-center gap-1 text-[11px] font-medium text-red-700"><AlertTriangle className="h-3 w-3" aria-hidden="true" />Below minimum</p>}
        </div>
      ),
    },
    { key: 'checks', header: 'Checks', render: (r) => <span className="text-xs tabular-nums text-slate-700">{checksPassed(r)} / 8 passed</span> },
    { key: 'officer', header: 'Officer', sortable: true, render: (r) => <span className="text-sm text-slate-700">{r.officer ?? 'Not assigned'}</span> },
  ];

  return (
    <div>
      <PageHeader
        title="Licence applications"
        subtitle={`New microfinance institutions apply for a licence on the public website (Apply for an MFI licence). The licensing officer screens and reviews each application and recommends a decision; the Director FRD or Governor decides. Service standard: ${LICENCE_SLA_DAYS} working days from a complete application.`}
        breadcrumbs={[{ label: 'MFI management', to: '/gov/mfi-management' }, { label: 'Licence applications' }]}
        actions={<ExportButtons onCsv={() => downloadCsv('licence-applications.csv', rows, ['id', 'submittedAt', 'status', 'name', 'type', 'region', 'township', 'capital', 'capMin', 'days', 'officer'].map((k) => ({ key: k, header: k })))} />}
      />
      <LicensingKpis />
      {decideCount > 0 && (
        <Alert tone="info" className="mb-4" title={`${decideCount} application${decideCount > 1 ? 's' : ''} waiting for your decision`}>
          Open the application, read the officer&apos;s recommendation and approve or reject. You cannot decide an application you recommended yourself.
        </Alert>
      )}
      <Card>
        <Tabs
          className="px-4"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'open', label: 'Open', count: licenceApplications.filter((a) => LICENCE_OPEN.includes(a.status)).length },
            ...LICENCE_STATUSES.map((s) => ({ id: s, label: s, count: count(s) })),
            { id: 'all', label: 'All', count: licenceApplications.length },
          ]}
        />
        <DataTable
          columns={columns}
          rows={rows}
          searchKeys={['id', 'name', 'region', 'township', 'type', 'officer']}
          searchPlaceholder="Search by ID, institution, region…"
          onRowClick={(r) => navigate(`/gov/licensing/${r.id}`)}
          emptyTitle="No applications with this status"
          pageSize={10}
        />
      </Card>
      <p className="mt-3 text-xs text-slate-500">
        Working days exclude Saturdays and Sundays. Paid-up capital is checked automatically against the minimum for the institution type: {Object.entries(MIN_CAPITAL_MMK).map(([t, v]) => `${t} ${formatMMK(v, { compact: true })}`).join(' · ')}.
      </p>
    </div>
  );
}
