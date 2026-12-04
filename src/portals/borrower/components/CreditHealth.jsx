import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck2, Flame, Gauge, Lightbulb, Wallet } from 'lucide-react';
import { Card } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { HISTORY_MONTHS, estimateInstalment } from '../lib/myFile';
import { mfiName } from '../lib/borrower';
import { ValidityCountdown } from './ReportRequestCards';

const RING = { A: '#059669', B: '#0f766e', C: '#d97706', D: '#ea580c', E: '#dc2626' };
const R = 52;
const C = 2 * Math.PI * R;

/** Months in a row, counting back from the latest data month, in which every due instalment was paid on time. */
export function onTimeStreak(loans) {
  let streak = 0;
  for (let i = HISTORY_MONTHS.length - 1; i >= 0; i -= 1) {
    const codes = loans.map((l) => String(l.history ?? '')[i] ?? '.').filter((c) => !['.', 'C'].includes(c));
    if (!codes.length) { if (streak) break; continue; }
    if (codes.some((c) => c !== '0')) break;
    streak += 1;
  }
  return streak;
}

/** Of the last 12 months with an instalment due, how many were paid fully on time. */
export function onTimeLast12(loans) {
  let due = 0; let ok = 0;
  for (let i = HISTORY_MONTHS.length - 12; i < HISTORY_MONTHS.length; i += 1) {
    const codes = loans.map((l) => String(l.history ?? '')[i] ?? '.').filter((c) => !['.', 'C'].includes(c));
    if (!codes.length) continue;
    due += 1;
    if (codes.every((c) => c === '0')) ok += 1;
  }
  return { due, ok };
}

function ScoreRing({ score, grade }) {
  const [shown, setShown] = useState(0);
  useEffect(() => { const id = requestAnimationFrame(() => setShown(score)); return () => cancelAnimationFrame(id); }, [score]);
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="10" />
        <circle
          cx="60" cy="60" r={R} fill="none" stroke={RING[grade] ?? '#0f766e'} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - shown / 100)}
          className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-1000 motion-safe:ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold leading-none text-white">{grade}</span>
        <span className="mt-1 text-xs text-primary-100">{score} / 100</span>
      </div>
    </div>
  );
}

/**
 * Dashboard credit-health summary for the signed-in citizen: grade ring, on-time streak, monthly repayments
 * and one plain-language next step. Uses only the citizen's issued report.
 */
export default function CreditHealth({ report, openDisputes = 0 }) {
  const loans = report.loanViews ?? [];
  const active = loans.filter((l) => l.status === 'Active');
  const late = active.filter((l) => l.dpd > 0).sort((a, b) => b.dpd - a.dpd);
  const monthly = active.reduce((s, l) => s + (l.frequency === 'Bullet' ? 0 : estimateInstalment(l.amount, l.rate, l.tenor)), 0);
  const streak = onTimeStreak(loans);
  const year = onTimeLast12(loans);
  const topReason = (report.reasons ?? []).filter((r) => r.points > 0).sort((a, b) => b.points - a.points)[0];

  const next = late.length
    ? { text: `Pay the late instalment on your ${late[0].product.toLowerCase()} from ${mfiName(late[0].mfiId)} (${late[0].dpd} days late). Late payments lower your grade the most.`, to: '/borrower/advisor', cta: 'Which loan first?' }
    : active.length >= 3
      ? { text: `You have ${active.length} active loans. Lenders treat 3 or more as over-indebted — focus on repaying, not borrowing.`, to: '/borrower/advisor', cta: 'Get a repayment plan' }
      : openDisputes
        ? { text: 'Your dispute is still open. We will tell you by SMS when the lender replies.', to: '/borrower/disputes', cta: 'Track my dispute' }
        : { text: 'Everything looks good. Keep paying every instalment on time to keep your grade.', to: '/borrower/report', cta: 'See my full report' };

  return (
    <Card className="overflow-hidden">
      <div className="grid md:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-3 bg-primary p-6 text-white sm:flex-row md:flex-col md:items-start">
          <ScoreRing score={report.score} grade={report.grade} />
          <div className="text-center sm:text-left">
            <p className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300 sm:justify-start"><Gauge className="h-4 w-4" aria-hidden="true" /> My credit health</p>
            <p className="mt-1 text-base font-semibold">Grade {report.grade} · {report.gradeLabel}</p>
            <p className="sr-only">Score {report.score} out of 100.</p>
            {report.validUntil && <ValidityCountdown validUntil={report.validUntil} light className="mt-2" />}
          </div>
        </div>
        <div className="flex min-w-0 flex-col p-5">
          <dl className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-emerald-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-emerald-900"><Flame className="h-4 w-4" aria-hidden="true" /> {streak > 0 ? 'On-time streak' : 'On-time payments'}</dt>
              {streak > 0 ? (
                <>
                  <dd className="mt-1 text-2xl font-bold text-emerald-900">{streak} <span className="text-sm font-medium">month{streak === 1 ? '' : 's'}</span></dd>
                  <dd className="text-[11px] text-emerald-900/80">Every instalment paid on time, months in a row</dd>
                </>
              ) : (
                <>
                  <dd className="mt-1 text-2xl font-bold text-emerald-900">{year.ok} <span className="text-sm font-medium">of {year.due} months</span></dd>
                  <dd className="text-[11px] text-emerald-900/80">Paid fully on time in the last year. Your streak restarts with your next on-time month.</dd>
                </>
              )}
            </div>
            <div className="rounded-xl bg-primary-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-primary-900"><Wallet className="h-4 w-4" aria-hidden="true" /> Monthly repayments</dt>
              <dd className="mt-1 text-2xl font-bold text-primary-900">{new Intl.NumberFormat('en-US').format(monthly)} <span className="text-sm font-medium">MMK</span></dd>
              <dd className="text-[11px] text-primary-900/80">Estimate for {active.length} active loan{active.length === 1 ? '' : 's'}</dd>
            </div>
            <div className={clsx('rounded-xl p-3.5', late.length ? 'bg-amber-50' : 'bg-slate-50')}>
              <dt className={clsx('flex items-center gap-1.5 text-xs font-medium', late.length ? 'text-amber-900' : 'text-slate-700')}><CalendarCheck2 className="h-4 w-4" aria-hidden="true" /> Late loans</dt>
              <dd className={clsx('mt-1 text-2xl font-bold', late.length ? 'text-amber-900' : 'text-slate-900')}>{late.length}</dd>
              <dd className={clsx('text-[11px]', late.length ? 'text-amber-900/80' : 'text-slate-600')}>{late.length ? `Most late: ${late[0].dpd} days` : 'Nothing overdue'}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
            <Lightbulb className="h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Your next step</p>
              <p className="mt-0.5 text-sm text-slate-800">{next.text}</p>
            </div>
            <Link to={next.to} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline">{next.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            {topReason ? <>Biggest factor on your grade: {topReason.text.charAt(0).toLowerCase() + topReason.text.slice(1)}. </> : null}
            Based on data your lenders sent up to {formatDate(report.dataAsOf)}. <Link to="/borrower/report" className="font-medium text-primary underline">Why this grade?</Link>
          </p>
        </div>
      </div>
    </Card>
  );
}
