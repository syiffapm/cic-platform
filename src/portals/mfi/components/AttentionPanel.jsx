import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { AlertOctagon, CheckCircle2 } from 'lucide-react';
import { Button, Card, CardHeader } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nContext';
import { formatMMK, slaDaysLeft } from '@/lib/format';
import { useMfi, useTenant } from './MfiState';
import { OPEN } from './disputeUtils';
import { OPEN_STATUSES, decisionSla } from './applications/appUtils';
import { FeedItem, toStatus } from './dashboard/FeedCard';
import useDisbursements from './useDisbursements';
import useInfoRequests from './useInfoRequests';
import { daysUntil } from './dashboard/live';

const SHOW = 6;
/** Attention kind → feed category (icon and tint). */
const KIND = { application: 'application', second: 'approval', disburse: 'disbursement', report24: 'disbursement', batch: 'monthly', resubmit: 'monthly', dispute: 'dispute', notice: 'notice', inforequest: 'request', access: 'approval' };

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Urgency badge from days left (negative = overdue). `unit` is "working day" for applications, "day" otherwise. */
function urgency(left, unit = 'day') {
  if (left == null) return null;
  if (left < 0) return { tone: 'red', text: `Overdue ${plural(Math.abs(left), unit)}` };
  if (left === 0) return { tone: 'red', text: 'Due today' };
  if (left <= 2) return { tone: 'amber', text: `${plural(left, unit)} left` };
  return { tone: 'green', text: `${plural(left, unit)} left` };
}

/**
 * Everything the signed-in user should act on now, most urgent first. Each item is gated by the role's
 * permission to act (not just to read), so a viewer never sees work they cannot do.
 */
export function useAttentionItems() {
  const { user, tenant, can } = useTenant();
  const { batches, reads, accessRequests = [] } = useMfi();
  const ir = useInfoRequests();
  const { disputes, loanApplications, announcementsFor } = useStore();
  const { bi } = useI18n();
  const disb = useDisbursements();

  return useMemo(() => {
    const items = [];
    const apps = loanApplications.filter((a) => a.mfiId === tenant);

    if (can('mfi.applications', 'update')) {
      apps.filter((a) => OPEN_STATUSES.includes(a.status) && !a.pendingApproval).forEach((a) => {
        const { due, left } = decisionSla(a);
        if (left > 1) return;
        items.push({
          id: a.id, kind: 'application', left, badge: urgency(left, 'working day'), to: `/mfi/applications/${a.id}`, at: a.submittedAt,
          title: a.applicant.name, amount: formatMMK(a.amount), detail: `${a.id} · ${a.status} · decide by ${due}`, cta: 'Decide',
        });
      });
    }
    if (can('mfi.applications', 'approve')) {
      apps.filter((a) => a.pendingApproval && a.pendingApproval.makerId !== user?.id).forEach((a) => {
        const { left } = decisionSla(a);
        items.push({
          id: `${a.id}-2nd`, kind: 'second', left, badge: urgency(left, 'working day'), to: `/mfi/applications/${a.id}`, at: a.pendingApproval.at,
          title: a.applicant.name, amount: formatMMK(a.pendingApproval.approvedAmount), detail: `${a.id} · recommended by ${a.pendingApproval.by}`, cta: 'Review',
        });
      });
      apps.filter((a) => a.status === 'Approved').forEach((a) => {
        items.push({
          id: `${a.id}-disb`, kind: 'disburse', label: 'Ready to disburse', left: null, badge: { tone: 'green', text: 'Approved' }, to: `/mfi/applications/${a.id}`, at: a.decision?.at,
          title: a.applicant.name, amount: formatMMK(a.decision?.approvedAmount ?? a.amount), detail: `${a.id} · approved ${a.decision?.at ?? ''}`, cta: 'Disburse',
        });
      });
    }

    if (can('mfi.applications', 'update')) {
      disb.pending.forEach((d) => {
        const left = Math.floor(d.left ?? 0);
        items.push({
          id: `${d.loanId}-24h`, kind: 'report24', label: 'Report disbursement', left: d.state === 'overdue' ? -1 : left <= 6 ? 0 : 1, at: d.disbursedAt,
          badge: d.state === 'overdue' ? { tone: 'red', text: 'Past 24 h' } : { tone: left <= 6 ? 'amber' : 'green', text: `${left} h left` },
          to: '/mfi/credit/disbursements', title: `Report ${d.loanId} to CIC`, amount: formatMMK(d.amount), detail: `${d.branch} branch · disbursed ${d.disbursedAt}`, cta: 'Report now',
        });
      });
    }

    const own = batches.filter((b) => b.tenant === tenant);
    if (can('mfi.submissions', 'approve')) {
      own.filter((b) => b.status === 'Awaiting approval' && b.uploadedBy !== user?.id).forEach((b) => {
        const waited = Math.max(0, -slaDaysLeft(b.uploadedAt.slice(0, 10)));
        items.push({
          id: b.id, kind: 'batch', left: 1 - waited, badge: { tone: waited >= 2 ? 'red' : 'amber', text: waited ? `Waiting ${plural(waited, 'day')}` : 'Uploaded today' },
          to: `/mfi/submissions/${b.id}`, at: b.uploadedAt, label: 'Batch sign-off', title: `Sign off ${b.id}`, detail: `${b.fileName} · uploaded by ${b.uploadedByName}`, cta: 'Sign off',
        });
      });
    }
    if (can('mfi.submissions', 'create')) {
      own.filter((b) => ['Validation failed', 'Rejected by checker'].includes(b.status))
        .filter((b) => !own.some((x) => x.period === b.period && x.uploadedAt > b.uploadedAt))
        .forEach((b) => items.push({
          id: b.id, kind: 'resubmit', label: 'Batch to fix', left: null, badge: { tone: 'red', text: b.status }, to: `/mfi/submissions/${b.id}`, at: b.uploadedAt,
          title: `Fix and resubmit ${b.period} data`, detail: `${b.id} · ${b.fileName}`, cta: 'Open report',
        }));
    }

    if (can('mfi.disputes', 'update')) {
      disputes.filter((d) => d.mfiId === tenant && OPEN.includes(d.status)).forEach((d) => {
        const left = slaDaysLeft(d.mfiDueAt);
        items.push({
          id: d.id, kind: 'dispute', left, badge: urgency(left), to: `/mfi/disputes/${d.id}`, at: d.filedAt,
          title: `Respond to ${d.id}`, detail: `${d.borrowerName} · loan ${d.loanId} · response due ${d.mfiDueAt}`, cta: 'Respond',
        });
      });
    }

    if (can('mfi.announcements', 'update')) {
      announcementsFor('mfi').filter((n) => n.mandatory && !reads[`${user?.id}:${n.id}`]).forEach((n) => items.push({
        id: n.id, kind: 'notice', label: 'Mandatory notice', left: null, badge: { tone: 'amber', text: 'Acknowledge' }, to: '/mfi/resources/announcements', at: n.publishedAt,
        title: bi(n.title), detail: `${n.id} · published ${n.publishedAt}`, cta: 'Acknowledge',
      }));
    }

    // Central Bank requests are answered by administrators (they manage the institution's users).
    if (can('mfi.users', 'update') && can('mfi.announcements', 'update')) {
      ir.open.forEach((r) => items.push({
        id: r.id, kind: 'inforequest', label: 'Central Bank request', left: daysUntil(r.dueAt), badge: urgency(daysUntil(r.dueAt)), to: '/mfi/info-requests', at: `${r.sentAt} 09:00`,
        title: r.subject, detail: `${r.id} · from ${r.sentBy} · due ${r.dueAt}`, cta: 'Respond',
      }));
      accessRequests.filter((a) => a.tenant === tenant && ['Pending', 'Awaiting second approval'].includes(a.status) && a.email !== user?.email && !a.approvals?.some((x) => x.email === user?.email)).forEach((a) => items.push({
        id: a.id, kind: 'access', label: 'Access request', left: null, badge: { tone: 'amber', text: a.status === 'Pending' ? 'Approve' : 'Second approval' }, to: '/mfi/institution/users', at: a.requestedAt,
        title: `${a.name} asks for ${a.type === 'Role change' ? 'a role change' : 'access'}`, detail: `${a.id} · ${a.reason}`, cta: 'Review',
      }));
    }

    // Deadlines first (overdue → due soonest), then items without a deadline in their listed order.
    return items.sort((a, b) => (a.left ?? 99) - (b.left ?? 99));
  }, [loanApplications, disputes, batches, reads, announcementsFor, tenant, user?.id, user?.email, can, bi, disb, ir, accessRequests]);
}

/** Dashboard block "Needs your attention": visual cards linking straight to the work that is due. */
export default function AttentionPanel({ showAll = false, title = 'Needs your attention', className }) {
  const items = useAttentionItems();
  const [all, setAll] = useState(showAll);
  const overdue = items.filter((i) => i.badge?.tone === 'red').length;
  const shown = all ? items : items.slice(0, SHOW);

  return (
    <Card className={clsx('flex flex-col', overdue > 0 && 'border-red-200', className)}>
      <CardHeader
        title={title}
        subtitle={items.length ? `${plural(items.length, 'item')} you can act on${overdue ? ` · ${overdue} late or due today` : ''} · most urgent first` : 'Only work your role can act on is listed here'}
        icon={AlertOctagon}
      />
      {items.length === 0 ? (
        <div className="flex items-center gap-3 px-5 py-6 text-sm text-slate-600">
          <span className="rounded-full bg-emerald-50 p-2 text-emerald-700"><CheckCircle2 className="h-5 w-5" aria-hidden="true" /></span>
          <span><b className="text-slate-800">You are all caught up.</b> New work appears here as soon as it needs you.</span>
        </div>
      ) : (
        <>
          <ul className="space-y-2 p-3 sm:p-4">
            {shown.map((i) => (
              <FeedItem key={i.id} item={{ ...i, kind: KIND[i.kind], status: i.badge && { tone: toStatus(i.badge.tone), text: i.badge.text } }} />
            ))}
          </ul>
          {items.length > SHOW && (
            <div className="mt-auto border-t border-slate-100 px-5 py-2.5 text-right">
              <Button variant="ghost" size="sm" onClick={() => setAll((v) => !v)} aria-expanded={all}>{all ? 'Show fewer' : `Show all ${items.length}`}</Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
