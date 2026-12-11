import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePen, Paperclip } from 'lucide-react';
import { Alert, Badge, Button, Card, DataTable, Input, Modal, PageHeader, Select, Textarea, Timeline, useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { useMfi, useTenant, nowStamp } from '../../components/MfiState';
import { PermButton } from '../../components/access';
import FilterChips from '../../components/FilterChips';
import { CORRECTION_FIELDS } from '../../data/memberServices';

const TONE = { 'With CIC': 'amber', Applied: 'green', Rejected: 'red', Draft: 'slate' };
const fieldLabel = (id) => CORRECTION_FIELDS.find((f) => f.id === id)?.label ?? id;
const EMPTY = { loanId: '', borrowerName: '', field: 'outstanding_mmk', current: '', corrected: '', reason: '', disputeId: '', batchId: '', file: null };

/** Correction requests on data already loaded to the registry. CIC reviews each one before the record changes. */
export default function DataCorrections() {
  const { user, tenant, can } = useTenant();
  const { corrections = [], batches, update } = useMfi();
  const { disputes, logAudit } = useStore();
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState(null);
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState(null);

  const own = corrections.filter((c) => c.tenant === tenant);
  const myDisputes = can('mfi.disputes', 'read') ? disputes.filter((d) => d.mfiId === tenant) : [];
  const loaded = batches.filter((b) => b.tenant === tenant && b.status === 'Loaded');
  const list = filter === 'all' ? own : own.filter((c) => c.status === filter);
  // Data submitters (submissions: create) and dispute officers (disputes: update) may ask for corrections.
  const feature = can('mfi.submissions', 'create') ? 'mfi.submissions' : 'mfi.disputes';
  const action = feature === 'mfi.submissions' ? 'create' : 'update';

  const pickDispute = (id) => {
    const d = myDisputes.find((x) => x.id === id);
    setForm((f) => ({ ...f, disputeId: id, ...(d ? { loanId: d.loanId, borrowerName: d.borrowerName } : {}) }));
  };

  const errors = form ? {
    loanId: !form.loanId.trim() && 'Enter the loan ID',
    corrected: !form.corrected.trim() && 'Enter the correct value',
    reason: form.reason.trim().length < 10 && 'Explain the reason in a sentence',
  } : {};
  const valid = form && !Object.values(errors).some(Boolean);

  const submit = () => {
    setTouched(true);
    if (!valid) return;
    const at = nowStamp();
    const id = `COR-2026-${String(132 + own.length).padStart(4, '0')}`;
    const item = {
      id, tenant, loanId: form.loanId.trim().toUpperCase(), borrowerName: form.borrowerName.trim() || '—', field: form.field, current: form.current.trim() || '—', corrected: form.corrected.trim(),
      reason: form.reason.trim(), disputeId: form.disputeId || null, batchId: form.batchId || null, requestedBy: user.name, requestedAt: at, status: 'With CIC',
      evidence: form.file ? [form.file] : [], history: [{ at, by: user.name, text: 'Correction requested and sent to CIC for review.' }],
    };
    update('corrections', (l = []) => [item, ...l]);
    logAudit({ actor: user.name, role: user.role, tenant, action: 'CORRECTION_REQUEST', module: 'Data corrections', target: `${id} · ${item.loanId}`, purpose: item.disputeId ? `Dispute ${item.disputeId}` : '—', outcome: 'Sent to CIC' });
    toast(`Correction ${id} sent to CIC — you will see the decision here`, 'success');
    setForm(null);
    setTouched(false);
  };

  const shown = open && own.find((c) => c.id === open);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reporting"
        title="Data corrections"
        subtitle="Ask CIC to fix a record that is already in the registry. CIC checks each request before the record changes, and tells the borrower when it came from a dispute."
        actions={<PermButton feature={feature} action={action} what="request data corrections" icon={FilePen} onClick={() => { setForm({ ...EMPTY }); setTouched(false); }}>Request correction</PermButton>}
      />
      <Alert tone="info" title="Next month’s file is the usual fix">If the error is only in your latest monthly file, correct it in your loan system and it is fixed by the next return. Use a correction request when the wrong value is already affecting borrowers, or a dispute asks for it.</Alert>

      <Card>
        <div className="px-5 pb-1 pt-4">
          <FilterChips label="Filter corrections" value={filter} onChange={setFilter} options={[
            { id: 'all', label: 'All', count: own.length },
            { id: 'With CIC', label: 'With CIC', count: own.filter((c) => c.status === 'With CIC').length },
            { id: 'Applied', label: 'Applied', count: own.filter((c) => c.status === 'Applied').length },
            { id: 'Rejected', label: 'Rejected', count: own.filter((c) => c.status === 'Rejected').length },
          ]} />
        </div>
        <DataTable
          rows={list}
          searchKeys={['id', 'loanId', 'borrowerName', 'disputeId']}
          searchPlaceholder="Search request, loan, borrower or dispute"
          onRowClick={(r) => setOpen(r.id)}
          emptyTitle="No correction requests in this view"
          columns={[
            { key: 'id', header: 'Request', sortable: true, render: (r) => <><span className="font-mono text-xs font-semibold text-primary">{r.id}</span><span className="block text-[11px] text-slate-500">{r.requestedAt} · {r.requestedBy}</span></> },
            { key: 'loanId', header: 'Loan', render: (r) => <><span className="font-mono text-xs">{r.loanId}</span><span className="block text-[11px] text-slate-500">{r.borrowerName}</span></> },
            { key: 'field', header: 'Change', render: (r) => <span className="text-xs">{fieldLabel(r.field)}: <s className="text-slate-500">{r.current}</s> → <b>{r.corrected}</b></span> },
            { key: 'disputeId', header: 'Linked dispute', render: (r) => (r.disputeId ? (can('mfi.disputes', 'read') ? <Link to={`/mfi/disputes/${r.disputeId}`} onClick={(e) => e.stopPropagation()} className="font-mono text-xs text-primary hover:underline">{r.disputeId}</Link> : <span className="font-mono text-xs">{r.disputeId}</span>) : '—') },
            { key: 'status', header: 'Status', render: (r) => <Badge tone={TONE[r.status]}>{r.status}</Badge> },
          ]}
        />
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} size="lg" title="Request a data correction" subtitle="CIC reviews the request, usually within 5 working days."
        footer={<><Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button onClick={submit}>Send to CIC</Button></>}>
        {form && (
          <div className="space-y-4">
            {myDisputes.length > 0 && (
              <Select label="Linked borrower dispute (optional)" value={form.disputeId} onChange={(e) => pickDispute(e.target.value)} placeholder="Not linked to a dispute"
                options={myDisputes.map((d) => ({ value: d.id, label: `${d.id} · ${d.borrowerName} · ${d.status}` }))} hint="Linking fills in the loan and lets CIC close the dispute with this correction." />
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Loan ID" required value={form.loanId} onChange={(e) => setForm({ ...form, loanId: e.target.value })} placeholder="PGMF-LN-000000" error={touched && errors.loanId} />
              <Input label="Borrower name" value={form.borrowerName} onChange={(e) => setForm({ ...form, borrowerName: e.target.value })} />
              <Select label="Field to correct" value={form.field} onChange={(e) => setForm({ ...form, field: e.target.value })} options={CORRECTION_FIELDS.map((f) => ({ value: f.id, label: f.label }))} />
              <Select label="Batch that carried the wrong value" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })} placeholder="Not sure" options={loaded.map((b) => ({ value: b.id, label: `${b.id} · ${b.period}` }))} />
              <Input label="Value in the registry now" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} />
              <Input label="Correct value" required value={form.corrected} onChange={(e) => setForm({ ...form, corrected: e.target.value })} error={touched && errors.corrected} />
            </div>
            <Textarea label="Reason" required rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="What went wrong and how you know the correct value" error={touched && errors.reason} />
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-600 hover:border-primary-300">
              <Paperclip className="h-4 w-4" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{form.file ?? 'Attach evidence (receipt, letter, statement) — optional'}</span>
              <input type="file" className="sr-only" onChange={(e) => setForm({ ...form, file: e.target.files?.[0]?.name ?? null })} />
            </label>
          </div>
        )}
      </Modal>

      <Modal open={!!shown} onClose={() => setOpen(null)} title={shown?.id ?? ''} subtitle={shown ? `${shown.loanId} · ${shown.borrowerName}` : ''} footer={<Button variant="outline" onClick={() => setOpen(null)}>Close</Button>}>
        {shown && (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
              <dt className="text-slate-500">Status</dt><dd><Badge tone={TONE[shown.status]}>{shown.status}</Badge></dd>
              <dt className="text-slate-500">Field</dt><dd>{fieldLabel(shown.field)}</dd>
              <dt className="text-slate-500">Change</dt><dd><s className="text-slate-500">{shown.current}</s> → <b>{shown.corrected}</b></dd>
              <dt className="text-slate-500">Reason</dt><dd>{shown.reason}</dd>
              <dt className="text-slate-500">Batch</dt><dd className="font-mono">{shown.batchId ?? '—'}</dd>
              <dt className="text-slate-500">Dispute</dt><dd className="font-mono">{shown.disputeId ?? '—'}</dd>
              <dt className="text-slate-500">Evidence</dt><dd>{shown.evidence?.length ? shown.evidence.join(', ') : '—'}</dd>
            </dl>
            <Timeline items={shown.history.map((h) => ({ title: h.text, time: `${h.at} · ${h.by}` }))} />
          </div>
        )}
      </Modal>
    </div>
  );
}
