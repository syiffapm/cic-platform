import { useState } from 'react';
import { Pencil, Target } from 'lucide-react';
import { Badge, Button, Card, CardHeader, DataTable, Input, MakerCheckerBanner, Modal, Textarea, useToast } from '@/components/ui';
import { roleName } from '@/data/roles';
import { formatNumber } from '@/lib/format';
import { useAdmin } from '../../../lib/useAdmin';
import { today } from '../../../lib/time';

/**
 * Targets behind every headline KPI. Editing a target raises a maker-checker request; the checker's
 * approval writes the new target to the shared store, so every dashboard picks it up immediately.
 */
const CHECKER = (role) => (role === 'adm_super' ? 'adm_steward' : 'adm_super');
const fmt = (t) => (t.unit === 'MMK' ? `${formatNumber(t.target)} MMK` : t.unit === '%' ? `${t.target}%` : `${formatNumber(t.target)} ${t.unit}`);

export default function KpiTargetsTab() {
  const { user, role, store, can, requestApproval } = useAdmin('adm.masterData');
  const toast = useToast();
  const readOnly = !can('update');
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ target: '', period: '', owner: '' });
  const [reason, setReason] = useState('');
  const checkerRole = CHECKER(role);
  const targets = store.kpiTargets ?? [];
  const pendingIds = new Set(store.approvals.filter((a) => a.status === 'Pending' && a.payload?.effect?.collection === 'kpiTargets').map((a) => a.payload.effect.id));

  const open = (t) => { setEditing(t); setDraft({ target: String(t.target), period: t.period, owner: t.owner }); setReason(''); };

  const submit = () => {
    const t = editing;
    const next = { target: Number(draft.target), period: draft.period.trim(), owner: draft.owner.trim() };
    const diff = [
      ['Target', fmt(t), fmt({ ...t, target: next.target })],
      ['Period', t.period, next.period],
      ['Owner', t.owner, next.owner],
    ].filter(([, a, b]) => a !== b).map(([field, from, to]) => ({ field, from, to }));
    if (!diff.length) { toast('No changes to submit', 'info'); return; }
    const a = requestApproval({
      type: 'KPI target change',
      summary: `KPI target "${t.label}": ${diff.map((d) => `${d.field.toLowerCase()} ${d.from} → ${d.to}`).join('; ')}`,
      checkerRole,
      payload: { reason, diff, effect: { target: 'store', collection: 'kpiTargets', op: 'patch', id: t.id, changes: { ...next, updatedAt: today(), updatedBy: user?.name } } },
    });
    toast(`${a.id} submitted for ${roleName(checkerRole)} approval`, 'success');
    setEditing(null);
  };

  const columns = [
    { key: 'label', header: 'Indicator', sortable: true, render: (t) => <span className="font-medium text-slate-800">{t.label}</span> },
    { key: 'target', header: 'Target', render: (t) => <span className="whitespace-nowrap"><span className="block font-semibold tabular-nums text-slate-900">{t.direction === 'down' ? '≤ ' : ''}{fmt(t)}</span><span className="text-[11px] text-slate-500">{t.direction === 'down' ? 'Lower is better' : 'Higher is better'}</span></span> },
    { key: 'period', header: 'Period', render: (t) => <span className="text-xs text-slate-600">{t.period}</span> },
    { key: 'owner', header: 'Owner', sortable: true, render: (t) => <span className="text-xs">{t.owner}</span> },
    { key: 'updatedAt', header: 'Last changed', sortable: true, render: (t) => <span className="whitespace-nowrap text-xs text-slate-500"><span className="block">{t.updatedAt}</span>{t.updatedBy}</span> },
    {
      key: 'act', header: <span className="sr-only">Actions</span>, className: 'text-right',
      render: (t) => (pendingIds.has(t.id)
        ? <Badge tone="violet">Pending checker</Badge>
        : <Button size="sm" variant="ghost" icon={Pencil} disabled={readOnly} aria-label={`Edit target ${t.label}`} onClick={() => open(t)}>Edit</Button>),
    },
  ];

  const valid = editing && Number(draft.target) > 0 && draft.period.trim() && draft.owner.trim() && reason.trim();

  return (
    <Card>
      <CardHeader icon={Target} title="KPI targets" subtitle="Targets shown on every dashboard tile. A change applies after a second person approves it — no deploy needed." />
      <DataTable columns={columns} rows={targets} dense pageSize={12} searchKeys={['label', 'owner', 'period']} />
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Change KPI target"
        subtitle={editing?.label}
        footer={(
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={submit} disabled={!valid}>Submit for approval</Button>
          </>
        )}
      >
        {editing && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input label={`Target (${editing.unit})`} type="number" min={0} step="any" required value={draft.target} onChange={(e) => setDraft((d) => ({ ...d, target: e.target.value }))} hint={editing.direction === 'down' ? 'Ceiling: lower is better' : 'Higher is better'} />
              <Input label="Period" required value={draft.period} onChange={(e) => setDraft((d) => ({ ...d, period: e.target.value }))} />
              <Input label="Owner" required value={draft.owner} onChange={(e) => setDraft((d) => ({ ...d, owner: e.target.value }))} />
            </div>
            <Textarea label="Reason for change" required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. FY 2027 targets agreed by the CIC board on 2 Dec 2026" />
            <MakerCheckerBanner maker={user?.name} checker={roleName(checkerRole)} note="Targets drive the progress bars the Governor sees. The new target applies only after the checker approves." />
          </div>
        )}
      </Modal>
    </Card>
  );
}
