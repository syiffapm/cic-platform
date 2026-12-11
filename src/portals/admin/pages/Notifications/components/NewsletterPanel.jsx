import { useState } from 'react';
import { Mail, Send, Users } from 'lucide-react';
import { Alert, Badge, Button, CardBody, DataTable, Input, MakerCheckerBanner, Modal, Select, StatCard, Textarea, useToast } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import { roleName } from '@/data/roles';
import { useAdminCollection } from '../../../context/AdminStore';

/** Subscribers of the public "Notices by email" newsletter (double opt-in on the public website). */
const SUBSCRIBERS = { confirmed: 4_812, pending: 213, english: 1_934, myanmar: 2_878, unsubscribed30d: 41, openRate: 46 };

const ISSUE_SEED = [
  { id: 'NL-2026-11', subject: 'CIC news — November 2026: check your own credit report online', audience: 'All subscribers', status: 'Sent', sentAt: '2026-11-15 09:00', recipients: 4_760, opens: 2_212, author: 'Ma Yamin', approver: 'Daw Moe Moe' },
  { id: 'NL-2026-10', subject: 'CIC news — October 2026: schema v3.2 and the sector bulletin', audience: 'All subscribers', status: 'Sent', sentAt: '2026-10-15 09:00', recipients: 4_655, opens: 2_048, author: 'Ma Yamin', approver: 'Daw Moe Moe' },
  { id: 'NL-2026-09', subject: 'CIC news — September 2026: how to dispute wrong data', audience: 'Myanmar-language subscribers', status: 'Sent', sentAt: '2026-09-15 09:00', recipients: 2_701, opens: 1_310, author: 'Ko Zaw Lin', approver: 'Daw Moe Moe' },
];

const AUDIENCES = ['All subscribers', 'English-language subscribers', 'Myanmar-language subscribers'];

/** Newsletter tab: subscribers, past issues and a new issue sent only after Content Publisher approval. */
export default function NewsletterPanel({ user, readOnly, requestApproval }) {
  const [issues, api] = useAdminCollection('newsletterIssues', ISSUE_SEED);
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ subject: '', audience: AUDIENCES[0], body: '' });
  const ok = f.subject.trim().length >= 8 && f.body.trim().length >= 30;
  const reach = f.audience === AUDIENCES[1] ? SUBSCRIBERS.english : f.audience === AUDIENCES[2] ? SUBSCRIBERS.myanmar : SUBSCRIBERS.confirmed;

  const submit = () => {
    const next = Math.max(0, ...issues.map((i) => Number(String(i.id).split('-').at(-1)) || 0)) + 1;
    const id = `NL-2026-${String(next).padStart(2, '0')}`;
    api.add({ id, subject: f.subject.trim(), audience: f.audience, body: f.body.trim(), status: 'Awaiting approval', sentAt: null, recipients: reach, opens: 0, author: user?.name });
    const a = requestApproval({
      type: 'Newsletter issue', checkerRole: 'adm_publisher', summary: `Send newsletter ${id} “${f.subject.trim()}” to ${formatNumber(reach)} subscribers`,
      payload: {
        diff: [{ field: 'Audience', from: '—', to: f.audience }, { field: 'Subject', from: '—', to: f.subject.trim() }],
        effect: { target: 'admin', collection: 'newsletterIssues', op: 'patch', id, changes: { status: 'Sent', sentAt: new Date().toISOString().slice(0, 16).replace('T', ' ') } },
      },
    });
    toast(`${id} sent to ${roleName('adm_publisher')} for approval (${a.id})`, 'success');
    setOpen(false);
    setF({ subject: '', audience: AUDIENCES[0], body: '' });
  };

  const columns = [
    { key: 'id', header: 'Issue', className: 'font-mono text-xs' },
    { key: 'subject', header: 'Subject', render: (r) => <><p className="font-medium text-slate-800">{r.subject}</p><p className="text-[11px] text-slate-500">{r.audience} · by {r.author}{r.approver ? ` · approved by ${r.approver}` : ''}</p></> },
    { key: 'sentAt', header: 'Sent', render: (r) => <span className="text-xs">{r.sentAt ?? '—'}</span> },
    { key: 'recipients', header: 'Recipients', className: 'text-right', render: (r) => <span className="tabular-nums">{formatNumber(r.recipients)}</span> },
    { key: 'opens', header: 'Opened', className: 'text-right', render: (r) => <span className="tabular-nums">{r.recipients && r.opens ? `${Math.round((r.opens / r.recipients) * 100)}%` : '—'}</span> },
    { key: 'status', header: 'Status', render: (r) => <Badge status={r.status === 'Sent' ? 'Published' : 'Pending'}>{r.status}</Badge> },
  ];

  return (
    <div>
      <CardBody className="space-y-4">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard label="Confirmed subscribers" value={formatNumber(SUBSCRIBERS.confirmed)} icon={Users} tone="navy" note={`${formatNumber(SUBSCRIBERS.pending)} waiting to confirm`} definition="People who subscribed on the public website and confirmed by email (double opt-in)" />
          <StatCard label="Myanmar / English" value={`${formatNumber(SUBSCRIBERS.myanmar)} / ${formatNumber(SUBSCRIBERS.english)}`} icon={Mail} tone="teal" definition="Preferred language of confirmed subscribers" />
          <StatCard label="Average open rate" value={`${SUBSCRIBERS.openRate}%`} tone="green" definition="Share of recipients who opened the last three issues" />
          <StatCard label="Unsubscribed (30 days)" value={SUBSCRIBERS.unsubscribed30d} tone="warm" definition="Subscribers who left through the link in the email" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500">A new issue is sent only after a Content Publisher approves it. Every email carries an unsubscribe link.</p>
          <Button icon={Send} disabled={readOnly} onClick={() => setOpen(true)}>Compose issue</Button>
        </div>
      </CardBody>
      <DataTable columns={columns} rows={issues} pageSize={8} emptyTitle="No issues yet" />

      <Modal open={open} onClose={() => setOpen(false)} title="Compose newsletter issue" subtitle="Sent by email to confirmed subscribers after approval" size="lg"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!ok} onClick={submit}>Submit for approval</Button></>}>
        <div className="space-y-4">
          <Input label="Subject" required value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} placeholder="CIC news — December 2026" />
          <Select label="Audience" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })} options={AUDIENCES} hint={`${formatNumber(reach)} recipients`} />
          <Textarea label="Message" required rows={7} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} hint="Plain language. At least 30 characters. Links to the public website are added automatically." />
          <Alert tone="info">Write the Myanmar version in the same issue if the audience includes Myanmar-language subscribers.</Alert>
          <MakerCheckerBanner maker={user?.name} checker={roleName('adm_publisher')} />
        </div>
      </Modal>
    </div>
  );
}
