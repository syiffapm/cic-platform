import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Inbox, Plus } from 'lucide-react';
import { Badge, Card, CardHeader, DataTable, PageHeader, StatCard, useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { formatDate, formatMMK } from '@/lib/format';
import { useTenant } from '../../components/MfiState';
import { PermButton, ViewOnlyBanner } from '../../components/access';
import { downloadFile, toCsv } from '../../components/download';
import CaptureApplicationModal from '../../components/applications/CaptureApplicationModal';
import FilterChips from '../../components/FilterChips';
import { DECISION_SLA_DAYS, OPEN_STATUSES, consentState, decisionSla, isoDate, statusTone } from '../../components/applications/appUtils';

const TABS = ['Open', 'Submitted', 'Credit Check', 'Awaiting 2nd Approver', 'Approved', 'Rejected', 'Disbursed', 'Withdrawn', 'All'];
const STATUS_OF_TAB = { 'Credit Check': 'Credit check' };

/** Plain-text decision deadline against the service standard. */
function DecisionDue({ app }) {
  if (!OPEN_STATUSES.includes(app.status)) return <span className="text-slate-500">Decided</span>;
  const { left } = decisionSla(app);
  const days = (n) => `${n} working day${n === 1 ? '' : 's'}`;
  if (left < 0) return <span className="text-red-700">Overdue {days(-left)}</span>;
  if (left === 0) return <span className="text-red-700">Due today</span>;
  return <span className={left <= 1 ? 'text-amber-700' : 'text-slate-700'}>Due in {days(left)}</span>;
}

/** Open applications first, overdue first, then due soonest; decided ones after, newest first. */
function byUrgency(a, b) {
  const oa = OPEN_STATUSES.includes(a.status); const ob = OPEN_STATUSES.includes(b.status);
  if (oa !== ob) return oa ? -1 : 1;
  if (oa) return (decisionSla(a).left - decisionSla(b).left) || a.submittedAt.localeCompare(b.submittedAt);
  return b.submittedAt.localeCompare(a.submittedAt);
}

/** Inbox of online and branch-captured loan applications addressed to this institution. */
export default function ApplicationInbox() {
  const { user, tenant } = useTenant();
  const { loanApplications, logAudit } = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState('Open');
  const [capturing, setCapturing] = useState(false);

  // Tenant filter comes from the session, never from the URL.
  const own = useMemo(() => loanApplications.filter((a) => a.mfiId === tenant).sort(byUrgency), [loanApplications, tenant]);
  const inTabOf = (t) => {
    if (t === 'All') return own;
    if (t === 'Open') return own.filter((a) => OPEN_STATUSES.includes(a.status));
    if (t === 'Awaiting 2nd Approver') return own.filter((a) => a.pendingApproval);
    return own.filter((a) => a.status === (STATUS_OF_TAB[t] ?? t));
  };
  const countOf = (t) => inTabOf(t).length;
  const rows = inTabOf(tab);

  const today = isoDate();
  const month = today.slice(0, 7);
  const decided = own.filter((a) => a.decision?.at?.startsWith(month) && ['Approved', 'Rejected'].includes(a.decision.outcome));
  const approved = decided.filter((a) => a.decision.outcome === 'Approved').length;
  const disbursedAmt = own.filter((a) => a.status === 'Disbursed').reduce((s, a) => s + (a.decision?.approvedAmount ?? a.amount), 0);

  const exportCsv = () => {
    downloadFile(`loan-applications-${tenant}-${today}.csv`, toCsv(rows.map((a) => ({ ...a, name: a.applicant.name, township: a.applicant.township, consentState: consentState(a).label })), [
      { key: 'id', header: 'Application' }, { key: 'submittedAt', header: 'Submitted' }, { key: 'name', header: 'Applicant' }, { key: 'township', header: 'Township' },
      { key: 'product', header: 'Product' }, { key: 'amount', header: 'Amount (MMK)' }, { key: 'tenor', header: 'Tenor' }, { key: 'channel', header: 'Channel' },
      { key: 'consentState', header: 'Consent' }, { key: 'status', header: 'Status' },
    ]));
    logAudit({ actor: user.name, role: user.role, tenant, action: 'APPLICATIONS_EXPORT', module: 'Loan applications', target: `${rows.length} applications`, outcome: 'Success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Credit & Lending"
        title="Loan Applications"
        subtitle="Review applications, credit checks, approval decisions and disbursement status."
        actions={(
          <>
            <PermButton feature="mfi.applications" action="export" what="export applications" variant="outline" icon={Download} onClick={exportCsv} disabled={!rows.length}>Export Summary</PermButton>
            <PermButton feature="mfi.submissions" action="create" what="submit data reports" icon={Plus} to="/mfi/submissions">Submit Report</PermButton>
          </>
        )}
      />
      <ViewOnlyBanner feature="mfi.applications" />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="New today" value={own.filter((a) => a.submittedAt.startsWith(today)).length} note={`As of ${formatDate(today)}`} definition="Applications received since 00:00 today, all channels." />
        <StatCard label="Awaiting decision" value={countOf('Open')} note="Open applications" definition={`Submitted or in credit check. Service standard: decision within ${DECISION_SLA_DAYS} working days of submission.`} />
        <StatCard label="Approval rate this month" value={decided.length ? `${Math.round((approved / decided.length) * 100)}%` : '—'} note={decided.length ? `${decided.length} decision${decided.length === 1 ? '' : 's'} this month` : 'No decisions yet this month'} definition="Approved ÷ (approved + declined) for decisions made this calendar month." />
        <StatCard label="Disbursed via applications" value={formatMMK(disbursedAmt, { compact: true })} note="Loans disbursed from this inbox" definition="Total principal disbursed on loans that originated as an application in this inbox." />
      </div>

      <Card>
        <CardHeader title="Application Workflow" subtitle="Applications submitted to your institution, with consent for a credit check." />
        <div className="px-5 pb-1">
          <FilterChips label="Filter by application status" value={tab} onChange={setTab} options={TABS.map((t) => ({ id: t, label: t, count: countOf(t) }))} />
        </div>
        <DataTable
          rows={rows.map((a) => ({ ...a, applicantName: a.applicant.name }))}
          searchKeys={['id', 'applicantName', 'product', 'channel']}
          searchPlaceholder="Search application or applicant"
          onRowClick={(a) => navigate(`/mfi/applications/${a.id}`)}
          emptyTitle={`No ${tab === 'All' ? '' : tab.toLowerCase()} applications`}
          toolbar={<PermButton feature="mfi.applications" action="create" what="capture applications" variant="outline" icon={Plus} onClick={() => setCapturing(true)}>Capture application</PermButton>}
          columns={[
            { key: 'id', header: 'Application', sortable: true, render: (a) => <span className="font-mono text-xs font-semibold text-slate-800">{a.id}</span> },
            { key: 'applicantName', header: 'Applicant', sortable: true },
            { key: 'amount', header: 'Requested', sortable: true, render: (a) => formatMMK(a.amount) },
            { key: 'channel', header: 'Channel', render: (a) => (a.channel.startsWith('Borrower') ? 'Borrower Portal' : 'Branch') },
            { key: 'consent', header: 'Consent', render: (a) => consentState(a).label },
            { key: 'status', header: 'Status', render: (a) => <Badge tone={OPEN_STATUSES.includes(a.status) ? 'amber' : statusTone(a.status)}>{a.pendingApproval ? 'Awaiting 2nd approver' : OPEN_STATUSES.includes(a.status) ? 'Open' : a.status}</Badge> },
            { key: 'sla', header: 'Decision due', render: (a) => <DecisionDue app={a} /> },
          ]}
        />
      </Card>
      <CaptureApplicationModal
        open={capturing}
        onClose={() => setCapturing(false)}
        onCaptured={(app) => { setCapturing(false); toast(`Application ${app.id} captured for ${app.applicant.name}`, 'success'); navigate(`/mfi/applications/${app.id}`); }}
      />
      {own.length === 0 && <p className="flex items-center gap-2 text-xs text-slate-500"><Inbox className="h-4 w-4" aria-hidden="true" /> New applications appear here as soon as they are submitted.</p>}
    </div>
  );
}
