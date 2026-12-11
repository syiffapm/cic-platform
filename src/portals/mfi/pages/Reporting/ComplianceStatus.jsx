import { Link } from 'react-router-dom';
import { ClipboardCheck, History } from 'lucide-react';
import { Badge, Card, CardHeader, DataTable, KpiTile, PageHeader } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { useTenant } from '../../components/MfiState';
import useObligations from '../../components/useObligations';
import { PERIOD, daysUntil } from '../../components/dashboard/live';

const TONE = { 'On track': 'green', Watch: 'amber', Behind: 'red' };

/** Reporting compliance: every obligation with its next deadline and on-time status. */
export default function ComplianceStatus() {
  const { institution } = useTenant();
  const { obligations, history, onTime6, current } = useObligations();
  const behind = obligations.filter((o) => o.status === 'Behind').length;
  const nextDeadline = obligations.map((o) => o.next).filter(Boolean).sort()[0];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Reporting" title="Compliance status" subtitle={`What ${institution?.short ?? 'your institution'} must report, when, and whether it was on time. The Central Bank sees the same figures.`} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <KpiTile label="Monthly returns on time" value={`${onTime6} of 6`} target="6 of 6" pct={Math.round((onTime6 / 6) * 100)} meaning="Last six monthly returns reached CIC by the 7th" />
        <KpiTile label={`${PERIOD.label} return`} value={current?.status ?? 'Not submitted'} meaning={`Cut-off ${PERIOD.cutoffLabel}`} to="/mfi/reporting/submit" />
        <KpiTile label="Next deadline" value={nextDeadline ? formatDate(nextDeadline) : '—'} unit={nextDeadline ? `${Math.max(0, daysUntil(nextDeadline))} days` : undefined} meaning="Earliest due date across all obligations" />
        <KpiTile label="Obligations behind" value={String(behind)} direction="down" meaning={behind ? 'Open the row to see what to do' : 'Every obligation is on track or close to it'} />
      </div>

      <Card>
        <CardHeader title="Reporting obligations" subtitle="Status is worked out from your submissions, disbursement reports, disputes and Central Bank requests" icon={ClipboardCheck} />
        <DataTable
          rows={obligations}
          emptyTitle="No obligations"
          columns={[
            { key: 'name', header: 'Obligation', render: (o) => <><span className="font-medium text-slate-900">{o.name}</span><span className="block text-[11px] text-slate-500">{o.rule}</span></> },
            { key: 'next', header: 'Next deadline', render: (o) => (o.next ? formatDate(o.next) : <span className="text-xs text-slate-500">Ongoing</span>) },
            { key: 'lastResult', header: 'Recent result', render: (o) => <><span className="text-xs">{o.lastResult}</span><span className="block text-[11px] text-slate-500">{o.detail}</span></> },
            { key: 'status', header: 'Status', render: (o) => <Badge tone={TONE[o.status]}>{o.status}</Badge> },
            { key: 'go', header: '', className: 'text-right', render: (o) => <Link to={o.to} className="text-xs font-medium text-primary hover:underline">Open</Link> },
          ]}
        />
      </Card>

      <Card>
        <CardHeader title="Monthly returns — on-time record" subtitle="Cut-off is the 7th calendar day after month end" icon={History} />
        <DataTable
          dense
          rows={history}
          emptyTitle="No history yet"
          columns={[
            { key: 'period', header: 'Period' },
            { key: 'due', header: 'Due', render: (h) => formatDate(h.due) },
            { key: 'submitted', header: 'Received', render: (h) => formatDate(h.submitted) },
            { key: 'flag', header: 'On time?', render: (h) => <Badge tone={h.onTime ? 'green' : 'red'}>{h.flag}</Badge> },
            { key: 'note', header: 'Note', render: (h) => <span className="text-xs text-slate-500">{h.note ?? '—'}</span> },
          ]}
        />
      </Card>
    </div>
  );
}
