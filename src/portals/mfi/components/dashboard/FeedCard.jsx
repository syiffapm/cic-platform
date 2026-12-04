import clsx from 'clsx';
import { Link } from 'react-router-dom';
import {
  Banknote, BarChart3, BellRing, CheckCircle2, ChevronRight, ClipboardList, FileQuestion, FileStack, Megaphone, MessageSquareWarning, UserCheck,
} from 'lucide-react';
import { Card, CardHeader } from '@/components/ui';
import { relTime } from './live';

/** One icon and tint per kind of work item, used by every feed in the MFI workspace. */
export const CATEGORY = {
  monthly: { icon: FileStack, label: 'Monthly return', tint: 'bg-primary-50 text-primary' },
  census: { icon: BarChart3, label: 'Census', tint: 'bg-teal-50 text-teal-700' },
  dispute: { icon: MessageSquareWarning, label: 'Dispute', tint: 'bg-violet-50 text-violet-700' },
  request: { icon: FileQuestion, label: 'Information request', tint: 'bg-sky-50 text-sky-700' },
  alert: { icon: BellRing, label: 'Portfolio alert', tint: 'bg-orange-50 text-orange-700' },
  notice: { icon: Megaphone, label: 'Notice', tint: 'bg-amber-50 text-amber-700' },
  application: { icon: ClipboardList, label: 'Loan application', tint: 'bg-primary-50 text-primary' },
  approval: { icon: UserCheck, label: 'Second approval', tint: 'bg-primary-50 text-primary' },
  disbursement: { icon: Banknote, label: 'Disbursement', tint: 'bg-emerald-50 text-emerald-700' },
};

/** Only three status colours: red = late / needs action now, amber = due soon / waiting, green = on track / done. */
const STATUS = {
  red: 'bg-red-50 text-red-700 ring-red-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};
export const toStatus = (tone) => (tone === 'red' ? 'red' : ['green', 'teal'].includes(tone) ? 'green' : 'amber');

export function StatusPill({ tone, children }) {
  return <span className={clsx('inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', STATUS[toStatus(tone)])}>{children}</span>;
}

/**
 * One work item as a card row: category icon · title (amounts in bold) · detail · relative time · status pill · action.
 * item: { id, kind, title, amount, detail, at, status: { tone, text }, to, cta }
 */
export function FeedItem({ item }) {
  const cat = CATEGORY[item.kind] ?? CATEGORY.notice;
  const Icon = cat.icon;
  const body = (
    <>
      <span className={clsx('mt-0.5 rounded-xl p-2.5', cat.tint)}><Icon className="h-4 w-4" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {item.label ?? cat.label}
          {item.at && <span className="font-normal normal-case tracking-normal text-slate-400">· {relTime(item.at)}</span>}
        </span>
        <span className="mt-0.5 block text-sm font-medium text-slate-900">
          <span className="break-words">{item.title}</span>
          {item.amount && <b className="ml-1 whitespace-nowrap font-bold text-slate-900">· {item.amount}</b>}
        </span>
        {item.detail && <span className="mt-0.5 block truncate text-[11px] text-slate-500">{item.detail}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5">
        {item.status && <StatusPill tone={item.status.tone}>{item.status.text}</StatusPill>}
        {item.to && item.cta && <span className="hidden items-center text-xs sm:inline-flex font-medium text-primary group-hover:underline">{item.cta}<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /></span>}
      </span>
    </>
  );
  const cls = 'group flex items-start gap-3 rounded-xl border border-slate-100 bg-white p-3 transition hover:border-primary-200 hover:shadow-sm motion-reduce:transition-none';
  return <li>{item.to ? <Link to={item.to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
}

/** Card holding a list of FeedItems, with a calm empty state. */
export default function FeedCard({ title, subtitle, icon, action, items, empty = 'Nothing here right now', limit, className, footer }) {
  const shown = limit ? items.slice(0, limit) : items;
  return (
    <Card className={clsx('flex flex-col', className)}>
      <CardHeader title={title} subtitle={subtitle} icon={icon} action={action} />
      {items.length === 0 ? (
        <div className="flex items-center gap-3 px-5 py-6 text-sm text-slate-600">
          <span className="rounded-full bg-emerald-50 p-2 text-emerald-700"><CheckCircle2 className="h-5 w-5" aria-hidden="true" /></span>
          <span>{empty}</span>
        </div>
      ) : (
        <ul className="space-y-2 p-3 sm:p-4">{shown.map((i) => <FeedItem key={i.id} item={i} />)}</ul>
      )}
      {footer}
    </Card>
  );
}

export const cardLink = (to, text) => <Link to={to} className="whitespace-nowrap text-xs font-medium text-primary hover:underline">{text}</Link>;
