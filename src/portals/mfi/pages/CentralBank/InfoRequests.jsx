import { useState } from 'react';
import clsx from 'clsx';
import { CalendarClock, CheckCircle2, Paperclip, Reply, Send, X } from 'lucide-react';
import { Alert, Badge, Button, Card, CardBody, Checkbox, EmptyState, Modal, PageHeader, Textarea, useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { formatDate } from '@/lib/format';
import { useMfi, useTenant, nowStamp } from '../../components/MfiState';
import { PermButton } from '../../components/access';
import FilterChips from '../../components/FilterChips';
import useInfoRequests from '../../components/useInfoRequests';

const TONE = { Open: 'blue', Overdue: 'red', Answered: 'green', Withdrawn: 'slate' };

function Due({ r }) {
  if (r.status === 'Answered') return <span className="text-xs text-slate-500">Answered {formatDate(r.response?.at?.slice(0, 10) ?? r.answeredAt)}{r.answeredLate ? ' · after the due date' : ''}</span>;
  if (r.status === 'Withdrawn') return null;
  const l = r.left;
  return (
    <span className={clsx('inline-flex items-center gap-1 text-xs font-medium', l < 0 ? 'text-red-700' : l <= 3 ? 'text-amber-700' : 'text-slate-600')}>
      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
      Due {formatDate(r.dueAt)} · {l < 0 ? `${Math.abs(l)} day${l === -1 ? '' : 's'} late` : l === 0 ? 'today' : `${l} day${l === 1 ? '' : 's'} left`}
    </span>
  );
}

/** Requests for information the Central Bank sent to this institution, and the institution's answers. */
export default function InfoRequests() {
  const { user, tenant, institution, can } = useTenant();
  const { update } = useMfi();
  const { logAudit } = useStore();
  const toast = useToast();
  const { list, open, overdue } = useInfoRequests();
  const [filter, setFilter] = useState(open.length ? 'open' : 'all');
  const [answering, setAnswering] = useState(null);
  const [form, setForm] = useState({ message: '', files: [], confirmed: false });
  const [touched, setTouched] = useState(false);

  const shown = filter === 'open' ? open : filter === 'all' ? list : list.filter((r) => r.status === filter);
  const req = answering && list.find((r) => r.id === answering);

  const start = (id) => { setAnswering(id); setForm({ message: '', files: [], confirmed: false }); setTouched(false); };
  const send = () => {
    setTouched(true);
    if (form.message.trim().length < 10 || !form.confirmed) return;
    const at = nowStamp();
    const response = { message: form.message.trim(), attachments: form.files, at, by: user.name };
    update('infoResponses', (all = {}) => ({ ...all, [req.id]: response }));
    logAudit({ actor: user.name, role: user.role, tenant, action: 'INFO_REQUEST_RESPONSE', module: 'Information requests', target: req.id, purpose: req.subject, outcome: `Answered${form.files.length ? ` with ${form.files.length} attachment(s)` : ''}${req.left < 0 ? ' — after due date' : ''}` });
    toast(`Answer to ${req.id} sent to the Central Bank`, 'success');
    setAnswering(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Central Bank" title="Information requests" subtitle={`Questions the Central Bank (FRD Supervision) sent to ${institution?.name ?? 'your institution'}. Answer by the due date; every answer is recorded.`} />
      {overdue.length > 0 && <Alert tone="danger" title={`${overdue.length} request${overdue.length === 1 ? ' is' : 's are'} past the due date`}>Answer as soon as you can, or call FRD Supervision to agree a new date. Late answers are visible to the supervisor.</Alert>}
      {!can('mfi.announcements', 'update') && <Alert tone="info" title="View only">Your role can read these requests but not answer them. Your MFI Administrator or General Manager answers.</Alert>}

      <FilterChips label="Filter requests" value={filter} onChange={setFilter} options={[
        { id: 'open', label: 'Open', count: open.length },
        { id: 'Overdue', label: 'Overdue', count: overdue.length },
        { id: 'Answered', label: 'Answered', count: list.filter((r) => r.status === 'Answered').length },
        ...(list.some((r) => r.status === 'Withdrawn') ? [{ id: 'Withdrawn', label: 'Withdrawn', count: list.filter((r) => r.status === 'Withdrawn').length }] : []),
        { id: 'all', label: 'All', count: list.length },
      ]} />

      {shown.length === 0 ? (
        <Card><EmptyState icon={CheckCircle2} title={filter === 'open' ? 'No open requests — nothing to answer' : 'No requests in this view'} description="New requests from the Central Bank appear here and on your dashboard." /></Card>
      ) : (
        <ul className="space-y-4">
          {shown.map((r) => (
            <li key={r.id}>
              <Card className={clsx(r.status === 'Overdue' && 'border-red-200')}>
                <CardBody className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-slate-500">{r.id}{r.caseId ? ` · case ${r.caseId}` : ''} · sent {formatDate(r.sentAt)} by {r.sentBy}</p>
                      <h2 className="mt-0.5 text-base font-semibold text-slate-900">{r.subject}</h2>
                    </div>
                    <Badge tone={TONE[r.status]}>{r.status}</Badge>
                  </div>
                  {r.detail && <p className="text-sm text-slate-600">{r.detail}</p>}
                  {r.asks?.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">What to send</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-700">{r.asks.map((a) => <li key={a}>{a}</li>)}</ul>
                    </div>
                  )}
                  {r.response && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm">
                      <p className="text-[11px] font-semibold text-emerald-800">Your answer · {r.response.at} · {r.response.by}</p>
                      <p className="mt-1 text-slate-700">{r.response.message}</p>
                      {r.response.attachments?.length > 0 && <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-600"><Paperclip className="h-3.5 w-3.5" aria-hidden="true" />{r.response.attachments.join(', ')}</p>}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <Due r={r} />
                    {(r.status === 'Open' || r.status === 'Overdue') && (
                      <PermButton feature="mfi.announcements" action="update" what="answer Central Bank requests" size="sm" icon={Reply} onClick={() => start(r.id)} className="min-h-[40px]">Respond</PermButton>
                    )}
                  </div>
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!req} onClose={() => setAnswering(null)} size="lg" title={`Answer ${req?.id ?? ''}`} subtitle={req?.subject}
        footer={<><Button variant="outline" onClick={() => setAnswering(null)}>Cancel</Button><Button icon={Send} onClick={send}>Send answer</Button></>}>
        {req && (
          <div className="space-y-4">
            {req.left < 0 && <Alert tone="warning">This request was due {formatDate(req.dueAt)}. The answer will be marked as late.</Alert>}
            <Textarea label="Your answer" required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Answer each point in the request, or explain what is attached" error={touched && form.message.trim().length < 10 ? 'Write a short answer (at least a sentence)' : null} />
            <div>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-600 hover:border-primary-300">
                <Paperclip className="h-4 w-4" aria-hidden="true" />
                <span className="flex-1">Attach files (Excel, CSV, PDF)</span>
                <input type="file" multiple className="sr-only" onChange={(e) => setForm({ ...form, files: [...form.files, ...Array.from(e.target.files ?? []).map((f) => f.name)] })} />
              </label>
              {form.files.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {form.files.map((f) => (
                    <li key={f} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
                      {f}<button type="button" aria-label={`Remove ${f}`} onClick={() => setForm({ ...form, files: form.files.filter((x) => x !== f) })} className="rounded-full p-0.5 hover:bg-slate-200"><X className="h-3 w-3" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Checkbox checked={form.confirmed} onChange={(e) => setForm({ ...form, confirmed: e.target.checked })} label={`I am authorised to answer for ${institution?.name ?? 'my institution'}, and the information is correct.`} />
            {touched && !form.confirmed && <p className="text-[11px] font-medium text-red-600" role="alert">Tick the box to confirm before sending.</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
