import { useMemo } from 'react';
import { Badge, Card, CardHeader, DataTable, PageHeader } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { AUDIT_EXTRAS } from '../../data/institution';
import { useTenant } from '../../components/MfiState';

const label = (action) => action.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const tone = (o) => (o === 'Denied' ? 'red' : o === 'Success' ? 'green' : 'amber');

/** What happened in this institution recently: sign-ins, inquiries, decisions, uploads. */
export default function RecentActivities() {
  const { tenant } = useTenant();
  const { auditLog } = useStore();
  // Only entries of the session's own institution.
  const rows = useMemo(() => [...auditLog, ...AUDIT_EXTRAS.filter((x) => !auditLog.some((a) => a.id === x.id))]
    .filter((a) => a.tenant === tenant)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 100)
    .map((a) => ({ ...a, what: label(a.action) })), [auditLog, tenant]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Dashboard" title="Recent Activities" subtitle="The latest actions by users of your institution. The full, exportable record is in Institution → Audit Trail." />
      <Card>
        <CardHeader title="Activity feed" subtitle={`Last ${rows.length} actions`} />
        <DataTable
          rows={rows}
          searchKeys={['actor', 'what', 'module', 'target']}
          searchPlaceholder="Search user, action or record"
          emptyTitle="No activity yet"
          columns={[
            { key: 'at', header: 'When', sortable: true, render: (a) => <span className="whitespace-nowrap text-xs">{a.at}</span> },
            { key: 'actor', header: 'User', sortable: true },
            { key: 'what', header: 'Action', render: (a) => <>{a.what}<span className="block text-[11px] text-slate-500">{a.module}</span></> },
            { key: 'target', header: 'Record', render: (a) => <span className="font-mono text-xs">{a.target}</span> },
            { key: 'outcome', header: 'Outcome', render: (a) => <Badge tone={tone(a.outcome)}>{a.outcome}</Badge> },
          ]}
        />
      </Card>
    </div>
  );
}
