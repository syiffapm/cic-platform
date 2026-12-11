import { Link } from 'react-router-dom';
import { ArrowRight, Bot, ClipboardSignature, FileCheck2, FolderKanban, Gavel, Megaphone, Scale, UserCheck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatNumber } from '@/lib/format';
import { OPEN_STATUSES } from '@/lib/reportRequests';
import { Card, CardHeader } from '@/components/ui';
import { CITIZEN_AS_OF, CITIZEN_OPS } from '@/portals/admin/data/citizens';
import { useGovAccess } from '@/portals/government/lib/access';
import { useSupervisionRecords } from '@/portals/government/lib/workQueues';

/** Money-advisor conversations in the Borrower portal, last 30 days (aggregate). */
const ADVISOR_SESSIONS_30D = 7_779;

function Row({ icon: Icon, label, value, note, to }) {
  const body = (
    <>
      <span className="rounded-lg bg-primary-50 p-2 text-primary"><Icon className="h-4 w-4" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        {note && <span className="block text-[11px] text-slate-500">{note}</span>}
      </span>
      <span className="text-xl font-bold tabular-nums text-slate-900">{value}</span>
      {to && <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />}
    </>
  );
  return to
    ? <li><Link to={to} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">{body}</Link></li>
    : <li className="flex items-center gap-3 px-5 py-3">{body}</li>;
}

/**
 * Government attention: decisions waiting for the Governor / Director (licences, case decisions,
 * public releases). Shows only what the role itself decides — not the officers' working queues.
 */
export function GovernmentAttention() {
  const { can, user } = useGovAccess();
  const { licenceApplications = [], approvals = [], announcements = [] } = useStore();
  const { cases, statReleases } = useSupervisionRecords();
  const rows = [];
  if (can('gov.institutions', 'approve')) {
    const lic = licenceApplications.filter((a) => a.status === 'Recommended' && a.recommendation?.by !== user?.name);
    rows.push({ icon: ClipboardSignature, label: 'New licence decisions', value: lic.length, note: lic[0] ? `Oldest: ${lic[0].institution?.name}` : 'No application waiting', to: lic.length === 1 ? `/gov/licensing/${lic[0].id}` : '/gov/licensing?status=Recommended' });
    const changes = approvals.filter((a) => a.type === 'Licence status' && a.status === 'Pending' && a.maker !== user?.name).length;
    rows.push({ icon: Gavel, label: 'Licence status changes', value: changes, note: 'Suspensions, revocations and reinstatements', to: '/gov/mfi' });
  }
  if (can('gov.cases', 'approve')) {
    const dec = cases.filter((c) => c.decision?.status === 'Pending approval' && c.decision.proposedById !== user?.id);
    rows.push({ icon: FolderKanban, label: 'Supervisory case decisions', value: dec.length, note: 'Sanctions proposed by supervisors', to: dec.length === 1 ? `/gov/cases/${dec[0].id}` : '/gov/cases' });
  }
  if (can('gov.publicationApproval', 'approve')) {
    const pub = announcements.filter((a) => a.status === 'In review').length + statReleases.filter((s) => s.status === 'In review').length;
    rows.push({ icon: Megaphone, label: 'Publications to release', value: pub, note: 'Notices and statistics waiting for sign-off', to: '/gov/publication-approval' });
  }
  if (!rows.length) return null;
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <Card>
      <CardHeader icon={Gavel} title="Government attention" subtitle={total ? `${total} item${total > 1 ? 's' : ''} waiting for your decision` : 'Nothing waiting for your decision'} />
      <ul className="divide-y divide-slate-100">{rows.map((r) => <Row key={r.label} {...r} />)}</ul>
    </Card>
  );
}

/** Citizen & sector activity: self-service use of the registry by the public (aggregates only). */
export function CitizenActivity() {
  const { can } = useGovAccess();
  const { accounts = [], reportRequests = [], disputes = [] } = useStore();
  const openReq = reportRequests.filter((r) => OPEN_STATUSES.includes(r.status)).length;
  const openDisputes = disputes.filter((d) => !['Resolved', 'Closed', 'Rejected'].includes(d.status)).length;
  const rows = [
    { icon: UserCheck, label: 'Self-service accounts', value: formatNumber(CITIZEN_OPS.totalAccounts + Math.max(0, accounts.length - 2)), note: `+${formatNumber(CITIZEN_OPS.newThisWeek)} this week · as of ${CITIZEN_AS_OF}`, to: '/gov/identity-verification' },
    { icon: FileCheck2, label: 'Personal credit report requests', value: formatNumber(reportRequests.length), note: `${openReq} open now`, to: can('adm.reportRequests', 'read') ? '/gov/admin/report-requests' : undefined },
    { icon: Scale, label: 'Borrower disputes open', value: openDisputes, note: 'Filed by citizens about their credit data', to: can('gov.disputes', 'read') ? '/gov/disputes' : undefined },
    { icon: Bot, label: 'Money advisor sessions (30 days)', value: formatNumber(ADVISOR_SESSIONS_30D), note: 'Repayment planning and complaint guidance in the Borrower portal' },
  ];
  return (
    <Card>
      <CardHeader icon={UserCheck} title="Citizen & sector activity" subtitle="How citizens use the registry themselves — counts only" />
      <ul className="divide-y divide-slate-100">{rows.map((r) => <Row key={r.label} {...r} />)}</ul>
    </Card>
  );
}
