import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, KeyRound, LifeBuoy, Mail, MessageSquarePlus, Phone, Send } from 'lucide-react';
import { Badge, Button, Card, CardBody, CardHeader, DataTable, Input, Modal, PageHeader, Select, Textarea, Timeline, useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { useMfi, useTenant, nowStamp } from '../../components/MfiState';
import { useMfiRoles } from '../../components/RolePicker';
import { ROUTE_FEATURES, pickFeature } from '../../navigation';
import { GUIDANCE, SUPPORT_CATEGORIES, SUPPORT_CONTACTS } from '../../data/memberServices';

const TONE = { Open: 'blue', 'In progress': 'violet', 'Waiting for you': 'amber', Resolved: 'green' };
const routeKey = (to) => to.replace(/^\/mfi\/?/, '');

/** Member help: reporting guidance, who to call, and the institution's support requests to CIC. */
export default function Support() {
  const { user, tenant, institution, can } = useTenant();
  const { supportTickets = [], accessRequests = [], update } = useMfi();
  const { logAudit } = useStore();
  const { active, nameOf } = useMfiRoles();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [touched, setTouched] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [reply, setReply] = useState('');
  const [access, setAccess] = useState(null);

  const own = supportTickets.filter((t) => t.tenant === tenant);
  const ticket = openId && own.find((t) => t.id === openId);
  const myAccess = accessRequests.filter((r) => r.tenant === tenant && r.email === user.email && ['Pending', 'Awaiting second approval'].includes(r.status));
  const guidance = GUIDANCE.filter((g) => { const f = ROUTE_FEATURES[routeKey(g.to)]; return !f || can(pickFeature(f, can), 'read'); });

  const create = () => {
    setTouched(true);
    if (!form.subject.trim() || form.description.trim().length < 10) return;
    const at = nowStamp();
    const id = `SUP-2026-${String(389 + own.length).padStart(4, '0')}`;
    const item = { id, tenant, subject: form.subject.trim(), category: form.category, priority: form.priority, status: 'Open', createdAt: at, createdBy: user.name, updatedAt: at, messages: [{ at, by: user.name, text: form.description.trim() + (form.file ? ` (attached: ${form.file})` : '') }] };
    update('supportTickets', (l = []) => [item, ...l]);
    logAudit({ actor: user.name, role: user.role, tenant, action: 'SUPPORT_REQUEST', module: 'Help & support', target: id, purpose: form.category, outcome: 'Sent to CIC helpdesk' });
    toast(`Support request ${id} sent — CIC usually replies within 1 working day`, 'success');
    setForm(null);
  };

  const sendReply = () => {
    if (!reply.trim()) return;
    const at = nowStamp();
    update('supportTickets', (l = []) => l.map((t) => (t.id === ticket.id ? { ...t, status: 'Open', updatedAt: at, messages: [...t.messages, { at, by: user.name, text: reply.trim() }] } : t)));
    logAudit({ actor: user.name, role: user.role, tenant, action: 'SUPPORT_REPLY', module: 'Help & support', target: ticket.id, outcome: 'Success' });
    toast('Reply sent to CIC', 'success');
    setReply('');
  };

  const requestAccess = () => {
    const at = nowStamp();
    const id = `ACR-2026-${String(32 + accessRequests.length).padStart(3, '0')}`;
    update('accessRequests', (l = []) => [{ id, tenant, type: 'Role change', name: user.name, email: user.email, branch: 'Head office', currentRole: user.role, requestedRole: access.role, reason: access.reason.trim() || '—', requestedAt: at, requestedBy: user.name, status: 'Pending', approvals: [] }, ...l]);
    logAudit({ actor: user.name, role: user.role, tenant, action: 'ACCESS_REQUEST', module: 'IAM', target: `${user.email} → ${nameOf(access.role)}`, outcome: 'Pending administrator approval' });
    toast('Request sent to your MFI Administrators — two of them must approve', 'success');
    setAccess(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Central Bank"
        title="Help & support"
        subtitle="Guidance on reporting, who to contact, and your support requests to the CIC helpdesk."
        actions={<Button icon={MessageSquarePlus} onClick={() => { setForm({ subject: '', category: SUPPORT_CATEGORIES[0], priority: 'Normal', description: '', file: null }); setTouched(false); }}>Create support request</Button>}
      />

      <section aria-labelledby="guidance-h">
        <h2 id="guidance-h" className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500"><BookOpen className="h-4 w-4" aria-hidden="true" />Reporting guidance</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {guidance.map((g) => (
            <Card key={g.title}>
              <CardBody className="flex h-full flex-col gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{g.title}</h3>
                <p className="flex-1 text-xs text-slate-600">{g.text}</p>
                <Link to={g.to} className="text-xs font-semibold text-primary hover:underline">{g.cta} →</Link>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>

      <Card>
        <CardHeader title="Technical support" subtitle="Call or email the right team directly" icon={LifeBuoy} />
        <ul className="grid divide-y divide-slate-100 md:grid-cols-2 md:divide-y-0">
          {SUPPORT_CONTACTS.map((c) => (
            <li key={c.team} className="space-y-1 px-5 py-4 md:border-b md:border-slate-100">
              <p className="text-sm font-semibold text-slate-900">{c.team}</p>
              <p className="text-xs text-slate-500">{c.what} · {c.hours}</p>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="inline-flex min-h-[32px] items-center gap-1.5 text-primary hover:underline"><Phone className="h-3.5 w-3.5" aria-hidden="true" />{c.phone}</a>
                <a href={`mailto:${c.email}`} className="inline-flex min-h-[32px] items-center gap-1.5 break-all text-primary hover:underline"><Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{c.email}</a>
              </p>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHeader title="Your support requests" subtitle={`Requests from everyone at ${institution?.short ?? 'your institution'}`} icon={MessageSquarePlus} />
        <DataTable
          rows={own}
          searchKeys={['id', 'subject', 'category', 'status']}
          onRowClick={(r) => { setOpenId(r.id); setReply(''); }}
          emptyTitle="No support requests yet"
          columns={[
            { key: 'id', header: 'Request', render: (t) => <><span className="font-medium text-slate-900">{t.subject}</span><span className="block font-mono text-[11px] text-slate-500">{t.id} · {t.category}</span></> },
            { key: 'createdAt', header: 'Opened', sortable: true, render: (t) => <span className="text-xs">{t.createdAt}<span className="block text-[11px] text-slate-500">{t.createdBy}</span></span> },
            { key: 'updatedAt', header: 'Last update', render: (t) => <span className="text-xs">{t.updatedAt}</span> },
            { key: 'status', header: 'Status', render: (t) => <Badge tone={TONE[t.status]}>{t.status}</Badge> },
          ]}
        />
      </Card>

      {!can('mfi.users', 'update') && (
        <Card>
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-primary-50 p-2 text-primary"><KeyRound className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-semibold text-slate-900">Need more access or a different role?</p>
                <p className="text-xs text-slate-500">{myAccess.length ? `Your request ${myAccess[0].id} is waiting for approval (${myAccess[0].status.toLowerCase()}).` : 'Ask your MFI Administrators. Two administrators must approve a change.'}</p>
              </div>
            </div>
            <Button variant="outline" disabled={myAccess.length > 0} onClick={() => setAccess({ role: active.find((r) => r.id !== user.role)?.id ?? '', reason: '' })}>Request access change</Button>
          </CardBody>
        </Card>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} size="lg" title="Create support request" subtitle="Goes to the CIC Member Helpdesk. Do not include full NRC numbers."
        footer={<><Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button icon={Send} onClick={create}>Send request</Button></>}>
        {form && (
          <div className="space-y-4">
            <Input label="Subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Validation error E-214 on batch upload" error={touched && !form.subject.trim() ? 'Enter a subject' : null} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Topic" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} options={SUPPORT_CATEGORIES} />
              <Select label="How urgent?" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} options={[{ value: 'Low', label: 'Low — question' }, { value: 'Normal', label: 'Normal — slows our work' }, { value: 'High', label: 'High — we cannot report or check borrowers' }]} />
            </div>
            <Textarea label="What happened?" required rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What you did, what you expected, and any batch or request ID" error={touched && form.description.trim().length < 10 ? 'Describe the problem in a sentence or two' : null} />
            <Input label="Screenshot or file (optional)" type="file" onChange={(e) => setForm({ ...form, file: e.target.files?.[0]?.name ?? null })} />
          </div>
        )}
      </Modal>

      <Modal open={!!ticket} onClose={() => setOpenId(null)} size="lg" title={ticket?.subject ?? ''} subtitle={ticket ? `${ticket.id} · ${ticket.category} · ${ticket.status}` : ''}
        footer={<Button variant="outline" onClick={() => setOpenId(null)}>Close</Button>}>
        {ticket && (
          <div className="space-y-4">
            <Timeline items={ticket.messages.map((m) => ({ title: m.text, time: m.at, actor: m.by }))} />
            {ticket.status !== 'Resolved' && (
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <Textarea label="Reply" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} />
                <div className="flex justify-end"><Button size="sm" icon={Send} disabled={!reply.trim()} onClick={sendReply}>Send reply</Button></div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={!!access} onClose={() => setAccess(null)} size="lg" title="Request an access change" subtitle={`Current role: ${nameOf(user.role)}`}
        footer={<><Button variant="outline" onClick={() => setAccess(null)}>Cancel</Button><Button disabled={!access?.role || access?.role === user.role} onClick={requestAccess}>Send to administrators</Button></>}>
        {access && (
          <div className="space-y-4">
            <Select label="Role you need" value={access.role} onChange={(e) => setAccess({ ...access, role: e.target.value })} options={active.filter((r) => r.id !== user.role).map((r) => ({ value: r.id, label: r.name }))} />
            <Textarea label="Why do you need it?" rows={3} value={access.reason} onChange={(e) => setAccess({ ...access, reason: e.target.value })} placeholder="e.g. Moving to the reporting team from 1 December" />
          </div>
        )}
      </Modal>
    </div>
  );
}
