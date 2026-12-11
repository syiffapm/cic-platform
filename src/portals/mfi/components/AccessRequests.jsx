import { useState } from 'react';
import { Check, KeyRound, X } from 'lucide-react';
import { Badge, Button, Card, CardHeader, DataTable, Modal, Textarea, useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { useMfi, useTenant, nowStamp } from './MfiState';
import { PermButton } from './access';
import { useMfiRoles } from './RolePicker';
import FilterChips from './FilterChips';

const TONE = { Pending: 'amber', 'Awaiting second approval': 'violet', Approved: 'green', Rejected: 'red' };
const OPEN = ['Pending', 'Awaiting second approval'];

/**
 * Staff asking for access or a role change. Two different administrators must approve (four-eyes);
 * one administrator can reject. Approving the second time applies the change to the user list.
 */
export default function AccessRequests() {
  const { user, tenant } = useTenant();
  const { accessRequests = [], users, update } = useMfi();
  const { logAudit } = useStore();
  const { nameOf } = useMfiRoles();
  const toast = useToast();
  const [filter, setFilter] = useState('open');
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');

  const own = accessRequests.filter((r) => r.tenant === tenant);
  const list = filter === 'open' ? own.filter((r) => OPEN.includes(r.status)) : own;
  const approvedByMe = (r) => r.approvals?.some((a) => a.email === user.email);
  const isSelf = (r) => r.email === user.email;

  const patch = (id, fn) => update('accessRequests', (l = []) => l.map((x) => (x.id === id ? { ...x, ...fn(x) } : x)));

  const approve = (r) => {
    const at = nowStamp();
    const approvals = [...(r.approvals ?? []), { by: user.name, email: user.email, at }];
    if (approvals.length < 2) {
      patch(r.id, () => ({ status: 'Awaiting second approval', approvals }));
      logAudit({ actor: user.name, role: user.role, tenant, action: 'ACCESS_REQUEST_APPROVE_1', module: 'IAM', target: `${r.id} · ${r.email}`, outcome: 'First approval — waiting for a second administrator' });
      toast('First approval recorded — a second administrator must approve', 'info');
      return;
    }
    patch(r.id, () => ({ status: 'Approved', approvals, decidedAt: at }));
    const existing = users.find((u) => u.tenant === tenant && u.email === r.email && u.status !== 'Removed');
    if (existing) update('users', (l) => l.map((u) => (u.id === existing.id ? { ...u, role: r.requestedRole, pendingRole: undefined } : u)));
    else update('users', (l) => [...l, { id: `U-M${Math.floor(100 + Math.random() * 800)}`, tenant, name: r.name, email: r.email, role: r.requestedRole, branch: r.branch || 'Head office', status: 'Invited', lastLogin: null, mfa: 'Not enrolled' }]);
    logAudit({ actor: user.name, role: user.role, tenant, action: 'ACCESS_REQUEST_APPROVED', module: 'IAM', target: `${r.id} · ${r.email} → ${nameOf(r.requestedRole)}`, outcome: existing ? 'Role changed' : 'Invitation sent' });
    toast(existing ? `${r.name} now has the ${nameOf(r.requestedRole)} role` : `Invitation sent to ${r.email}`, 'success');
  };

  const reject = () => {
    patch(rejecting.id, () => ({ status: 'Rejected', rejectedBy: user.name, rejectReason: reason.trim(), decidedAt: nowStamp() }));
    logAudit({ actor: user.name, role: user.role, tenant, action: 'ACCESS_REQUEST_REJECTED', module: 'IAM', target: `${rejecting.id} · ${rejecting.email}`, purpose: reason.trim() || '—', outcome: 'Rejected' });
    toast(`Request ${rejecting.id} rejected`, 'warning');
    setRejecting(null);
    setReason('');
  };

  const blockReason = (r) => (isSelf(r) ? 'You cannot approve your own request' : approvedByMe(r) ? 'You approved this already — a different administrator must give the second approval' : null);

  return (
    <Card>
      <CardHeader title="Pending access requests" subtitle="Staff asking for access or a different role. Two administrators must approve; the second approval applies it." icon={KeyRound} />
      <div className="px-5 pb-1 pt-4">
        <FilterChips label="Filter access requests" value={filter} onChange={setFilter} options={[{ id: 'open', label: 'Open', count: own.filter((r) => OPEN.includes(r.status)).length }, { id: 'all', label: 'All', count: own.length }]} />
      </div>
      <DataTable
        rows={list}
        emptyTitle={filter === 'open' ? 'No access requests waiting' : 'No access requests'}
        columns={[
          { key: 'name', header: 'Person', render: (r) => <><span className="font-medium text-slate-900">{r.name}</span><span className="block text-[11px] text-slate-500">{r.email} · {r.branch}</span></> },
          { key: 'type', header: 'Asks for', render: (r) => <span className="text-xs">{r.type === 'Role change' ? <>{nameOf(r.currentRole)} → <b>{nameOf(r.requestedRole)}</b></> : <>New account as <b>{nameOf(r.requestedRole)}</b></>}<span className="block text-[11px] text-slate-500">{r.reason}</span></span> },
          { key: 'requestedAt', header: 'Requested', render: (r) => <span className="text-xs">{r.requestedAt}<span className="block text-[11px] text-slate-500">by {r.requestedBy}</span></span> },
          { key: 'status', header: 'Status', render: (r) => <><Badge tone={TONE[r.status]}>{r.status}</Badge>{r.approvals?.map((a) => <span key={a.email} className="block text-[11px] text-slate-500">Approved by {a.by}</span>)}{r.rejectedBy && <span className="block text-[11px] text-slate-500">Rejected by {r.rejectedBy}</span>}</> },
          {
            key: 'act', header: '', className: 'text-right', render: (r) => (OPEN.includes(r.status) ? (
              <div className="flex flex-wrap justify-end gap-1">
                {blockReason(r) ? (
                  <span className="inline-flex cursor-not-allowed" title={blockReason(r)}><Button size="sm" variant="success" icon={Check} disabled aria-label={`Approve — ${blockReason(r)}`}>Approve</Button></span>
                ) : (
                  <PermButton feature="mfi.users" action="update" what="approve access requests" size="sm" variant="success" icon={Check} onClick={() => approve(r)}>{r.status === 'Awaiting second approval' ? 'Give second approval' : 'Approve'}</PermButton>
                )}
                <PermButton feature="mfi.users" action="update" what="reject access requests" size="sm" variant="ghost" icon={X} className="text-red-700" onClick={() => { setRejecting(r); setReason(''); }} disabled={isSelf(r)}>Reject</PermButton>
              </div>
            ) : null),
          },
        ]}
      />
      <Modal open={!!rejecting} onClose={() => setRejecting(null)} size="sm" title={`Reject ${rejecting?.id ?? ''}?`} subtitle={rejecting ? `${rejecting.name} · ${nameOf(rejecting.requestedRole)}` : ''}
        footer={<><Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button><Button variant="danger" onClick={reject}>Reject request</Button></>}>
        <Textarea label="Reason (shown to the requester)" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </Card>
  );
}
