import clsx from 'clsx';
import { Link } from 'react-router-dom';
import { CalendarClock, CheckCircle2, FileStack, Scale, Upload, XCircle } from 'lucide-react';
import { formatMMK, formatNumber } from '@/lib/format';
import PipelineStatus from '../PipelineStatus';
import { PermButton } from '../access';
import { StatusPill } from './FeedCard';
import { CountUp, PERIOD, daysUntil, relTime } from './live';

export const reconciled = (b) => b.control && b.computed && b.control.records === b.computed.records && b.control.outstanding === b.computed.outstanding;

/**
 * Top panel for data submitters and approvers: "Is our Oct 2026 data in, and what do I do next?"
 * maker: status, cut-off countdown, rows to fix, upload. checker: batches waiting for my sign-off with reconciliation.
 */
export default function ReportingPanel({ variant = 'maker', current, awaiting = [], className }) {
  const left = daysUntil(PERIOD.cutoff);
  const status = current?.status ?? 'Not submitted';
  const done = ['Approved', 'Identity resolution', 'Loaded'].includes(status);
  const statusTone = done ? 'green' : ['Validation failed', 'Rejected by checker', 'Not submitted'].includes(status) && left <= 3 ? 'red' : 'amber';

  return (
    <section aria-labelledby="rep-title" className={clsx('relative overflow-hidden rounded-2xl bg-primary p-4 text-white shadow-md sm:p-6', className)}>
      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/5" aria-hidden="true" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="rep-title" className="flex items-center gap-2 text-lg font-bold"><FileStack className="h-5 w-5" aria-hidden="true" />Submission — {PERIOD.label} period</h2>
            <p className="text-xs text-primary-100">Loan data as of month end {PERIOD.monthEnd} must reach CIC by {PERIOD.cutoffLabel}.</p>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-2">
            <CalendarClock className="h-5 w-5 text-warm" aria-hidden="true" />
            <div>
              <p className="text-2xl font-bold leading-none"><CountUp value={Math.max(0, left)} /> <span className="text-sm font-medium">days</span></p>
              <p className="text-[11px] text-primary-100">to cut-off {PERIOD.cutoffLabel}</p>
            </div>
          </div>
        </div>

        {variant === 'maker' ? (
          <div className="mt-4 rounded-2xl bg-white p-4 text-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">{current ? <>Batch <span className="font-mono">{current.id}</span></> : 'No batch uploaded yet'}</p>
              <StatusPill tone={statusTone}>{status}</StatusPill>
            </div>
            {current && <p className="mt-0.5 text-[11px] text-slate-500">{current.fileName} · uploaded {relTime(current.uploadedAt)} by {current.uploadedByName}</p>}
            {current && <div className="mt-3 overflow-x-auto pb-1"><PipelineStatus status={current.status} /></div>}
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] text-slate-500">Rows accepted</p><p className="text-lg font-bold text-slate-900">{current ? <CountUp value={current.accepted} /> : '—'}</p></div>
              <div className={clsx('rounded-xl p-3', current?.rejected ? 'bg-red-50' : 'bg-slate-50')}><p className="text-[11px] text-slate-500">Rows rejected — to fix</p><p className={clsx('text-lg font-bold', current?.rejected ? 'text-red-700' : 'text-slate-900')}>{current ? <CountUp value={current.rejected} /> : '—'}</p></div>
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] text-slate-500">Warnings to review</p><p className="text-lg font-bold text-slate-900">{current ? <CountUp value={current.warnings} /> : '—'}</p></div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">{current?.status === 'Awaiting approval' ? 'Next step: your data approver signs it off. Fix rejected rows in next month’s file or resubmit before cut-off.' : 'Upload the monthly file (CSV, XLSX, XML or API) using schema v3.2.'}</p>
              <div className="flex flex-wrap gap-2">
                {current && <Link to={`/mfi/submissions/${current.id}`} className="inline-flex h-10 items-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">Validation report</Link>}
                <PermButton hide feature="mfi.submissions" action="create" what="upload batches" to="/mfi/submissions" icon={Upload}>Upload batch</PermButton>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-white p-4 text-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">{awaiting.length ? `${awaiting.length} batch${awaiting.length === 1 ? '' : 'es'} waiting for your sign-off` : 'Nothing waiting for your sign-off'}</p>
              <StatusPill tone={done ? 'green' : 'amber'}>{PERIOD.label}: {status}</StatusPill>
            </div>
            <ul className="mt-3 space-y-2">
              {awaiting.map((b) => {
                const ok = reconciled(b);
                return (
                  <li key={b.id}>
                    <Link to={`/mfi/submissions/${b.id}`} className="group flex flex-col gap-2 rounded-xl border border-slate-100 p-3 transition hover:border-primary-200 hover:shadow-sm sm:flex-row sm:items-center motion-reduce:transition-none">
                      <span className="hidden rounded-xl bg-primary-50 p-2.5 text-primary sm:block"><Scale className="h-4 w-4" aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-900"><span className="font-mono">{b.id}</span> · {b.period === PERIOD.id ? 'monthly return' : 'daily update'}</span>
                        <span className="block text-[11px] text-slate-500">{formatNumber(b.received)} rows · {formatMMK(b.control.outstanding, { compact: true })} outstanding · uploaded {relTime(b.uploadedAt)} by {b.uploadedByName}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className={clsx('inline-flex items-center gap-1 text-[11px] font-semibold', ok ? 'text-emerald-700' : 'text-red-700')}>
                          {ok ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <XCircle className="h-4 w-4" aria-hidden="true" />}{ok ? 'Control totals match' : 'Totals do not match'}
                        </span>
                        <span className="text-xs font-medium text-primary group-hover:underline">Sign off</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
