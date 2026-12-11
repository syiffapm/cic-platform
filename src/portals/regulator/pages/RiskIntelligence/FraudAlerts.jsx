import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldAlert, Search, XCircle } from 'lucide-react';
import { useSession } from '@/context/AuthContext';
import { useStore } from '@/context/StoreContext';
import { Badge, Button, Card, CardBody, CardHeader, DataTable, PageHeader, Select, StatCard, Tabs, useToast } from '@/components/ui';
import { ScopeChip } from '@/portals/government/components/FeatureGuard';
import ConfirmReasonModal from '@/portals/government/components/ConfirmReasonModal';
import { useGovAccess, useRegionScope } from '@/portals/government/lib/access';
import { MfiLink, SeverityBadge, useInstitutionMap } from '../../components/common';
import { FRAUD_RULES, FRAUD_RULESET, fraudRuleById } from '../../data/fraud';
import { useRegulator } from '../../lib/RegulatorStore';
import useCaseActions from '../../lib/useCaseActions';
import { TODAY } from '../../lib/util';

const SEV = { High: 0, Medium: 1, Low: 2 };
const STATUSES = ['New', 'Investigating', 'Dismissed'];

/** Fraud alerts raised by the anti-fraud rule set: queue, triage (investigate → case, dismiss with reason). */
export default function FraudAlerts() {
  const user = useSession('gov');
  const { can } = useGovAccess();
  const { logAudit } = useStore();
  const { filterByMfi } = useRegionScope();
  const reg = useRegulator();
  const alerts = filterByMfi(reg.fraudAlerts ?? []);
  const { openCase } = useCaseActions();
  const insts = useInstitutionMap();
  const navigate = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState('queue');
  const [status, setStatus] = useState('');
  const [sev, setSev] = useState('');
  const [rule, setRule] = useState('');
  const [dismissing, setDismissing] = useState(null);
  const canTriage = can('gov.ews', 'update');
  const canCase = can('gov.cases', 'create');

  const rows = useMemo(() => alerts
    .filter((a) => (!status || a.status === status) && (!sev || a.severity === sev) && (!rule || a.ruleId === rule))
    .map((a) => ({ ...a, rule: fraudRuleById(a.ruleId), mfiName: insts[a.mfiId]?.name, sevRank: SEV[a.severity] ?? 3 }))
    .sort((a, b) => a.sevRank - b.sevRank || b.raisedAt.localeCompare(a.raisedAt)), [alerts, status, sev, rule, insts]);

  const audit = (action, a, extra = {}) => logAudit({ actor: user.name, role: user.role, tenant: 'CBM', action, module: 'Risk & compliance · Fraud alerts', target: a.id, ...extra });

  const investigate = (a) => {
    if (a.caseId) { navigate(`/gov/cases/${a.caseId}`); return; }
    const r = fraudRuleById(a.ruleId);
    const id = openCase({
      title: `${insts[a.mfiId]?.name ?? a.mfiId} — possible fraud: ${r?.name ?? a.ruleId}`, mfiId: a.mfiId, source: 'Fraud alert', sourceRef: a.id,
      severity: a.severity, summary: `${a.summary} (rule ${a.ruleId}, rule set ${FRAUD_RULESET}).`,
    });
    reg.patch('fraudAlerts', a.id, { status: 'Investigating', caseId: id });
    audit('FRAUD_ALERT_INVESTIGATE', a, { outcome: `Case ${id}` });
    toast(`Case ${id} opened from ${a.id}`, 'success');
    navigate(`/gov/cases/${id}`);
  };

  const dismiss = (a, reason) => {
    reg.patch('fraudAlerts', a.id, { status: 'Dismissed', note: reason });
    audit('FRAUD_ALERT_DISMISS', a, { purpose: reason });
    toast(`${a.id} dismissed`, 'info');
  };

  const n = (s) => alerts.filter((a) => a.status === s).length;
  const openAlerts = alerts.filter((a) => a.status !== 'Dismissed');

  const columns = [
    { key: 'id', header: 'Alert', sortable: true, render: (r) => <><p className="font-mono text-xs text-slate-700">{r.id}</p><p className="text-[11px] text-slate-500">{r.raisedAt}</p></> },
    { key: 'sevRank', header: 'Severity', sortable: true, render: (r) => <SeverityBadge severity={r.severity} /> },
    { key: 'ruleId', header: 'Rule', sortable: true, render: (r) => <><p className="font-medium text-slate-900">{r.rule?.name}</p><p className="font-mono text-[11px] text-slate-500">{r.ruleId} · {FRAUD_RULESET}</p></> },
    { key: 'summary', header: 'What was found', render: (r) => <p className="max-w-sm text-xs text-slate-700">{r.summary}</p> },
    { key: 'mfiId', header: 'Lender', render: (r) => <><MfiLink inst={insts[r.mfiId]} id={r.mfiId} /><p className="text-[11px] text-slate-500">{r.township}</p></> },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <><Badge status={r.status === 'New' ? 'Open' : r.status}>{r.status}</Badge>{r.note && <p className="mt-0.5 max-w-[180px] text-[11px] text-slate-500">{r.note}</p>}</> },
    {
      key: 'act', header: <span className="sr-only">Actions</span>,
      render: (r) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          {r.caseId
            ? <Button size="sm" variant="outline" icon={ArrowRight} onClick={() => navigate(`/gov/cases/${r.caseId}`)}>{r.caseId}</Button>
            : canCase && r.status !== 'Dismissed' && <Button size="sm" icon={Search} onClick={() => investigate(r)}>Investigate</Button>}
          {canTriage && r.status === 'New' && <Button size="sm" variant="ghost" icon={XCircle} onClick={() => setDismissing(r)} aria-label={`Dismiss ${r.id}`}>Dismiss</Button>}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Fraud alerts"
        subtitle="Alerts raised by the versioned anti-fraud rule set on live registry data: loan stacking, synthetic identities, unusual credit-check patterns, loans paid out without a credit check and abnormal no-hit rates. Borrower details stay masked; “Investigate” opens a supervisory case."
        actions={<ScopeChip />}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Open alerts" value={openAlerts.length} icon={ShieldAlert} tone="red" definition="Alerts not dismissed (new or under investigation)" asOf={TODAY} />
        <StatCard label="New — awaiting triage" value={n('New')} tone="warm" definition="Alerts nobody has investigated or dismissed yet" asOf={TODAY} />
        <StatCard label="Under investigation" value={n('Investigating')} tone="violet" definition="Alerts linked to a supervisory case" asOf={TODAY} />
        <StatCard label="Active rule set" value={FRAUD_RULESET} tone="navy" definition="Anti-fraud rule version used to raise these alerts; changed in Rules & scoring with maker-checker" asOf={TODAY} />
      </div>
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={[{ id: 'queue', label: 'Alert queue', count: alerts.length }, { id: 'rules', label: 'Rule set', count: FRAUD_RULES.length }]} />
      {tab === 'queue' ? (
        <Card>
          <DataTable
            columns={columns} rows={rows} searchKeys={['id', 'mfiName', 'ruleId', 'township', 'summary']}
            emptyTitle="No fraud alerts match the filters"
            toolbar={(
              <>
                <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={STATUSES} />
                <Select aria-label="Severity" value={sev} onChange={(e) => setSev(e.target.value)} placeholder="All severities" options={['High', 'Medium', 'Low']} />
                <Select aria-label="Rule" value={rule} onChange={(e) => setRule(e.target.value)} placeholder="All rules" options={FRAUD_RULES.map((r) => ({ value: r.id, label: `${r.id} · ${r.name}` }))} />
              </>
            )}
          />
          {!canCase && <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500">Your role can view fraud alerts{canTriage ? ' and dismiss them' : ''}; opening a case needs the Create right on Supervisory cases.</p>}
        </Card>
      ) : (
        <Card>
          <CardHeader title={`Anti-fraud rule set ${FRAUD_RULESET}`} subtitle="Versioned, back-tested and activated with maker-checker in Rules & scoring"
            action={can('adm.rules', 'read') && <Link to="/gov/admin/rules" className="text-xs font-medium text-primary hover:underline">Open Rules & scoring</Link>} />
          <CardBody className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {FRAUD_RULES.map((r) => (
              <div key={r.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900"><span className="font-mono text-xs text-slate-500">{r.id}</span> · {r.name}</p>
                  <SeverityBadge severity={r.severity} />
                </div>
                <p className="mt-1 text-xs text-slate-600">{r.description}</p>
                <p className="mt-2 text-[11px] text-slate-500">{alerts.filter((a) => a.ruleId === r.id && a.status !== 'Dismissed').length} open alerts</p>
              </div>
            ))}
          </CardBody>
        </Card>
      )}
      <ConfirmReasonModal
        open={!!dismissing} title="Dismiss this fraud alert?" subtitle={dismissing ? `${dismissing.id} · ${fraudRuleById(dismissing.ruleId)?.name}` : ''}
        body={<p>The alert leaves the queue. Explain why it is not fraud (for example a confirmed false positive); the reason is kept for rule tuning.</p>}
        confirmLabel="Dismiss alert" reasonLabel="Reason for dismissal"
        onCancel={() => setDismissing(null)} onConfirm={(reason) => { dismiss(dismissing, reason); setDismissing(null); }}
      />
    </div>
  );
}
