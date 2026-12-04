import clsx from 'clsx';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import Term from './Term';

/** Tiny inline trend line; no axes. */
export function Sparkline({ data = [], tone = '#1f3a5f', height = 28 }) {
  if (data.length < 2) return null;
  const w = 100; const min = Math.min(...data); const max = Math.max(...data); const span = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${height - 2 - ((v - min) / span) * (height - 4)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="h-7 w-full" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={tone} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Standard KPI tile (LinkIT KPI tile standard): label · value + unit · target · progress bar ·
 * delta vs last period with arrow coloured by the "good" direction · 12-period sparkline ·
 * one-line meaning · "?" definition · verified / estimate badge.
 *
 * props: label, value (display string), target (display string), pct (0–100+, achievement),
 * delta (number, % change), deltaLabel, direction ('up' | 'down' = which way is good),
 * spark (number[]), meaning, termId (glossary id for the "?"), status ('verified' | 'estimate'),
 * asOf, to (link to breakdown).
 */
export default function KpiTile({ label, value, unit, target, pct, delta, deltaLabel = 'vs last period', direction = 'up', spark, meaning, termId, status = 'verified', asOf, to, className }) {
  const good = delta == null || delta === 0 ? null : (delta > 0) === (direction === 'up');
  const bar = pct == null ? null : Math.max(0, Math.min(100, pct));
  const barTone = pct == null ? '' : pct >= 100 ? 'bg-emerald-500' : pct >= 85 ? 'bg-teal-500' : pct >= 70 ? 'bg-amber-500' : 'bg-red-500';
  const Arrow = delta == null || delta === 0 ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight;
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-slate-600">{termId ? <Term id={termId}>{label}</Term> : label}</p>
        <span className={clsx('shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold', status === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800')}>
          {status === 'verified' ? 'Verified' : 'Estimate'}
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-2xl font-bold leading-none tracking-tight text-slate-900">{value}</span>
        {unit && <span className="text-xs font-medium text-slate-500">{unit}</span>}
      </div>
      {target != null && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Target {target}</span>
            {pct != null && <span className="font-semibold text-slate-800">{pct}%</span>}
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={`${label}: ${pct}% of target`} aria-valuenow={pct ?? 0} aria-valuemin={0} aria-valuemax={100}>
            <div className={clsx('h-full rounded-full', barTone)} style={{ width: `${bar}%` }} />
          </div>
        </div>
      )}
      <div className="mt-3 flex items-end justify-between gap-3">
        {delta != null ? (
          <span className={clsx('inline-flex items-center gap-0.5 text-[11px] font-semibold', good == null ? 'text-slate-500' : good ? 'text-emerald-700' : 'text-red-700')}>
            <Arrow className="h-3.5 w-3.5" aria-hidden="true" />{delta > 0 ? '+' : ''}{delta}%
            <span className="ml-1 font-normal text-slate-500">{deltaLabel}</span>
          </span>
        ) : <span />}
        {spark && <div className="w-20 shrink-0"><Sparkline data={spark} tone={good === false ? '#b91c1c' : '#0f766e'} /></div>}
      </div>
      {meaning && <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] leading-snug text-slate-500">{meaning}{asOf ? ` · as of ${asOf}` : ''}</p>}
    </>
  );
  const cls = clsx('block rounded-xl border border-slate-200 bg-white p-4 shadow-sm', to && 'transition hover:border-primary-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm', className);
  return to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
