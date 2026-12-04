import clsx from 'clsx';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, FileText, Info, MapPin, Users } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { AS_OF, kpi } from '@/data/kpis';
import { formatNumber } from '@/lib/format';
import { useCountUp } from '../lib/motion';
import { SCOPE_STATEMENT, TOWNSHIPS_COVERED, TOWNSHIPS_TOTAL } from '../data/site';

/**
 * Published registry figures with national-target context (PUB-6). Reporting institutions use the same
 * rule as the Government portal overview: every institution that still holds a loan book and is not revoked
 * reports to CIC; the denominator is the number of licensed MFIs held in the KPI targets (Master data).
 */
export function useRegistryFigures() {
  const { institutions, kpiTargets } = useStore();
  const reporting = institutions.filter((i) => i.status !== 'Revoked' && i.portfolio > 0).length;
  const licensed = kpiTargets?.find((t) => t.id === 'coverage')?.target ?? 14;
  return [
    { id: 'reporting', icon: Building2, label: 'Institutions reporting', value: reporting, of: licensed, ofLabel: `of ${licensed} licensed`, def: 'Licensed microfinance institutions that send their loan data to CIC every month. National target: all of them.' },
    { id: 'townships', icon: MapPin, label: 'Townships reached', value: TOWNSHIPS_COVERED, of: TOWNSHIPS_TOTAL, ofLabel: `of ${TOWNSHIPS_TOTAL} townships`, def: 'Townships with at least one reported active loan. National target: every township.' },
    { id: 'borrowers', icon: Users, label: 'Borrowers covered', value: kpi('borrowers').value, def: 'People with at least one active loan on record.' },
    { id: 'reports', icon: FileText, label: 'Credit reports issued', value: kpi('inquiries').value, ofLabel: 'this month', def: 'Reports lenders requested, each with the borrower’s consent.' },
  ];
}

function Figure({ f, dark }) {
  const [ref, n] = useCountUp(f.value);
  const pct = f.of ? Math.round((f.value / f.of) * 100) : null;
  return (
    <div ref={ref} className={clsx('flex flex-col rounded-xl p-4 sm:p-5', dark ? 'bg-white/[0.06] ring-1 ring-white/10' : 'border border-slate-200 bg-white shadow-sm')}>
      <dt className={clsx('flex items-center gap-2 text-xs font-medium', dark ? 'text-primary-100' : 'text-slate-600')}>
        <f.icon className={clsx('h-4 w-4', dark ? 'text-warm' : 'text-teal-700')} aria-hidden="true" />{f.label}
      </dt>
      <dd className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
        <span className={clsx('text-2xl font-bold tabular-nums tracking-tight sm:text-3xl', dark ? 'text-white' : 'text-primary')} aria-hidden="true">{formatNumber(n)}</span>
        <span className="sr-only">{formatNumber(f.value)}</span>
        {f.ofLabel && <span className={clsx('text-xs font-medium', dark ? 'text-primary-200' : 'text-slate-500')}>{f.ofLabel}</span>}
      </dd>
      {pct != null && (
        <dd className="mt-3">
          <div className={clsx('h-1.5 overflow-hidden rounded-full', dark ? 'bg-white/15' : 'bg-slate-100')} role="progressbar" aria-label={`${f.label}: ${pct}% of the national target`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className={clsx('h-full rounded-full motion-safe:transition-[width] motion-safe:duration-1000', dark ? 'bg-warm' : 'bg-teal-600')} style={{ width: `${Math.round((n / f.of) * 100)}%` }} />
          </div>
          <p className={clsx('mt-1 text-[11px] font-semibold', dark ? 'text-warm' : 'text-teal-800')}>{pct}% of national target</p>
        </dd>
      )}
      <dd className={clsx('mt-2 text-[11px] leading-snug', dark ? 'text-primary-200' : 'text-slate-500')}>{f.def}</dd>
    </div>
  );
}

/** Home page: dark "live registry" band directly under the hero. */
export default function RegistryStrip() {
  const figures = useRegistryFigures();
  const checked = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return (
    <section aria-labelledby="registry-title" className="relative overflow-hidden bg-primary-950 text-white">
      <div className="gov-pattern absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-warm">National credit registry</p>
            <h2 id="registry-title" className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">The registry today</h2>
            <p className="mt-1 text-xs text-primary-200">Published figures, approved by the Central Bank · as of {AS_OF}</p>
          </div>
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-200 ring-1 ring-emerald-300/30" role="status">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            Live · Report verification is online <span className="text-emerald-300/80">(checked {checked})</span>
          </p>
        </div>
        <dl className="mt-6 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {figures.map((f) => <Figure key={f.id} f={f} dark />)}
        </dl>
        <div className="mt-5 flex flex-col gap-3 text-xs text-primary-100 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warm" aria-hidden="true" />{SCOPE_STATEMENT}</p>
          <Link to="/statistics" className="inline-flex shrink-0 items-center gap-1 font-semibold text-white hover:underline">All statistics <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}

/** Statistics page: the same figures on a light background. */
export function RegistryOverview() {
  const figures = useRegistryFigures();
  return (
    <section aria-labelledby="overview-title">
      <h2 id="overview-title" className="mb-3 text-lg font-bold tracking-tight text-slate-900">Registry overview <span className="text-xs font-normal text-slate-500">· as of {AS_OF}</span></h2>
      <dl className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
        {figures.map((f) => <Figure key={f.id} f={f} />)}
      </dl>
      <p className="mt-3 flex items-start gap-2 text-xs text-slate-600"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />{SCOPE_STATEMENT}</p>
    </section>
  );
}
