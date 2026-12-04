import { useMemo, useState } from 'react';
import { PUBLIC_ORIGIN } from '@/config/access';
import { Link } from 'react-router-dom';
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Ban, BookOpen, ExternalLink, FileJson, Gauge, KeyRound, Plug, Plus, RefreshCw, ScrollText, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import clsx from 'clsx';
import { Alert, Badge, Button, Card, CardBody, CardHeader, DataTable, Input, MakerCheckerBanner, Modal, PageHeader, Select, StatCard, Tabs, Textarea, useToast } from '@/components/ui';
import ChartCard from '@/portals/government/components/ChartCard';
import { roleName } from '@/data/roles';
import { formatNumber, slaDaysLeft } from '@/lib/format';
import { useInitialParam } from '@/portals/government/components/FocusBanner';
import PendingApprovals from '../../components/PendingApprovals';
import { useAdminCollection } from '../../context/AdminStore';
import { useAdmin } from '../../lib/useAdmin';
import { today } from '../../lib/time';
import { API_CLIENTS_EXT, CALL_LOG, ENDPOINTS, TRAFFIC } from '../../data/apiManagement';
import { C, axis, axisLabel, legend, tooltip } from '@/portals/regulator/lib/chart';

const TABS = [
  { id: 'clients', label: 'API clients & keys' },
  { id: 'traffic', label: 'Traffic & errors' },
  { id: 'log', label: 'Call log' },
  { id: 'endpoints', label: 'Endpoints & docs' },
];
const METHOD_TONE = { GET: 'teal', POST: 'navy' };
const BASE_URL = { production: 'https://api.cic.gov.mm', sandbox: 'https://sandbox.api.cic.gov.mm' };
const AS_OF = '30 Nov 2026';

/** GOV-7 API management: clients, keys (maker-checker), quotas, traffic, call log and developer docs. */
export default function ApiManagement() {
  const { user, role, store, can, readOnly, audit, requestApproval } = useAdmin('adm.system');
  const toast = useToast();
  const [clients] = useAdminCollection('apiClientsV2', API_CLIENTS_EXT);
  const [env, setEnv] = useState('production');
  const [tab, setTab] = useState(useInitialParam('tab', TABS.map((t) => t.id), 'clients'));
  const [action, setAction] = useState(null); // { kind: 'issue'|'rotate'|'revoke'|'quota', client? }
  const checkerRole = role === 'adm_super' ? 'adm_security' : 'adm_super';
  const canChange = !readOnly && can('update');

  const inEnv = clients.filter((c) => c.env === env);
  const traffic = useMemo(() => TRAFFIC(env), [env]);
  const lastDay = traffic[traffic.length - 1];
  const callsToday = inEnv.reduce((s, c) => s + (c.usedToday ?? 0), 0);
  const pending = (id) => store.approvals.some((a) => a.status === 'Pending' && a.payload?.clientId === id);

  const submit = (kind, client, form) => {
    let a;
    if (kind === 'issue') {
      const id = `cli_${form.mfi.toLowerCase().replace(/[^a-z0-9]/g, '')}_${env === 'sandbox' ? 'sbx' : 'prod'}`;
      const item = { id, mfi: form.mfi, scopes: form.scopes, certExpiry: '2027-12-31', keyRotated: today(), status: 'Active', env, quotaDay: Number(form.quotaDay), ratePerMin: Number(form.ratePerMin), usedToday: 0, errorRate: 0, keyPrefix: `cic_${env === 'sandbox' ? 'test' : 'live'}_${Math.random().toString(36).slice(2, 6)}` };
      a = requestApproval({ type: 'API client issue', summary: `Issue ${env} API key for ${form.mfi} (${id})`, checkerRole, payload: { clientId: id, reason: form.reason, diff: [{ field: 'Client', from: '—', to: id }, { field: 'Scopes', from: '—', to: form.scopes }, { field: 'Quota / day', from: '—', to: form.quotaDay }], effect: { target: 'admin', collection: 'apiClientsV2', op: 'add', item } } });
    } else if (kind === 'rotate') {
      a = requestApproval({ type: 'API key rotation', summary: `Rotate API key for ${client.id} (${client.mfi})`, checkerRole, payload: { clientId: client.id, reason: form.reason, diff: [{ field: 'Key rotated', from: client.keyRotated, to: today() }], effect: { target: 'admin', collection: 'apiClientsV2', op: 'patch', id: client.id, changes: { keyRotated: today() } } } });
    } else if (kind === 'revoke') {
      a = requestApproval({ type: 'API key revocation', summary: `Revoke API key for ${client.id} (${client.mfi})`, checkerRole, payload: { clientId: client.id, reason: form.reason, diff: [{ field: 'Status', from: client.status, to: 'Revoked' }], effect: { target: 'admin', collection: 'apiClientsV2', op: 'patch', id: client.id, changes: { status: 'Revoked', quotaDay: 0, ratePerMin: 0 } } } });
    } else {
      a = requestApproval({ type: 'API quota change', summary: `Change quota for ${client.id}: ${formatNumber(Number(form.quotaDay))}/day, ${form.ratePerMin}/min`, checkerRole, payload: { clientId: client.id, reason: form.reason, diff: [{ field: 'Quota / day', from: String(client.quotaDay), to: String(form.quotaDay) }, { field: 'Rate limit / min', from: String(client.ratePerMin), to: String(form.ratePerMin) }], effect: { target: 'admin', collection: 'apiClientsV2', op: 'patch', id: client.id, changes: { quotaDay: Number(form.quotaDay), ratePerMin: Number(form.ratePerMin) } } } });
    }
    toast(`${a.id} submitted — applies after ${roleName(checkerRole)} approval`, 'success');
    setAction(null);
  };

  const clientCols = [
    { key: 'id', header: 'Client', sortable: true, render: (c) => <span><span className="block font-mono text-xs font-medium text-slate-800">{c.id}</span><span className="font-mono text-[11px] text-slate-500">{c.keyPrefix}••••</span></span> },
    { key: 'mfi', header: 'Institution', sortable: true },
    { key: 'scopes', header: 'Scopes', render: (c) => <span className="block max-w-[11rem] font-mono text-[11px] text-slate-600">{c.scopes}</span> },
    {
      key: 'usedToday', header: 'Quota used today', sortable: true, render: (c) => {
        const p = c.quotaDay ? Math.round((c.usedToday / c.quotaDay) * 100) : 0;
        return (
          <div className="w-36">
            <div className="flex justify-between text-[11px]"><span className="tabular-nums text-slate-700">{formatNumber(c.usedToday)} / {formatNumber(c.quotaDay)}</span><span className="font-semibold">{p}%</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className={clsx('h-1.5 rounded-full', p >= 90 ? 'bg-red-500' : p >= 75 ? 'bg-amber-500' : 'bg-teal-500')} style={{ width: `${Math.min(100, p)}%` }} /></div>
          </div>
        );
      },
    },
    { key: 'ratePerMin', header: 'Rate limit', sortable: true, render: (c) => <span className="whitespace-nowrap text-xs">{c.ratePerMin} / min</span> },
    { key: 'errorRate', header: 'Errors', sortable: true, render: (c) => <span className={clsx('text-xs font-semibold tabular-nums', c.errorRate >= 3 ? 'text-red-700' : 'text-slate-700')}>{c.errorRate}%</span> },
    {
      key: 'keyRotated', header: 'Key rotated', sortable: true, render: (c) => {
        const age = -slaDaysLeft(c.keyRotated);
        return <span className="flex items-center gap-1.5 whitespace-nowrap text-xs">{c.keyRotated}{c.status === 'Active' && age > 180 && <Badge tone="amber">&gt; 180 d</Badge>}</span>;
      },
    },
    { key: 'status', header: 'Status', render: (c) => <span className="flex flex-wrap gap-1"><Badge status={c.status} />{pending(c.id) && <Badge tone="violet">Pending checker</Badge>}</span> },
    {
      key: 'act', header: <span className="sr-only">Actions</span>, render: (c) => {
        const off = !canChange || c.status !== 'Active' || pending(c.id);
        return (
          <span className="flex justify-end gap-1">
            {[['quota', SlidersHorizontal, 'Change quota'], ['rotate', RefreshCw, 'Rotate key'], ['revoke', Ban, 'Revoke key']].map(([kind, Icon, label]) => (
              <button key={kind} type="button" disabled={off} title={label} aria-label={`${label} for ${c.id}`} onClick={() => setAction({ kind, client: c })}
                className={clsx('rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30', kind === 'revoke' ? 'hover:text-red-700' : 'hover:text-primary')}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </button>
            ))}
          </span>
        );
      },
    },
  ];

  const logRows = CALL_LOG.filter((r) => r.env === env);
  const logCols = [
    { key: 'at', header: 'Time', sortable: true, render: (r) => <span className="whitespace-nowrap font-mono text-[11px]">{r.at.slice(11)}</span> },
    { key: 'id', header: 'Request ID', render: (r) => <span className="font-mono text-[11px]">{r.id}</span> },
    { key: 'mfi', header: 'Client', sortable: true, render: (r) => <span className="text-xs">{r.mfi} <span className="font-mono text-[11px] text-slate-500">{r.clientId}</span></span> },
    { key: 'path', header: 'Endpoint', render: (r) => <span className="whitespace-nowrap font-mono text-[11px]"><Badge tone={METHOD_TONE[r.method]}>{r.method}</Badge> {r.path}</span> },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <Badge tone={r.status < 300 ? 'green' : r.status === 429 || r.status === 422 ? 'amber' : 'red'}>{r.status}</Badge> },
    { key: 'latency', header: 'Latency', sortable: true, render: (r) => <span className="text-xs tabular-nums">{formatNumber(r.latency)} ms</span> },
    { key: 'audit', header: <span className="sr-only">Audit trail</span>, render: (r) => <Link to={`/gov/admin/audit?q=${encodeURIComponent(r.clientId)}`} onClick={() => audit('API_CALL_TRACE_VIEWED', r.id)} className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-primary hover:underline"><ScrollText className="h-3.5 w-3.5" aria-hidden="true" /> Audit trail</Link> },
  ];

  return (
    <div>
      <PageHeader
        title="API management"
        subtitle="System links between institutions and CIC: who may connect, with which keys, how much they may call, and how the service is performing."
        actions={(
          <>
            <div role="group" aria-label="Environment" className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
              {[['sandbox', 'Sandbox'], ['production', 'Production']].map(([id, label]) => (
                <button key={id} type="button" aria-pressed={env === id} onClick={() => setEnv(id)}
                  className={clsx('rounded-md px-3 py-1 font-medium', env === id ? (id === 'production' ? 'bg-primary text-white' : 'bg-amber-500 text-slate-900') : 'text-slate-600 hover:bg-slate-100')}>{label}</button>
              ))}
            </div>
            <Button icon={Plus} disabled={!canChange} onClick={() => setAction({ kind: 'issue' })}>Issue new key</Button>
          </>
        )}
      />

      {env === 'sandbox' && <Alert tone="warning" title="Sandbox environment" className="mb-6">Test data only. Sandbox keys start with <span className="font-mono">cic_test_</span> and cannot reach the live registry. Base URL {BASE_URL.sandbox}</Alert>}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Active clients" value={inEnv.filter((c) => c.status === 'Active').length} icon={Plug} tone="navy" definition={`API clients allowed to connect in ${env}`} asOf={AS_OF} />
        <StatCard label="Calls today" value={formatNumber(callsToday)} icon={Gauge} tone="teal" definition="Requests received today from all clients in this environment" asOf={AS_OF} />
        <StatCard label="Error rate (yesterday)" value={`${lastDay.errorRate}%`} icon={ShieldCheck} tone={lastDay.errorRate > 2 ? 'red' : 'green'} definition="Requests that returned an error (4xx or 5xx) ÷ all requests" asOf={AS_OF} />
        <StatCard label="Keys older than 180 days" value={inEnv.filter((c) => c.status === 'Active' && -slaDaysLeft(c.keyRotated) > 180).length} icon={KeyRound} tone="warm" definition="Policy: rotate every API key at least every 180 days" asOf={AS_OF} />
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} className="mb-6" />

      {tab === 'clients' && (
        <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1fr)_360px]">
          <Card>
            <CardHeader icon={KeyRound} title="API clients per institution" subtitle={`Issuing, rotating and revoking keys or changing quotas needs approval by ${roleName(checkerRole)}`} />
            <DataTable columns={clientCols} rows={inEnv} pageSize={10} searchKeys={['id', 'mfi', 'scopes']} searchPlaceholder="Search client or institution…" />
          </Card>
          <PendingApprovals moduleLabel="System & jobs" title="API change requests" />
        </div>
      )}

      {tab === 'traffic' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <ChartCard className="xl:col-span-2" title="Call volume and error rate" subtitle={`Requests per day (bars) and share returning an error (line), ${env}`} asOf={AS_OF} source="API gateway" height={300}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={traffic} margin={{ top: 8, right: 8, left: 8, bottom: 16 }}>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="day" {...axis} interval={1} label={axisLabel('Day')} />
                <YAxis yAxisId="c" {...axis} width={52} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)} label={axisLabel('Calls', true)} />
                <YAxis yAxisId="e" orientation="right" {...axis} width={40} domain={[0, (m) => Math.max(5, Math.ceil(m + 1))]} tickFormatter={(v) => `${v}%`} />
                <Tooltip {...tooltip} formatter={(v, n) => (n === 'Error rate' ? [`${v}%`, n] : [formatNumber(v), n])} />
                <Legend {...legend} verticalAlign="top" height={28} />
                <Bar yAxisId="c" dataKey="calls" name="Calls" fill={C.navy} radius={[4, 4, 0, 0]} maxBarSize={26} />
                <Line yAxisId="e" dataKey="errorRate" name="Error rate" stroke={C.red} strokeWidth={2} dot={{ r: 2.5, fill: C.red }} />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartCard>
          <Card>
            <CardHeader title="Errors by type (yesterday)" subtitle="What institutions need to fix" />
            <CardBody className="space-y-3 text-sm">
              {[['422 Validation failed', 'Missing purpose code or consent reference', 46], ['429 Rate limit reached', 'Client called faster than its limit', 27], ['401 Key invalid', 'Expired or revoked key used', 15], ['504 Timeout', 'Upstream slow; request retried, not billed', 12]].map(([t, d, p]) => (
                <div key={t}>
                  <div className="flex justify-between text-xs"><span className="font-medium text-slate-800">{t}</span><span className="font-semibold tabular-nums">{p}%</span></div>
                  <p className="text-[11px] text-slate-500">{d}</p>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-red-400" style={{ width: `${p}%` }} /></div>
                </div>
              ))}
              {env === 'production' && <Alert tone="info">Error spike on 25 Nov: gateway timeouts during the API outage (incident INC-2026-112). Retried calls were not billed.</Alert>}
            </CardBody>
          </Card>
        </div>
      )}

      {tab === 'log' && (
        <Card>
          <CardHeader icon={ScrollText} title="Call log" subtitle="Most recent requests. Borrower identifiers are tokenised; open the audit trail for who did what." />
          <DataTable columns={logCols} rows={logRows} pageSize={15} dense searchKeys={['id', 'mfi', 'clientId', 'path', 'status']} searchPlaceholder="Search request ID, client, endpoint or status…" />
        </Card>
      )}

      {tab === 'endpoints' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader icon={Plug} title="Endpoints" subtitle={`Base URL ${BASE_URL[env]}`} />
            <ul className="divide-y divide-slate-100">
              {ENDPOINTS.map((e) => (
                <li key={e.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-mono text-sm text-slate-900"><Badge tone={METHOD_TONE[e.method]}>{e.method}</Badge>{e.path}</p>
                    <p className="mt-1 text-xs text-slate-600">{e.summary}</p>
                  </div>
                  <div className="shrink-0 text-[11px] text-slate-500 sm:text-right"><p>Scope <span className="font-mono text-slate-700">{e.scope}</span></p><p>Limit {e.rate}</p></div>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader icon={BookOpen} title="Developer resources" subtitle="Shared with institutions' IT teams" />
            <CardBody className="space-y-3 text-sm">
              <a href={`${PUBLIC_ORIGIN}/developers`} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:border-primary-200 hover:bg-primary-50">
                <span className="flex items-center gap-2 font-medium text-slate-800"><BookOpen className="h-4 w-4 text-primary" aria-hidden="true" /> Public developer page</span><ExternalLink className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </a>
              <a href={`${PUBLIC_ORIGIN}/api/openapi.json`} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:border-primary-200 hover:bg-primary-50">
                <span className="flex items-center gap-2 font-medium text-slate-800"><FileJson className="h-4 w-4 text-primary" aria-hidden="true" /> OpenAPI specification</span><ExternalLink className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </a>
              <p className="text-xs text-slate-500">Institutions test in the sandbox first; a production key is issued only after a successful sandbox test and CIC approval.</p>
            </CardBody>
          </Card>
        </div>
      )}

      <ActionModal action={action} env={env} user={user} checker={roleName(checkerRole)} onClose={() => setAction(null)} onSubmit={submit} existing={clients} />
    </div>
  );
}

const TITLES = { issue: 'Issue new API key', rotate: 'Rotate API key', revoke: 'Revoke API key', quota: 'Change quota & rate limit' };
const INSTITUTIONS = ['PGMF', 'AMM', 'VFM', 'MAHA', 'SMF', 'AHTWIN', 'SHCF', 'MCM', 'TRF', 'YWEF'];

function ActionModal({ action, env, user, checker, onClose, onSubmit, existing }) {
  const [form, setForm] = useState({});
  const kind = action?.kind;
  const c = action?.client;
  const key = `${kind}-${c?.id ?? ''}`;
  const [lastKey, setLastKey] = useState('');
  if (action && key !== lastKey) {
    setLastKey(key);
    setForm({ reason: '', mfi: INSTITUTIONS.find((m) => !existing.some((x) => x.mfi === m && x.env === env)) ?? 'SMF', scopes: 'inquiry:basic submission:write', quotaDay: c?.quotaDay ?? (env === 'sandbox' ? 1000 : 5000), ratePerMin: c?.ratePerMin ?? (env === 'sandbox' ? 10 : 30) });
  }
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const valid = form.reason?.trim() && (kind !== 'quota' && kind !== 'issue' ? true : Number(form.quotaDay) > 0 && Number(form.ratePerMin) > 0);
  return (
    <Modal
      open={!!action}
      onClose={onClose}
      title={TITLES[kind] ?? ''}
      subtitle={c ? `${c.id} · ${c.mfi}` : `${env === 'sandbox' ? 'Sandbox' : 'Production'} environment`}
      footer={(
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant={kind === 'revoke' ? 'danger' : 'primary'} disabled={!valid} onClick={() => onSubmit(kind, c, form)}>Submit for approval</Button>
        </>
      )}
    >
      {action && (
        <div className="space-y-4">
          {kind === 'issue' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select label="Institution" value={form.mfi} onChange={set('mfi')} options={INSTITUTIONS} />
              <Select label="Scopes" value={form.scopes} onChange={set('scopes')} options={['inquiry:basic submission:write', 'inquiry:full submission:write', 'submission:write', 'inquiry:basic']} />
            </div>
          )}
          {(kind === 'issue' || kind === 'quota') && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Quota (calls per day)" type="number" min={1} required value={form.quotaDay} onChange={set('quotaDay')} />
              <Input label="Rate limit (calls per minute)" type="number" min={1} required value={form.ratePerMin} onChange={set('ratePerMin')} />
            </div>
          )}
          {kind === 'rotate' && <p className="text-sm text-slate-600">A new key is issued after approval. The old key keeps working for 24 hours so the institution can switch without downtime.</p>}
          {kind === 'revoke' && <Alert tone="danger">The institution loses API access immediately after approval. Use this for a compromised key or a suspended licence.</Alert>}
          <Textarea label="Reason for change" required rows={2} value={form.reason ?? ''} onChange={set('reason')} placeholder="e.g. Annual key rotation; quota increase requested by the institution" />
          <MakerCheckerBanner maker={user?.name} checker={checker} note="The change applies only after a second person approves it. Both steps are recorded in the audit log." />
        </div>
      )}
    </Modal>
  );
}
