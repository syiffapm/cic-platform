import { Link } from 'react-router-dom';
import { CalendarClock, Download, FileUp, ListChecks, Upload } from 'lucide-react';
import { Alert, Badge, Button, Card, CardBody, CardHeader, DataTable, PageHeader } from '@/components/ui';
import { formatDate, formatNumber } from '@/lib/format';
import { useTenant } from '../../components/MfiState';
import { PermButton } from '../../components/access';
import useBatchUpload from '../../components/useBatchUpload';
import useObligations from '../../components/useObligations';
import BatchStatus from '../../components/BatchStatus';

const STEPS = [
  ['Upload the file', 'CSV, XLSX or XML in schema v3.2, with the control totals from your loan system.'],
  ['CIC checks it', 'Every row is validated in a few minutes. Rejected rows are listed with the reason.'],
  ['A second person signs off', 'Your data approver (not the uploader) confirms the totals and signs the attestation.'],
  ['Loaded with a receipt', 'CIC loads the data and issues a submission receipt you can download.'],
];

/** Submit a regulatory return: what is due now, and the upload form (same batch upload as Submission history). */
export default function SubmitReports() {
  const { can, institution } = useTenant();
  const { openUpload, downloadTemplate, modal, own } = useBatchUpload();
  const { due } = useObligations();
  const recent = [...own].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)).slice(0, 4);

  const action = (r) => {
    if (r.kind === 'upload') {
      if (r.batchId && r.status !== 'Validation failed') return <Link to={`/mfi/submissions/${r.batchId}`} className="inline-flex"><Button size="sm" variant="outline" tabIndex={-1}>Open batch</Button></Link>;
      return <PermButton feature="mfi.submissions" action="create" what="upload returns" size="sm" icon={Upload} onClick={openUpload}>{r.batchId ? 'Upload corrected file' : 'Upload file'}</PermButton>;
    }
    if (r.kind === 'census') return can('mfi.census', 'read') ? <Link to="/mfi/reporting/regulatory/census" className="inline-flex"><Button size="sm" variant="outline" tabIndex={-1}>Open census form</Button></Link> : <span className="text-[11px] text-slate-500">Data submitter files this</span>;
    if (r.kind === 'disbursements') return can('mfi.applications', 'read') ? <Link to="/mfi/credit/disbursements" className="inline-flex"><Button size="sm" variant="outline" tabIndex={-1}>Disbursement reporting</Button></Link> : <span className="text-[11px] text-slate-500">Sent by core banking</span>;
    return <span className="text-[11px] text-slate-500">Not open yet</span>;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reporting"
        title="Submit reports"
        subtitle={`Send ${institution?.short ?? 'your'} regulatory returns to CIC. Check what is due, download the template, and upload the file.`}
        actions={(
          <>
            <Button variant="outline" icon={Download} onClick={() => downloadTemplate('v3.2')}>Download CSV template (v3.2)</Button>
            <PermButton feature="mfi.submissions" action="create" what="upload returns" icon={FileUp} onClick={openUpload}>New report submission</PermButton>
          </>
        )}
      />
      {can('mfi.submissions', 'approve') && !can('mfi.submissions', 'create') && (
        <Alert tone="info" title="You sign off returns, you do not upload them">Your role reviews and signs batches after a data submitter uploads them. Open Submission history to sign off.</Alert>
      )}

      <Card>
        <CardHeader title="Returns due" subtitle="Most urgent first · times use the CIC calendar" icon={CalendarClock} />
        <DataTable
          rows={due}
          emptyTitle="Nothing due right now"
          columns={[
            { key: 'name', header: 'Return', render: (r) => <><span className="font-medium text-slate-900">{r.name}</span><span className="block text-[11px] text-slate-500">Period {r.period}</span></> },
            { key: 'dueAt', header: 'Due', render: (r) => (r.dueAt ? <>{formatDate(r.dueAt)}{r.left != null && r.left >= 0 && <span className="block text-[11px] text-slate-500">{r.left} day{r.left === 1 ? '' : 's'} left</span>}{r.left < 0 && <span className="block text-[11px] text-red-600">Past due</span>}</> : <span className="text-xs">Within 24 h of each loan</span>) },
            { key: 'status', header: 'Status', render: (r) => (r.kind === 'upload' && r.batchId ? <BatchStatus status={r.status} /> : <Badge tone={r.tone}>{r.status}</Badge>) },
            { key: 'act', header: '', className: 'text-right', render: action },
          ]}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader title="How submitting works" icon={ListChecks} />
          <CardBody>
            <ol className="space-y-3">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">{i + 1}</span>
                  <span><span className="block text-sm font-medium text-slate-800">{t}</span><span className="text-xs text-slate-500">{d}</span></span>
                </li>
              ))}
            </ol>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Your latest submissions" action={<Link to="/mfi/submissions" className="text-xs font-medium text-primary hover:underline">Submission history</Link>} />
          {recent.length ? (
            <ul className="divide-y divide-slate-100">
              {recent.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="min-w-0">
                    <Link to={`/mfi/submissions/${b.id}`} className="block break-all font-mono text-xs font-semibold text-primary hover:underline">{b.id}</Link>
                    <span className="text-[11px] text-slate-500">Period {b.period} · {b.received ? `${formatNumber(b.accepted)} of ${formatNumber(b.received)} rows accepted` : 'checking'}</span>
                  </span>
                  <BatchStatus status={b.status} />
                </li>
              ))}
            </ul>
          ) : <CardBody><p className="text-sm text-slate-500">No submissions yet.</p></CardBody>}
        </Card>
      </div>
      {modal}
    </div>
  );
}
