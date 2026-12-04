import { useState } from 'react';
import { PUBLIC_ORIGIN } from '@/config/access';
import {
  Activity, BookOpen, Check, Copy, ExternalLink, FileJson, KeyRound, Plus, RotateCcw, ShieldOff, UserCheck, Webhook, X,
} from 'lucide-react';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Checkbox, DataTable, Input, KpiTile, Modal, PageHeader, Select, useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { formatNumber } from '@/lib/format';
import { nowStamp, patchIn, useMfi, useTenant } from '../../components/MfiState';
import DevDocs from '../../components/DevDocs';
import ConfirmDialog from '../../components/ConfirmDialog';
import { PermButton, ViewOnlyBanner } from '../../components/access';
import { CountUp, PulseDot, relTime } from '../../components/dashboard/live';
import { StatusPill } from '../../components/dashboard/FeedCard';
import { API_USAGE, ENVIRONMENTS, KEY_REQUESTS } from '../../data/integration';

const randomSecret = () => `cic_sk_${Array.from({ length: 32 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('')}`;
const EMPTY_USAGE = { month: 'November 2026', calls: 0, quota: 10_000, errorRate: 0, errorTarget: 1, p95ms: 0, lastSync: null, daily: [], errorsByCode: [] };

/**
 * Integration: is our system connected to CIC, how much do we use the API, and who holds which key.
 * New keys follow maker-checker — one administrator requests, a second administrator approves.
 * Rotating and revoking take effect at once (security first) and are recorded in the audit trail.
 */
export default function Integration() {
  const { user, tenant, institution } = useTenant();
  const { apiClients, webhooks, keyRequests = KEY_REQUESTS, update } = useMfi();
  const { logAudit } = useStore();
  const toast = useToast();
  const [draft, setDraft] = useState(null);
  const [secret, setSecret] = useState(null);
  const [revoking, setRevoking] = useState(null);

  const usage = API_USAGE[tenant] ?? EMPTY_USAGE;
  const own = apiClients.filter((c) => c.tenant === tenant);
  const active = own.filter((c) => c.status === 'Active');
  const requests = keyRequests.filter((r) => r.tenant === tenant && r.status === 'Pending');
  const short = (institution?.short ?? 'MFI').toLowerCase();
  const audit = (action, target, outcome = 'Success') => logAudit({ actor: user.name, role: user.role, tenant, action, module: 'API', target, outcome });
  const quotaPct = Math.round((usage.calls / usage.quota) * 1000) / 10;
  const hooksOk = webhooks.filter((w) => w.lastStatus.startsWith('200')).length;
  const errAch = usage.errorRate <= usage.errorTarget ? 100 : Math.round((usage.errorTarget / usage.errorRate) * 100);

  const request = () => {
    const id = `KRQ-2026-${String(8 + keyRequests.length).padStart(4, '0')}`;
    update('keyRequests', (list = KEY_REQUESTS) => [{ id, tenant, kind: 'create', name: draft.name, env: draft.env, scopes: draft.scopes, reason: draft.reason, requestedBy: user.name, requestedById: user.id, requestedAt: nowStamp(), status: 'Pending' }, ...list]);
    audit('API_KEY_REQUEST', id, 'Pending second approval');
    toast('Request sent — a second administrator must approve it before the key is issued', 'success');
    setDraft(null);
  };

  const decide = (r, approve) => {
    if (r.requestedById === user.id) return;
    update('keyRequests', (list = KEY_REQUESTS) => list.map((x) => (x.id === r.id ? { ...x, status: approve ? 'Approved' : 'Rejected', decidedBy: user.name, decidedAt: nowStamp() } : x)));
    if (!approve) { audit('API_KEY_REQUEST_REJECT', r.id, 'Rejected'); toast(`Request ${r.id} rejected`, 'warning'); return; }
    const s = randomSecret();
    const id = `API-${(institution?.short ?? 'MFI').toUpperCase()}-${String(own.length + 1).padStart(2, '0')}`;
    update('apiClients', (list) => [{ id, tenant, name: r.name, clientId: `${short}_${r.env === 'Sandbox' ? 'sbx' : 'prod'}_${s.slice(-4)}`, env: r.env, scopes: r.scopes, created: nowStamp().slice(0, 10), lastUsed: null, status: 'Active', secretHint: `••••••••${s.slice(-4)}`, requestedBy: r.requestedBy, approvedBy: user.name }, ...list]);
    audit('API_KEY_CREATE', `${id} (request ${r.id}, maker ${r.requestedBy})`);
    setSecret({ name: r.name, value: s });
  };

  const rotate = (c) => {
    const s = randomSecret();
    update('apiClients', patchIn(c.id, { secretHint: `••••••••${s.slice(-4)}`, rotatedAt: nowStamp() }));
    audit('API_KEY_ROTATE', c.id);
    setSecret({ name: c.name, value: s, rotated: true });
  };

  const revoke = () => {
    const c = revoking;
    update('apiClients', patchIn(c.id, { status: 'Revoked', revokedAt: nowStamp(), revokedBy: user.name }));
    audit('API_KEY_REVOKE', c.id);
    toast(`${c.name} revoked — requests with this key now return 401`, 'warning');
    setRevoking(null);
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(secret.value); toast('Secret copied', 'success'); } catch { toast('Copy failed — select the text manually', 'warning'); }
  };
  const toggleScope = (sc) => setDraft((d) => ({ ...d, scopes: d.scopes.includes(sc) ? d.scopes.filter((x) => x !== sc) : [...d.scopes, sc] }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Institution"
        title="Integration"
        subtitle="Connection between your systems and CIC: status, usage, API keys and webhooks. Keys are scoped, bound to one environment and rotated at least every 90 days."
        actions={(
          <>
            <a href={`${PUBLIC_ORIGIN}/developers`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"><BookOpen className="h-4 w-4" aria-hidden="true" />Developer portal</a>
            <a href={`${PUBLIC_ORIGIN}/api/openapi.json`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"><FileJson className="h-4 w-4" aria-hidden="true" />OpenAPI spec</a>
            <PermButton feature="mfi.apiKeys" action="create" what="request API keys" icon={Plus} onClick={() => setDraft({ name: '', env: 'Sandbox', scopes: ['inquiry'], reason: '' })}>Request new key</PermButton>
          </>
        )}
      />
      <ViewOnlyBanner feature="mfi.apiKeys" />

      <Card>
        <CardBody className="grid gap-3 py-4 md:grid-cols-2">
          {ENVIRONMENTS.map((e) => {
            const keys = active.filter((c) => c.env === e.id);
            const last = keys.map((c) => c.lastUsed).filter(Boolean).sort().pop();
            return (
              <div key={e.id} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                <span className="mt-1.5"><PulseDot tone={keys.length ? 'green' : 'amber'} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                    {e.id} <Badge tone={e.id === 'Production' ? 'navy' : 'teal'}>{e.id === 'Production' ? 'Live' : 'Test'}</Badge>
                    <span className="text-xs font-medium text-emerald-700">{keys.length ? 'Connected' : 'No active key'}</span>
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500">{e.baseUrl}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{e.note} · {keys.length} active key{keys.length === 1 ? '' : 's'}{last ? ` · last call ${relTime(last)}` : ''}</p>
                </div>
              </div>
            );
          })}
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <KpiTile label="API calls this month" value={<CountUp value={usage.calls} />} unit={`of ${formatNumber(usage.quota)}`}
          spark={usage.daily} meaning={`${quotaPct}% of the monthly quota used · ${usage.month}`} />
        <KpiTile label="Error rate" value={<CountUp value={usage.errorRate} decimals={1} suffix="%" />} target={`≤ ${usage.errorTarget}%`} pct={errAch} delta={-0.2} deltaLabel="pts vs Oct" direction="down"
          meaning="Share of calls that failed. Most failures are records that need fixing (422)." />
        <KpiTile label="Response time (95%)" value={<CountUp value={usage.p95ms} />} unit="ms" meaning="95% of your calls were answered faster than this." delta={-4} deltaLabel="vs Oct" direction="down" />
        <KpiTile label="Active keys" value={<CountUp value={active.length} />} unit={`${active.filter((c) => c.env === 'Production').length} live · ${active.filter((c) => c.env === 'Sandbox').length} test`}
          meaning={`${hooksOk} of ${webhooks.length} webhooks delivering normally${requests.length ? ` · ${requests.length} key request waiting` : ''}`} />
      </div>

      <Card className={requests.length ? 'border-amber-200' : ''}>
        <CardHeader title="Key requests waiting for a second administrator" subtitle="Maker-checker: the person who asks for a key cannot approve it." icon={UserCheck} />
        {requests.length === 0 ? (
          <p className="px-5 py-4 text-sm text-slate-600">No key requests waiting.</p>
        ) : (
          <ul className="space-y-2 p-3 sm:p-4">
            {requests.map((r) => {
              const mine = r.requestedById === user.id;
              return (
                <li key={r.id} className="flex flex-col gap-3 rounded-xl border border-slate-100 p-3 sm:flex-row sm:items-center">
                  <span className="hidden rounded-xl bg-amber-50 p-2.5 text-amber-700 sm:block"><KeyRound className="h-4 w-4" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">New key · {r.env} <span className="font-normal normal-case tracking-normal text-slate-400">· {relTime(r.requestedAt)}</span></p>
                    <p className="text-sm font-medium text-slate-900">{r.name}</p>
                    <p className="text-[11px] text-slate-500">Requested by {r.requestedBy} · scopes {r.scopes.join(', ')}{r.reason ? ` · “${r.reason}”` : ''}</p>
                  </div>
                  {mine ? <StatusPill tone="amber">Waiting for another administrator</StatusPill> : (
                    <div className="flex flex-wrap gap-2">
                      <PermButton feature="mfi.apiKeys" action="create" what="approve API keys" size="sm" variant="outline" icon={X} onClick={() => decide(r, false)}>Reject</PermButton>
                      <PermButton feature="mfi.apiKeys" action="create" what="approve API keys" size="sm" variant="success" icon={Check} onClick={() => decide(r, true)}>Approve and issue key</PermButton>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
          <CardHeader title="API keys" subtitle="Rotate or revoke takes effect at once" icon={KeyRound} />
          <DataTable
            rows={own}
            emptyTitle="No API keys yet — request one to submit or check borrowers from your own systems"
            columns={[
              { key: 'name', header: 'Client', render: (c) => <>{c.name}<span className="block font-mono text-[11px] text-slate-500">{c.clientId}</span></> },
              { key: 'env', header: 'Environment', render: (c) => <Badge tone={c.env === 'Production' ? 'navy' : 'teal'}>{c.env}</Badge> },
              { key: 'scopes', header: 'Scopes', render: (c) => <div className="flex flex-wrap gap-1">{c.scopes.map((s) => <Badge key={s} tone="slate">{s}</Badge>)}</div> },
              { key: 'secretHint', header: 'Secret', className: 'font-mono text-xs' },
              { key: 'lastUsed', header: 'Last used', render: (c) => (c.lastUsed ? relTime(c.lastUsed) : 'Never') },
              { key: 'status', header: 'Status', render: (c) => <Badge status={c.status} /> },
              {
                key: 'actions', header: '', className: 'text-right', render: (c) => c.status === 'Active' && (
                  <div className="flex flex-wrap justify-end gap-1">
                    <PermButton feature="mfi.apiKeys" action="update" what="rotate API keys" size="sm" variant="ghost" icon={RotateCcw} onClick={() => rotate(c)}>Rotate</PermButton>
                    <PermButton feature="mfi.apiKeys" action="delete" what="revoke API keys" size="sm" variant="ghost" icon={ShieldOff} onClick={() => setRevoking(c)} className="text-red-700" aria-label={`Revoke ${c.name}`}>Revoke</PermButton>
                  </div>
                ),
              },
            ]}
          />
      </Card>

      <div className="grid gap-6 xl:grid-cols-3 xl:items-start [&>*]:min-w-0">
        <Card className="xl:col-span-2">
        <CardHeader title="Webhooks" subtitle="Events pushed to your systems; failed deliveries retry 5 times with back-off" icon={Webhook} />
        <DataTable
          rows={webhooks}
          emptyTitle="No webhooks registered"
          columns={[
            { key: 'url', header: 'Endpoint URL', className: 'font-mono text-xs break-all' },
            { key: 'events', header: 'Events', render: (w) => <div className="flex flex-wrap gap-1">{w.events.map((e) => <Badge key={e} tone="blue">{e}</Badge>)}</div> },
            { key: 'lastDelivery', header: 'Last delivery', render: (w) => relTime(w.lastDelivery) },
            { key: 'lastStatus', header: 'Status', render: (w) => <StatusPill tone={w.lastStatus.startsWith('200') ? 'green' : 'amber'}>{w.lastStatus}</StatusPill> },
          ]}
        />
      </Card>
        <Card>
          <CardHeader title="Why calls failed" subtitle={`${usage.month} · fix the top reason first`} icon={Activity} />
          <CardBody className="space-y-3">
            {usage.errorsByCode.length === 0 && <p className="text-sm text-slate-600">No failed calls this month.</p>}
            {usage.errorsByCode.map((e) => {
              const max = Math.max(...usage.errorsByCode.map((x) => x.count));
              return (
                <div key={e.code}>
                  <div className="flex items-baseline justify-between gap-2 text-xs"><span className="text-slate-700"><b className="font-mono">{e.code}</b> · {e.label}</span><b className="text-slate-900">{e.count}</b></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-primary" style={{ width: `${(e.count / max) * 100}%` }} /></div>
                </div>
              );
            })}
            <a href={`${PUBLIC_ORIGIN}/developers`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary hover:underline">Error codes in the developer portal <ExternalLink className="h-3 w-3" aria-hidden="true" /></a>
          </CardBody>
        </Card>
      </div>

      <DevDocs />

      <Modal open={!!draft} onClose={() => setDraft(null)} title="Request a new API key" footer={<><Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button><Button disabled={!draft?.name || !draft?.scopes.length} onClick={request}>Send for approval</Button></>}>
        {draft && (
          <div className="space-y-4">
            <Alert tone="info">A second administrator of {institution?.short ?? 'your institution'} must approve this request. The secret is shown once, to the approver, when the key is issued.</Alert>
            <Input label="Client name" required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Mobile loan app — inquiry" />
            <Select label="Environment" value={draft.env} onChange={(e) => setDraft({ ...draft, env: e.target.value })} options={['Sandbox', 'Production']} hint="Sandbox uses synthetic borrowers and is never billed." />
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-slate-700">Scopes</legend>
              <Checkbox checked={draft.scopes.includes('submission')} onChange={() => toggleScope('submission')} label="submission" description="POST /v1/batches, GET /v1/batches/{id}" />
              <Checkbox checked={draft.scopes.includes('inquiry')} onChange={() => toggleScope('inquiry')} label="inquiry" description="POST /v1/inquiries, GET /v1/reports/{id}" />
            </fieldset>
            <Input label="Why is this key needed?" value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} placeholder="e.g. new tablet app for field officers" />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!revoking}
        onClose={() => setRevoking(null)}
        title={`Revoke ${revoking?.name ?? ''}?`}
        subtitle={revoking ? `${revoking.clientId} · ${revoking.env}` : undefined}
        confirmLabel="Revoke key"
        confirmIcon={ShieldOff}
        onConfirm={revoke}
      >
        <p>Every request signed with this client's secret is refused from now on (HTTP 401). Systems still using it stop working until you give them a new key.</p>
        <p className="text-xs text-slate-500">The key stays in the list as Revoked and the action is recorded in the audit trail.</p>
      </ConfirmDialog>

      <Modal open={!!secret} onClose={() => setSecret(null)} title={secret?.rotated ? 'Secret rotated' : 'API key issued'} footer={<Button onClick={() => setSecret(null)}>I have stored the secret</Button>}>
        {secret && (
          <div className="space-y-4">
            <Alert tone="warning" title="This secret is shown only once">Store it in your secrets vault now. CIC keeps only a hash; if lost, rotate the key.{secret.rotated && ' The previous secret stays valid for 24 hours.'}</Alert>
            <p className="text-xs text-slate-500">{secret.name}</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 break-all rounded-lg bg-slate-900 p-3 font-mono text-xs text-emerald-200">{secret.value}</code>
              <Button variant="outline" size="icon" icon={Copy} onClick={copy} aria-label="Copy secret" />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
