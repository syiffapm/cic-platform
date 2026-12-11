import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, MessageSquareWarning, Scale, Timer } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { slaDaysLeft } from '@/lib/format';
import { Badge, Card, CardHeader, PageHeader, StatCard } from '@/components/ui';
import { useGovAccess, useRegionScope } from '@/portals/government/lib/access';
import { useRegulator } from '../../lib/RegulatorStore';
import { CASE_STAGES, TODAY } from '../../lib/util';

const DISPUTE_DONE = ['Resolved', 'Closed', 'Rejected'];

/** Complaints & cases overview: open supervisory cases, borrower disputes and complaints in one list. */
export default function ComplaintsCasesHub() {
  const { can } = useGovAccess();
  const { filterByMfi } = useRegionScope();
  const { disputes = [], grievances = [], institutions = [] } = useStore();
  const { cases = [] } = useRegulator();
  const short = (id) => institutions.find((i) => i.id === id)?.short ?? '—';
  const showCases = can('gov.cases', 'read');
  const showDisputes = can('gov.disputes', 'read');
  const showComplaints = can('gov.complaints', 'read');

  const openCases = filterByMfi(cases).filter((c) => !c.closedAt);
  const openDisputes = filterByMfi(disputes).filter((d) => !DISPUTE_DONE.includes(d.status));
  const breaching = openDisputes.filter((d) => slaDaysLeft(d.dueAt) < 0).length;
  const openComplaints = grievances.filter((g) => !['Resolved', 'Closed'].includes(g.status));

  const recent = useMemo(() => [
    ...(showCases ? openCases.map((c) => ({ key: c.id, kind: 'Case', date: c.openedAt, title: c.title, meta: `${c.id} · ${short(c.mfiId)} · owner ${c.owner}`, badge: CASE_STAGES[c.stage], to: `/gov/cases/${c.id}` })) : []),
    ...(showDisputes ? openDisputes.map((d) => ({ key: d.id, kind: 'Dispute', date: d.filedAt, title: `${d.status} · ${short(d.mfiId)} · ${d.loanId}`, meta: `${d.id} · due ${d.dueAt}`, badge: slaDaysLeft(d.dueAt) < 0 ? 'Overdue' : 'Open', to: `/gov/disputes?focus=${d.id}` })) : []),
    ...(showComplaints ? openComplaints.map((g) => ({ key: g.id, kind: 'Complaint', date: g.createdAt, title: g.subject, meta: `${g.id} · ${g.category} · ${g.assignee ?? 'unassigned'}`, badge: g.status, to: '/gov/complaints' })) : []),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 10), [showCases, showDisputes, showComplaints, openCases, openDisputes, openComplaints]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <PageHeader title="Complaints & cases" subtitle="Supervisory cases against institutions, borrower disputes about their credit data and complaints from the public — what is open and what is late." />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {showCases && <StatCard label="Open supervisory cases" value={openCases.length} icon={FolderKanban} tone="violet" definition="Cases not yet closed, any stage" asOf={TODAY} />}
        {showCases && <StatCard label="Cases due within 21 days" value={openCases.filter((c) => slaDaysLeft(c.slaDue) <= 21).length} icon={Timer} tone="warm" definition="Open cases whose deadline is in 21 days or less (or already passed)" asOf={TODAY} />}
        {showDisputes && <StatCard label="Open borrower disputes" value={openDisputes.length} icon={Scale} tone="navy" note={`${breaching} past the resolution deadline`} definition="Disputes filed by borrowers and not yet resolved, closed or rejected" asOf={TODAY} />}
        {showComplaints && <StatCard label="Open complaints" value={openComplaints.length} icon={MessageSquareWarning} tone="red" definition="Complaints from the public not yet resolved" asOf={TODAY} />}
      </div>
      <Card>
        <CardHeader title="Recent cases, disputes and complaints" subtitle="Open items, newest first" />
        {recent.length ? (
          <ul className="divide-y divide-slate-100">
            {recent.map((r) => (
              <li key={`${r.kind}-${r.key}`}>
                <Link to={r.to} state={{ hub: 'cases' }} className="flex flex-col gap-1 px-5 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{r.kind} · {r.date}</p>
                    <p className="break-words text-sm font-medium text-slate-900">{r.title}</p>
                    <p className="text-xs text-slate-500">{r.meta}</p>
                  </div>
                  <Badge status={r.badge}>{r.badge}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="px-5 py-4 text-sm text-slate-500">Nothing open.</p>}
      </Card>
    </div>
  );
}
