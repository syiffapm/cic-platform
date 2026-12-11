import { useMemo } from 'react';
import { BellRing, FileStack, Megaphone, MessageSquareWarning } from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartCard, KpiTile } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nContext';
import { achievement } from '@/data/kpiTargets';
import { formatMMK, formatNumber, slaDaysLeft } from '@/lib/format';
import { DQ_TREND } from '../../data/monitoring';
import { CENSUS_VERSIONS } from '../../data/census';
import { INVOICES } from '../../data/institution';
import { API_USAGE, KEY_REQUESTS } from '../../data/integration';
import { DISPUTE_SLA_TREND } from '../../data/performance';
import { REPORTING_24H_TREND } from '../../data/disbursements';
import { useMfi, useTenant } from '../../components/MfiState';
import ApplicationsWidget from '../../components/applications/ApplicationsWidget';
import AttentionPanel, { useAttentionItems } from '../../components/AttentionPanel';
import { AXIS, GRID, SERIES, TOOLTIP } from '../../components/chartTheme';
import { OPEN } from '../../components/disputeUtils';
import { OPEN_STATUSES, decisionSla } from '../../components/applications/appUtils';
import useDisbursements from '../../components/useDisbursements';
import CreditCheckPanel from '../../components/dashboard/CreditCheckPanel';
import ReportingPanel, { reconciled } from '../../components/dashboard/ReportingPanel';
import PerformanceCard, { useTeam } from '../../components/dashboard/PerformanceCard';
import FeedCard, { cardLink } from '../../components/dashboard/FeedCard';
import LiveStrip from '../../components/dashboard/LiveStrip';
import YourDay from '../../components/dashboard/YourDay';
import { IntegrationCard, UsageCard, UsersCard } from '../../components/dashboard/AdminCards';
import { InfoRequestsCard, InstitutionDetailsCard, PortfolioSnapshotCard } from '../../components/dashboard/InstitutionCards';
import { CountUp, DATA_AS_OF_LABEL, PERIOD, WORK_MONTH, daysUntil, relTime } from '../../components/dashboard/live';

const ROLE_PERSONA = { mfi_officer: 'officer', mfi_admin: 'admin', mfi_maker: 'maker', mfi_checker: 'checker', mfi_dispute: 'dispute', mfi_viewer: 'viewer' };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : /(s|ch|sh|x)$/.test(w) ? 'es' : 's'}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const periodLabel = (p) => `${MONTHS[Number(p.slice(5, 7)) - 1]} ${p.slice(0, 4)}`;
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const batchTone = (s) => (s === 'Loaded' ? 'green' : ['Validation failed', 'Rejected by checker'].includes(s) ? 'red' : 'amber');

/** Persona from the role template; custom roles fall back to what the role may do. */
function usePersona() {
  const { user, can } = useTenant();
  if (ROLE_PERSONA[user?.role]) return ROLE_PERSONA[user.role];
  if (can('mfi.users', 'create')) return 'admin';
  if (can('mfi.inquiry', 'create')) return 'officer';
  if (can('mfi.submissions', 'approve')) return 'checker';
  if (can('mfi.submissions', 'create')) return 'maker';
  if (can('mfi.disputes', 'update')) return 'dispute';
  return 'viewer';
}

function DqChart({ short, className }) {
  return (
    <ChartCard className={className} title="Data quality score trend" subtitle={`${short} vs sector average, per monthly batch (%)`} asOf={DATA_AS_OF_LABEL} height={240}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={DQ_TREND} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="period" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis domain={[90, 100]} tick={AXIS} tickLine={false} axisLine={false} />
          <Tooltip {...TOOLTIP} formatter={(v) => `${v}%`} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line type="monotone" dataKey="dq" name={short} stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          <Line type="monotone" dataKey="sector" name="Sector average" stroke={SERIES[1]} strokeWidth={2} strokeDasharray="4 3" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/**
 * Role-based dashboard. Every panel answers one question its role asks ("what do I do next",
 * "am I on target", "what is late"); nothing from other institutions is shown except sector averages.
 */
export default function Dashboard() {
  const persona = usePersona();
  const { user, role, tenant, institution, can } = useTenant();
  const { batches, alerts, apiClients, keyRequests = KEY_REQUESTS, reads } = useMfi();
  const { disputes, loanApplications, kpiTargets, announcementsFor } = useStore();
  const { bi } = useI18n();
  const attention = useAttentionItems();
  const disb = useDisbursements();
  const { team, goal } = useTeam();
  const short = institution?.short ?? 'PGMF';

  const d = useMemo(() => {
    const own = batches.filter((b) => b.tenant === tenant).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
    const current = own.find((b) => b.period === PERIOD.id);
    const prevMonthly = own.find((b) => b.period === '2026-09' && b.status === 'Loaded');
    const awaiting = own.filter((b) => b.status === 'Awaiting approval' && b.uploadedBy !== user.id);
    const myDisputes = disputes.filter((x) => x.mfiId === tenant && OPEN.includes(x.status));
    const openApps = loanApplications.filter((a) => a.mfiId === tenant && OPEN_STATUSES.includes(a.status) && !a.pendingApproval);
    const newAlerts = alerts.filter((a) => a.tenant === tenant && a.status === 'New').sort((a, b) => b.at.localeCompare(a.at));
    const dqNow = DQ_TREND[DQ_TREND.length - 1];
    const dqPrev = DQ_TREND[DQ_TREND.length - 2];
    return {
      own, current, prevMonthly, awaiting, myDisputes, openApps, newAlerts, dqNow, dqPrev,
      dueToday: openApps.filter((a) => decisionSla(a).left <= 0).length,
      disputesLate: myDisputes.filter((x) => slaDaysLeft(x.mfiDueAt) < 0),
      disputesSoon: myDisputes.filter((x) => { const l = slaDaysLeft(x.mfiDueAt); return l >= 0 && l <= 2; }),
      monthly: own.filter((b) => !b.id.includes('-D')),
    };
  }, [batches, tenant, user.id, disputes, loanApplications, alerts]);

  const me = team.find((p) => p.name === user.name);
  const t24 = kpiTargets.find((t) => t.id === 'reporting24h');
  const tSla = kpiTargets.find((t) => t.id === 'disputeSla');
  const tChecks = kpiTargets.find((t) => t.id === 'officerChecks');
  const tCbd = kpiTargets.find((t) => t.id === 'checkedBeforeDecision');
  const cutoffLeft = daysUntil(PERIOD.cutoff);
  const status = d.current?.status ?? 'Not submitted';
  const trend24 = [...(REPORTING_24H_TREND[tenant] ?? []).slice(0, -1), disb.pct];
  const slaTrend = DISPUTE_SLA_TREND[tenant] ?? [];
  const slaNow = slaTrend[slaTrend.length - 1];
  const acceptPct = d.current ? Math.round((d.current.accepted / d.current.received) * 1000) / 10 : null;
  const onTime = d.monthly.filter((b) => b.status === 'Loaded').filter((b) => {
    const [y, m] = b.period.split('-').map(Number);
    const due = new Date(y, m, 7, 23, 59); // 7th of the following month
    return new Date(b.uploadedAt.replace(' ', 'T')) <= due;
  });
  const loadedPeriods = new Set(d.monthly.filter((b) => b.status === 'Loaded').map((b) => b.period)).size;
  const unreadNotices = announcementsFor('mfi').filter((n) => n.mandatory && !reads[`${user.id}:${n.id}`]);
  const keyWaiting = keyRequests.filter((r) => r.tenant === tenant && r.status === 'Pending' && r.requestedById !== user.id).length;
  const invoice = INVOICES.find((i) => i.status === 'Unpaid');

  /* ---------- KPI tiles (only figures the role works with) ---------- */
  const TILE = {
    status: () => ({ label: `Submission — ${PERIOD.label} period`, value: status, meaning: `Cut-off ${PERIOD.cutoffLabel} · ${plural(Math.max(0, cutoffLeft), 'day')} left`, to: can('mfi.submissions', 'read') ? '/mfi/submissions' : undefined }),
    dq: () => ({ label: 'Data quality score', termId: 'dq', value: <CountUp value={institution?.dqScore ?? d.dqNow.dq} decimals={1} suffix="%" />, unit: `sector ${d.dqNow.sector}%`, delta: Math.round((d.dqNow.dq - d.dqPrev.dq) * 10) / 10, deltaLabel: 'pts vs Sep', spark: DQ_TREND.map((x) => x.dq), meaning: `${(d.dqNow.dq - d.dqNow.sector).toFixed(1)} pts above the sector average`, asOf: DATA_AS_OF_LABEL }),
    r24: () => ({ label: 'Disbursements reported within 24 h', termId: 'reporting24h', value: <CountUp value={disb.pct} decimals={1} suffix="%" />, target: `${t24?.target ?? 95}%`, pct: achievement(disb.pct, t24), delta: Math.round((disb.pct - trend24[trend24.length - 2]) * 10) / 10, deltaLabel: 'pts vs Oct', spark: trend24, meaning: disb.pending.length ? `${plural(disb.pending.length, 'loan')} waiting to be reported` : 'Nothing waiting to be reported', to: can('mfi.applications', 'read') ? '/mfi/credit/disbursements' : undefined }),
    disputes: () => ({ label: 'Open disputes', termId: 'disputeSla', value: <CountUp value={d.myDisputes.length} />, direction: 'down', meaning: d.disputesLate.length ? `${d.disputesLate.length} past the response date · answer within 10 working days` : 'All within the response time', to: can('mfi.disputes', 'read') ? '/mfi/disputes' : undefined }),
    myChecks: () => ({ label: 'My credit checks', termId: 'inquiries', value: <CountUp value={me.checks} />, unit: WORK_MONTH.short, target: `${goal}`, pct: achievement(me.checks, tChecks ?? { target: goal, direction: 'up' }), delta: Math.round(((me.checks - me.checksPrev) / me.checksPrev) * 100), deltaLabel: 'vs Oct', spark: me.spark, meaning: me.checks >= goal ? 'Monthly target reached' : `${goal - me.checks} more to reach your target` }),
    myCbd: () => ({ label: 'Applications checked before decision', value: <CountUp value={me.checkedBeforeDecision} suffix="%" />, target: `${tCbd?.target ?? 100}%`, pct: achievement(me.checkedBeforeDecision, tCbd), meaning: 'Every decision should follow a credit check' }),
    decisions: () => ({ label: 'Decisions due', value: <CountUp value={d.openApps.length} />, unit: d.dueToday ? `${d.dueToday} due today` : undefined, direction: 'down', meaning: 'Applications waiting for you · decide within 3 working days', to: '/mfi/credit/applications' }),
    alerts: () => ({ label: 'New alerts on your borrowers', value: <CountUp value={d.newAlerts.length} />, direction: 'down', meaning: `${d.newAlerts.filter((a) => a.severity === 'High').length} high risk · from the nightly check at 02:10`, to: '/mfi/portfolio/alerts' }),
    accept: () => ({ label: `Rows accepted — ${PERIOD.label}`, value: acceptPct == null ? '—' : <CountUp value={acceptPct} decimals={1} suffix="%" />, unit: d.current ? `${formatNumber(d.current.accepted)} of ${formatNumber(d.current.received)}` : undefined, meaning: 'Rows that passed validation in the current batch', to: d.current ? `/mfi/submissions/${d.current.id}` : undefined }),
    rejected: () => ({ label: 'Rows rejected — to fix', value: d.current ? <CountUp value={d.current.rejected} /> : '—', direction: 'down', delta: d.current && d.prevMonthly ? Math.round(((d.current.rejected - d.prevMonthly.rejected) / d.prevMonthly.rejected) * 100) : null, deltaLabel: 'vs Sep batch', meaning: 'Fix in the source system and resubmit, or correct in next month’s file', to: d.current ? `/mfi/submissions/${d.current.id}` : undefined }),
    onTime: () => ({ label: 'Months submitted on time', value: `${onTime.length} of ${loadedPeriods}`, meaning: 'Loaded monthly returns that reached CIC by the 7th', to: '/mfi/reporting/compliance' }),
    waiting: () => ({ label: 'Waiting for your sign-off', value: <CountUp value={d.awaiting.length} />, direction: 'down', meaning: d.awaiting.length ? `Oldest uploaded ${relTime(d.awaiting[d.awaiting.length - 1].uploadedAt)}` : 'Nothing waiting', to: '/mfi/submissions' }),
    recon: () => ({ label: 'Reconciliation', value: `${d.awaiting.filter(reconciled).length} of ${d.awaiting.length}`, unit: 'match', meaning: 'Control totals (rows and outstanding) agree with what CIC counted' }),
    slaDue: () => ({ label: 'Due within 2 days', value: <CountUp value={d.disputesSoon.length} />, direction: 'down', meaning: 'Answer these first', to: '/mfi/disputes' }),
    slaLate: () => ({ label: 'Past the response date', value: <CountUp value={d.disputesLate.length} />, direction: 'down', meaning: d.disputesLate.length ? 'Reply today — CIC may escalate' : 'None late', to: '/mfi/disputes' }),
    slaMet: () => ({ label: 'Answered within 10 working days', termId: 'disputeSla', value: slaNow == null ? '—' : <CountUp value={slaNow} suffix="%" />, target: `${tSla?.target ?? 95}%`, pct: slaNow == null ? null : achievement(slaNow, tSla), delta: slaTrend.length > 1 ? slaNow - slaTrend[slaTrend.length - 2] : null, deltaLabel: 'pts vs Oct', spark: slaTrend, meaning: 'Last 6 months, your institution' }),
  };
  const officerTiles = me ? ['myChecks', 'myCbd', 'decisions', 'alerts'] : ['decisions', 'alerts', 'r24', 'dq'];
  const TILES = {
    officer: officerTiles,
    admin: ['status', 'dq', 'r24', 'disputes'],
    maker: ['dq', 'accept', 'rejected', 'onTime'],
    checker: ['waiting', 'recon', 'dq', 'rejected'],
    dispute: ['disputes', 'slaDue', 'slaLate', 'slaMet'],
    viewer: ['status', 'dq', 'r24', 'disputes'],
  }[persona].filter((k) => !(k === 'r24' && !can('mfi.applications', 'read')) && !(k === 'disputes' && !can('mfi.disputes', 'read')));

  /* ---------- "Your day" ---------- */
  const lines = [];
  const reds = attention.filter((i) => i.badge?.tone === 'red').length;
  if (persona === 'officer') {
    lines.push(d.openApps.length ? { tone: d.dueToday ? 'red' : 'amber', text: `${plural(d.openApps.length, 'application')} need${d.openApps.length === 1 ? 's' : ''} your decision${d.dueToday ? ` — ${d.dueToday} due today` : ''}.`, to: '/mfi/credit/applications' } : { tone: 'green', text: 'No applications waiting for a decision.' });
    if (disb.pending.length) lines.push({ tone: disb.overdue.length ? 'red' : 'amber', text: `${plural(disb.pending.length, 'disbursed loan')} still to report to CIC within 24 hours.`, to: '/mfi/credit/disbursements' });
    if (d.newAlerts.length) lines.push({ tone: 'amber', text: `${plural(d.newAlerts.length, 'new alert')} on your borrowers overnight — ${d.newAlerts[0].type.toLowerCase()} for ${d.newAlerts[0].borrowerName}.`, to: '/mfi/portfolio/alerts' });
    if (me) lines.push({ tone: 'green', text: me.checks >= goal ? `Monthly target reached: ${me.checks} checks. Well done.` : `${me.checks} of ${goal} checks this month — ${goal - me.checks} to go. You are ${me.rank === 1 ? 'top' : `number ${me.rank}`} of ${team.length} at ${short}.` });
  } else if (persona === 'admin') {
    lines.push(attention.length ? { tone: reds ? 'red' : 'amber', text: `${plural(attention.length, 'item')} need${attention.length === 1 ? 's' : ''} you${reds ? `, ${reds} late or due today` : ''}.`, to: '/mfi/tasks' } : { tone: 'green', text: 'Nothing waiting for you right now.' });
    lines.push({ tone: ['Approved', 'Identity resolution', 'Loaded'].includes(status) ? 'green' : 'amber', text: `${PERIOD.label} return: ${status.toLowerCase()} · cut-off ${PERIOD.cutoffLabel} (${plural(Math.max(0, cutoffLeft), 'day')}).` });
    lines.push({ tone: disb.pct >= (t24?.target ?? 95) ? 'green' : 'amber', text: `${disb.pct}% of disbursements reported within 24 hours (target ${t24?.target ?? 95}%)${disb.pending.length ? `; ${disb.pending.length} waiting now` : ''}.`, to: '/mfi/credit/disbursements' });
    if (keyWaiting) lines.push({ tone: 'amber', text: `${plural(keyWaiting, 'API key request')} waiting for your approval.`, to: '/mfi/institution/integration' });
    if (invoice) lines.push({ tone: daysUntil(invoice.due) <= 7 ? 'amber' : 'green', text: `Invoice ${invoice.period} — ${formatMMK(invoice.amount)} due in ${plural(daysUntil(invoice.due), 'day')}.`, to: '/mfi/billing/usage' });
  } else if (persona === 'maker') {
    lines.push({ tone: cutoffLeft <= 3 ? 'red' : cutoffLeft <= 7 ? 'amber' : 'green', text: `${plural(Math.max(0, cutoffLeft), 'day')} to the ${PERIOD.label} cut-off (${PERIOD.cutoffLabel}).` });
    lines.push(d.current ? { tone: batchTone(status), text: `Your ${PERIOD.label} batch is ${status.toLowerCase()}${status === 'Awaiting approval' ? ' — waiting for the data approver' : ''}.`, to: `/mfi/submissions/${d.current.id}` } : { tone: 'amber', text: `No ${PERIOD.label} batch uploaded yet.`, to: '/mfi/submissions' });
    if (d.current?.rejected) lines.push({ tone: 'amber', text: `${formatNumber(d.current.rejected)} rejected rows to fix in the source system.`, to: `/mfi/submissions/${d.current.id}` });
    if (unreadNotices.length) lines.push({ tone: 'amber', text: `${plural(unreadNotices.length, 'mandatory notice')} to acknowledge.`, to: '/mfi/resources/announcements' });
  } else if (persona === 'checker') {
    lines.push(d.awaiting.length ? { tone: 'amber', text: `${plural(d.awaiting.length, 'batch')} waiting for your sign-off.`, to: '/mfi/submissions' } : { tone: 'green', text: 'No batches waiting for sign-off.' });
    const bad = d.awaiting.filter((b) => !reconciled(b)).length;
    lines.push({ tone: bad ? 'red' : 'green', text: bad ? `${plural(bad, 'batch')} with control totals that do not match — send back to the submitter.` : 'All waiting batches reconcile with their control totals.' });
    lines.push({ tone: cutoffLeft <= 3 ? 'red' : 'green', text: `${PERIOD.label} cut-off ${PERIOD.cutoffLabel} — ${plural(Math.max(0, cutoffLeft), 'day')} left.` });
  } else if (persona === 'dispute') {
    lines.push(d.disputesLate.length ? { tone: 'red', text: `${plural(d.disputesLate.length, 'dispute')} past the response date — reply today.`, to: '/mfi/disputes' } : { tone: 'green', text: 'No disputes past the response date.' });
    if (d.disputesSoon.length) lines.push({ tone: 'amber', text: `${plural(d.disputesSoon.length, 'dispute')} due within 2 days.`, to: '/mfi/disputes' });
    lines.push({ tone: 'green', text: `${plural(d.myDisputes.length, 'open dispute')} on your institution’s data in total.` });
  } else {
    lines.push({ tone: batchTone(status), text: `${PERIOD.label} return: ${status.toLowerCase()} · cut-off ${PERIOD.cutoffLabel}.` });
    lines.push({ tone: 'green', text: `Data quality ${institution?.dqScore ?? d.dqNow.dq}% — sector average ${d.dqNow.sector}%.` });
    if (can('mfi.disputes', 'read')) lines.push({ tone: d.disputesLate.length ? 'red' : 'green', text: `${plural(d.myDisputes.length, 'open dispute')}${d.disputesLate.length ? `, ${d.disputesLate.length} late` : ''}.` });
    lines.push({ tone: 'green', text: 'Read-only access: you can view and download, not change.' });
  }

  /* ---------- Feeds ---------- */
  const submissionsFeed = [
    ...d.own.slice(0, 4).map((b) => ({
      id: b.id, kind: 'monthly', label: b.id.includes('-D') ? 'Daily update' : 'Monthly return', at: b.uploadedAt, to: `/mfi/submissions/${b.id}`, cta: 'Open',
      title: b.id.includes('-D') ? `Daily update · ${Number(b.uploadedAt.slice(8, 10))} ${MONTHS[Number(b.uploadedAt.slice(5, 7)) - 1]}` : `${periodLabel(b.period)} return`,
      detail: `${b.id} · ${formatNumber(b.accepted)} of ${formatNumber(b.received)} rows accepted`, status: { tone: batchTone(b.status), text: b.status },
    })),
    ...CENSUS_VERSIONS.filter((c) => c.tenant === tenant).slice(0, 1).map((c) => ({
      id: c.id, kind: 'census', at: c.submittedAt, to: '/mfi/reporting/regulatory/census', cta: 'Open', title: `Census ${c.period} · version ${c.version}`,
      detail: `${c.rows.length} townships · submitted by ${c.submittedBy}`, status: { tone: c.status === 'Accepted' ? 'green' : 'amber', text: c.status },
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const alertsFeed = d.newAlerts.map((a) => ({
    id: a.id, kind: 'alert', label: a.type, at: a.at, to: '/mfi/portfolio/alerts', cta: 'Review', title: a.borrowerName, detail: a.detail,
    status: { tone: a.severity === 'Low' ? 'green' : 'amber', text: `${a.severity} risk` },
  }));

  const noticesFeed = announcementsFor('mfi').filter((n) => !(n.mandatory && !reads[`${user.id}:${n.id}`])).slice(0, 3).map((n) => {
    const unread = !reads[`${user.id}:${n.id}`];
    return { id: n.id, kind: 'notice', label: n.mandatory ? 'Mandatory notice' : n.category ?? 'Notice', at: n.publishedAt, to: '/mfi/resources/announcements', cta: 'Read', title: bi(n.title), status: n.mandatory && unread ? { tone: 'amber', text: 'Acknowledge' } : unread ? null : { tone: 'green', text: 'Read' } };
  });

  const disputesFeed = d.myDisputes.map((x) => {
    const left = slaDaysLeft(x.mfiDueAt);
    return { id: x.id, kind: 'dispute', at: x.filedAt, to: `/mfi/disputes/${x.id}`, cta: 'Respond', title: `${x.id} · ${x.borrowerName}`, detail: `Loan ${x.loanId} · ${x.status} · reply by ${x.mfiDueAt}`, status: left < 0 ? { tone: 'red', text: `${Math.abs(left)} days late` } : { tone: left <= 2 ? 'amber' : 'green', text: `${plural(left, 'day')} left` } };
  });

  /* ---------- Layout ---------- */
  const tiles = (
    <section aria-label="Key figures" className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
      {TILES.map((k) => <KpiTile key={k} {...TILE[k]()} />)}
    </section>
  );
  const subsCard = <FeedCard title="Recent submissions" subtitle="Monthly returns, daily updates and census" icon={FileStack} items={submissionsFeed} limit={4} action={cardLink('/mfi/submissions', 'All batches')} />;
  const strip = {
    officer: [`registry data as of ${DATA_AS_OF_LABEL}`, 'rule set GR-2026.2'],
    admin: [`${apiClients.filter((c) => c.tenant === tenant && c.status === 'Active').length} active API keys`, `${API_USAGE[tenant]?.errorRate ?? 0}% errors`],
    maker: ['submission channel open', `next cut-off ${PERIOD.cutoffLabel}`],
    checker: ['submission channel open', `next cut-off ${PERIOD.cutoffLabel}`],
    dispute: ['dispute inbox synced'],
    viewer: [`data as of ${DATA_AS_OF_LABEL}`],
  }[persona];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{greeting()}, {user.name}</h1>
        <p className="text-sm text-slate-500">{institution?.name} · {role?.name ?? 'Member workspace'} · {WORK_MONTH.label}</p>
        <LiveStrip facts={strip} />
      </header>

      {(persona === 'officer' || persona === 'admin') && can('mfi.inquiry', 'create') && (
        <div className="grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
          <CreditCheckPanel className="xl:col-span-2" />
          <YourDay lines={lines} />
        </div>
      )}
      {(persona === 'maker' || persona === 'checker') && (
        <div className="grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
          <ReportingPanel className="xl:col-span-2" variant={persona} current={d.current} awaiting={d.awaiting} />
          <YourDay lines={lines} />
        </div>
      )}

      {tiles}

      {persona === 'officer' && (
        <>
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start [&>*]:min-w-0">
            <AttentionPanel className="lg:col-span-2" title="What to do next" />
            <div className="space-y-6">
              <PerformanceCard />
              {can('mfi.monitoring', 'read') && <PortfolioSnapshotCard />}
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start [&>*]:min-w-0">
            {can('mfi.applications', 'read') && <div className="lg:col-span-2"><ApplicationsWidget tenant={tenant} /></div>}
            {can('mfi.monitoring', 'read') && <FeedCard title="Alerts on your borrowers" subtitle="Nightly check against every lender in CIC" icon={BellRing} items={alertsFeed} limit={4} empty="No new alerts on your borrowers." action={cardLink('/mfi/portfolio/alerts', 'All alerts')} />}
          </div>
        </>
      )}

      {persona === 'admin' && (
        <>
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start [&>*]:min-w-0">
            <AttentionPanel className="lg:col-span-2" />
            <PerformanceCard team />
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
            {can('mfi.billing', 'read') && <UsageCard />}
            {can('mfi.apiKeys', 'read') && <IntegrationCard />}
            {can('mfi.users', 'read') && <UsersCard className="md:col-span-2 xl:col-span-1" />}
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 xl:items-start [&>*]:min-w-0">
            {can('mfi.monitoring', 'read') && <PortfolioSnapshotCard />}
            <InstitutionDetailsCard />
            {can('mfi.announcements', 'read') && <InfoRequestsCard className="md:col-span-2 xl:col-span-1" />}
          </div>
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start [&>*]:min-w-0">
            <DqChart short={short} className="lg:col-span-2" />
            {can('mfi.submissions', 'read') && subsCard}
          </div>
        </>
      )}

      {(persona === 'maker' || persona === 'checker') && (
        <>
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start [&>*]:min-w-0">
            <AttentionPanel className="lg:col-span-2" title="What to do next" />
            {subsCard}
          </div>
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start [&>*]:min-w-0">
            <DqChart short={short} className="lg:col-span-2" />
            {can('mfi.announcements', 'read') && <FeedCard title="Notices from CIC" subtitle="Latest rules and deadlines · notices to acknowledge are in your to-do list" icon={Megaphone} items={noticesFeed} action={cardLink('/mfi/resources/announcements', 'All notices')} />}
          </div>
        </>
      )}

      {persona === 'dispute' && (
        <div className="grid gap-6 lg:grid-cols-3 lg:items-start [&>*]:min-w-0">
          <FeedCard className="lg:col-span-2" title="Disputes by response date" subtitle="Borrowers who say a record about them is wrong · most urgent first" icon={MessageSquareWarning}
            items={[...disputesFeed].sort((a, b) => slaDaysLeft(d.myDisputes.find((x) => x.id === a.id).mfiDueAt) - slaDaysLeft(d.myDisputes.find((x) => x.id === b.id).mfiDueAt))}
            empty="No open disputes on your data." action={cardLink('/mfi/disputes', 'Dispute inbox')} />
          <YourDay lines={lines} />
        </div>
      )}

      {persona === 'viewer' && (
        <>
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start [&>*]:min-w-0">
            <DqChart short={short} className="lg:col-span-2" />
            <YourDay lines={lines} />
          </div>
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start [&>*]:min-w-0">
            <InstitutionDetailsCard />
            {can('mfi.announcements', 'read') && <InfoRequestsCard />}
            {can('mfi.submissions', 'read') && subsCard}
          </div>
        </>
      )}
    </div>
  );
}
